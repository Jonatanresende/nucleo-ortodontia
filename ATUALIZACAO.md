# Atualização — da v1 para a v2

Para quem **já instalou a v1** e está usando. Você não reinstala nada: os seus
clientes, as conversas, a agenda, o número de WhatsApp, as chaves de IA e o
jeito como a Letícia atende continuam onde estão. O que muda é o sistema em
volta deles. A lista do que tem de novo está no [`CHANGELOG.md`](CHANGELOG.md).

> ### 👉 Como começar
>
> **A sua cópia do sistema ainda é a v1, e não tem este arquivo:** leia por
> aqui, no site do GitHub. Faça a parte 1 (os dois tokens) e depois abra na sua
> IDE com IA (Claude Code, Codex, Cursor) **o projeto que você já usa** — não
> um clone novo: é nele que estão o seu `.env` e as suas adaptações. Cole a
> frase da parte 2. A primeira coisa que a IA faz é puxar a v2 — e, com ela,
> este guia e as regras que ela segue para conduzir o resto.

> ⚠️ **Instalando pela primeira vez?** Este guia não é para você: siga o
> [`INSTALACAO.md`](INSTALACAO.md).

---

## Antes de tudo: o que muda para quem já usa

Leia estes seis pontos antes de começar. Dois deles mudam o dia a dia.

1. 🔌 **A API externa da agenda sai.** Se você ligou um n8n, ou outro sistema
   de fora, na agenda pela página **Token e API**, **essa ligação para de
   funcionar** na v2. A página e a função `agenda` saem junto. A Letícia não
   depende delas: ela fala com a agenda por dentro.
2. 👥 **Todo mundo que já entra no sistema vira administrador.** A v2 tem duas
   funções, Administrador e Atendente, e ninguém perde acesso na atualização.
   Se a sua equipe também entra, rebaixe quem não deve mexer em tudo (parte 3).
3. 🤖 **O modelo da Letícia muda sozinho.** Os modelos antigos da OpenAI vão
   ser descontinuados, e a v2 passa cada um para o equivalente novo:

   | Estava em | Passa para |
   |---|---|
   | GPT-4.1 mini, GPT-5.4 mini | GPT-6 Luna |
   | GPT-4.1, GPT-5, GPT-5.1 | GPT-6.1 Terra |
   | GPT-5.5 | GPT-6.1 Sol |
   | Claude Sonnet 5, Claude Opus 5 | continuam |

4. 🔐 **Ninguém mais cria conta sozinho, e senha nova tem 16 caracteres.** O
   cadastro público do Supabase é desligado: só o administrador cria usuário,
   pela tela. A senha de hoje **continua entrando**; a regra de 16 vale quando
   alguém criar ou trocar a senha.
5. ⏱️ **O follow-up: você decide.** A v2 já vem com ele (a Letícia volta a falar
   com quem parou de responder, aos 20 minutos e às 24 horas). A IA pergunta
   antes de ligar (parte 2).
6. ⏸️ **Alguns minutos sem resposta.** Entre a atualização do banco e a da
   Letícia, ela não responde ninguém. São poucos minutos, mas faça num horário
   de pouco movimento.

---

## Como este guia é organizado

| | Parte | O que acontece | Tempo |
|:-:|---|---|---|
| 👤 | **1. Os dois tokens** | Você gera de novo os dois tokens da instalação, que foram revogados no fim dela | ~10 min |
| 🤖 | **2. A IDE atualiza** | O código, o banco, a Letícia e o sistema rodando | ~15 min |
| 👤 | **3. Conferir pela tela** | Entrar, ver o seu número, a Letícia respondendo e a equipe | ~10 min |
| 👤 | **4. O site no ar** | Só se ele está na Vercel: publicar a versão nova | ~5 min |
| 👤 | **5. Encerrar** | Revogar os dois tokens de novo | ~5 min |

> 🔒 **Como na instalação, a única chave que vai para a IA é o token do
> GitHub**: ela só o usa para baixar o código, e ele morre na parte 5. O do
> Supabase vai para arquivo, e a IA confere sem ver o valor.

---

## Parte 1 — 👤 Os dois tokens

Na instalação você revogou dois tokens, e é por isso que o seu sistema está
seguro. Para atualizar, a IA precisa dos dois de novo, por algumas horas:

1. **O do GitHub**, para puxar o código novo. O repositório continua privado.
   Gere um **token clássico** (só o escopo `repo`, validade de 7 dias), como
   na [parte 0 do INSTALACAO.md](INSTALACAO.md#o-repositório-é-privado), e
   entregue à IA.
2. **O do Supabase**, para atualizar o banco e a Letícia. Gere como na
   [parte 1.2 do INSTALACAO.md](INSTALACAO.md#12-o-token-da-conta-do-supabase),
   com um nome reconhecível (por exemplo, `atualizacao-v2`). Depois abra o
   projeto na IDE e peça à IA:

   *"Crie o .supabase-token.local a partir do .supabase-token.example,
   preencha o SUPABASE_PROJECT_REF e abra o arquivo para eu colar o token."*

   O `SUPABASE_PROJECT_REF` não é segredo (está no endereço do seu `.env`), e
   por isso ela mesma preenche. O token você cola no arquivo, não no chat.

> **O repositório mudou de endereço.** Ele agora é
> `github.com/metodo-era/nucleo-agente-crm`. O endereço antigo continua
> funcionando (o GitHub redireciona), mas a IA passa para o novo na parte 2.
> Se o seu projeto aponta para um repositório **seu** (é de lá que a Vercel
> publica), ela não mexe nele: o oficial entra ao lado, como `upstream`.

---

## Parte 2 — 🤖 A vez da IDE

Abra o projeto na sua IDE com IA e **cole esta frase**:

```
Quero atualizar este sistema da v1 para a v2. O token do GitHub
está com você e o .supabase-token.local está preenchido.

1. Se eu mudei alguma coisa no código, guarde num commit. Arquivo
   que o git dá como alterado, mas sem nada no git diff, é só fim
   de linha: restaure com git checkout. Marque o ponto de volta com
   git branch v1-antes-da-atualizacao. Puxe a branch main do
   repositório oficial, com o token do GitHub. O endereço dele
   agora é https://github.com/metodo-era/nucleo-agente-crm.git: se
   o origin é o antigo (afonsopereiralopes/agente-crm-generico ou
   afonsopereiralopes/nucleo-agente-crm), troque pelo novo; se o
   origin é um repositório meu, não mexa nele, e o oficial entra
   como upstream.
2. Leia o ATUALIZACAO.md que veio na v2 e, no CLAUDE.md, a seção
   "isto é uma atualização?". Daqui em diante, siga os dois.
3. Rode npm install e npm run build.
4. Rode npm run atualizar:conferir e me mostre o que falta.
5. Rode npm run atualizar:aplicar e, logo em seguida,
   npm run agente:deploy.
6. Rode npm run atualizar:conferir de novo: tem que vir tudo ✔.
7. Me pergunte sobre o follow-up antes de ligar.
8. Deixe o sistema rodando com npm run dev e me passe o link.

No fim, me diga o que deu certo e o que ainda falta eu fazer.
```

### O que ela vai fazer, para você conferir

| Passo | O que é | Como saber que deu certo |
|---|---|---|
| **Guardar as suas mudanças** | Se você (ou a sua IA) mexeu no código — textos da tela, o `prompt.md`, a adaptação ao seu ramo —, ela guarda tudo num commit e cria a marca `v1-antes-da-atualizacao`, o ponto de volta do código | `git status` limpo antes de puxar |
| **Puxar a v2** | Traz o código novo da `main`. Se você mexeu num arquivo que a v2 também mudou, ela junta as duas versões e te mostra o que fez | Nenhum conflito pendente; o `npm run build` termina sem erro |
| **A conferência** | O `atualizar:conferir` olha o seu Supabase e diz, item por item, o que já está na v2 e o que falta. **Só lê** | Na v1, vêm as 12 migrações com ✖ (da 0031 à 0042), a regra de senha com ✖ e a função `agenda` com ✖ |
| **Aplicar** | O `atualizar:aplicar` aplica **só as migrações que faltam**, uma por vez, em ordem; liga a regra de senha de 16 e desliga o cadastro público; e tira a função `agenda` | Uma linha ✔ por item. Se uma migração falhar, nada dela fica no banco, e ele para ali |
| **A Letícia nova** | O `agente:deploy` publica a função `whatsapp` da v2. **Logo depois do aplicar**: os modelos novos só respondem com ela | Termina sem erro. Na conferência, a data da publicação é a de hoje |
| **A conferência, de novo** | Tudo ✔ | "O Supabase está na v2" |
| **O follow-up** | Ela te pergunta (abaixo) | O que você escolheu aparece na aba Follow-up |
| **O sistema na sua máquina** | `npm run dev` | O link, `http://localhost:5173` |

> ⚠️ **"Aplicar todas as migrações", como na instalação, NÃO.** O seu banco
> já tem as 30 da v1, com os seus dados dentro. Reaplicar a partir da 0001
> falha no meio ou mexe em dado. É por isso que existe o `atualizar:aplicar`:
> cada migração da v2 deixa um sinal no banco, e ele só aplica as que ainda
> não deixaram.

> ⚠️ **Criou migrações próprias depois da 0030?** Por exemplo, ao adaptar o
> sistema ao seu ramo, com etapas de funil diferentes ou uma tabela nova.
> Avise a IA **antes** do `atualizar:aplicar`. O número igual não atrapalha:
> a sua `0031` e a `0031` da v2 convivem, porque o script não olha número, olha
> o que existe no banco. O que atrapalha é mexer no mesmo lugar. A IA compara
> as suas com as da v2 e, se alguma mexe no mesmo lugar, para e te mostra
> antes de aplicar.

### 👤 O follow-up: ligar agora ou depois?

Na v1 o follow-up vinha desligado. Na v2 ele vem pronto: quando alguém para de
responder, a Letícia volta a falar **duas vezes**, aos **20 minutos** e às
**24 horas** de silêncio, sempre **das 9h às 19h**. Ela não procura quem já
tem horário marcado, quem já é cliente, quem está com a conversa assumida pela
equipe, nem quem pediu para não receber mais mensagem. E não procura conversa
parada há mais de 3 dias: as antigas da v1 ficam quietas.

**Se a sua Letícia já atende clientes de verdade, ligar agora quer dizer que
eles começam a receber essas mensagens hoje.** Então a IA pergunta:

- **"Pode ligar."** Ela roda `npm run followup:ligar`.
- **"Ainda não."** Ela deixa tudo pronto e desligado: desliga o follow-up no
  banco (`followup_ativo = false` em `configuracoes_agente`) e só então roda o
  `npm run followup:ligar`. Quando você quiser, liga pela tela, sem terminal:
  **Administração → Atendente de IA → Follow-up → Ativar follow-up**.

> Se você já tinha ligado o follow-up na v1, ele continua ligado, e a
> conferência mostra isso. Só os prazos mudam: a primeira mensagem passa de
> 10 para 20 minutos, e o horário passa a terminar às 19h.

---

## Parte 3 — 👤 Conferir pela tela

Abra o link que a IA passou e entre com o seu e-mail e a sua senha **de
sempre**.

1. **Menu do nome → Administração.** A página nova junta, em abas, Atendente de
   IA, WhatsApp, Gastos de IA, Usuários e Logs. Se ela aparece, você é
   administrador.
2. **Administração → WhatsApp.** O seu número está lá, **sozinho**: a v2 traz o
   número da v1 na primeira vez que precisa dele. Você não precisa reapontar o
   webhook: o endereço antigo continua valendo.
3. **A Letícia respondendo.** Mande uma mensagem para o número da empresa de
   outro celular (se a Letícia está em modo teste, use um dos números de
   teste). Ela responde, e a conversa aparece em **Conversas**.
4. **Administração → Atendente de IA → Chaves de IA.** A sua chave da OpenAI
   aparece como "vem da secret", que é a da instalação. **Não precisa fazer
   nada.** Se quiser, cadastre pela tela; e, se quiser outros modelos, a chave
   do OpenRouter é opcional.
5. **Administração → Usuários.** Todo mundo que já entrava está como
   **Administrador**. Quem é da equipe e não deve mexer na IA, no WhatsApp nem
   apagar nada, mude para **Atendente**. É aqui também que você cria os acessos
   novos: a senha aparece **uma vez**, para você passar à pessoa.

> **O que a atendente não faz:** apagar pessoas, conversas ou agendamentos;
> trocar o WhatsApp de alguém ou um nome já preenchido; mexer em Profissionais,
> Serviços e nos dados da empresa; e ver a página Administração. O resto do
> dia a dia é com ela.

---

## Parte 4 — 👤 O site no ar

**Só se o seu sistema está na Vercel.** Usando só na sua máquina, pule.

Não há variável nova: as duas da instalação (`VITE_SUPABASE_URL` e
`VITE_SUPABASE_ANON_KEY`) continuam as mesmas. Falta só a Vercel publicar o
código novo, e o jeito depende de como você colocou o site no ar. A IA olha o
projeto e diz qual é o seu:

- **A Vercel publica de um repositório seu no GitHub:** a IA envia o código
  novo para lá (`git push`), e a Vercel publica sozinha. Um detalhe: no plano
  gratuito, com repositório privado, a Vercel só publica commit **seu**, e os
  da v2 são do autor do Núcleo. Por isso a IA põe por cima um commit vazio no
  seu nome antes de enviar — sem ele, a publicação vem bloqueada.
- **Você publica pelo terminal** (existe uma pasta `.vercel` no projeto): a IA
  roda `npx vercel --prod`.

Depois, abra o endereço do site e entre: a página Administração tem que
aparecer no menu do nome.

---

## Parte 5 — 👤 Encerrar: revogue os dois tokens

Igual ao fim da instalação, e na mesma ordem:

1. **O do Supabase:** primeiro **Revoke** em
   [supabase.com/dashboard/account/tokens](https://supabase.com/dashboard/account/tokens),
   depois apague o `.supabase-token.local`. Apagar primeiro não revoga nada.
2. **O do GitHub:** **github.com → Settings → Developer settings → Tokens →
   Revoke**.

Pronto: você está na v2.

---

## Deu errado?

<details>
<summary><strong>O <code>atualizar:aplicar</code> parou numa migração</strong></summary>

Cada migração vai inteira ou não vai: a que falhou não deixou nada no banco,
e as anteriores continuam aplicadas. Leia a frase do erro com a IA, corrija a
causa e rode `npm run atualizar:aplicar` de novo: ele recomeça da que falhou.

Não existe "desfazer" para o banco. O caminho é sempre para frente.
</details>

<details>
<summary><strong>"O banco está misturado"</strong></summary>

Falta uma migração da v2, mas outra depois dela já foi aplicada: alguém aplicou
fora de ordem, ou à mão. O `atualizar:aplicar` recusa este caso de propósito.
A IA confere, migração por migração, o que existe no banco (os sinais estão no
começo de `scripts/atualizar.mjs`) antes de seguir.
</details>

<details>
<summary><strong>A Letícia parou de responder</strong></summary>

Quase sempre é a função nova que não subiu. Rode `npm run atualizar:conferir`
e olhe a data da publicação da `whatsapp`: se não é a de hoje, rode
`npm run agente:deploy`. Os modelos novos só respondem pela função nova.

Se a data está certa, confira em **Administração → Atendente de IA → Chaves de
IA** se a OpenAI (ou o fornecedor do modelo escolhido) está com chave.
</details>

<details>
<summary><strong>A página WhatsApp está vazia</strong></summary>

A v2 traz o número da v1 a partir das credenciais que a instalação guardou no
Supabase. Se elas não estão lá, não tem o que trazer: clique em **Adicionar
número**, preencha os dados da sua ponte e depois em **Apontar para cá**.
</details>

<details>
<summary><strong>A regra de senha ou o cadastro público não mudou</strong></summary>

Dá para fazer pelo painel do Supabase, em **Authentication → Sign In /
Providers**: desligue **Allow new users to sign up** e, em **Password**, ponha
**Minimum password length** `16` e **Password Requirements** "Lowercase,
uppercase letters, digits and symbols". Os detalhes estão no
[INSTALACAO.md](INSTALACAO.md), parte 3, no quadro "Se o `instalar:usuario`
falhar".
</details>

<details>
<summary><strong>A função <code>agenda</code> não saiu</strong></summary>

Apague pelo painel: **Edge Functions → agenda → Delete**. Ela não serve mais
para nada: a tabela de tokens que ela usava saiu na migração 0034.
</details>

<details>
<summary><strong>Deu conflito ao puxar o código</strong></summary>

Acontece quando você mudou um arquivo que a v2 também mudou. A IA junta as
duas versões, mantendo a sua adaptação (os seus textos, o seu `prompt.md`) e
trazendo o que a v2 mudou, e te mostra o resultado. Na dúvida, ela pergunta.

Para desistir antes de terminar: `git merge --abort`. O código volta a ser o
de antes de puxar.
</details>

<details>
<summary><strong>O site na Vercel continua o antigo</strong></summary>

Primeiro, recarregue com **Ctrl + Shift + R**: o navegador pode estar
mostrando a versão guardada.

Se continuar, abra o projeto no painel da Vercel, na aba **Deployments**:

- **"Deployment Blocked"** ("the commit author did not have contributing
  access"): o último commit enviado não é seu. Peça à IA um commit vazio no
  seu nome, com o e-mail da sua conta do GitHub, e o `git push` de novo.
- **Tem uma publicação de agora, com erro:** abra, copie o fim do log
  (**Build Logs**) e mostre à IA.
- **Não tem nenhuma publicação de agora:** a Vercel não está ouvindo o
  repositório para onde a IA enviou o código. Em **Settings → Git**, confira
  qual repositório está ligado e qual é a branch de produção (tem que ser a
  `main`). Se o site foi publicado pelo terminal, peça à IA o
  `npx vercel --prod`.
</details>
