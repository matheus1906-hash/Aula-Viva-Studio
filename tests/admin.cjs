// Painel da administração (/admin) e conteúdo editável no site, com o Supabase simulado.
const { chromium } = require("playwright"); const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const root = path.join(__dirname, "..", "dist/site");
let fails = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
const types = { ".html": "text/html", ".json": "application/json", ".js": "text/javascript", ".mjs": "text/javascript", ".webp": "image/webp" };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }).listen(8852);
/* PNG 2x2 válido para o envio de foto */
function png() {
  const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(2, 0); ihdr.writeUInt32BE(2, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.from([0, 255, 0, 0, 0, 255, 0, 0, 0, 0, 255, 255, 255, 0]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: "pt-BR" });
  const SB = "https://teste123.supabase.co";
  const ADMIN = "anzawedding@aulavivastudio.vercel.app", PW = "senha-de-teste-123";
  const st = { db: {}, hist: [], fotos: [], logins: [], uploads: 0, deleted: [], upserts: [] };
  const json = (route, o, status = 200) => route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(o) });
  let who = null;
  const conta = (route) => json(route, { ativo: true, url: SB, anon: "sb_publishable_teste" });
  await ctx.route("http://localhost:8852/api/conta", conta);
  await ctx.route("https://aulavivastudio.vercel.app/api/conta", conta);
  await ctx.route(SB + "/**", async (route) => {
    const req = route.request(), u = new URL(req.url()), p = u.pathname, m = req.method();
    if (m === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
    const auth = req.headers()["authorization"] || "";
    const isAdmin = auth === "Bearer tok-admin";
    const body = () => { try { return JSON.parse(req.postData() || "{}"); } catch (e) { return {}; } };
    if (p === "/auth/v1/token" && u.searchParams.get("grant_type") === "password") {
      const bd = body(); st.logins.push(bd.email);
      if (bd.email === ADMIN && bd.password === PW) { who = "admin"; return json(route, { access_token: "tok-admin", refresh_token: "r1", expires_in: 3600, user: { id: "a1", email: ADMIN, factors: [] } }); }
      if (bd.email === "prof@escola.br" && bd.password === PW) { who = "prof"; return json(route, { access_token: "tok-prof", refresh_token: "r2", expires_in: 3600, user: { id: "p1", email: "prof@escola.br" } }); }
      return json(route, { error_code: "invalid_credentials", msg: "Invalid login credentials" }, 400);
    }
    if (p === "/auth/v1/logout") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" } });
    if (p === "/rest/v1/rpc/eh_admin") return json(route, isAdmin);
    if (p === "/rest/v1/site_conteudo" && m === "GET") return json(route, Object.entries(st.db).map(([chave, r]) => ({ chave, valor: r.valor, atualizado_em: r.em })));
    if (p === "/rest/v1/site_conteudo" && m === "POST") {
      if (!isAdmin) return json(route, { message: "new row violates row-level security policy" }, 403);
      ok(/merge-duplicates/.test(req.headers()["prefer"] || "") && u.searchParams.get("on_conflict") === "chave", "salvar usa upsert pela chave");
      const rows = body(); const out = rows.map((r) => { if (st.db[r.chave]) st.hist.unshift({ id: st.hist.length + 1, chave: r.chave, valor: st.db[r.chave].valor, salvo_em: new Date().toISOString() }); st.db[r.chave] = { valor: r.valor, em: new Date().toISOString() }; st.upserts.push(r.chave); return { chave: r.chave, valor: r.valor, atualizado_em: st.db[r.chave].em }; });
      return json(route, out, 201);
    }
    if (p === "/rest/v1/site_conteudo" && m === "DELETE") { const k = (u.searchParams.get("chave") || "").replace(/^eq\./, ""); delete st.db[k]; return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" } }); }
    if (p === "/rest/v1/site_conteudo_historico") return json(route, isAdmin ? st.hist.filter((x) => "eq." + x.chave === u.searchParams.get("chave")) : []);
    if (p === "/storage/v1/object/list/site-fotos") return json(route, isAdmin ? st.fotos.map((name) => ({ name, created_at: new Date().toISOString() })) : []);
    if (p.startsWith("/storage/v1/object/site-fotos/") && m === "POST") {
      if (!isAdmin) return json(route, { message: "Unauthorized" }, 403);
      const name = decodeURIComponent(p.split("/").pop()); st.fotos.unshift(name); st.uploads++;
      ok(/^image\/(webp|jpeg)$/.test(req.headers()["content-type"]), "foto enviada já convertida no aparelho (" + req.headers()["content-type"] + ")");
      return json(route, { Key: "site-fotos/" + name });
    }
    if (p === "/storage/v1/object/site-fotos" && m === "DELETE") { const bd = body(); st.deleted.push(...bd.prefixes); st.fotos = st.fotos.filter((f) => !bd.prefixes.includes(f)); return json(route, []); }
    if (p.startsWith("/storage/v1/object/public/site-fotos/")) return route.fulfill({ status: 200, contentType: "image/png", headers: { "access-control-allow-origin": "*" }, body: png() });
    return json(route, {});
  });
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message)); p.on("dialog", (d) => d.accept());
  await p.goto("http://localhost:8852/admin/"); await p.waitForSelector("#ad-user");
  ok((await p.getAttribute('meta[name="robots"]', "content")) === "noindex,nofollow", "painel fora dos buscadores (noindex)");
  const msg = () => p.textContent(".msg.bad").catch(() => "");
  await p.fill("#ad-user", "anzawedding"); await p.fill("#ad-pw", "errada"); await p.click("button[type=submit]");
  await p.waitForFunction(() => /incorretos/.test(document.querySelector(".msg.bad").textContent), null, { timeout: 8000 }).catch(() => {});
  ok(/Usuário ou senha incorretos/.test(await msg()), "senha errada é recusada");
  ok(st.logins[0] === ADMIN, "usuário sem @ vira o e-mail da administração (" + st.logins[0] + ")");
  await p.fill("#ad-user", "prof@escola.br"); await p.fill("#ad-pw", PW); await p.click("button[type=submit]");
  await p.waitForFunction(() => /permissão/.test((document.querySelector(".msg.bad") || {}).textContent || ""), null, { timeout: 8000 }).catch(() => {});
  ok(/não tem permissão/.test(await msg()), "conta de professor não entra no painel");
  await p.fill("#ad-user", "AnzaWedding "); await p.fill("#ad-pw", PW); await p.click("button[type=submit]");
  await p.waitForSelector("nav.tabs", { timeout: 8000 }).catch(() => {});
  ok(await p.locator("nav.tabs").isVisible(), "administradora entra com usuário e senha, sem código por e-mail");
  ok(!(await p.evaluate(() => JSON.stringify(sessionStorage) + JSON.stringify(localStorage))).includes(PW), "a senha não fica guardada no navegador");

  /* tela de entrada: título, destaque e foto nova */
  await p.fill('label:has-text("Título") >> nth=0 >> input', "Bem-vindos à AulaViva da Anza");
  await p.locator(".item.text input").first().fill("Tudo pronto para a sua aula");
  await p.click("text=+ Adicionar foto");
  await p.waitForSelector("dialog[open]"); await p.waitForFunction(() => document.querySelectorAll("dialog .lib img").length >= 6, null, { timeout: 8000 }).catch(() => {});
  ok((await p.locator("dialog .lib img").count()) >= 6, "seletor mostra as fotos originais do site");
  await p.setInputFiles("dialog input[type=file]", { name: "festa.png", mimeType: "image/png", buffer: png() });
  await p.waitForFunction(() => !document.querySelector("dialog[open]"), null, { timeout: 8000 }).catch(() => {});
  ok(st.uploads === 1, "foto enviada para a pasta site-fotos");
  ok((await p.locator(".item img.thumb").count()) === 7, "foto nova entra na vitrine (7 fotos)");
  await p.locator('.item:has(img.thumb) >> nth=6 >> label:has-text("Título") input').fill("Nossa equipe");
  await p.locator(".item:has(img.thumb) >> nth=6 >> button[aria-label='Mover para cima']").click();
  await p.click("text=Salvar tela de entrada");
  await p.waitForFunction(() => /Salvo/.test(document.querySelector(".msg").textContent), null, { timeout: 8000 }).catch(() => {});
  const vit = st.db.vitrine && st.db.vitrine.valor;
  ok(vit && vit.titulo === "Bem-vindos à AulaViva da Anza" && vit.destaques[0] === "Tudo pronto para a sua aula", "textos da vitrine salvos");
  ok(vit && vit.fotos.length === 7 && vit.fotos[5].titulo === "Nossa equipe" && /^https:\/\/teste123\.supabase\.co\/storage\/v1\/object\/public\/site-fotos\/foto-/.test(vit.fotos[5].src), "foto nova salva com endereço público e na ordem escolhida");

  /* aviso */
  await p.click("nav.tabs >> text=Aviso no topo");
  await p.check("text=Mostrar o aviso");
  await p.fill("textarea", "Promoção de dezembro: 20% no plano anual!");
  await p.fill('input[type=url]', "javascript:alert(1)");
  await p.click("text=Salvar aviso no topo");
  ok(/https/.test(await p.textContent(".msg")), "link inseguro no aviso é recusado");
  await p.fill('input[type=url]', "https://aulavivastudio.vercel.app/planos.html");
  await p.selectOption("#f-cor", "laranja");
  await p.click("text=Salvar aviso no topo");
  await p.waitForFunction(() => /Salvo/.test(document.querySelector(".msg").textContent), null, { timeout: 8000 }).catch(() => {});
  ok(st.db.aviso && st.db.aviso.valor.ativo && st.db.aviso.valor.cor === "laranja", "aviso salvo");

  /* quem somos, galeria e contato */
  await p.click("nav.tabs >> text=Quem somos");
  await p.check("text=Mostrar \"Quem somos\" no site");
  await p.fill("textarea", "Somos uma empresa de Goiás.\n\nFeito por professoras para professoras.");
  await p.click("text=Salvar quem somos");
  await p.waitForFunction(() => /Salvo/.test(document.querySelector(".msg").textContent), null, { timeout: 8000 }).catch(() => {});
  await p.click("nav.tabs >> text=Galeria");
  await p.check("text=Mostrar a galeria no site");
  await p.click("text=+ Adicionar fotos"); await p.waitForSelector("dialog[open] .lib button.pick");
  await p.locator("dialog .lib button.pick").first().click(); await p.locator("dialog .lib button.pick").nth(2).click();
  await p.click("dialog >> text=Fechar");
  ok((await p.locator(".item img.thumb").count()) === 2, "duas fotos na galeria");
  await p.locator(".item input").first().fill("Formatura 2026");
  await p.click("text=Salvar galeria");
  await p.waitForFunction(() => /Salvo/.test(document.querySelector(".msg").textContent), null, { timeout: 8000 }).catch(() => {});
  ok(st.db.galeria && st.db.galeria.valor.fotos.length === 2 && st.db.galeria.valor.fotos[0].legenda === "Formatura 2026", "galeria salva com legenda");
  await p.click("nav.tabs >> text=Contato");
  await p.fill('input[type=tel]', "(62) 98888-7777"); await p.fill('input[type=email]', "contato@exemplo.com.br"); await p.fill('label:has-text("Instagram") input', "@aulaviva.studio");
  await p.click("text=Salvar contato");
  await p.waitForFunction(() => /Salvo/.test(document.querySelector(".msg").textContent), null, { timeout: 8000 }).catch(() => {});

  /* histórico: salvar de novo guarda a versão anterior, que pode voltar */
  await p.click("nav.tabs >> text=Tela de entrada");
  await p.fill('label:has-text("Título") >> nth=0 >> input', "Título trocado");
  await p.click("text=Salvar tela de entrada");
  await p.waitForFunction(() => /Salvo/.test(document.querySelector(".msg").textContent), null, { timeout: 8000 }).catch(() => {});
  await p.click("nav.tabs >> text=Histórico");
  await p.selectOption("#f-hist", "vitrine");
  await p.waitForSelector("text=Usar esta versão", { timeout: 8000 }).catch(() => {});
  await p.click("text=Usar esta versão");
  ok((await p.inputValue('label:has-text("Título") >> nth=0 >> input')) === "Bem-vindos à AulaViva da Anza", "histórico devolve a versão anterior para revisar");
  await p.click("text=Salvar tela de entrada");
  await p.waitForFunction(() => /Salvo/.test(document.querySelector(".msg").textContent), null, { timeout: 8000 }).catch(() => {});

  /* fotos: apagar */
  await p.click("nav.tabs >> text=Fotos");
  await p.waitForSelector(".lib figure", { timeout: 8000 }).catch(() => {});
  ok((await p.locator(".lib figure").count()) === 1, "biblioteca de fotos lista o envio");

  /* o site mostra o conteúdo novo */
  const s = await ctx.newPage(); s.on("pageerror", (e) => errs.push(e.message));
  await s.goto("http://localhost:8852/"); await s.waitForSelector(".auth-show h1", { timeout: 15000 });
  ok((await s.textContent(".auth-show h1")) === "Bem-vindos à AulaViva da Anza", "site mostra o título editado");
  ok(/Tudo pronto para a sua aula/.test(await s.textContent(".auth-feats")), "site mostra o destaque editado");
  ok(await s.locator(".site-aviso.cor-laranja").isVisible() && /Promoção de dezembro/.test(await s.textContent(".site-aviso")), "aviso aparece no topo");
  ok((await s.getAttribute(".site-aviso a", "href")) === "https://aulavivastudio.vercel.app/planos.html", "link do aviso");
  ok((await s.locator(".auth-frame img").count()) === 7 && /supabase\.co/.test(await s.getAttribute(".auth-frame img >> nth=5", "src")), "vitrine com a foto enviada");
  ok(/Goiás/.test(await s.textContent(".site-sobre")) && (await s.locator(".site-sobre p").count()) === 2, "Quem somos com dois parágrafos");
  ok((await s.locator(".site-galeria img").count()) === 2 && /Formatura 2026/.test(await s.textContent(".site-galeria")), "galeria aparece");
  ok((await s.getAttribute('.site-contato a[href^="https://wa.me/"]', "href")) === "https://wa.me/5562988887777", "WhatsApp com DDI");
  ok((await s.getAttribute('.site-contato a[href^="https://instagram.com/"]', "href")) === "https://instagram.com/aulaviva.studio", "Instagram");
  await s.click(".site-aviso-x"); ok(!(await s.locator(".site-aviso").count()), "aviso pode ser fechado");

  /* conteúdo malicioso no banco não vira link perigoso nem HTML */
  st.db.aviso = { valor: { ativo: true, texto: "<img src=x onerror=alert(1)>", link: "javascript:alert(1)", cor: "x" } };
  st.db.contato = { valor: { site: "javascript:alert(1)", instagram: "a\"><script>", email: "x" } };
  st.db.vitrine = { valor: { titulo: "<b>oi</b>", fotos: [{ src: "javascript:alert(1)", titulo: "x" }, { src: "http://inseguro.com/a.png", titulo: "y" }] } };
  const s2 = await ctx.newPage(); s2.on("pageerror", (e) => errs.push(e.message));
  await s2.goto("http://localhost:8852/"); await s2.waitForSelector(".auth-show h1", { timeout: 15000 });
  ok((await s2.textContent(".auth-show h1")) === "<b>oi</b>" && !(await s2.locator(".auth-show h1 b").count()), "texto do banco aparece como texto, nunca HTML");
  ok(!(await s2.locator(".site-aviso a").count()) && !(await s2.locator(".site-aviso img").count()), "aviso sem link javascript: e sem HTML");
  ok(!(await s2.locator(".auth-frame").count()), "fotos com endereço inseguro são ignoradas");
  ok(!(await s2.locator('.site-contato a[href^="javascript"]').count()), "contato sem links inseguros");

  /* sem Supabase (versão offline): textos originais */
  const off = await b.newContext({ locale: "en-US" }); const o = await off.newPage(); o.on("pageerror", (e) => errs.push(e.message));
  await off.route("**/api/conta", (r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"ativo":false}' }));
  await o.goto("http://localhost:8852/"); await o.waitForSelector(".auth-show h1", { timeout: 15000 });
  ok(/Welcome/.test(await o.textContent(".auth-show h1")), "sem conteúdo salvo, o título padrão segue traduzido (" + (await o.textContent(".auth-show h1")) + ")");
  ok((await o.locator(".auth-frame img").count()) === 6, "sem conteúdo salvo, as 6 fotos originais");

  ok(!errs.length, "sem erros de JavaScript " + errs.join(" | "));
  await b.close(); srv.close();
  console.log(fails ? fails + " FALHA(S)" : "admin: tudo certo"); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
