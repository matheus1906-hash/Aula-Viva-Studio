-- =====================================================================
-- AulaViva Studio · banco de dados das contas institucionais (Supabase)
-- Rode este arquivo inteiro em: Supabase → SQL Editor → New query → Run.
-- Pode rodar de novo sem problema (é idempotente).
--
-- Regras de segurança (aplicadas pelo próprio banco, não só pela tela):
--   * cada professor só vê e altera os PRÓPRIOS dados (Row Level Security);
--   * nenhum dado é liberado só com a senha: a sessão precisa ter sido confirmada
--     com o código enviado ao e-mail (tabela sessoes_verificadas, escrita só pelo servidor);
--   * quem ativou a verificação em 2 etapas precisa da sessão em nível aal2;
--   * CPF validado (dígitos verificadores) e único; e-mail e celular validados.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- validações
create or replace function public.cpf_valido(cpf text) returns boolean
language plpgsql immutable as $$
declare d text := regexp_replace(coalesce(cpf, ''), '\D', '', 'g'); s int; r int; i int;
begin
  if length(d) <> 11 or d ~ '^(\d)\1{10}$' then return false; end if;
  s := 0; for i in 1..9 loop s := s + substr(d, i, 1)::int * (11 - i); end loop;
  r := (s * 10) % 11; if r = 10 then r := 0; end if;
  if r <> substr(d, 10, 1)::int then return false; end if;
  s := 0; for i in 1..10 loop s := s + substr(d, i, 1)::int * (12 - i); end loop;
  r := (s * 10) % 11; if r = 10 then r := 0; end if;
  return r = substr(d, 11, 1)::int;
end $$;

-- ---------------------------------------------------------------- tabelas
create table if not exists public.perfis (
  id               uuid primary key references auth.users (id) on delete cascade,
  nome             text not null check (char_length(nome) between 3 and 120),
  email            text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefone         text not null check (regexp_replace(telefone, '\D', '', 'g') ~ '^\d{10,11}$'),
  cpf              text not null unique check (public.cpf_valido(cpf) and cpf ~ '^\d{11}$'),
  uf               char(2) not null check (uf ~ '^[A-Z]{2}$'),
  municipio        text not null check (char_length(municipio) between 2 and 80),
  municipio_ibge   integer not null,
  escola_inep      integer not null,
  escola_nome      text not null check (char_length(escola_nome) between 2 and 200),
  aceite_termos_em timestamptz not null default now(),
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now()
);

-- teste gratuito de 14 dias e assinatura: definidos só pelo servidor/banco, nunca pelo navegador
alter table public.perfis add column if not exists plano text not null default 'teste' check (plano in ('teste', 'mensal', 'anual'));
alter table public.perfis add column if not exists teste_ate timestamptz not null default now() + interval '14 days';
alter table public.perfis add column if not exists assinatura_ate timestamptz;
-- "vitalicio": acesso sem data para acabar (liberado pelo dono do projeto em acessos_liberados)
alter table public.perfis drop constraint if exists perfis_plano_check;
alter table public.perfis add constraint perfis_plano_check check (plano in ('teste', 'mensal', 'anual', 'vitalicio'));

-- e-mails com acesso vitalício liberado pelo dono do projeto (só pelo SQL Editor; o site não lê nem grava)
create table if not exists public.acessos_liberados (
  email      text primary key check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  plano      text not null default 'vitalicio' check (plano in ('vitalicio')),
  criado_em  timestamptz not null default now()
);
-- celular também não pode se repetir (uma conta por pessoa, um teste gratuito por pessoa)
create unique index if not exists perfis_telefone_unico on public.perfis (telefone);

create table if not exists public.sessoes_verificadas (
  session_id  uuid primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  criado_em   timestamptz not null default now(),
  expira_em   timestamptz not null default now() + interval '30 days',
  ip          text,
  agente      text
);
create index if not exists sessoes_verificadas_user on public.sessoes_verificadas (user_id);

create table if not exists public.eventos_seguranca (
  id         bigint generated always as identity primary key,
  user_id    uuid references auth.users (id) on delete cascade,
  tipo       text not null,
  detalhe    text,
  ip         text,
  criado_em  timestamptz not null default now()
);
create index if not exists eventos_seguranca_user on public.eventos_seguranca (user_id, criado_em desc);

-- ---------------------------------------------------------------- sessão confirmada
-- verdadeiro só quando a sessão atual foi confirmada pelo código do e-mail e,
-- se o professor ativou a verificação em 2 etapas, quando ela também foi feita (aal2)
create or replace function public.sessao_verificada() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1 from public.sessoes_verificadas v
    where v.session_id = nullif(auth.jwt() ->> 'session_id', '')::uuid
      and v.user_id = auth.uid()
      and v.expira_em > now()
  )
  and (
    coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
  );
$$;

revoke all on function public.sessao_verificada() from public;
grant execute on function public.sessao_verificada() to authenticated;

-- acesso ativo: dentro do teste gratuito ou com assinatura válida
create or replace function public.acesso_ativo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfis p where p.id = auth.uid() and now() < greatest(p.teste_ate, coalesce(p.assinatura_ate, '-infinity'::timestamptz)));
$$;
revoke all on function public.acesso_ativo() from public;
grant execute on function public.acesso_ativo() to authenticated;

-- celular já usado?
drop function if exists public.telefone_disponivel(text);
create function public.telefone_disponivel(p_telefone text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.perfis p where p.telefone = regexp_replace(p_telefone, '\D', '', 'g'));
$$;
revoke all on function public.telefone_disponivel(text) from public;
grant execute on function public.telefone_disponivel(text) to anon, authenticated;

-- CPF já usado? (para avisar no cadastro; não revela de quem é)
-- o parâmetro se chama p_cpf para não se confundir com a coluna perfis.cpf
drop function if exists public.cpf_disponivel(text);
create function public.cpf_disponivel(p_cpf text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.cpf_valido(p_cpf) and not exists (select 1 from public.perfis p where p.cpf = regexp_replace(p_cpf, '\D', '', 'g'));
$$;
revoke all on function public.cpf_disponivel(text) from public;
grant execute on function public.cpf_disponivel(text) to anon, authenticated;

-- mantém o e-mail do perfil igual ao da conta e a data de atualização
create or replace function public.perfis_antes_salvar() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  new.email := (select email from auth.users where id = new.id);
  new.cpf := regexp_replace(new.cpf, '\D', '', 'g');
  new.telefone := regexp_replace(new.telefone, '\D', '', 'g');
  new.atualizado_em := now();
  if tg_op = 'INSERT' then
    -- todo cadastro começa com 14 dias grátis, contados pelo relógio do servidor
    new.plano := 'teste'; new.teste_ate := now() + interval '14 days'; new.assinatura_ate := null; new.criado_em := now(); new.aceite_termos_em := now();
    -- e-mail com acesso vitalício liberado pelo dono do projeto
    if exists (select 1 from public.acessos_liberados a where a.email = lower(new.email)) then
      new.plano := 'vitalicio'; new.assinatura_ate := '2999-12-31 23:59:59+00';
    end if;
  else
    -- CPF, datas e plano não mudam pelo navegador (a assinatura é gravada só pelo servidor com a chave secreta)
    new.cpf := old.cpf; new.criado_em := old.criado_em; new.aceite_termos_em := old.aceite_termos_em;
    -- só pedidos do site (professor logado ou visitante) são travados; o servidor (service_role) e o
    -- painel do Supabase (SQL Editor / Table Editor, acesso direto do dono) podem liberar planos
    if coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') is distinct from 'service_role'
       and (coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') in ('authenticated', 'anon')
            or nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub' is not null
            or coalesce(current_setting('role', true), '') in ('authenticated', 'anon')) then
      new.plano := old.plano; new.teste_ate := old.teste_ate; new.assinatura_ate := old.assinatura_ate;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists perfis_antes_salvar on public.perfis;
create trigger perfis_antes_salvar before insert or update on public.perfis
  for each row execute function public.perfis_antes_salvar();

-- liberar um e-mail que já tem conta aplica o acesso vitalício na hora
create or replace function public.acessos_liberados_aplicar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.perfis set plano = 'vitalicio', assinatura_ate = '2999-12-31 23:59:59+00' where lower(email) = new.email;
  return new;
end $$;
revoke all on function public.acessos_liberados_aplicar() from public;
drop trigger if exists acessos_liberados_aplicar on public.acessos_liberados;
create trigger acessos_liberados_aplicar after insert on public.acessos_liberados
  for each row execute function public.acessos_liberados_aplicar();

-- ---------------------------------------------------------------- Row Level Security
-- RLS SEMPRE LIGADO e FORÇADO: vale também para o dono das tabelas (só a chave service_role do
-- servidor, que tem BYPASSRLS no Supabase, passa por cima, e só nas rotas do servidor).
alter table public.perfis enable row level security;
alter table public.sessoes_verificadas enable row level security;
alter table public.eventos_seguranca enable row level security;
alter table public.perfis force row level security;
alter table public.sessoes_verificadas force row level security;
alter table public.eventos_seguranca force row level security;
alter table public.acessos_liberados enable row level security;
alter table public.acessos_liberados force row level security;

-- as funções internas (security definer) rodam como o dono das tabelas: com o RLS forçado, elas precisam
-- de uma política própria, só de leitura, restrita a esse papel (os professores nunca ganham esse papel)
do $$
declare dono text := (select tableowner from pg_tables where schemaname = 'public' and tablename = 'perfis');
begin
  execute 'drop policy if exists perfis_funcoes_internas on public.perfis';
  execute format('create policy perfis_funcoes_internas on public.perfis for select to %I using (true)', dono);
  -- o dono do projeto (painel do Supabase) pode liberar planos e corrigir cadastros; o site nunca usa esse papel
  execute 'drop policy if exists perfis_dono_atualiza on public.perfis';
  execute format('create policy perfis_dono_atualiza on public.perfis for update to %I using (true) with check (true)', dono);
  execute 'drop policy if exists acessos_funcoes_internas on public.acessos_liberados';
  execute format('create policy acessos_funcoes_internas on public.acessos_liberados for all to %I using (true) with check (true)', dono);
  execute 'drop policy if exists sessoes_funcoes_internas on public.sessoes_verificadas';
  execute format('create policy sessoes_funcoes_internas on public.sessoes_verificadas for all to %I using (true) with check (true)', dono);
end $$;

drop policy if exists perfis_ler on public.perfis;
drop policy if exists perfis_criar on public.perfis;
drop policy if exists perfis_alterar on public.perfis;
create policy perfis_ler on public.perfis for select to authenticated
  using (id = auth.uid() and public.sessao_verificada());
create policy perfis_criar on public.perfis for insert to authenticated
  with check (id = auth.uid() and public.sessao_verificada());
create policy perfis_alterar on public.perfis for update to authenticated
  using (id = auth.uid() and public.sessao_verificada())
  with check (id = auth.uid() and public.sessao_verificada());
-- sem política de DELETE: excluir a conta apaga o perfil em cascata

drop policy if exists sessoes_ler on public.sessoes_verificadas;
create policy sessoes_ler on public.sessoes_verificadas for select to authenticated
  using (user_id = auth.uid() and public.sessao_verificada());
drop policy if exists sessoes_encerrar on public.sessoes_verificadas;
create policy sessoes_encerrar on public.sessoes_verificadas for delete to authenticated
  using (user_id = auth.uid() and public.sessao_verificada());
-- INSERT só pelo servidor (chave service_role, que ignora RLS)

drop policy if exists eventos_ler on public.eventos_seguranca;
create policy eventos_ler on public.eventos_seguranca for select to authenticated
  using (user_id = auth.uid() and public.sessao_verificada());

revoke all on public.perfis, public.sessoes_verificadas, public.eventos_seguranca from anon;
revoke all on public.acessos_liberados from anon, authenticated;
grant select, insert, update on public.perfis to authenticated;
grant select, delete on public.sessoes_verificadas to authenticated;
grant select on public.eventos_seguranca to authenticated;
-- o servidor (chave secreta = papel service_role) grava as sessões confirmadas, lê o plano e registra eventos.
-- Projetos novos do Supabase não dão essa permissão sozinhos a tabelas novas: ela precisa ser explícita.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.perfis, public.sessoes_verificadas, public.eventos_seguranca to service_role;
grant execute on function public.sessao_verificada(), public.acesso_ativo(), public.telefone_disponivel(text), public.cpf_disponivel(text) to service_role;

-- limpeza de sessões vencidas (rode de vez em quando ou agende com pg_cron)
create or replace function public.limpar_sessoes() returns void language sql security definer set search_path = public as $$
  delete from public.sessoes_verificadas where expira_em < now();
$$;

-- ---------------------------------------------------------------- projetos compartilhados por link
-- O professor publica uma cópia do material e manda só o link (#ver/<token>).
--   * "link": privado, só abre quem tiver o link (token aleatório de 64 caracteres, impossível de adivinhar);
--   * "publico": abre pelo link e também aparece na galeria de projetos públicos.
-- RLS ligado e forçado: na tabela, cada professor só mexe nos próprios compartilhamentos.
-- Quem recebe o link lê pelas funções ver_compartilhamento/projetos_publicos (sem acesso direto à tabela).
create table if not exists public.compartilhamentos (
  id            uuid primary key default gen_random_uuid(),
  token         text not null unique default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  dono          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  origem        text not null check (char_length(origem) between 1 and 80),
  tipo          text not null check (tipo in ('doc', 'deck')),
  titulo        text not null check (char_length(titulo) between 1 and 200),
  autor         text check (char_length(autor) <= 120),
  disciplina    text check (char_length(disciplina) <= 120),
  visibilidade  text not null default 'link' check (visibilidade in ('link', 'publico')),
  permitir_copia boolean not null default true,
  conteudo      jsonb not null check (octet_length(conteudo::text) <= 6000000),
  visualizacoes integer not null default 0,
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists compartilhamentos_dono on public.compartilhamentos (dono, atualizado_em desc);
create index if not exists compartilhamentos_publicos on public.compartilhamentos (atualizado_em desc) where visibilidade = 'publico' and ativo;
create unique index if not exists compartilhamentos_origem on public.compartilhamentos (dono, origem);
alter table public.compartilhamentos enable row level security;
alter table public.compartilhamentos force row level security;

-- o token, o dono, as visualizações e a data de criação não podem ser trocados pelo navegador
create or replace function public.compartilhamentos_antes_salvar() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.dono := auth.uid(); new.visualizacoes := 0; new.criado_em := now();
    new.token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
    if (select count(*) from public.compartilhamentos c where c.dono = new.dono) >= 1000 then
      raise exception 'Limite de 1000 projetos compartilhados atingido.' using errcode = 'check_violation';
    end if;
  elsif coalesce(current_setting('aulaviva.contar_visita', true), '') = '1' then
    /* só a função ver_compartilhamento conta a visita: nada além do contador muda */
    new := old; new.visualizacoes := old.visualizacoes + 1; return new;
  else
    new.dono := old.dono; new.token := old.token; new.visualizacoes := old.visualizacoes; new.criado_em := old.criado_em; new.id := old.id;
  end if;
  new.atualizado_em := now();
  return new;
end $$;
drop trigger if exists compartilhamentos_antes_salvar on public.compartilhamentos;
create trigger compartilhamentos_antes_salvar before insert or update on public.compartilhamentos
  for each row execute function public.compartilhamentos_antes_salvar();

drop policy if exists compartilhamentos_dono_ler on public.compartilhamentos;
drop policy if exists compartilhamentos_dono_criar on public.compartilhamentos;
drop policy if exists compartilhamentos_dono_alterar on public.compartilhamentos;
drop policy if exists compartilhamentos_dono_apagar on public.compartilhamentos;
create policy compartilhamentos_dono_ler on public.compartilhamentos for select to authenticated
  using (dono = auth.uid() and public.sessao_verificada());
create policy compartilhamentos_dono_criar on public.compartilhamentos for insert to authenticated
  with check (dono = auth.uid() and public.sessao_verificada());
create policy compartilhamentos_dono_alterar on public.compartilhamentos for update to authenticated
  using (dono = auth.uid() and public.sessao_verificada()) with check (dono = auth.uid());
create policy compartilhamentos_dono_apagar on public.compartilhamentos for delete to authenticated
  using (dono = auth.uid() and public.sessao_verificada());
-- as funções de leitura abaixo rodam como o dono das tabelas: ele precisa de uma política própria (RLS forçado)
do $$ declare dono text := current_user; begin
  execute 'drop policy if exists compartilhamentos_funcoes_internas on public.compartilhamentos';
  execute format('create policy compartilhamentos_funcoes_internas on public.compartilhamentos for all to %I using (true) with check (true)', dono);
end $$;
grant select, insert, update, delete on public.compartilhamentos to authenticated;
grant select, insert, update, delete on public.compartilhamentos to service_role;

-- abre um projeto pelo link (qualquer pessoa, com ou sem conta) e conta a visualização
create or replace function public.ver_compartilhamento(p_token text)
returns table (titulo text, tipo text, autor text, disciplina text, visibilidade text, permitir_copia boolean, conteudo jsonb, visualizacoes integer, atualizado_em timestamptz)
language plpgsql volatile security definer set search_path = public as $$
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return; end if;
  perform set_config('aulaviva.contar_visita', '1', true);
  return query
    update public.compartilhamentos c set visualizacoes = c.visualizacoes + 1
    where c.token = p_token and c.ativo
    returning c.titulo, c.tipo, c.autor, c.disciplina, c.visibilidade, c.permitir_copia, c.conteudo, c.visualizacoes, c.atualizado_em;
  perform set_config('aulaviva.contar_visita', '', true);
end $$;
-- galeria: só os projetos que o professor marcou como públicos (sem o conteúdo; ele abre pelo link)
create or replace function public.projetos_publicos(p_busca text default '', p_limite integer default 60)
returns table (token text, titulo text, tipo text, autor text, disciplina text, visualizacoes integer, atualizado_em timestamptz)
language sql stable security definer set search_path = public as $$
  select c.token, c.titulo, c.tipo, c.autor, c.disciplina, c.visualizacoes, c.atualizado_em
  from public.compartilhamentos c
  where c.visibilidade = 'publico' and c.ativo
    and (coalesce(p_busca, '') = '' or (c.titulo || ' ' || coalesce(c.disciplina, '') || ' ' || coalesce(c.autor, '')) ilike '%' || left(p_busca, 80) || '%')
  order by c.atualizado_em desc
  limit greatest(1, least(coalesce(p_limite, 60), 120));
$$;
revoke all on function public.ver_compartilhamento(text) from public;
revoke all on function public.projetos_publicos(text, integer) from public;
grant execute on function public.ver_compartilhamento(text), public.projetos_publicos(text, integer) to anon, authenticated, service_role;

-- ---------------------------------------------------------------- materiais salvos na conta
-- Tudo o que o professor cria (materiais, slides, vídeos, fontes, conversas, agenda, perfil) fica
-- guardado na conta: ao entrar em outro aparelho ou navegador, tudo aparece como estava.
-- Cada linha é uma "gaveta" (chave) do app; "apagado" marca o que foi excluído para os outros aparelhos.
create table if not exists public.dados_usuario (
  dono          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chave         text not null check (chave ~ '^[A-Za-z0-9:_.-]{1,120}$'),
  valor         jsonb,
  apagado       boolean not null default false,
  atualizado_em timestamptz not null default now(),
  primary key (dono, chave),
  check (valor is null or pg_column_size(valor) <= 8 * 1024 * 1024)
);
create index if not exists dados_usuario_recentes on public.dados_usuario (dono, atualizado_em);
alter table public.dados_usuario enable row level security;
alter table public.dados_usuario force row level security;

create or replace function public.dados_usuario_antes_salvar() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.dono := coalesce(auth.uid(), new.dono);
    if (select count(*) from public.dados_usuario d where d.dono = new.dono) >= 20000 then
      raise exception 'Limite de itens salvos na conta atingido.';
    end if;
  else
    new.dono := old.dono; new.chave := old.chave;
  end if;
  if new.apagado then new.valor := null; end if;
  new.atualizado_em := clock_timestamp();
  return new;
end $$;
drop trigger if exists dados_usuario_antes_salvar on public.dados_usuario;
create trigger dados_usuario_antes_salvar before insert or update on public.dados_usuario
  for each row execute function public.dados_usuario_antes_salvar();

drop policy if exists dados_ler on public.dados_usuario;
drop policy if exists dados_criar on public.dados_usuario;
drop policy if exists dados_alterar on public.dados_usuario;
drop policy if exists dados_apagar on public.dados_usuario;
create policy dados_ler on public.dados_usuario for select to authenticated
  using (dono = auth.uid() and public.sessao_verificada());
create policy dados_criar on public.dados_usuario for insert to authenticated
  with check (dono = auth.uid() and public.sessao_verificada());
create policy dados_alterar on public.dados_usuario for update to authenticated
  using (dono = auth.uid() and public.sessao_verificada())
  with check (dono = auth.uid() and public.sessao_verificada());
create policy dados_apagar on public.dados_usuario for delete to authenticated
  using (dono = auth.uid() and public.sessao_verificada());
revoke all on public.dados_usuario from anon;
grant select, insert, update, delete on public.dados_usuario to authenticated;
grant select, insert, update, delete on public.dados_usuario to service_role;

-- ---------------------------------------------------------------- tarefas para a turma (área do aluno)
-- O professor publica uma tarefa (questões + gabarito) e recebe um código de 6 letras.
-- O aluno abre #aluno/<código>, sem conta, e responde. A correção é feita AQUI no banco:
-- o gabarito nunca vai para o navegador do aluno (tarefa_aluno devolve as questões sem as respostas).
-- RLS ligado e forçado: cada professor só vê as próprias tarefas e as respostas delas.
create table if not exists public.tarefas (
  id               uuid primary key default gen_random_uuid(),
  codigo           text not null unique,
  dono             uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titulo           text not null check (char_length(titulo) between 1 and 200),
  instrucoes       text check (char_length(instrucoes) <= 2000),
  questoes         jsonb not null check (jsonb_typeof(questoes) = 'array' and jsonb_array_length(questoes) between 1 and 100 and octet_length(questoes::text) <= 400000),
  mostrar_gabarito boolean not null default true,
  aceita_ate       timestamptz,
  ativo            boolean not null default true,
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now()
);
create index if not exists tarefas_dono on public.tarefas (dono, criado_em desc);
alter table public.tarefas enable row level security;
alter table public.tarefas force row level security;

-- código curto, sem letras que se confundem (I, L, O, 0, 1)
create or replace function public.novo_codigo_tarefa() returns text
language plpgsql volatile set search_path = public as $$
declare abc constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea; c text; i int;
begin
  loop
    b := uuid_send(gen_random_uuid()); c := '';
    for i in 0..5 loop c := c || substr(abc, 1 + get_byte(b, i) % 31, 1); end loop;
    exit when not exists (select 1 from public.tarefas t where t.codigo = c);
  end loop;
  return c;
end $$;

-- cada questão precisa estar bem formada para a correção automática funcionar
create or replace function public.tarefa_questoes_validas(q jsonb) returns boolean
language plpgsql immutable set search_path = public as $$
declare e jsonb; n int;
begin
  if jsonb_typeof(q) <> 'array' then return false; end if;
  for e in select * from jsonb_array_elements(q) loop
    if jsonb_typeof(e) <> 'object' or jsonb_typeof(e->'enun') <> 'string' then return false; end if;
    if e->>'t' = 'mc' then
      if jsonb_typeof(e->'ops') <> 'array' then return false; end if;
      n := jsonb_array_length(e->'ops');
      if n < 2 or n > 8 or jsonb_typeof(e->'cor') <> 'number' or (e->>'cor')::numeric not in (select generate_series(0, n - 1)) then return false; end if;
    elsif e->>'t' = 'vf' then
      if jsonb_typeof(e->'itens') <> 'array' or jsonb_typeof(e->'resp') <> 'array' then return false; end if;
      n := jsonb_array_length(e->'itens');
      if n < 1 or n > 12 or jsonb_array_length(e->'resp') <> n then return false; end if;
      if exists (select 1 from jsonb_array_elements(e->'resp') r where jsonb_typeof(r) <> 'boolean') then return false; end if;
    elsif e->>'t' <> 'ab' or e->>'t' is null then return false;
    end if;
  end loop;
  return true;
end $$;

create or replace function public.tarefas_antes_salvar() returns trigger
language plpgsql set search_path = public as $$
begin
  if not public.tarefa_questoes_validas(new.questoes) then
    raise exception 'Questões inválidas para a correção automática.' using errcode = 'check_violation';
  end if;
  if tg_op = 'INSERT' then
    new.dono := auth.uid(); new.codigo := public.novo_codigo_tarefa(); new.criado_em := now();
    if (select count(*) from public.tarefas t where t.dono = new.dono) >= 500 then
      raise exception 'Limite de 500 tarefas atingido. Apague tarefas antigas.' using errcode = 'check_violation';
    end if;
  else
    new.id := old.id; new.dono := old.dono; new.codigo := old.codigo; new.criado_em := old.criado_em;
  end if;
  new.atualizado_em := now();
  return new;
end $$;
drop trigger if exists tarefas_antes_salvar on public.tarefas;
create trigger tarefas_antes_salvar before insert or update on public.tarefas
  for each row execute function public.tarefas_antes_salvar();

drop policy if exists tarefas_dono_ler on public.tarefas;
drop policy if exists tarefas_dono_criar on public.tarefas;
drop policy if exists tarefas_dono_alterar on public.tarefas;
drop policy if exists tarefas_dono_apagar on public.tarefas;
create policy tarefas_dono_ler on public.tarefas for select to authenticated using (dono = auth.uid() and public.sessao_verificada());
create policy tarefas_dono_criar on public.tarefas for insert to authenticated with check (dono = auth.uid() and public.sessao_verificada());
create policy tarefas_dono_alterar on public.tarefas for update to authenticated using (dono = auth.uid() and public.sessao_verificada()) with check (dono = auth.uid());
create policy tarefas_dono_apagar on public.tarefas for delete to authenticated using (dono = auth.uid() and public.sessao_verificada());
grant select, insert, update, delete on public.tarefas to authenticated;
grant select, insert, update, delete on public.tarefas to service_role;
revoke all on public.tarefas from anon;

-- respostas dos alunos: só entram pela função enviar_resposta (que corrige); o professor lê, comenta e apaga
create table if not exists public.respostas (
  id             uuid primary key default gen_random_uuid(),
  tarefa         uuid not null references public.tarefas (id) on delete cascade,
  nome           text not null check (char_length(nome) between 1 and 80),
  turma          text check (char_length(turma) <= 40),
  respostas      jsonb not null check (jsonb_typeof(respostas) = 'array' and octet_length(respostas::text) <= 200000),
  pontos         numeric(7,2) not null default 0,
  total          integer not null default 0,
  nota           numeric(4,1),
  abertas        integer not null default 0,
  detalhe        jsonb not null default '[]'::jsonb,
  nota_professor numeric(4,1) check (nota_professor between 0 and 10),
  comentario     text check (char_length(comentario) <= 1000),
  enviado_em     timestamptz not null default now()
);
create index if not exists respostas_tarefa on public.respostas (tarefa, enviado_em);
alter table public.respostas enable row level security;
alter table public.respostas force row level security;

-- o professor só muda a nota dele e o comentário; a correção automática e o que o aluno respondeu ficam como estão
create or replace function public.respostas_antes_alterar() returns trigger
language plpgsql set search_path = public as $$
declare np numeric := new.nota_professor; cm text := new.comentario;
begin
  new := old; new.nota_professor := np; new.comentario := cm;
  return new;
end $$;
drop trigger if exists respostas_antes_alterar on public.respostas;
create trigger respostas_antes_alterar before update on public.respostas
  for each row execute function public.respostas_antes_alterar();

create or replace function public.tarefa_e_minha(p_tarefa uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tarefas t where t.id = p_tarefa and t.dono = auth.uid());
$$;
revoke all on function public.tarefa_e_minha(uuid) from public;
grant execute on function public.tarefa_e_minha(uuid) to authenticated, service_role;

drop policy if exists respostas_professor_ler on public.respostas;
drop policy if exists respostas_professor_alterar on public.respostas;
drop policy if exists respostas_professor_apagar on public.respostas;
create policy respostas_professor_ler on public.respostas for select to authenticated using (public.tarefa_e_minha(tarefa) and public.sessao_verificada());
create policy respostas_professor_alterar on public.respostas for update to authenticated using (public.tarefa_e_minha(tarefa) and public.sessao_verificada()) with check (public.tarefa_e_minha(tarefa));
create policy respostas_professor_apagar on public.respostas for delete to authenticated using (public.tarefa_e_minha(tarefa) and public.sessao_verificada());
grant select, update, delete on public.respostas to authenticated;
grant select, insert, update, delete on public.respostas to service_role;
revoke all on public.respostas from anon;
revoke insert on public.respostas from authenticated;

do $$ declare dono text := current_user; begin
  execute 'drop policy if exists tarefas_funcoes_internas on public.tarefas';
  execute format('create policy tarefas_funcoes_internas on public.tarefas for all to %I using (true) with check (true)', dono);
  execute 'drop policy if exists respostas_funcoes_internas on public.respostas';
  execute format('create policy respostas_funcoes_internas on public.respostas for all to %I using (true) with check (true)', dono);
end $$;

-- o aluno abre a tarefa pelo código: recebe as questões SEM o gabarito
create or replace function public.tarefa_aluno(p_codigo text)
returns table (titulo text, instrucoes text, questoes jsonb, aceita_ate timestamptz, professor text)
language sql stable security definer set search_path = public as $$
  select t.titulo, t.instrucoes,
    (select jsonb_agg(case e.q->>'t'
        when 'mc' then jsonb_build_object('t', 'mc', 'enun', e.q->'enun', 'ops', e.q->'ops', 'texto', e.q->'texto')
        when 'vf' then jsonb_build_object('t', 'vf', 'enun', e.q->'enun', 'itens', e.q->'itens', 'texto', e.q->'texto')
        else jsonb_build_object('t', 'ab', 'enun', e.q->'enun', 'texto', e.q->'texto') end order by e.n)
     from jsonb_array_elements(t.questoes) with ordinality as e(q, n)),
    t.aceita_ate,
    (select split_part(p.nome, ' ', 1) from public.perfis p where p.id = t.dono)
  from public.tarefas t
  where p_codigo is not null and t.codigo = upper(btrim(p_codigo)) and t.ativo and (t.aceita_ate is null or t.aceita_ate > now());
$$;

-- o aluno envia: o banco corrige as objetivas, guarda e devolve a nota (e o gabarito, se o professor permitiu)
create or replace function public.enviar_resposta(p_codigo text, p_nome text, p_turma text, p_respostas jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  t public.tarefas; e record; a jsonb; k int; c int; i int; v numeric;
  v_pontos numeric := 0; v_total int := 0; v_abertas int := 0; det jsonb := '[]'::jsonb; gab jsonb := '[]'::jsonb;
  v_nome text := left(regexp_replace(btrim(coalesce(p_nome, '')), '\s+', ' ', 'g'), 80);
  v_turma text := nullif(left(btrim(coalesce(p_turma, '')), 40), '');
  guard jsonb := '[]'::jsonb; v_nota numeric;
begin
  select * into t from public.tarefas x where p_codigo is not null and x.codigo = upper(btrim(p_codigo)) and x.ativo and (x.aceita_ate is null or x.aceita_ate > now());
  if not found then raise exception 'Tarefa não encontrada ou encerrada pelo professor.' using errcode = 'P0002'; end if;
  if char_length(v_nome) < 2 then raise exception 'Escreva seu nome.' using errcode = 'check_violation'; end if;
  if p_respostas is null or jsonb_typeof(p_respostas) <> 'array' or octet_length(p_respostas::text) > 200000 then raise exception 'Respostas inválidas.' using errcode = 'check_violation'; end if;
  if (select count(*) from public.respostas r where r.tarefa = t.id) >= 2000 then raise exception 'Esta tarefa já recebeu o máximo de respostas.' using errcode = 'check_violation'; end if;
  if (select count(*) from public.respostas r where r.tarefa = t.id and lower(r.nome) = lower(v_nome)) >= 3 then raise exception 'Você já enviou esta tarefa 3 vezes.' using errcode = 'check_violation'; end if;
  for e in select q, n from jsonb_array_elements(t.questoes) with ordinality as x(q, n) loop
    a := p_respostas -> (e.n::int - 1);
    if e.q->>'t' = 'mc' then
      v_total := v_total + 1;
      v := case when a is not null and jsonb_typeof(a) = 'number' and a::text::numeric = (e.q->>'cor')::numeric then 1 else 0 end;
      v_pontos := v_pontos + v; det := det || to_jsonb(v);
      guard := guard || jsonb_build_array(case when a is not null and jsonb_typeof(a) = 'number' then a else 'null'::jsonb end);
      gab := gab || jsonb_build_array(jsonb_build_object('cor', e.q->'cor', 'res', e.q->'res'));
    elsif e.q->>'t' = 'vf' then
      v_total := v_total + 1; k := jsonb_array_length(e.q->'itens'); c := 0;
      for i in 0..k - 1 loop
        if a is not null and jsonb_typeof(a) = 'array' and jsonb_typeof(a->i) = 'boolean' and (a->i)::text = (e.q->'resp'->i)::text then c := c + 1; end if;
      end loop;
      v := round(c::numeric / k, 2); v_pontos := v_pontos + v; det := det || to_jsonb(v);
      guard := guard || jsonb_build_array(case when a is not null and jsonb_typeof(a) = 'array' then a else 'null'::jsonb end);
      gab := gab || jsonb_build_array(jsonb_build_object('resp', e.q->'resp', 'res', e.q->'res'));
    else
      v_abertas := v_abertas + 1; det := det || 'null'::jsonb;
      guard := guard || jsonb_build_array(case when a is not null and jsonb_typeof(a) = 'string' then to_jsonb(left(a #>> '{}', 3000)) else 'null'::jsonb end);
      gab := gab || jsonb_build_array(jsonb_build_object('resp', e.q->'resp', 'res', e.q->'res'));
    end if;
  end loop;
  v_nota := case when v_total > 0 then round(10 * v_pontos / v_total, 1) end;
  insert into public.respostas (tarefa, nome, turma, respostas, pontos, total, nota, abertas, detalhe)
  values (t.id, v_nome, v_turma, guard, v_pontos, v_total, v_nota, v_abertas, det);
  return jsonb_build_object('pontos', v_pontos, 'total', v_total, 'nota', v_nota, 'abertas', v_abertas, 'detalhe', det,
    'gabarito', case when t.mostrar_gabarito then gab end);
end $$;
revoke all on function public.tarefa_aluno(text) from public;
revoke all on function public.enviar_resposta(text, text, text, jsonb) from public;
grant execute on function public.tarefa_aluno(text), public.enviar_resposta(text, text, text, jsonb) to anon, authenticated, service_role;

-- ---------------------------------------------------------------- escolas e redes (painel do gestor)
-- O gestor cria a escola ou a rede e recebe um código de convite; os professores entram com o código.
-- O painel mostra só números agregados (materiais, tarefas, respostas e médias por professor),
-- nunca o conteúdo dos materiais nem dados pessoais além do nome. RLS ligado e forçado.
create table if not exists public.organizacoes (
  id        uuid primary key default gen_random_uuid(),
  nome      text not null check (char_length(nome) between 2 and 160),
  tipo      text not null default 'escola' check (tipo in ('escola', 'rede')),
  dono      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  convite   text not null unique,
  criado_em timestamptz not null default now()
);
create table if not exists public.membros (
  org      uuid not null references public.organizacoes (id) on delete cascade,
  usuario  uuid not null references auth.users (id) on delete cascade,
  papel    text not null default 'professor' check (papel in ('gestor', 'professor')),
  entrou_em timestamptz not null default now(),
  primary key (org, usuario)
);
create index if not exists membros_usuario on public.membros (usuario);
alter table public.organizacoes enable row level security;
alter table public.organizacoes force row level security;
alter table public.membros enable row level security;
alter table public.membros force row level security;

create or replace function public.org_papel(p_org uuid) returns text
language sql stable security definer set search_path = public as $$
  select m.papel from public.membros m where m.org = p_org and m.usuario = auth.uid();
$$;
revoke all on function public.org_papel(uuid) from public;
grant execute on function public.org_papel(uuid) to authenticated, service_role;

create or replace function public.novo_convite() returns text
language plpgsql volatile set search_path = public as $$
declare abc constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea; c text; i int;
begin
  b := uuid_send(gen_random_uuid()); c := '';
  for i in 0..7 loop c := c || substr(abc, 1 + get_byte(b, i) % 31, 1); end loop;
  return c;
end $$;

-- nome e tipo podem mudar; dono, convite e data só pelas funções abaixo
create or replace function public.organizacoes_antes_salvar() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then new.dono := auth.uid(); new.convite := public.novo_convite(); new.criado_em := now();
  elsif coalesce(current_setting('aulaviva.novo_convite', true), '') = '1' then new.id := old.id; new.dono := old.dono; new.criado_em := old.criado_em; new.convite := public.novo_convite();
  else new.id := old.id; new.dono := old.dono; new.convite := old.convite; new.criado_em := old.criado_em;
  end if;
  return new;
end $$;
drop trigger if exists organizacoes_antes_salvar on public.organizacoes;
create trigger organizacoes_antes_salvar before insert or update on public.organizacoes
  for each row execute function public.organizacoes_antes_salvar();

drop policy if exists organizacoes_membros_ler on public.organizacoes;
drop policy if exists organizacoes_gestor_alterar on public.organizacoes;
drop policy if exists organizacoes_dono_apagar on public.organizacoes;
create policy organizacoes_membros_ler on public.organizacoes for select to authenticated using (public.org_papel(id) is not null and public.sessao_verificada());
create policy organizacoes_gestor_alterar on public.organizacoes for update to authenticated using (public.org_papel(id) = 'gestor' and public.sessao_verificada()) with check (public.org_papel(id) = 'gestor');
create policy organizacoes_dono_apagar on public.organizacoes for delete to authenticated using (dono = auth.uid() and public.sessao_verificada());
grant select, update, delete on public.organizacoes to authenticated;
grant select, insert, update, delete on public.organizacoes to service_role;
revoke all on public.organizacoes from anon;
revoke insert on public.organizacoes from authenticated;

-- o membro vê a própria linha; o gestor vê, muda o papel e remove membros; qualquer um pode sair
drop policy if exists membros_ler on public.membros;
drop policy if exists membros_gestor_alterar on public.membros;
drop policy if exists membros_sair_ou_remover on public.membros;
create policy membros_ler on public.membros for select to authenticated using ((usuario = auth.uid() or public.org_papel(org) = 'gestor') and public.sessao_verificada());
create policy membros_gestor_alterar on public.membros for update to authenticated using (public.org_papel(org) = 'gestor' and usuario <> auth.uid() and public.sessao_verificada()) with check (public.org_papel(org) = 'gestor');
create policy membros_sair_ou_remover on public.membros for delete to authenticated
  using (public.sessao_verificada() and (usuario = auth.uid() or public.org_papel(org) = 'gestor')
    and usuario <> (select o.dono from public.organizacoes o where o.id = org));
grant select, update (papel), delete on public.membros to authenticated;
grant select, insert, update, delete on public.membros to service_role;
revoke all on public.membros from anon;

do $$ declare dono text := current_user; begin
  execute 'drop policy if exists organizacoes_funcoes_internas on public.organizacoes';
  execute format('create policy organizacoes_funcoes_internas on public.organizacoes for all to %I using (true) with check (true)', dono);
  execute 'drop policy if exists membros_funcoes_internas on public.membros';
  execute format('create policy membros_funcoes_internas on public.membros for all to %I using (true) with check (true)', dono);
end $$;

create or replace function public.criar_organizacao(p_nome text, p_tipo text default 'escola') returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare o public.organizacoes;
begin
  if auth.uid() is null or not public.sessao_verificada() then raise exception 'Entre na sua conta.' using errcode = 'insufficient_privilege'; end if;
  if (select count(*) from public.organizacoes x where x.dono = auth.uid()) >= 20 then raise exception 'Limite de 20 escolas ou redes por conta.' using errcode = 'check_violation'; end if;
  insert into public.organizacoes (nome, tipo) values (btrim(p_nome), coalesce(nullif(p_tipo, ''), 'escola')) returning * into o;
  insert into public.membros (org, usuario, papel) values (o.id, auth.uid(), 'gestor');
  return jsonb_build_object('id', o.id, 'nome', o.nome, 'tipo', o.tipo, 'convite', o.convite);
end $$;

create or replace function public.entrar_organizacao(p_convite text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare o public.organizacoes;
begin
  if auth.uid() is null or not public.sessao_verificada() then raise exception 'Entre na sua conta.' using errcode = 'insufficient_privilege'; end if;
  select * into o from public.organizacoes x where p_convite is not null and x.convite = upper(btrim(p_convite));
  if not found then raise exception 'Código de convite não encontrado.' using errcode = 'P0002'; end if;
  if (select count(*) from public.membros m where m.org = o.id) >= 5000 then raise exception 'Esta escola ou rede atingiu o limite de membros.' using errcode = 'check_violation'; end if;
  insert into public.membros (org, usuario, papel) values (o.id, auth.uid(), 'professor') on conflict do nothing;
  return jsonb_build_object('id', o.id, 'nome', o.nome, 'tipo', o.tipo);
end $$;

create or replace function public.trocar_convite(p_org uuid) returns text
language plpgsql volatile security definer set search_path = public as $$
declare c text;
begin
  if public.org_papel(p_org) is distinct from 'gestor' or not public.sessao_verificada() then raise exception 'Só o gestor troca o convite.' using errcode = 'insufficient_privilege'; end if;
  perform set_config('aulaviva.novo_convite', '1', true);
  update public.organizacoes set nome = nome where id = p_org returning convite into c;
  perform set_config('aulaviva.novo_convite', '', true);
  return c;
end $$;

-- minhas escolas/redes (com o convite só para quem é gestor)
create or replace function public.minhas_organizacoes() returns table (id uuid, nome text, tipo text, papel text, convite text, membros bigint)
language sql stable security definer set search_path = public as $$
  select o.id, o.nome, o.tipo, m.papel, case when m.papel = 'gestor' then o.convite end,
    (select count(*) from public.membros x where x.org = o.id)
  from public.membros m join public.organizacoes o on o.id = m.org
  where m.usuario = auth.uid() and public.sessao_verificada()
  order by o.nome;
$$;

-- painel do gestor: números por professor e tarefas recentes (sem conteúdo dos materiais)
create or replace function public.painel_organizacao(p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if public.org_papel(p_org) is distinct from 'gestor' or not public.sessao_verificada() then raise exception 'Só o gestor vê o painel.' using errcode = 'insufficient_privilege'; end if;
  select jsonb_build_object(
    'org', (select jsonb_build_object('id', o.id, 'nome', o.nome, 'tipo', o.tipo, 'convite', o.convite) from public.organizacoes o where o.id = p_org),
    'membros', coalesce((select jsonb_agg(x order by x->>'nome') from (
      select jsonb_build_object('usuario', m.usuario, 'nome', coalesce(p.nome, 'Professor(a)'), 'escola', p.escola_nome, 'papel', m.papel, 'entrou_em', m.entrou_em,
        'tarefas', (select count(*) from public.tarefas t where t.dono = m.usuario),
        'respostas', (select count(*) from public.respostas r join public.tarefas t on t.id = r.tarefa where t.dono = m.usuario),
        'media', (select round(avg(coalesce(r.nota_professor, r.nota)), 1) from public.respostas r join public.tarefas t on t.id = r.tarefa where t.dono = m.usuario),
        'compartilhados', (select count(*) from public.compartilhamentos c where c.dono = m.usuario),
        'ultimo_acesso', (select max(s.criado_em) from public.sessoes_verificadas s where s.user_id = m.usuario)) as x
      from public.membros m left join public.perfis p on p.id = m.usuario where m.org = p_org) y), '[]'::jsonb),
    'tarefas', coalesce((select jsonb_agg(z order by z->>'criado_em' desc) from (
      select jsonb_build_object('titulo', t.titulo, 'professor', coalesce(p.nome, ''), 'criado_em', t.criado_em, 'questoes', jsonb_array_length(t.questoes),
        'respostas', (select count(*) from public.respostas r where r.tarefa = t.id),
        'media', (select round(avg(coalesce(r.nota_professor, r.nota)), 1) from public.respostas r where r.tarefa = t.id)) as z
      from public.tarefas t join public.membros m on m.usuario = t.dono and m.org = p_org left join public.perfis p on p.id = t.dono
      order by t.criado_em desc limit 50) w), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke all on function public.criar_organizacao(text, text), public.entrar_organizacao(text), public.trocar_convite(uuid), public.minhas_organizacoes(), public.painel_organizacao(uuid) from public;
grant execute on function public.criar_organizacao(text, text), public.entrar_organizacao(text), public.trocar_convite(uuid), public.minhas_organizacoes(), public.painel_organizacao(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------- trava do RLS
-- Toda tabela do esquema public precisa de RLS ligado e forçado:
--   * tabela nova já nasce com RLS ligado e forçado;
--   * qualquer comando que desligue o RLS é recusado.
create or replace function public.rls_obrigatorio() returns event_trigger
language plpgsql security definer set search_path = pg_catalog, public as $$
declare t record;
begin
  for t in
    select c.oid::regclass as tabela, c.relrowsecurity as ligado, c.relforcerowsecurity as forcado
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') and (not c.relrowsecurity or not c.relforcerowsecurity)
  loop
    if tg_tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO') then
      begin
        -- um único comando liga e força juntos (a trava, ao rodar de novo, já encontra o RLS completo)
        execute format('alter table %s enable row level security, force row level security', t.tabela);
      exception when insufficient_privilege then
        raise warning 'Ligue o RLS na tabela % (criada por outro dono).', t.tabela;
      end;
    else
      raise exception 'O RLS é obrigatório no AulaViva: não é permitido desligá-lo na tabela %.', t.tabela
        using hint = 'As regras de acesso protegem os dados dos professores. Ajuste as políticas em vez de desligar o RLS.';
    end if;
  end loop;
end $$;

do $$
begin
  drop event trigger if exists rls_obrigatorio;
  create event trigger rls_obrigatorio on ddl_command_end
    when tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO', 'ALTER TABLE')
    execute function public.rls_obrigatorio();
exception when insufficient_privilege then
  raise notice 'Sem permissão para criar a trava automática do RLS neste banco; o RLS das tabelas continua ligado e forçado.';
end $$;
