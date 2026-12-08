// Materiais salvos na conta: o que é criado num aparelho aparece no outro ao entrar (Supabase simulado).
const { chromium } = require("playwright"); const http = require("http"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..", "dist/site");
let fails = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
const types = { ".html": "text/html", ".json": "application/json", ".js": "text/javascript", ".mjs": "text/javascript" };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }).listen(8852);
(async () => {
  const b = await chromium.launch(); const errs = [];
  const SB = "https://teste123.supabase.co";
  const users = { "ana@escola.br": "Lousa-Verde#2026x" };
  const rows = new Map(); let clock = 0; let plano = "teste"; let patched = null;
  const stamp = () => new Date(Date.UTC(2026, 0, 1) + (++clock) * 1000).toISOString();
  const json = (route, o, status = 200) => route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(o) });
  const tok = (sid) => "h." + Buffer.from(JSON.stringify({ sub: "u-1", session_id: sid, aal: "aal1" })).toString("base64url") + ".s";
  async function device(name) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: "pt-BR" });
    let sid = name + "-0", n = 0; const verified = new Set();
    await ctx.route("https://aulavivastudio.vercel.app/api/conta", (route) => {
      if (route.request().method() === "GET") return json(route, { ativo: true, url: SB, anon: "anon-key" });
      const body = JSON.parse(route.request().postData());
      if (body.acao === "enviar-codigo") return json(route, { enviado: true, email: "an***@escola.br" });
      if (body.acao === "verificar-codigo") { if (body.codigo !== "246810") return json(route, { message: "Código incorreto." }, 400); verified.add(sid); return json(route, { verificada: true }); }
      return json(route, {});
    });
    await ctx.route(SB + "/**", (route) => {
      const req = route.request(), u = new URL(req.url()), p = u.pathname, body = req.postData() ? JSON.parse(req.postData()) : {};
      if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
      if (p === "/rest/v1/rpc/sessao_verificada") return json(route, verified.has(sid));
      if (p === "/auth/v1/token" && u.searchParams.get("grant_type") === "password") { if (users[body.email] !== body.password) return json(route, { msg: "Invalid login credentials" }, 400); sid = name + "-" + (++n); return json(route, { access_token: tok(sid), refresh_token: "r", expires_in: 3600, user: { id: "u-1", email: body.email, user_metadata: { nome: "Ana" } } }); }
      if (p === "/auth/v1/token") return json(route, { access_token: tok(sid), refresh_token: "r", expires_in: 3600 });
      if (p === "/auth/v1/user") return json(route, { id: "u-1", email: "ana@escola.br", user_metadata: { nome: "Ana" }, factors: [] });
      if (p === "/rest/v1/perfis" && req.method() === "PATCH") { patched = body; return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" } }); }
      if (p === "/rest/v1/perfis") return json(route, [{ plano, teste_ate: new Date(Date.now() + 5 * 864e5).toISOString(), assinatura_ate: plano === "vitalicio" ? "2999-12-31T23:59:59+00:00" : null, nome: "Ana", email: "ana@escola.br", telefone: "64999998888", cpf: "52998224725", uf: "GO", municipio: "Rio Verde", municipio_ibge: 5218805, escola_nome: "Escola", escola_inep: 52000001 }]);
      if (p === "/rest/v1/dados_usuario") {
        if (!verified.has(sid)) return json(route, { message: "permission denied" }, 403);
        if (req.method() === "POST") {
          const out = body.map((r) => { const row = { chave: r.chave, valor: r.apagado ? null : r.valor, apagado: !!r.apagado, atualizado_em: stamp() }; rows.set(r.chave, row); return { chave: row.chave, atualizado_em: row.atualizado_em }; });
          return json(route, out, 201);
        }
        const since = (u.searchParams.get("atualizado_em") || "").replace(/^gt\./, "");
        const off = +(u.searchParams.get("offset") || 0), lim = +(u.searchParams.get("limit") || 1000);
        const list = [...rows.values()].filter((r) => !since || r.atualizado_em > since).sort((a, b) => (a.atualizado_em < b.atualizado_em ? -1 : 1));
        return json(route, list.slice(off, off + lim));
      }
      if (p.startsWith("/auth/v1/logout")) return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" } });
      return json(route, {});
    });
    const page = await ctx.newPage(); page.on("pageerror", (e) => errs.push(name + ": " + e.message));
    return { ctx, page };
  }
  async function login(page, pw = "Lousa-Verde#2026x") {
    await page.goto("http://localhost:8852/"); await page.waitForSelector("#cd-email");
    await page.fill("#cd-email", "ana@escola.br"); await page.fill("#cd-pw", pw); await page.click(".auth-go");
    await page.waitForSelector("#cd-code"); await page.fill("#cd-code", "246810"); await page.click(".auth-go").catch(() => {});
    await page.waitForSelector("text=Fazer depois", { timeout: 8000 }).then(() => page.click("text=Fazer depois")).catch(() => {});
    await page.waitForSelector(".auth", { state: "detached", timeout: 15000 });
  }
  const A = await device("A");
  await login(A.page);
  ok(!(await A.page.locator("text=código de recuperação").count()), "entrar não mostra mais código de recuperação");
  await A.page.evaluate(() => {
    const d = { id: "doc-aula1", meta: { title: "Apostila do sistema solar", kind: "apostila" }, blocks: [] };
    AV.Store.put(d);
    AV.LS.set("decks", [{ id: "deck-1", title: "Slides das plantas", slides: [{}], updated: Date.now() }]);
    AV.LS.set("aicfg", { keys: { openai: "sk-segredo" } });
  });
  await A.page.waitForFunction(() => AV.Nuvem.status === "salvo" && !Object.values(AV.Nuvem.st.keys).some((e) => e.d), null, { timeout: 10000 }).catch(() => {});
  ok(rows.has("doc:doc-aula1") && rows.get("doc:doc-aula1").valor.meta.title === "Apostila do sistema solar", "material criado vai para a conta");
  ok(rows.has("decks") && rows.has("index"), "slides e lista de materiais vão para a conta");
  ok(!rows.has("aicfg"), "chaves de IA não saem do aparelho");

  /* outro aparelho, nunca usado: entra e encontra tudo */
  const B = await device("B");
  await login(B.page);
  const got = await B.page.evaluate(() => ({ doc: (AV.Store.get("doc-aula1") || { meta: {} }).meta.title, decks: (AV.LS.get("decks", []) || []).map((d) => d.title) }));
  ok(got.doc === "Apostila do sistema solar", "outro aparelho: o material aparece ao entrar");
  ok(got.decks.includes("Slides das plantas"), "outro aparelho: os slides aparecem ao entrar");
  await B.page.evaluate(() => (location.hash = "inicio")); await B.page.waitForTimeout(500);
  ok(/Apostila do sistema solar/.test(await B.page.locator("main").innerText()), "outro aparelho: o material está na tela inicial");

  /* editar no B e voltar ao A: a mudança aparece */
  await B.page.evaluate(() => { const d = AV.Store.get("doc-aula1"); d.meta.title = "Apostila do sistema solar (revisada)"; AV.Store.put(d); AV.Store.put({ id: "doc-b", meta: { title: "Prova de frações", kind: "prova" }, blocks: [] }); });
  await B.page.waitForFunction(() => !Object.values(AV.Nuvem.st.keys).some((e) => e.d), null, { timeout: 10000 }).catch(() => {});
  await A.page.evaluate(async () => { AV.Nuvem.lastSync = 0; await AV.Nuvem.push(); const n = await AV.Nuvem.pull(); return n; });
  await A.page.evaluate(() => { AV.Store.docs.clear(); (AV.LS.get("index", []) || []).forEach((id) => { const d = AV.LS.get("doc:" + id); if (d) AV.Store.docs.set(id, d); }); });
  const a2 = await A.page.evaluate(() => AV.Store.list().map((d) => d.meta.title));
  ok(a2.includes("Apostila do sistema solar (revisada)") && a2.includes("Prova de frações"), "voltar ao primeiro aparelho traz o que foi feito no outro");

  /* excluir no A some no B */
  await A.page.evaluate(() => AV.Store.remove("doc-b"));
  await A.page.waitForFunction(() => !Object.values(AV.Nuvem.st.keys).some((e) => e.d), null, { timeout: 10000 }).catch(() => {});
  ok(rows.get("doc:doc-b").apagado, "excluir marca o material como apagado na conta");

  /* senha trocada ("Esqueci minha senha"): entra com a senha nova, sem código, e tudo volta da conta */
  const C = await device("C");
  await login(C.page, "Lousa-Verde#2026x");                    /* aparelho C criou a cópia local com a senha antiga */
  await C.ctx.clearCookies();
  await C.page.evaluate(() => { localStorage.removeItem("av:sb"); indexedDB.deleteDatabase("aulaviva"); });
  users["ana@escola.br"] = "Lousa-Nova#2027y";
  await login(C.page, "Lousa-Nova#2027y");
  const c = await C.page.evaluate(() => AV.Store.list().map((d) => d.meta.title));
  ok(!(await C.page.locator("text=código de recuperação").count()) && c.includes("Apostila do sistema solar (revisada)") && !c.includes("Prova de frações"), "senha trocada: entra direto, sem código, com os materiais da conta (" + c.join(", ") + ")");

  /* acesso vitalício aparece nas configurações */
  plano = "vitalicio";
  await B.page.evaluate(() => (location.hash = "config")); await B.page.waitForSelector("text=Acesso vitalício", { timeout: 8000 }).catch(() => {});
  ok(await B.page.locator("text=Acesso vitalício").count() > 0, "configurações mostram o acesso vitalício");
  /* trocar a instituição depois do cadastro */
  await B.page.click("#cd-trocar-escola"); await B.page.waitForSelector(".ovl #cd-uf");
  await B.page.waitForFunction(() => document.querySelector(".ovl #cd-mun").options.length > 200, null, { timeout: 10000 }).catch(() => {});
  await B.page.fill(".ovl #cd-escola", "universidade"); await B.page.click(".ovl .cd-filtros button:has-text('Faculdades e universidades')"); await B.page.waitForTimeout(300);
  await B.page.locator(".ovl .cd-opt").first().click(); await B.page.click("#cd-salvar-escola"); await B.page.waitForTimeout(500);
  ok(patched && patched.municipio === "Rio Verde" && patched.escola_inep > 90000000, "configurações: troca a instituição por uma universidade da mesma cidade");
  ok(!errs.length, "sem erros de página " + errs.join(" | "));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
