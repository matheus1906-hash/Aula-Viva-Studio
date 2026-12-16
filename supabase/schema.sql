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

-- ---------------------------------------------------------------- administração do site
-- A proprietária (e quem ela indicar) edita textos e fotos do site pela página #admin.
-- Quem é administrador fica em "administradores", gerenciada SÓ pelo SQL Editor do Supabase:
--   insert into public.administradores (email) values ('email-da-proprietaria@exemplo.com') on conflict do nothing;
-- O conteúdo do site é público para leitura; só administradores alteram. O painel /admin entra só com e-mail e senha
-- (sem código no e-mail); se a administradora ativar a verificação em 2 etapas, ela passa a ser exigida.
create table if not exists public.administradores (
  email     text primary key check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[a-z]{2,}$'),
  criado_em timestamptz not null default now()
);
alter table public.administradores enable row level security;
alter table public.administradores force row level security;
revoke all on public.administradores from anon, authenticated;

create or replace function public.eh_admin() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select auth.uid() is not null
     and exists (select 1 from public.administradores a join auth.users u on lower(u.email) = a.email where u.id = auth.uid())
     and (coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
          or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified'));
$$;
revoke all on function public.eh_admin() from public;
grant execute on function public.eh_admin() to anon, authenticated;

create table if not exists public.site_conteudo (
  chave          text primary key check (chave ~ '^[a-z0-9_.-]{1,60}$'),
  valor          jsonb not null check (pg_column_size(valor) <= 512 * 1024),
  atualizado_em  timestamptz not null default now(),
  atualizado_por uuid
);
alter table public.site_conteudo enable row level security;
alter table public.site_conteudo force row level security;

-- versões anteriores, para desfazer qualquer alteração
create table if not exists public.site_conteudo_historico (
  id        bigserial primary key,
  chave     text not null,
  valor     jsonb,
  salvo_em  timestamptz not null default now(),
  salvo_por uuid
);
create index if not exists site_conteudo_historico_chave on public.site_conteudo_historico (chave, salvo_em desc);
alter table public.site_conteudo_historico enable row level security;
alter table public.site_conteudo_historico force row level security;

create or replace function public.site_conteudo_antes_salvar() returns trigger
language plpgsql set search_path = public as $$
begin
  new.atualizado_em := clock_timestamp();
  new.atualizado_por := auth.uid();
  return new;
end $$;
drop trigger if exists site_conteudo_antes_salvar on public.site_conteudo;
create trigger site_conteudo_antes_salvar before insert or update on public.site_conteudo
  for each row execute function public.site_conteudo_antes_salvar();

create or replace function public.site_conteudo_guardar_versao() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.site_conteudo_historico (chave, valor, salvo_por) values (old.chave, old.valor, auth.uid());
  -- guarda as 30 versões mais recentes de cada parte do site
  delete from public.site_conteudo_historico h where h.chave = old.chave and h.id not in
    (select id from public.site_conteudo_historico where chave = old.chave order by salvo_em desc, id desc limit 30);
  return null;
end $$;
revoke all on function public.site_conteudo_guardar_versao() from public;
drop trigger if exists site_conteudo_guardar_versao on public.site_conteudo;
create trigger site_conteudo_guardar_versao after update or delete on public.site_conteudo
  for each row execute function public.site_conteudo_guardar_versao();

drop policy if exists site_ler on public.site_conteudo;
drop policy if exists site_criar on public.site_conteudo;
drop policy if exists site_alterar on public.site_conteudo;
drop policy if exists site_apagar on public.site_conteudo;
create policy site_ler on public.site_conteudo for select to anon, authenticated using (true);
create policy site_criar on public.site_conteudo for insert to authenticated with check (public.eh_admin());
create policy site_alterar on public.site_conteudo for update to authenticated using (public.eh_admin()) with check (public.eh_admin());
create policy site_apagar on public.site_conteudo for delete to authenticated using (public.eh_admin());
revoke all on public.site_conteudo from anon, authenticated;
grant select on public.site_conteudo to anon, authenticated;
grant insert, update, delete on public.site_conteudo to authenticated;

drop policy if exists site_historico_ler on public.site_conteudo_historico;
create policy site_historico_ler on public.site_conteudo_historico for select to authenticated using (public.eh_admin());
revoke all on public.site_conteudo_historico from anon, authenticated;
grant select on public.site_conteudo_historico to authenticated;

do $$
declare dono text := (select tableowner from pg_tables where schemaname = 'public' and tablename = 'administradores');
begin
  execute 'drop policy if exists administradores_funcoes_internas on public.administradores';
  execute format('create policy administradores_funcoes_internas on public.administradores for all to %I using (true) with check (true)', dono);
  -- pelo SQL Editor do Supabase o dono do projeto também pode corrigir o conteúdo do site
  execute 'drop policy if exists site_conteudo_dono on public.site_conteudo';
  execute format('create policy site_conteudo_dono on public.site_conteudo for all to %I using (true) with check (true)', dono);
  execute 'drop policy if exists site_historico_funcoes_internas on public.site_conteudo_historico';
  execute format('create policy site_historico_funcoes_internas on public.site_conteudo_historico for all to %I using (true) with check (true)', dono);
end $$;

-- fotos do site: pasta pública "site-fotos" no Storage do Supabase (só imagens de até 5 MB; SVG não é aceito)
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    execute $q$insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('site-fotos', 'site-fotos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
      on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']$q$;
    execute 'drop policy if exists site_fotos_listar on storage.objects';
    execute 'drop policy if exists site_fotos_enviar on storage.objects';
    execute 'drop policy if exists site_fotos_trocar on storage.objects';
    execute 'drop policy if exists site_fotos_apagar on storage.objects';
    execute $q$create policy site_fotos_listar on storage.objects for select to authenticated using (bucket_id = 'site-fotos' and public.eh_admin())$q$;
    execute $q$create policy site_fotos_enviar on storage.objects for insert to authenticated with check (bucket_id = 'site-fotos' and public.eh_admin())$q$;
    execute $q$create policy site_fotos_trocar on storage.objects for update to authenticated using (bucket_id = 'site-fotos' and public.eh_admin()) with check (bucket_id = 'site-fotos' and public.eh_admin())$q$;
    execute $q$create policy site_fotos_apagar on storage.objects for delete to authenticated using (bucket_id = 'site-fotos' and public.eh_admin())$q$;
  end if;
end $$;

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
