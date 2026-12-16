# Ligar as contas institucionais (Supabase)

Enquanto as contas não estão ligadas, o site funciona como antes (conta local no aparelho).
Depois destes passos, o login passa a exigir **senha + código enviado ao e-mail** (e o **app autenticador**
para quem ativar a verificação em 2 etapas), e o cadastro pede **nome, e-mail, celular, CPF e instituição** (base do INEP).

Tempo estimado: 20 minutos. Tudo é gratuito para começar.

## 1. Criar o projeto

1. Entre em <https://supabase.com> → **New project**.
2. Nome: `aulaviva`. Região: **South America (São Paulo)**. Crie uma senha forte para o banco e guarde.

## 2. Criar as tabelas e as regras de segurança

1. No projeto: **SQL Editor → New query**.
2. Cole todo o conteúdo de [`supabase/schema.sql`](../supabase/schema.sql) e clique em **Run**.
   Deve aparecer "Success". Pode rodar de novo sem problema.

## 3. Configurar o login

Em **Authentication**:

| Onde | O que fazer |
|---|---|
| **Sign In / Providers → Email** | Ligado. **Confirm email**: ligado. **Secure email change**: ligado. **Email OTP length**: 6. **Email OTP expiration**: 600 segundos |
| **Sign In / Providers** | Desligue os outros provedores e **Allow anonymous sign-ins** |
| **Policies → Passwords** (ou *Password security*) | Mínimo **10** caracteres, exigir **letras maiúsculas, minúsculas, números e símbolos**; ligue **Prevent use of leaked passwords** se o seu plano permitir |
| **Multi-Factor** | **TOTP (app autenticador)**: ligado |
| **URL Configuration** | **Site URL**: `https://aulavivastudio.vercel.app` |
| **Rate Limits** | Deixe os padrões (já limitam envios e tentativas) |

### Modelos de e-mail (código de 6 números)

Em **Authentication → Emails → Templates**, troque o texto destes três modelos para usar o código (`{{ .Token }}`):

**Confirm signup**: assunto `Seu código de cadastro no AulaViva Studio`

```html
<h2>Bem-vindo(a) ao AulaViva Studio</h2>
<p>Seu código de confirmação é:</p>
<p style="font-size:28px;letter-spacing:6px"><b>{{ .Token }}</b></p>
<p>Ele vale por 10 minutos. Se você não pediu este cadastro, ignore este e-mail.</p>
```

**Magic Link**: assunto `Seu código de acesso ao AulaViva Studio`

```html
<p>Alguém (provavelmente você) entrou na sua conta do AulaViva Studio com a senha correta.</p>
<p>Para concluir o login, digite o código:</p>
<p style="font-size:28px;letter-spacing:6px"><b>{{ .Token }}</b></p>
<p>Se não foi você, troque a sua senha imediatamente.</p>
```

**Reset Password**: assunto `Código para criar uma nova senha no AulaViva Studio`

```html
<p>Seu código para criar uma nova senha é:</p>
<p style="font-size:28px;letter-spacing:6px"><b>{{ .Token }}</b></p>
<p>Se você não pediu, ignore este e-mail: sua senha continua a mesma.</p>
```

### Envio de e-mails (SMTP), obrigatório para professores de fora da equipe

O envio padrão do Supabase **só entrega para os e-mails dos membros da sua equipe** no Supabase e tem limite baixíssimo.
Configure um SMTP em **Authentication → Emails → SMTP Settings**. Opções gratuitas para começar:

- **Resend** (<https://resend.com>, 3.000 e-mails/mês grátis): crie a conta, verifique um domínio e use
  host `smtp.resend.com`, porta `465`, usuário `resend`, senha = a sua API key.
- **Brevo** (300 e-mails/dia grátis): host `smtp-relay.brevo.com`, porta `587`, usuário e senha SMTP do painel.
- **Gmail institucional (Google Workspace)**: host `smtp.gmail.com`, porta `465`, usuário = o e-mail, senha = uma *senha de app*.

Remetente sugerido: `AulaViva Studio <nao-responda@SEU-DOMINIO>`.

## 4. Ligar no Vercel

Em **Supabase → Project Settings → API Keys**, copie a **Project URL** e as duas chaves. Servem os dois formatos:
**Publishable key** (`sb_publishable_...`) ou a clássica **anon public**, e **Secret key** (`sb_secret_...`) ou a clássica **service_role**.

No **Vercel → projeto aulavivastudio → Settings → Environment Variables**, adicione (Production):

| Key | Value | Tipo |
|---|---|---|
| `SUPABASE_URL` | a Project URL (`https://xxxx.supabase.co`) | Config |
| `SUPABASE_ANON_KEY` | a **Publishable key** (`sb_publishable_...`) ou a **anon public** | Config |
| `SUPABASE_SERVICE_ROLE_KEY` | a **Secret key** (`sb_secret_...`) ou a **service_role** | **Secret** (nunca coloque no código) |

Depois: **Deployments → último deploy → Redeploy**.

Opcional:

| Key | Para quê |
|---|---|
| `IA_REQUIRE_LOGIN=0` | deixar a IA usável sem login (por padrão, com contas ligadas, a IA exige login confirmado) |
| `IA_LIMIT_GLOBAL_DAY=3000` | teto diário de pedidos à IA para o site inteiro |

## 5. Conferir

1. Abra o site: a tela de entrada mostra **"Entrar na sua conta"** e **"Criar conta de professor"**.
2. Cadastre-se: escolha estado, cidade e escola; confirme com o código que chegou no e-mail.
3. Ative a verificação em 2 etapas e leia o QR code com o Google Authenticator.
4. Em **Configurações**, veja **Conta institucional e segurança** e o **Escudo de segurança**.

## Teste gratuito de 14 dias e contas únicas

- Todo cadastro começa com **14 dias grátis**, contados pelo relógio do servidor. O professor não consegue alterar a data.
- **E-mail, CPF e celular são únicos**: a mesma pessoa não cria outra conta (nem ganha outro teste grátis).
- Depois dos 14 dias, sem assinatura, a IA responde "Assine um plano" (os materiais continuam salvos).
- Para liberar uma assinatura (até existir o pagamento on-line), rode no **SQL Editor** do Supabase, trocando o e-mail e a data:

  ```sql
  begin;
  set local role service_role;
  select set_config('request.jwt.claims', '{"role":"service_role"}', true);
  update public.perfis
  set plano = 'anual', assinatura_ate = '2027-12-31'   -- 'mensal' ou 'anual' e a data de vencimento
  where email = 'professor@escola.br';
  commit;
  select email, plano, assinatura_ate from public.perfis where email = 'professor@escola.br';
  ```

  O comando age como o servidor do site (chave secreta); pelo site, o professor nunca consegue mudar o próprio plano.

## RLS sempre ligado

O `schema.sql` deixa o **RLS (Row Level Security) ligado e forçado** em todas as tabelas e instala uma trava no banco:

- qualquer comando que **desligue** o RLS (ou deixe de forçá-lo) é **recusado**;
- toda **tabela nova** criada no esquema `public` já nasce com o RLS ligado e forçado.

No painel do Supabase, em **Table Editor**, cada tabela deve aparecer como **RLS enabled**. Nunca clique em "Disable RLS":
o próprio banco vai recusar. Para mudar quem pode ver o quê, ajuste as políticas (Policies), nunca desligue o RLS.

## Como a segurança funciona

- A senha nunca passa pelo nosso servidor: o navegador fala direto com o Supabase.
- Depois da senha, o servidor (`api/conta.js`) envia o código ao e-mail **da conta** e só marca a sessão como
  confirmada quando o código certo volta. O banco (Row Level Security) **recusa qualquer leitura ou gravação**
  de sessões não confirmadas; com 2 etapas ativas, exige também o código do app (nível `aal2`).
- CPF validado e único; o CPF não pode ser alterado depois do cadastro.
- Cada professor só vê os próprios dados. A chave `service_role` fica só no Vercel.
- Os materiais continuam criptografados no aparelho (AES-256-GCM), com a mesma senha da conta.

## Projetos compartilhados por link

O professor manda só o link do material ou da apresentação (`#ver/<token>`), sem baixar arquivo.

- **Privado**: só abre quem tiver o link (token aleatório de 64 caracteres).
- **Público**: abre pelo link e também aparece em **Projetos públicos**.
- O dono pode atualizar com a versão atual, desativar ou excluir o link a qualquer momento.
- Quem recebe abre sem conta e pode criar uma conta para fazer uma cópia (se o autor permitir).

Banco: tabela `public.compartilhamentos` (RLS ligado e forçado; cada professor só mexe nos próprios) e as funções
`ver_compartilhamento(token)` e `projetos_publicos(busca, limite)`. Para ativar, rode o `supabase/schema.sql`
inteiro de novo no SQL Editor (ele é idempotente e não apaga dados).

## Materiais salvos na conta (sincronização entre aparelhos)

Tudo o que o professor cria (materiais, slides, vídeos, fontes, conversas, agenda e perfil) fica guardado
na tabela `public.dados_usuario`, com RLS forçado: só a própria pessoa, com a sessão confirmada pelo código
do e-mail, lê e grava as suas linhas. Ao entrar em outro aparelho ou navegador, tudo aparece como estava.
Não existe mais código de recuperação: se a senha for trocada em "Esqueci minha senha", a cópia local é
refeita e os materiais voltam da conta. As chaves de IA de cada pessoa continuam só no aparelho.

## Acesso vitalício

Rode `supabase/liberar-acesso.sql` no SQL Editor trocando o e-mail. Quem já tem conta recebe o acesso na
hora; quem ainda vai se cadastrar com esse e-mail já entra com o acesso vitalício.

## Base de instituições (cadastro e configurações)

`data/escolas/<UF>.json` traz todas as instituições de ensino do Brasil, por estado e cidade (5.570 municípios):
escolas de educação básica do Censo Escolar (em atividade e paralisadas; redes federal, estadual, municipal e
privada) e todas as instituições de ensino superior do Censo da Educação Superior (universidades, centros
universitários, faculdades, institutos federais e CEFETs, públicas e privadas), em cada cidade onde têm sede ou
curso presencial. Para atualizar com um Censo novo:

```bash
python3 -I tools/escolas-gerar.py microdados_ed_basica_<ano>.csv microdados_censo_da_educacao_superior_<ano>.zip data/escolas
```

Instituições do ensino superior usam o código `90000000 + código e-MEC`; instituições digitadas à mão
("Minha instituição não está na lista") ficam com o código 0.

## Administração do site (/admin)

A proprietária edita os textos da tela de entrada, as fotos da vitrine, um aviso no topo, "Quem somos",
uma galeria de fotos, os contatos e o destaque da tela inicial em **https://aulavivastudio.vercel.app/admin/**.
A entrada é só com usuário e senha (sem código por e-mail). Toda permissão é conferida no banco:
RLS forçado em `site_conteudo`, `site_conteudo_historico` e `administradores`, e a função `eh_admin()`.

1. Rode o `supabase/schema.sql` atualizado no SQL Editor (cria as tabelas, as regras e a pasta pública de fotos `site-fotos`).
2. Em **Authentication → Users → Add user**, crie a conta com o e-mail `<usuario>@aulavivastudio.vercel.app`,
   a senha escolhida e **Auto Confirm User** marcado. No painel, basta digitar `<usuario>` (sem o domínio).
3. Dê a permissão de administração no SQL Editor:
   ```sql
   insert into public.administradores (email) values ('<usuario>@aulavivastudio.vercel.app') on conflict do nothing;
   ```
4. Para tirar a permissão: `delete from public.administradores where email = '<usuario>@aulavivastudio.vercel.app';`

A senha nunca fica no código nem no GitHub: só no Supabase. Para mais segurança, a conta pode ligar a
verificação em duas etapas (aplicativo autenticador); com ela ligada, o painel pede o código do aplicativo.
As 30 últimas versões de cada parte ficam no Histórico do painel.
