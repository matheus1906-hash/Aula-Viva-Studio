-- Liberar acesso vitalício para um e-mail (rode no SQL Editor do Supabase, depois do schema.sql).
-- Vale para quem já tem conta (libera na hora) e para quem ainda vai se cadastrar com esse e-mail.
-- Troque o e-mail abaixo e clique em Run.
insert into public.acessos_liberados (email) values (lower('email-da-pessoa@exemplo.com')) on conflict do nothing;

-- conferir quem tem acesso vitalício:
-- select email, plano, assinatura_ate from public.perfis where plano = 'vitalicio';
