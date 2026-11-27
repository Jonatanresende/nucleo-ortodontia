/**
 * A atualização de uma instalação da v1 para a v2. Quem chama, e em que ordem,
 * é o ATUALIZACAO.md (parte 2).
 *
 *     npm run atualizar:conferir
 *         o que o seu Supabase já tem da v2, e o que falta. Só lê.
 *
 *     npm run atualizar:aplicar
 *         aplica o que falta: as migrações da v2, em ordem; a regra de senha,
 *         com o cadastro público desligado; e tira a função `agenda`, que a v2
 *         aposentou. NÃO publica a função `whatsapp` — isso é o
 *         `npm run agente:deploy`, logo em seguida.
 *
 *     npm run atualizar:aplicar -- --simular
 *         diz o que faria, sem fazer nada.
 *
 * ── POR QUE NÃO "APLICAR TODAS AS MIGRAÇÕES", COMO NA INSTALAÇÃO ───────────
 *
 * O banco não guarda quais migrações já rodaram: na instalação, a IA mandou
 * cada arquivo pela Management API, e nada ficou anotado. Reaplicar a partir
 * da 0001 num banco em uso falha no meio (tabela que já existe) ou mexe em
 * dado. Então cada migração da v2 tem um SINAL — algo que só existe depois que
 * ela rodou —, e o script começa pela primeira sem sinal. Dali em diante,
 * todas, em ordem: cada uma depende da anterior.
 *
 * ── INTEIRA OU NADA ────────────────────────────────────────────────────────
 *
 * Cada migração vai numa transação. Se falhar no meio, nada dela fica — e o
 * sinal continua faltando, então rodar de novo recomeça dela, e não da
 * seguinte. (A 0034 já traz a própria transação, e vai como está.)
 *
 * ── NENHUMA CHAVE APARECE NA TELA ──────────────────────────────────────────
 *
 * O token do Supabase sai de `.supabase-token.local` e não é impresso — mesma
 * disciplina do `instalar:conferir`.
 */

import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { REGRA_DE_SENHA, SENHA_MINIMO, QUATRO_CLASSES } from './regra-de-senha.mjs'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const MANAGEMENT = 'https://api.supabase.com/v1'

// A Management API fica atrás do Cloudflare, que devolve `error code: 1010`
// para quem chega sem um User-Agent reconhecível.
const AGENTE = 'nucleo-atualizacao/1.0'

/**
 * As migrações da v2, na ordem, cada uma com o seu sinal: uma expressão SQL
 * que só é verdadeira depois que ela rodou. A v1.0.0 termina na 0030.
 *
 * Migração nova entra AQUI também, com um sinal que só ela cria — senão a
 * atualização de quem vem da v1 nunca chega nela.
 */
const MIGRACOES = [
  {
    arquivo: '0031_numeros_whatsapp.sql', o: 'vários números de WhatsApp, pela tela',
    sinal: "to_regclass('public.whatsapp_numeros') is not null",
  },
  {
    arquivo: '0032_modelos_de_ia.sql', o: 'os modelos de IA novos',
    sinal: `coalesce((select column_default from information_schema.columns
               where table_schema = 'public' and table_name = 'configuracoes_agente'
                 and column_name = 'modelo'), '') like '%gpt-6-luna%'`,
  },
  {
    arquivo: '0033_limite_fotos.sql', o: 'foto e logo com 2 MB, sem SVG',
    sinal: "coalesce((select file_size_limit from storage.buckets where id = 'avatars'), 0) = 2097152",
  },
  {
    arquivo: '0034_sem_api_externa.sql', o: 'sai a API externa da agenda',
    sinal: "to_regclass('public.api_tokens') is null",
  },
  {
    arquivo: '0035_chaves_de_ia.sql', o: 'chaves de IA pela tela, no Vault',
    sinal: "to_regprocedure('public.chave_ia_gravar(text,text)') is not null",
  },
  {
    arquivo: '0036_gasto_de_tokens.sql', o: 'a página Gastos de IA',
    sinal: "to_regclass('public.agente_uso_ia') is not null",
  },
  {
    arquivo: '0037_follow_up_janela.sql', o: 'follow-up aos 20 minutos, das 9h às 19h',
    sinal: `coalesce((select column_default from information_schema.columns
               where table_schema = 'public' and table_name = 'configuracoes_agente'
                 and column_name = 'followup_1_minutos'), '') = '20'`,
  },
  {
    arquivo: '0038_usuarios_e_permissoes.sql', o: 'administrador e atendente',
    sinal: `exists (select 1 from information_schema.columns
               where table_schema = 'public' and table_name = 'usuarios'
                 and column_name = 'funcao')`,
  },
  {
    arquivo: '0039_registro_de_atividades.sql', o: 'o registro de atividades (Logs)',
    sinal: "to_regclass('public.registro_atividades') is not null",
  },
  {
    arquivo: '0040_respostas_rapidas.sql', o: 'respostas rápidas em Conversas',
    sinal: "to_regclass('public.respostas_rapidas') is not null",
  },
  {
    arquivo: '0041_tags.sql', o: 'as tags da equipe',
    sinal: "to_regclass('public.tags') is not null",
  },
  {
    arquivo: '0042_follow_up_ultima_tentativa_com_prazo.sql', o: 'a última tentativa do follow-up com prazo',
    sinal: "position('followup_2_horas + 48' in pg_get_functiondef('public.followups_pendentes'::regproc)) > 0",
  },
]

/** Um `.env` simples: `CHAVE=valor`, ignorando comentários. `null` = não existe. */
function ler(caminho) {
  if (!existsSync(caminho)) return null
  const fora = {}
  for (const linha of readFileSync(caminho, 'utf8').split(/\r?\n/)) {
    const corte = linha.indexOf('=')
    if (corte < 1 || linha.trimStart().startsWith('#')) continue
    fora[linha.slice(0, corte).trim()] = linha.slice(corte + 1).trim()
  }
  return fora
}

function morrer(mensagem) {
  console.error(`\n  ✖  ${mensagem}\n`)
  process.exit(1)
}

/**
 * Um pedido com prazo. Nunca lança: `status 0` é "não respondeu". O prazo é
 * longo porque uma migração grande (a 0039 tem 800 linhas) leva segundos.
 */
async function pedir(url, init = {}, segundos = 120) {
  try {
    const r = await fetch(url, { ...init, signal: AbortSignal.timeout(segundos * 1000) })
    const texto = await r.text()
    let corpo = null
    try { corpo = JSON.parse(texto) } catch { corpo = texto }
    return { status: r.status, corpo }
  } catch {
    return { status: 0, corpo: null }
  }
}

function management(caminho, token, init = {}) {
  return pedir(`${MANAGEMENT}${caminho}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'User-Agent': AGENTE,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  })
}

/** SQL pela Management API. Devolve as linhas, ou `{ erro }` com a frase do banco. */
async function sql(ref, token, consulta) {
  const r = await management(`/projects/${ref}/database/query`, token, {
    method: 'POST',
    body: JSON.stringify({ query: consulta }),
  })
  if (r.status === 200 || r.status === 201) return { linhas: Array.isArray(r.corpo) ? r.corpo : [] }
  const frase = typeof r.corpo === 'object' && r.corpo?.message ? r.corpo.message : JSON.stringify(r.corpo)
  return { erro: r.status === 0 ? 'o Supabase não respondeu' : `resposta ${r.status}: ${String(frase).slice(0, 600)}` }
}

function credenciais() {
  const cfg = ler(join(RAIZ, '.supabase-token.local'))
  const token = cfg?.SUPABASE_ACCESS_TOKEN
  const ref = cfg?.SUPABASE_PROJECT_REF
  if (!token || !ref) {
    morrer('Falta o .supabase-token.local, ou uma das duas linhas dele\n'
      + '     (SUPABASE_ACCESS_TOKEN e SUPABASE_PROJECT_REF).\n\n'
      + '     O da instalação foi revogado no fim dela: gere outro\n'
      + '     (ATUALIZACAO.md, parte 1) e rode de novo.')
  }
  return { ref, token }
}

// ===========================================================================
// O estado do Supabase
// ===========================================================================

/**
 * Tudo o que a atualização precisa saber, numa leitura só. Não muda nada.
 *
 * `pendentes`: as migrações a aplicar, a partir da primeira sem sinal.
 * `misturado`: alguma DEPOIS dela já tem sinal — o banco não é nem v1 nem v2,
 * e aplicar em ordem por cima disso seria chute.
 */
async function lerEstado(ref, token) {
  const colunas = [
    "to_regclass('public.crm_clinica_dados') is not null as instalado",
    "to_regclass('public.agente_followups') is not null as v1",
    ...MIGRACOES.map((m, i) => `(${m.sinal}) as m${i}`),
  ]
  const banco = await sql(ref, token, `select ${colunas.join(',\n  ')}`)
  if (banco.erro) {
    morrer(`Não consegui ler o banco (${banco.erro}).\n\n`
      + '     Confira o .supabase-token.local com npm run instalar:conferir.')
  }
  const linha = banco.linhas[0] ?? {}
  const feitas = MIGRACOES.map((_, i) => linha[`m${i}`] === true)
  const primeira = feitas.indexOf(false)
  const pendentes = primeira < 0 ? [] : MIGRACOES.slice(primeira)
  const misturado = primeira >= 0 && feitas.slice(primeira).some(Boolean)

  // O follow-up só existe da 0030 em diante; sem ela, nem o `cron` existe.
  // Ligado de verdade são duas coisas: o cron agendado e a chave na
  // configuração. Quem disse "ainda não" na atualização fica só com o cron.
  let followup = null
  if (linha.v1) {
    const r = await sql(ref, token, `select
      exists (select 1 from cron.job where jobname = 'followups') as agendado,
      coalesce((select followup_ativo from public.configuracoes_agente limit 1), false) as chave`)
    const f = r.erro ? null : r.linhas[0]
    followup = f ? { agendado: f.agendado === true, chave: f.chave === true } : null
  }

  const auth = await management(`/projects/${ref}/config/auth`, token)
  const a = auth.status === 200 ? auth.corpo : null
  const regra = a ? {
    cadastroDesligado: a.disable_signup === true,
    senhaForte: (a.password_min_length ?? 0) >= SENHA_MINIMO
      && a.password_required_characters === QUATRO_CLASSES,
  } : null

  const funcoes = await management(`/projects/${ref}/functions`, token)
  const lista = Array.isArray(funcoes.corpo) ? funcoes.corpo : null
  const whatsapp = lista?.find((f) => f.slug === 'whatsapp') ?? null
  const agenda = lista?.find((f) => f.slug === 'agenda') ?? null

  return {
    instalado: linha.instalado === true, v1: linha.v1 === true,
    feitas, pendentes, misturado, followup, regra,
    funcoes: lista ? { whatsapp, agenda } : null,
  }
}

function quando(f) {
  const d = new Date(f?.updated_at ?? NaN)
  return Number.isNaN(d.getTime()) ? '' : ` (publicada em ${d.toLocaleString('pt-BR')})`
}

/** Banco vazio, ou anterior à v1.0.0: não é caso de atualização. */
function recusarSeNaoForV1(estado) {
  if (!estado.instalado) {
    morrer('Este Supabase está vazio: não há sistema instalado para atualizar.\n\n'
      + '     Isto é uma instalação nova — siga o INSTALACAO.md.')
  }
  if (!estado.v1) {
    morrer('Este banco é anterior à v1.0.0: falta a migração 0030 (o follow-up).\n\n'
      + '     Aplique antes, em ordem, as migrações da v1 que faltam (até a 0030),\n'
      + '     e rode este comando de novo.')
  }
  if (estado.misturado) {
    const lista = MIGRACOES.map((m, i) => `${estado.feitas[i] ? '✔' : '✖'} ${m.arquivo}`).join('\n       ')
    morrer('O banco está misturado: falta uma migração da v2, mas outra depois\n'
      + '     dela já foi aplicada. Aplicar em ordem por cima disso seria chute.\n\n'
      + `       ${lista}\n\n`
      + '     Confira, migração por migração, o que existe no banco antes de seguir.')
  }
}

// ===========================================================================
// npm run atualizar:conferir
// ===========================================================================

async function conferir() {
  const { ref, token } = credenciais()
  const estado = await lerEstado(ref, token)

  console.log('\n  Núcleo — o que o seu Supabase já tem da v2\n')
  if (!estado.instalado) {
    console.log('  · Banco vazio: isto é uma instalação nova. Siga o INSTALACAO.md.\n')
    return
  }
  if (!estado.v1) {
    console.log('  ✖ O banco é anterior à v1.0.0 (falta a 0030). Aplique antes as migrações da v1.\n')
    return
  }

  console.log('  O banco')
  MIGRACOES.forEach((m, i) => {
    console.log(`    ${estado.feitas[i] ? '✔' : '✖'} ${m.arquivo.slice(0, 4)}  ${m.o}`)
  })

  console.log('\n  O acesso')
  if (!estado.regra) {
    console.log('    · Não consegui ler a configuração do Auth.')
  } else {
    console.log(`    ${estado.regra.cadastroDesligado ? '✔' : '✖'} cadastro público desligado`)
    console.log(`    ${estado.regra.senhaForte ? '✔' : '✖'} senha nova com ${SENHA_MINIMO} ou mais, e as quatro classes`)
  }

  console.log('\n  As funções')
  if (!estado.funcoes) {
    console.log('    · Não consegui ler a lista de funções.')
  } else {
    const w = estado.funcoes.whatsapp
    console.log(w ? `    ✔ whatsapp existe${quando(w)}` : '    ✖ whatsapp não existe')
    console.log(estado.funcoes.agenda
      ? '    ✖ agenda ainda existe — a v2 aposentou (o atualizar:aplicar tira)'
      : '    ✔ agenda já saiu')
  }

  console.log('\n  O follow-up')
  const followup = estado.followup
  console.log(!followup ? '    · Não consegui ler.'
    : !followup.agendado ? '    · Desligado. Ligar é escolha sua (ATUALIZACAO.md, parte 2): npm run followup:ligar'
    : followup.chave ? '    · Ligado.'
    : '    · Pronto e desligado: o cron está agendado, e o follow-up liga pela tela\n'
      + '      (Administração → Atendente de IA → Follow-up).')

  const faltaAcesso = estado.regra && !(estado.regra.cadastroDesligado && estado.regra.senhaForte)
  const faltaAgenda = !!estado.funcoes?.agenda
  if (estado.misturado) {
    console.log('\n  ✖ O banco está misturado: falta uma migração, mas outra depois dela já existe.\n'
      + '    O atualizar:aplicar recusa este caso. Confira o banco antes de seguir.\n')
  } else if (estado.pendentes.length || faltaAcesso || faltaAgenda) {
    const n = estado.pendentes.length
    const itens = [
      ...(n ? [`${n} ${n === 1 ? 'migração' : 'migrações'}`] : []),
      ...(faltaAcesso ? ['a regra de acesso'] : []),
      ...(faltaAgenda ? ['tirar a função agenda'] : []),
    ]
    const frase = itens.length > 1 ? `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}` : itens[0]
    console.log(`\n  Falta: ${frase}.`)
    console.log('  Próximo passo: npm run atualizar:aplicar — e, logo depois, npm run agente:deploy.\n')
  } else {
    console.log('\n  ✔ O Supabase está na v2. Se a função whatsapp não foi publicada depois da')
    console.log('    atualização (veja a data acima), rode npm run agente:deploy.\n')
  }
}

// ===========================================================================
// npm run atualizar:aplicar
// ===========================================================================

async function aplicar(args) {
  const simular = args.includes('--simular')
  const { ref, token } = credenciais()

  // Os arquivos têm que estar aqui: sem eles, o código ainda é o da v1.
  for (const m of MIGRACOES) {
    if (!existsSync(join(RAIZ, 'supabase', 'migrations', m.arquivo))) {
      morrer(`Falta o arquivo supabase/migrations/${m.arquivo}.\n\n`
        + '     O código ainda não é o da v2: puxe a v2 antes (ATUALIZACAO.md, parte 2).')
    }
  }

  const estado = await lerEstado(ref, token)
  recusarSeNaoForV1(estado)

  console.log(simular ? '\n  Simulação — nada vai ser alterado.\n' : '')

  // 1. As migrações que faltam, em ordem.
  if (!estado.pendentes.length) {
    console.log('  ✔ Nenhuma migração faltando.')
  }
  for (const m of estado.pendentes) {
    if (simular) { console.log(`  · Aplicaria ${m.arquivo} — ${m.o}`); continue }

    const texto = readFileSync(join(RAIZ, 'supabase', 'migrations', m.arquivo), 'utf8')
    const temTransacao = /^\s*begin\s*;/im.test(texto)
    const r = await sql(ref, token, temTransacao ? texto : `begin;\n${texto}\ncommit;`)
    if (r.erro) {
      morrer(`A ${m.arquivo} falhou, e nada dela ficou no banco.\n\n`
        + `     ${r.erro}\n\n`
        + '     As anteriores continuam aplicadas. Corrija a causa e rode o\n'
        + '     npm run atualizar:aplicar de novo: ele recomeça desta.')
    }
    const conferida = await sql(ref, token, `select (${m.sinal}) as ok`)
    if (conferida.linhas?.[0]?.ok !== true) {
      morrer(`A ${m.arquivo} rodou sem erro, mas o sinal dela não apareceu no banco.\n\n`
        + '     Pare aqui e confira o banco antes de seguir.')
    }
    console.log(`  ✔ ${m.arquivo} — ${m.o}`)
  }

  // 2. A regra de senha e o cadastro público desligado — a v1 nasceu sem as
  //    duas. Só pede se falta: o mesmo valor de novo não muda nada.
  if (!estado.regra) {
    console.log('  · Não consegui ler o Auth. Ajuste pelo painel (ATUALIZACAO.md, "Deu errado?").')
  } else if (estado.regra.cadastroDesligado && estado.regra.senhaForte) {
    console.log('  ✔ Regra de senha e cadastro público: já estavam certos.')
  } else if (simular) {
    const faria = [
      !estado.regra.senhaForte && `ligaria a regra de senha (${SENHA_MINIMO} ou mais, quatro classes)`,
      !estado.regra.cadastroDesligado && 'desligaria o cadastro público',
    ].filter(Boolean).join(' e ')
    console.log(`  · ${faria[0].toUpperCase()}${faria.slice(1)}.`)
  } else {
    const r = await management(`/projects/${ref}/config/auth`, token, {
      method: 'PATCH',
      body: JSON.stringify(REGRA_DE_SENHA),
    })
    if (r.status !== 200) {
      morrer(`O Supabase não aceitou a regra de senha (resposta ${r.status}).\n\n`
        + '     As migrações já ficaram. Ajuste pelo painel (ATUALIZACAO.md, "Deu errado?").')
    }
    console.log(`  ✔ Regra de senha ligada (${SENHA_MINIMO} ou mais, quatro classes) e cadastro público desligado.`)
    // Senhas vazadas: costuma ser do plano pago, e a recusa não derruba nada.
    const vazadas = await management(`/projects/${ref}/config/auth`, token, {
      method: 'PATCH',
      body: JSON.stringify({ password_hibp_enabled: true }),
    })
    if (vazadas.status === 200) console.log('  ✔ Senhas que já vazaram na internet também são recusadas.')
  }

  // 3. A função `agenda`: a 0034 tirou a tabela de tokens que ela usava, e a
  //    v2 não a publica mais. Migração não apaga função.
  if (!estado.funcoes) {
    console.log('  · Não consegui ler a lista de funções. Confira no painel se a "agenda" ainda existe.')
  } else if (!estado.funcoes.agenda) {
    console.log('  ✔ Função agenda: já não existia.')
  } else if (simular) {
    console.log('  · Tiraria a função agenda (a API externa da agenda, que a v2 aposentou).')
  } else {
    const r = await management(`/projects/${ref}/functions/agenda`, token, { method: 'DELETE' })
    console.log(r.status === 200
      ? '  ✔ Função agenda removida.'
      : `  ! Não consegui remover a função agenda (resposta ${r.status}). Apague pelo painel: Edge Functions → agenda → Delete.`)
  }

  if (simular) {
    console.log('\n  Para fazer de verdade: npm run atualizar:aplicar\n')
    return
  }
  // A 0032 troca o modelo por um que só a função nova sabe chamar: aí o deploy
  // não pode esperar. Sem ela (de uma v2 para outra), é só um lembrete.
  if (estado.pendentes.some((m) => m.arquivo.startsWith('0032'))) {
    console.log('\n  Agora, sem demora: npm run agente:deploy')
    console.log('  Até a função nova subir, a Letícia não responde — os modelos novos')
    console.log('  só funcionam com ela.\n')
  } else {
    console.log('\n  Se a versão nova mexeu na Letícia (o CHANGELOG diz), publique: npm run agente:deploy\n')
  }
}

// ===========================================================================

const [acao, ...resto] = process.argv.slice(2)

if (acao === 'conferir') await conferir()
else if (acao === 'aplicar') await aplicar(resto)
else morrer(`Ação desconhecida: "${acao ?? ''}". Use: conferir, aplicar`)
