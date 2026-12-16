-- Edição do prompt pela tela, com validação no banco e versões recuperáveis.

create table public.historico_prompt_agente (
  id uuid primary key default gen_random_uuid(),
  prompt text,
  autor_id uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now()
);

alter table public.historico_prompt_agente enable row level security;
create policy "historico_prompt_agente_admin_le"
  on public.historico_prompt_agente for select to authenticated
  using ((select public.eh_admin()));
revoke all on public.historico_prompt_agente from anon, authenticated, service_role;
grant select on public.historico_prompt_agente to authenticated;
grant select on public.historico_prompt_agente to service_role;

comment on table public.historico_prompt_agente is
  'Versões do prompt personalizado, incluindo restaurações ao prompt oficial (prompt nulo).';

create or replace function public.proteger_prompt_agente()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.prompt is distinct from old.prompt
     and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'prompt_deve_ser_salvo_pela_rota_validada'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger configuracoes_agente_prompt_protegido
  before update of prompt on public.configuracoes_agente
  for each row execute function public.proteger_prompt_agente();

create or replace function public.salvar_prompt_agente(p_prompt text, p_autor uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  atual text;
  secoes text[] := array[
    'IDENTIDADE', 'SUA FUNÇÃO', 'TOM DE VOZ', 'A EMPRESA',
    'FLUXO DE ATENDIMENTO', 'REGRAS DE ATENDIMENTO', 'FERRAMENTAS',
    'DATA E HORA ATUAL', 'QUEM ESTÁ FALANDO COM VOCÊ'
  ];
  ferramentas text[] := array[
    'ver_horarios_livres', 'marcar_agendamento', 'detalhes_do_servico',
    'historico_do_cliente', 'ver_meus_agendamentos', 'remarcar_agendamento',
    'cancelar_agendamento', 'atualizar_ficha', 'nao_perturbe'
  ];
  i integer;
  posicao integer;
  anterior integer := 0;
begin
  if p_autor is null or not exists (
    select 1 from public.usuarios
    where id = p_autor and funcao = 'administrador' and ativo
  ) then
    raise exception 'so_administrador' using errcode = '42501';
  end if;

  if p_prompt is not null then
    if length(p_prompt) < 500 or length(p_prompt) > 30000 then
      raise exception 'prompt_tamanho_invalido' using errcode = '22023';
    end if;
    for i in 1..array_length(secoes, 1) loop
      posicao := strpos(p_prompt, '# ' || secoes[i]);
      if posicao = 0 or posicao <= anterior then
        raise exception 'prompt_secoes_invalidas' using errcode = '22023';
      end if;
      anterior := posicao;
    end loop;
    if (strpos(p_prompt, '# DATA E HORA ATUAL') > strpos(p_prompt, '# QUEM ESTÁ FALANDO COM VOCÊ')) then
      raise exception 'prompt_ordem_final_invalida' using errcode = '22023';
    end if;
    if strpos(p_prompt, '# DATA E HORA ATUAL') < strpos(p_prompt, '# FERRAMENTAS')
       or strpos(p_prompt, '# QUEM ESTÁ FALANDO COM VOCÊ') < strpos(p_prompt, '# DATA E HORA ATUAL') then
      raise exception 'prompt_ordem_final_invalida' using errcode = '22023';
    end if;
    if strpos(p_prompt, '{{NOME_AGENTE}}') = 0
       or strpos(p_prompt, '{{INFORMACOES_EMPRESA}}') = 0
       or strpos(p_prompt, '{{SERVICOS}}') = 0
       or strpos(p_prompt, '{{PROFISSIONAIS}}') = 0
       or strpos(p_prompt, '{{DATA_HOJE}}') = 0
       or strpos(p_prompt, '{{FICHA_DO_CONTATO}}') = 0 then
      raise exception 'prompt_marcadores_ausentes' using errcode = '22023';
    end if;
    foreach atual in array ferramentas loop
      if strpos(p_prompt, '## `' || atual || '`') = 0 then
        raise exception 'prompt_ferramentas_incompletas' using errcode = '22023';
      end if;
    end loop;
    if strpos(p_prompt, 'JÁ TEM AGENDAMENTO MARCADO') = 0
       or strpos(p_prompt, 'já é cliente') = 0
       or strpos(p_prompt, 'Do que já falaram') = 0
       or strpos(p_prompt, 'não consegui abrir esta foto') = 0 then
      raise exception 'prompt_regras_obrigatorias_ausentes' using errcode = '22023';
    end if;
  end if;

  select prompt into atual from public.configuracoes_agente limit 1 for update;
  if atual is not distinct from p_prompt then return; end if;
  insert into public.historico_prompt_agente(prompt, autor_id) values (p_prompt, p_autor);
  delete from public.historico_prompt_agente
   where id not in (
     select id from public.historico_prompt_agente
      order by criado_em desc, id desc limit 20
   );
  update public.configuracoes_agente set prompt = p_prompt;
end;
$$;

revoke all on function public.salvar_prompt_agente(text, uuid) from public, anon, authenticated;
grant execute on function public.salvar_prompt_agente(text, uuid) to service_role;
