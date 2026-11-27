-- =============================================================================
-- 0042 — FOLLOW-UP: A ÚLTIMA TENTATIVA TEM PRAZO
--
-- Decisão de produto (Afonso, 27/10/2026):
--
--   · A etapa 2 só sai nos DOIS DIAS seguintes ao prazo dela. Com o padrão de
--     24 horas, ela vale para quem está calado há entre 24 e 72 horas.
--
-- ── POR QUE ──────────────────────────────────────────────────────────────────
--
-- Até aqui, a etapa 2 não tinha teto: qualquer conversa parada há mais de 24
-- horas, com a última palavra da atendente, entrava na fila — fosse de dois
-- dias ou de seis meses. Numa instalação nova não há acúmulo. Mas a v1 vinha
-- com o follow-up desligado, e quem atualiza para a v2 e liga o follow-up tem
-- meses de conversas assim: todas receberiam a "última tentativa" no mesmo
-- dia, de gente que nem lembra mais da conversa. No ensaio da atualização, a
-- fila tinha gente calada havia 33 a 39 dias.
--
-- Dois dias de folga cobrem o que a janela atrasa (a etapa 2 que vence de
-- noite sai na abertura seguinte, até umas 14 horas depois) e qualquer pausa
-- do cron. Passou disso, a conversa esfriou: retomar é trabalho da equipe, não
-- de mensagem automática.
--
-- Documentação: DATABASE.md seção 4.20
-- =============================================================================


-- =============================================================================
-- 1. QUEM ESTÁ DEVENDO FOLLOW-UP
--
-- A versão da 0037 inteira; muda só o bloco da etapa 2, que ganha o teto.
-- `create or replace` mantém as permissões (revogada de anon e authenticated,
-- liberada para a service_role, como deixou a 0030).
-- =============================================================================

create or replace function public.followups_pendentes()
returns table (
  lead_id        uuid,
  whatsapp       text,
  nome           text,
  etapa          smallint,
  minutos_calado integer
)
language sql
stable
set search_path to 'public'
as $$
  with cfg as (
    select * from public.configuracoes_agente limit 1
  ),
  clinica as (
    select coalesce(nullif(fuso_horario, ''), 'America/Sao_Paulo') as tz
    from public.configuracoes_clinica limit 1
  ),
  conversa as (
    select
      m.lead_id,
      max(m.criada_em) filter (where m.autor = 'paciente')      as ultima_do_lead,
      (array_agg(m.autor order by m.criada_em desc))[1]         as ultimo_autor,
      (array_agg(m.numero_id order by m.criada_em desc)
         filter (where m.autor = 'paciente'
                   and m.numero_id is not null))[1]             as numero_id
    from public.mensagens_whatsapp m
    group by m.lead_id
  ),
  -- O último agendamento de cada pessoa, para saber se ela cancelou.
  ultimo_agendamento as (
    select distinct on (c.lead_id) c.lead_id, c.status
    from public.consultas c
    order by c.lead_id, c.data_consulta desc
  ),
  candidatos as (
    select
      l.id                                                             as lead_id,
      l.whatsapp_lead                                                  as whatsapp,
      l.nome_lead                                                      as nome,
      c.ultima_do_lead,
      (extract(epoch from (now() - c.ultima_do_lead)) / 60)::integer   as minutos_calado,
      coalesce(ua.status, '')                                          as ultimo_status
    from public.crm_clinica_dados l
    join conversa c on c.lead_id = l.id
    left join ultimo_agendamento ua on ua.lead_id = l.id
    cross join cfg
    where cfg.ativo
      and cfg.followup_ativo
      and l.whatsapp_lead is not null
      and not l.agente_pausado
      and l.assumido_por is null
      -- Pediu para não ser mais procurada. Ver a 0030, seção 3.5.
      and not l.nao_perturbe
      -- CLIENTE NÃO RECEBE FOLLOW-UP. Ver a 0030.
      and l.status not in ('consulta_realizada', 'paciente_recorrente')
      and c.ultima_do_lead is not null
      -- A última palavra tem que ser dela.
      and c.ultimo_autor <> 'paciente'
      -- Quem já tem hora marcada não recebe. Lembrete de consulta é outra coisa.
      and not exists (
        select 1 from public.consultas ag
        where ag.lead_id = l.id
          and ag.status = 'agendada'
          and ag.data_consulta > now()
      )
      -- A mesma trava do webhook: agente ligado, e o modo teste respeitado.
      and public.agente_deve_responder(l.whatsapp_lead)
      -- 0031: o número da conversa precisa estar com a atendente ligada.
      and coalesce(
        (select n.atendente_ativa from public.whatsapp_numeros n where n.id = c.numero_id),
        (select n.atendente_ativa from public.whatsapp_numeros n order by n.criado_em limit 1),
        true
      )
  )
  -- Etapa 1: entre o prazo curto e o longo, e só se VENCEU dentro da janela.
  select c.lead_id, c.whatsapp, c.nome, 1::smallint, c.minutos_calado
  from candidatos c cross join cfg cross join clinica
  cross join lateral (
    select (c.ultima_do_lead + make_interval(mins => cfg.followup_1_minutos))
             at time zone clinica.tz as vence,
           now() at time zone clinica.tz as agora
  ) t
  where c.ultima_do_lead <= now() - make_interval(mins  => cfg.followup_1_minutos)
    and c.ultima_do_lead >  now() - make_interval(hours => cfg.followup_2_horas)
    -- 0037: venceu fora da janela, ou num dia que já passou? Pulada.
    and t.vence::time between cfg.followup_inicio and cfg.followup_fim
    and t.vence::date = t.agora::date
    and t.agora::time between cfg.followup_inicio and cfg.followup_fim
    -- Quem acabou de cancelar não recebe o toque curto. Ver a 0030.
    and c.ultimo_status <> 'cancelada'
    and not exists (
      select 1 from public.agente_followups f
      where f.lead_id = c.lead_id and f.etapa = 1 and f.enviado_em > c.ultima_do_lead
    )

  union all

  -- Etapa 2: a última tentativa, só dentro da janela — e só nos dois dias
  -- seguintes ao prazo dela.
  select c.lead_id, c.whatsapp, c.nome, 2::smallint, c.minutos_calado
  from candidatos c cross join cfg cross join clinica
  where c.ultima_do_lead <= now() - make_interval(hours => cfg.followup_2_horas)
    -- 0042: sem este teto, conversa parada havia meses também recebia.
    and c.ultima_do_lead >  now() - make_interval(hours => cfg.followup_2_horas + 48)
    and not exists (
      select 1 from public.agente_followups f
      where f.lead_id = c.lead_id and f.etapa = 2 and f.enviado_em > c.ultima_do_lead
    )
    and ((now() at time zone clinica.tz)::time
         between cfg.followup_inicio and cfg.followup_fim)
$$;


-- =============================================================================
-- CONFERÊNCIA
-- =============================================================================
--
--   -- O teto está na função (esperado: true)
--   select position('followup_2_horas + 48' in
--          pg_get_functiondef('public.followups_pendentes'::regproc)) > 0;
--
--   -- A função continua fechada para a chave pública (esperado: false, false)
--   select has_function_privilege('anon', 'public.followups_pendentes()', 'execute'),
--          has_function_privilege('authenticated', 'public.followups_pendentes()', 'execute');
--
--   -- A fila de agora
--   select * from public.followups_pendentes();
