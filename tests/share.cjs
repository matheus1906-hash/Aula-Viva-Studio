// Compartilhar por link: quem recebe abre sem conta (documento e slides), professor cria/atualiza/desativa o link, galeria pública.
const { chromium } = require("playwright"); const path = require("path"), fs = require("fs"), http = require("http");
const root = path.join(__dirname, "..");
let fails = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
const srv = http.createServer((q, r) => { const f = path.join(root, "dist", decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "content-type": f.endsWith(".json") ? "application/json" : "text/html; charset=utf-8" }); r.end(d); } }); }).listen(8787);
const SB = "https://abcdefghij.supabase.co", T1 = "a".repeat(64), T2 = "b".repeat(64);
const DOC = { id: "d1", kind: "apostila", meta: { title: "Ciclo da água", subject: "Ciências", theme: "Azul escolar" }, blocks: [{ type: "heading", text: "O ciclo da água", level: 1 }, { type: "paragraph", text: "A água evapora, condensa e precipita." }] };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 }, locale: "pt-BR" });
  const rows = []; let deckData = null;
  const json = (route, o, status = 200) => route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(o) });
  await ctx.route("**/api/conta**", (r) => r.request().method() === "GET" ? json(r, { ativo: true, url: SB, anon: "sb_publishable_teste" }) : json(r, {}));
  await ctx.route(SB + "/**", async (route) => {
    const req = route.request(), u = new URL(req.url()), body = req.postData() ? JSON.parse(req.postData()) : {};
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
    if (u.pathname === "/rest/v1/rpc/ver_compartilhamento") {
      if (body.p_token === T1) return json(route, [{ titulo: "Ciclo da água", tipo: "doc", autor: "Profa. Ana", disciplina: "Ciências", visibilidade: "link", permitir_copia: true, conteudo: DOC, visualizacoes: 3 }]);
      if (body.p_token === T2 && deckData) return json(route, [{ titulo: "Slides do ciclo", tipo: "deck", autor: "", disciplina: "", visibilidade: "publico", permitir_copia: false, conteudo: deckData, visualizacoes: 1 }]);
      return json(route, []);
    }
    if (u.pathname === "/rest/v1/rpc/projetos_publicos") return json(route, [{ token: T2, titulo: "Slides do ciclo", tipo: "deck", autor: "Prof. Beto", disciplina: "Ciências", visualizacoes: 7 }]);
    if (u.pathname === "/rest/v1/compartilhamentos") {
      if (req.method() === "GET") return json(route, rows.filter((r) => r.origem === (u.searchParams.get("origem") || "").replace("eq.", "")));
      if (req.method() === "POST") { const r = Object.assign({ id: "s1", token: T1, visualizacoes: 0 }, body); rows.push(r); return json(route, [r], 201); }
      if (req.method() === "PATCH") { Object.assign(rows[0], body); return json(route, [rows[0]]); }
      if (req.method() === "DELETE") { rows.length = 0; return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" } }); }
    }
    return json(route, {});
  });
  // 1) visitante sem conta abre o link de um documento
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto("http://localhost:8787/site/index.html#ver/" + T1);
  await p.waitForSelector(".share-view h1", { timeout: 20000 });
  ok((await p.locator(".auth").count()) === 0, "quem recebe o link abre sem precisar entrar");
  ok((await p.textContent(".share-view h1")) === "Ciclo da água" && await p.locator(".share-body .paper >> text=A água evapora").isVisible(), "documento compartilhado aparece na plataforma");
  ok(await p.locator(".share-cta").isVisible() && await p.locator("text=Criar conta e fazer uma cópia").isVisible(), "convite para criar conta e fazer uma cópia");
  ok(/Profa\. Ana/.test(await p.textContent(".share-head")), "mostra o autor");
  // 2) link inválido ou desativado
  await p.evaluate((t) => (location.hash = "ver/" + t), "c".repeat(64)); await p.waitForTimeout(800);
  ok(await p.locator("text=não está mais disponível").isVisible(), "link desativado avisa que não está disponível");
  // 3) professor (conta ativa simulada) cria o link de um documento
  await p.evaluate(() => { AV.Conta.active = () => true; AV.Conta.request = async (path, o) => { const r = await fetch("https://abcdefghij.supabase.co" + path, { method: (o && o.method) || "GET", headers: { "content-type": "application/json" }, body: o && o.body ? JSON.stringify(o.body) : undefined }); return r.status === 204 ? null : r.json(); }; AV.Conta.userName = () => "Profa. Ana"; });
  await p.evaluate((d) => AV.Share.shareDoc(d), DOC);
  await p.waitForSelector(".share-dlg >> text=Criar link");
  await p.click(".share-opt:has-text('Público')");
  await p.click(".share-dlg button:has-text('Criar link')");
  await p.waitForSelector(".share-dlg input[readonly]");
  const link = await p.inputValue(".share-dlg input[readonly]");
  ok(link.endsWith("#ver/" + T1), "link criado: " + link);
  ok(rows[0] && rows[0].visibilidade === "publico" && rows[0].permitir_copia === true && rows[0].autor === "Profa. Ana" && rows[0].conteudo.blocks.length === 2, "link guarda visibilidade, cópia, autor e conteúdo");
  ok(await p.locator(".share-dlg a:has-text('WhatsApp')").isVisible() && await p.locator(".share-dlg img[alt='QR code do link']").isVisible(), "opções para mandar (WhatsApp, e-mail, Classroom, QR code)");
  await p.click(".share-dlg button:has-text('Desativar o link')"); await p.waitForTimeout(300);
  ok(rows[0].ativo === false, "professor desativa o link");
  await p.keyboard.press("Escape");
  // 4) slides compartilhados e galeria pública
  deckData = await p.evaluate(() => AV.slides.fromTemplate(AV.SLIDE_MODELOS[0]));
  await p.evaluate(() => (location.hash = "comunidade")); await p.waitForSelector(".share-gal .tile");
  ok(await p.locator(".share-gal >> text=Slides do ciclo").isVisible(), "galeria de projetos públicos lista os compartilhados");
  await p.click(".share-gal .tile"); await p.waitForSelector(".share-slides .share-slide");
  ok((await p.locator(".share-slides .share-slide").count()) >= 1, "slides compartilhados aparecem em miniaturas");
  await p.click(".share-head button:has-text('Apresentar')"); await p.waitForSelector(".sl-present");
  ok(await p.locator(".sl-present").isVisible(), "quem recebe pode apresentar os slides");
  await p.keyboard.press("Escape");
  ok(!(await p.locator("text=fazer uma cópia").count()), "sem permissão de cópia, o botão de cópia não aparece");
  ok(!errs.length, "sem erros de página " + errs.join(" | "));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
