-- Testes das regras de acesso (rodados como o papel "authenticated", igual ao Supabase).
\set ON_ERROR_STOP 1
insert into auth.users values ('11111111-1111-1111-1111-111111111111', 'ana@escola.br'), ('22222222-2222-2222-2222-222222222222', 'bia@escola.br');
create or replace function pg_temp.como(uid text, sid text, aal text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claims', json_build_object('sub', uid, 'session_id', sid, 'aal', aal)::text, false); end $$;

-- 1) CPF
select assert_true(public.cpf_valido('529.982.247-25'), 'CPF válido aceito');
select assert_true(not public.cpf_valido('111.111.111-11'), 'CPF repetido recusado');
select assert_true(not public.cpf_valido('529.982.247-24'), 'CPF com dígito errado recusado');

set role authenticated;
-- 2) sessão NÃO confirmada: não cria nem lê perfil
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'aal1');
do $$ begin
  insert into public.perfis (id, nome, email, telefone, cpf, uf, municipio, municipio_ibge, escola_inep, escola_nome)
  values ('11111111-1111-1111-1111-111111111111', 'Ana Souza', 'x@x.com', '64999999999', '52998224725', 'GO', 'Rio Verde', 5218805, 52000001, 'Escola A');
  raise exception 'FALHA: perfil criado sem sessão confirmada';
exception when insufficient_privilege then raise notice 'PASS sem código do e-mail o banco recusa criar perfil';
end $$;
reset role;
-- 3) servidor confirma a sessão (como a função /api/conta faz)
insert into public.sessoes_verificadas (session_id, user_id) values ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111');
set role authenticated;
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'aal1');
insert into public.perfis (id, nome, email, telefone, cpf, uf, municipio, municipio_ibge, escola_inep, escola_nome)
values ('11111111-1111-1111-1111-111111111111', 'Ana Souza', 'falso@x.com', '(64) 99999-9999', '529.982.247-25', 'GO', 'Rio Verde', 5218805, 52000001, 'Escola A');
select assert_true((select email from public.perfis) = 'ana@escola.br', 'e-mail do perfil vem da conta, não do navegador');
select assert_true((select cpf from public.perfis) = '52998224725', 'CPF guardado só com números');
select assert_true((select plano from public.perfis) = 'teste' and (select teste_ate from public.perfis) between now() + interval '13 days 23 hours' and now() + interval '14 days 1 hour', 'cadastro começa com 14 dias grátis');
select assert_true(public.acesso_ativo(), 'dentro do teste gratuito o acesso está ativo');
update public.perfis set teste_ate = now() + interval '10 years', plano = 'anual', assinatura_ate = now() + interval '10 years';
select assert_true((select plano from public.perfis) = 'teste' and (select assinatura_ate from public.perfis) is null and (select teste_ate from public.perfis) < now() + interval '15 days', 'professor não consegue estender o teste nem se dar assinatura');
-- 4) CPF não pode ser trocado
update public.perfis set cpf = '11144477735', nome = 'Ana S. Souza';
select assert_true((select cpf from public.perfis) = '52998224725' and (select nome from public.perfis) = 'Ana S. Souza', 'CPF não muda; nome pode mudar');
-- 5) outra professora não vê o perfil da Ana
select pg_temp.como('22222222-2222-2222-2222-222222222222', 'bbbbbbbb-0000-0000-0000-000000000002', 'aal1');
select assert_true((select count(*) from public.perfis) = 0, 'outra conta não vê dados alheios');
-- 6) sessão da Ana em OUTRO aparelho sem código: não vê
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'cccccccc-0000-0000-0000-000000000003', 'aal1');
select assert_true((select count(*) from public.perfis) = 0, 'mesma conta em sessão não confirmada não vê nada');
reset role;
-- 7) com 2 etapas ativada, sessão confirmada mas aal1 não vê; aal2 vê
insert into auth.mfa_factors (user_id, status) values ('11111111-1111-1111-1111-111111111111', 'verified');
set role authenticated;
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'aal1');
select assert_true((select count(*) from public.perfis) = 0, 'com 2 etapas ativada, sem o código do app não vê');
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'aal2');
select assert_true((select count(*) from public.perfis) = 1, 'com senha + e-mail + app autenticador vê os próprios dados');
-- 8) professor não consegue confirmar a própria sessão (só o servidor)
do $$ begin
  insert into public.sessoes_verificadas (session_id, user_id) values ('dddddddd-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111');
  raise exception 'FALHA: navegador confirmou a sessão';
exception when insufficient_privilege then raise notice 'PASS só o servidor pode confirmar sessões';
end $$;
-- 9) não registra eventos de segurança falsos
do $$ begin
  insert into public.eventos_seguranca (user_id, tipo) values ('11111111-1111-1111-1111-111111111111', 'login');
  raise exception 'FALHA: evento falso aceito';
exception when insufficient_privilege then raise notice 'PASS eventos de segurança só pelo servidor';
end $$;
reset role;
-- 9b) teste vencido: acesso inativo; servidor grava assinatura e o acesso volta
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
update public.perfis set teste_ate = now() - interval '1 day' where id = '11111111-1111-1111-1111-111111111111';
set role authenticated;
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'aal2');
select assert_true(not public.acesso_ativo(), 'depois dos 14 dias, sem assinatura, o acesso fica inativo');
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', false);
update public.perfis set plano = 'mensal', assinatura_ate = now() + interval '30 days';
set role authenticated;
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'aal2');
select assert_true(public.acesso_ativo(), 'com assinatura gravada pelo servidor, o acesso volta');
reset role;
-- 9c) celular repetido não cria outra conta
insert into auth.users values ('33333333-3333-3333-3333-333333333333', 'cai@escola.br');
insert into public.sessoes_verificadas (session_id, user_id) values ('eeeeeeee-0000-0000-0000-000000000005', '33333333-3333-3333-3333-333333333333');
set role authenticated;
select pg_temp.como('33333333-3333-3333-3333-333333333333', 'eeeeeeee-0000-0000-0000-000000000005', 'aal1');
do $$ begin
  insert into public.perfis (id, nome, email, telefone, cpf, uf, municipio, municipio_ibge, escola_inep, escola_nome)
  values ('33333333-3333-3333-3333-333333333333', 'Caio Lima', 'x@x.com', '(64) 99999-9999', '111.444.777-35', 'GO', 'Rio Verde', 5218805, 52000001, 'Escola A');
  raise exception 'FALHA: celular repetido aceito';
exception when unique_violation then raise notice 'PASS celular repetido não cria outra conta';
end $$;
do $$ begin
  insert into public.perfis (id, nome, email, telefone, cpf, uf, municipio, municipio_ibge, escola_inep, escola_nome)
  values ('33333333-3333-3333-3333-333333333333', 'Caio Lima', 'x@x.com', '(64) 98888-7777', '529.982.247-25', 'GO', 'Rio Verde', 5218805, 52000001, 'Escola A');
  raise exception 'FALHA: CPF repetido aceito';
exception when unique_violation then raise notice 'PASS CPF repetido não cria outra conta (nem outro teste grátis)';
end $$;
reset role;
-- 10) CPF duplicado e consulta de disponibilidade
set role anon;
select assert_true(public.cpf_disponivel('111.444.777-35'), 'CPF livre aparece disponível');
select assert_true(not public.cpf_disponivel('529.982.247-25'), 'CPF já cadastrado aparece indisponível');
select assert_true(not public.telefone_disponivel('(64) 99999-9999') and public.telefone_disponivel('(64) 97777-6666'), 'consulta de celular já cadastrado');
do $$ begin perform count(*) from public.perfis; raise exception 'FALHA: visitante leu perfis';
exception when insufficient_privilege then raise notice 'PASS visitante sem login não lê nada'; end $$;
reset role;
-- 11) RLS sempre ligado
select assert_true((select bool_and(relrowsecurity and relforcerowsecurity) from pg_class where oid in ('public.perfis'::regclass, 'public.sessoes_verificadas'::regclass, 'public.eventos_seguranca'::regclass)), 'RLS ligado e forçado nas 3 tabelas');
set role dono;
select set_config('request.jwt.claims', '', false);
select assert_true((select count(*) from public.eventos_seguranca) = 0, 'nem o dono das tabelas lê os eventos sem política (RLS forçado)');
select assert_true(public.cpf_disponivel('000.000.001-91') is not null, 'funções internas continuam funcionando com o RLS forçado');
reset role;
do $$ begin
  alter table public.perfis disable row level security;
  raise exception 'FALHA: RLS foi desligado';
exception when raise_exception then
  if sqlerrm like 'FALHA%' then raise; end if;
  raise notice 'PASS desligar o RLS é recusado pela trava';
end $$;
do $$ begin
  alter table public.perfis no force row level security;
  raise exception 'FALHA: RLS deixou de ser forçado';
exception when raise_exception then
  if sqlerrm like 'FALHA%' then raise; end if;
  raise notice 'PASS deixar de forçar o RLS também é recusado';
end $$;
set role dono;
create table public.tabela_nova_teste (id int);
reset role;
select assert_true((select relrowsecurity and relforcerowsecurity from pg_class where oid = 'public.tabela_nova_teste'::regclass), 'tabela nova já nasce com RLS ligado e forçado');
drop table public.tabela_nova_teste;
-- dono do projeto (SQL Editor / Table Editor do Supabase, acesso direto) pode liberar um plano
select set_config('request.jwt.claims', '', false);
set role dono;
update public.perfis set plano = 'anual', assinatura_ate = '2099-12-31' where id = '11111111-1111-1111-1111-111111111111';
reset role;
select assert_true((select plano from public.perfis where id = '11111111-1111-1111-1111-111111111111') = 'anual', 'dono do projeto libera um plano pelo painel do Supabase');
-- o servidor (service_role) consegue gravar a sessão confirmada e ler o plano
set role service_role;
insert into public.sessoes_verificadas (session_id, user_id) values ('cccccccc-0000-0000-0000-000000000009', '11111111-1111-1111-1111-111111111111') on conflict (session_id) do nothing;
select assert_true((select count(*) from public.perfis where id = '11111111-1111-1111-1111-111111111111') = 1, 'servidor (chave secreta) grava sessões e lê o plano');
reset role;
-- 12) projetos compartilhados por link
insert into public.sessoes_verificadas (session_id, user_id) values ('ffffffff-0000-0000-0000-00000000000c', '22222222-2222-2222-2222-222222222222') on conflict do nothing;
set role authenticated;
select pg_temp.como('22222222-2222-2222-2222-222222222222', 'ffffffff-0000-0000-0000-00000000000c', 'aal1');
insert into public.compartilhamentos (origem, tipo, titulo, visibilidade, conteudo, dono, token, visualizacoes)
values ('doc-1', 'doc', 'Apostila privada', 'link', '{"blocks":[]}', '11111111-1111-1111-1111-111111111111', 'abc', 999);
insert into public.compartilhamentos (origem, tipo, titulo, visibilidade, conteudo) values ('deck-1', 'deck', 'Slides públicos', 'publico', '{"slides":[]}');
select assert_true((select dono from public.compartilhamentos where origem = 'doc-1') = '22222222-2222-2222-2222-222222222222', 'compartilhamento sempre fica em nome de quem criou');
select assert_true((select token ~ '^[0-9a-f]{64}$' and visualizacoes = 0 from public.compartilhamentos where origem = 'doc-1'), 'token aleatório gerado pelo banco (o navegador não escolhe)');
update public.compartilhamentos set token = 'trocado', visualizacoes = 5000 where origem = 'doc-1';
select assert_true((select token <> 'trocado' and visualizacoes = 0 from public.compartilhamentos where origem = 'doc-1'), 'token e visualizações não podem ser alterados');
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'aal2');
select assert_true((select count(*) from public.compartilhamentos) = 0, 'outra conta não vê nem lista os compartilhamentos alheios');
update public.compartilhamentos set titulo = 'invadido';
delete from public.compartilhamentos;
reset role;
select assert_true((select count(*) from public.compartilhamentos where titulo <> 'invadido') = 2, 'outra conta não altera nem apaga compartilhamentos alheios');
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
do $$ begin perform 1 from public.compartilhamentos; raise exception 'FALHA: visitante leu a tabela'; exception when insufficient_privilege then raise notice 'PASS visitante não lê a tabela de compartilhamentos'; end $$;
select assert_true((select titulo from public.ver_compartilhamento((select token from public.projetos_publicos('', 10) limit 1))) = 'Slides públicos', 'projeto público abre pelo link sem login');
select assert_true((select count(*) from public.projetos_publicos('', 10)) = 1, 'galeria mostra só os projetos públicos');
select assert_true((select count(*) from public.ver_compartilhamento('0000000000000000000000000000000000000000000000000000000000000000')) = 0, 'link inventado não abre nada');
reset role;
select assert_true((select titulo from public.ver_compartilhamento((select token from public.compartilhamentos where origem = 'doc-1'))) = 'Apostila privada', 'projeto privado abre com o link certo');
select assert_true((select visualizacoes from public.compartilhamentos where origem = 'doc-1') = 1, 'visualizações contadas');
set role authenticated;
select pg_temp.como('22222222-2222-2222-2222-222222222222', 'ffffffff-0000-0000-0000-00000000000c', 'aal1');
update public.compartilhamentos set ativo = false where origem = 'doc-1';
reset role;
select assert_true((select count(*) from public.ver_compartilhamento((select token from public.compartilhamentos where origem = 'doc-1'))) = 0, 'link desativado pelo dono deixa de abrir');
select assert_true((select bool_and(relrowsecurity and relforcerowsecurity) from pg_class where oid = 'public.compartilhamentos'::regclass), 'RLS ligado e forçado nos compartilhamentos');

-- 13) materiais salvos na conta (sincronização entre aparelhos)
set role authenticated;
select pg_temp.como('22222222-2222-2222-2222-222222222222', 'ffffffff-0000-0000-0000-00000000000c', 'aal1');
insert into public.dados_usuario (chave, valor, dono) values ('doc:abc', '{"id":"abc","updated":1}', '11111111-1111-1111-1111-111111111111');
insert into public.dados_usuario (chave, valor) values ('decks', '[{"id":"d1"}]');
select assert_true((select dono from public.dados_usuario where chave = 'doc:abc') = '22222222-2222-2222-2222-222222222222', 'material salvo sempre fica na conta de quem salvou');
insert into public.dados_usuario (chave, valor) values ('doc:abc', '{"id":"abc","updated":2}')
  on conflict (dono, chave) do update set valor = excluded.valor, apagado = excluded.apagado;
select assert_true((select valor->>'updated' from public.dados_usuario where chave = 'doc:abc') = '2', 'salvar de novo atualiza a mesma linha');
update public.dados_usuario set apagado = true where chave = 'decks';
select assert_true((select valor is null and apagado from public.dados_usuario where chave = 'decks'), 'excluir marca o item como apagado para os outros aparelhos');
do $$ begin insert into public.dados_usuario (chave, valor) values ('chave inválida!', '1'); raise exception 'FALHA: chave inválida aceita'; exception when check_violation then raise notice 'PASS chave com caracteres estranhos é recusada'; end $$;
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'aal2');
select assert_true((select count(*) from public.dados_usuario) = 0, 'outra conta não vê os materiais alheios');
update public.dados_usuario set valor = '"invadido"';
delete from public.dados_usuario;
select pg_temp.como('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-0000-0000-0000-0000000000ff', 'aal1');
select assert_true((select count(*) from public.dados_usuario) = 0, 'sessão sem código do e-mail não vê os materiais');
reset role;
select assert_true((select count(*) from public.dados_usuario where valor::text <> '"invadido"' or valor is null) = 2, 'outra conta não altera nem apaga materiais alheios');
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
do $$ begin perform 1 from public.dados_usuario; raise exception 'FALHA: visitante leu os materiais'; exception when insufficient_privilege then raise notice 'PASS visitante não lê os materiais salvos'; end $$;
reset role;
select assert_true((select bool_and(relrowsecurity and relforcerowsecurity) from pg_class where oid in ('public.dados_usuario'::regclass, 'public.acessos_liberados'::regclass)), 'RLS ligado e forçado nos materiais e nos acessos liberados');

-- 14) acesso vitalício liberado pelo dono do projeto
set role authenticated;
select pg_temp.como('22222222-2222-2222-2222-222222222222', 'ffffffff-0000-0000-0000-00000000000c', 'aal1');
do $$ begin perform 1 from public.acessos_liberados; raise exception 'FALHA: professor leu os acessos liberados'; exception when insufficient_privilege then raise notice 'PASS professor não lê a lista de acessos liberados'; end $$;
do $$ begin insert into public.acessos_liberados (email) values ('bia@escola.br'); raise exception 'FALHA: professor se deu acesso vitalício'; exception when insufficient_privilege then raise notice 'PASS professor não consegue se dar acesso vitalício'; end $$;
reset role;
select set_config('request.jwt.claims', '', false);  -- SQL Editor: sem sessão de professor
set role dono;
insert into public.acessos_liberados (email) values ('ana@escola.br') on conflict do nothing;
reset role;
select assert_true((select plano = 'vitalicio' and assinatura_ate > now() + interval '900 years' from public.perfis where id = '11111111-1111-1111-1111-111111111111'), 'liberar o e-mail de quem já tem conta dá acesso vitalício na hora');
set role dono;
insert into public.acessos_liberados (email) values ('cai@escola.br') on conflict do nothing;
reset role;
select assert_true((select count(*) from public.perfis where plano = 'vitalicio') >= 1, 'acessos vitalícios gravados');

-- 15) administração do site: só administradores com sessão confirmada alteram textos e fotos
insert into auth.users values ('44444444-4444-4444-4444-444444444444', 'dona@aulaviva.com.br') on conflict do nothing;
select set_config('request.jwt.claims', '', false);
set role dono;
insert into public.administradores (email) values ('dona@aulaviva.com.br') on conflict do nothing;
insert into public.site_conteudo (chave, valor) values ('aviso', '{"texto":"Bem-vindos"}') on conflict (chave) do nothing;
reset role;
set role anon;
select pg_temp.como('', '', '');
select assert_true((select valor->>'texto' from public.site_conteudo where chave = 'aviso') = 'Bem-vindos', 'visitante lê o conteúdo público do site');
do $$ begin insert into public.site_conteudo (chave, valor) values ('x', '{}'); raise exception 'FALHA: visitante alterou o site'; exception when insufficient_privilege then raise notice 'PASS visitante não altera o site'; end $$;
select assert_true(not public.eh_admin(), 'visitante não é administrador');
reset role;
set role authenticated;
select pg_temp.como('22222222-2222-2222-2222-222222222222', 'ffffffff-0000-0000-0000-00000000000c', 'aal1');
select assert_true(not public.eh_admin(), 'professor comum não é administrador');
do $$ begin insert into public.site_conteudo (chave, valor) values ('vitrine', '{"titulo":"hack"}'); raise exception 'FALHA: professor alterou o site'; exception when insufficient_privilege then raise notice 'PASS professor comum não altera o site'; end $$;
update public.site_conteudo set valor = '{"texto":"hack"}' where chave = 'aviso';
select assert_true((select valor->>'texto' from public.site_conteudo where chave = 'aviso') = 'Bem-vindos', 'professor comum não muda textos existentes');
do $$ begin perform 1 from public.administradores; raise exception 'FALHA: professor leu a lista de administradores'; exception when insufficient_privilege then raise notice 'PASS professor não vê quem é administrador'; end $$;
do $$ begin insert into public.administradores (email) values ('bia@escola.br'); raise exception 'FALHA: professor virou administrador'; exception when insufficient_privilege then raise notice 'PASS professor não consegue virar administrador'; end $$;
-- proprietária entra só com e-mail e senha (sem código no e-mail)
reset role;
set role authenticated;
select pg_temp.como('44444444-4444-4444-4444-444444444444', 'dddddddd-0000-0000-0000-00000000000d', 'aal1');
select assert_true(public.eh_admin(), 'administradora entra só com e-mail e senha');
insert into public.site_conteudo (chave, valor) values ('vitrine', '{"titulo":"Nova vitrine"}') on conflict (chave) do update set valor = excluded.valor;
update public.site_conteudo set valor = '{"texto":"Promoção de dezembro"}' where chave = 'aviso';
select assert_true((select valor->>'texto' from public.site_conteudo where chave = 'aviso') = 'Promoção de dezembro', 'administradora altera os textos do site');
select assert_true((select atualizado_por from public.site_conteudo where chave = 'aviso') = '44444444-4444-4444-4444-444444444444', 'fica registrado quem alterou');
select assert_true((select count(*) from public.site_conteudo_historico where chave = 'aviso' and valor->>'texto' = 'Bem-vindos') = 1, 'versão anterior guardada para desfazer');
reset role;
set role authenticated;
select pg_temp.como('22222222-2222-2222-2222-222222222222', 'ffffffff-0000-0000-0000-00000000000c', 'aal1');
select assert_true((select count(*) from public.site_conteudo_historico) = 0, 'professor comum não vê o histórico');
reset role;
reset role;
insert into auth.mfa_factors (user_id, status) values ('44444444-4444-4444-4444-444444444444', 'verified');
set role authenticated;
select pg_temp.como('44444444-4444-4444-4444-444444444444', 'dddddddd-0000-0000-0000-00000000000d', 'aal1');
select assert_true(not public.eh_admin(), 'com 2 etapas ativada, só a senha não basta');
select pg_temp.como('44444444-4444-4444-4444-444444444444', 'dddddddd-0000-0000-0000-00000000000d', 'aal2');
select assert_true(public.eh_admin(), 'com 2 etapas ativada e o código do app, a administradora entra');
reset role;
select assert_true((select bool_and(relrowsecurity and relforcerowsecurity) from pg_class where oid in ('public.administradores'::regclass, 'public.site_conteudo'::regclass, 'public.site_conteudo_historico'::regclass)), 'RLS ligado e forçado nas tabelas da administração');

select 'TODOS OS TESTES DO BANCO PASSARAM' as resultado;
