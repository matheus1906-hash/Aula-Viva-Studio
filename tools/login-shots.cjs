// Gera as imagens da vitrine da tela de entrada a partir do app atual, em alta resolução.
// Uso: node build.mjs && node tools/login-shots.cjs   (grava data/login/1.webp ... 6.webp)
const { chromium } = require("playwright"); const path = require("path"), fs = require("fs"), http = require("http");
const root = path.join(__dirname, "..");
const out = path.join(root, "data/login"); fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(root, "dist", decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "content-type": f.endsWith(".json") ? "application/json" : f.endsWith(".txt") ? "text/plain; charset=utf-8" : "text/html; charset=utf-8" }); r.end(d); } }); }).listen(8797);
const DOC = JSON.stringify({ title: "O ciclo da água", subtitle: "Apostila de Ciências · 5º ano", blocks: [
  { type: "heading", text: "Introdução", level: 1 }, { type: "paragraph", text: "Toda a água do planeta está em movimento: ela **evapora** dos rios e oceanos, forma as nuvens e volta à superfície como chuva. Esse caminho sem fim é o ciclo da água." },
  { type: "callout", style: "definicao", title: "Definição", text: "**Evaporação** é a passagem da água do estado líquido para o gasoso, com o calor do Sol." },
  { type: "heading", text: "As etapas do ciclo", level: 1 }, { type: "paragraph", text: "Com o calor, o vapor sobe, esfria e se condensa em gotinhas que formam as nuvens. Quando as gotas ficam pesadas, caem como chuva, granizo ou neve." },
  { type: "table", rows: [["Etapa", "O que acontece"], ["Evaporação", "A água vira vapor com o calor do Sol"], ["Condensação", "O vapor esfria e forma nuvens"], ["Precipitação", "A água volta como chuva"]] },
  { type: "callout", style: "curiosidade", title: "Você sabia?", text: "A água que você bebe hoje pode ter passado por um dinossauro!" }] });
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: "pt-BR", colorScheme: "light", reducedMotion: "reduce" });
  await ctx.route("https://fonts.**", (r) => r.abort());
  await ctx.route("https://aulavivastudio.vercel.app/api/ia", async (r) => {
    /* resposta da IA simulada, devagar, para fotografar a criação ao vivo no meio */
    const chunks = ["data: " + JSON.stringify({ engine: "groq", choices: [{ delta: { content: "" } }] }) + "\n\n"];
    const cut = Math.floor(DOC.length * 0.82);
    for (let i = 0; i < cut; i += 30) chunks.push("data: " + JSON.stringify({ choices: [{ delta: { content: DOC.slice(i, Math.min(i + 30, cut)) } }] }) + "\n\n");
    await new Promise((res) => setTimeout(res, 200));
    r.fulfill({ contentType: "text/event-stream", headers: { "access-control-allow-origin": "*" }, body: chunks.join("") });
  });
  await ctx.route("https://**", (r) => r.request().url().includes("/api/ia") ? r.fallback() : r.abort());
  await ctx.addInitScript(() => {
    localStorage.setItem("av:profile", JSON.stringify({ lang: "pt", name: "Ana Souza", theme: "light" }));
    localStorage.setItem("av:homeTipSeen", "1"); localStorage.setItem("av:motionOff", "true");
    localStorage.setItem("av:aicfg", JSON.stringify({ active: "groq", keys: {}, models: {}, base: {} }));
  });
  const p = await ctx.newPage();
  const base = "http://localhost:8797/aulaviva-studio.html";
  const go = async (hash) => { await p.evaluate((h) => { document.querySelectorAll(".toast").forEach((t) => t.remove()); location.hash = h; }, hash); await p.waitForTimeout(1200); };
  const save = async (n) => {
    await p.evaluate(() => document.querySelectorAll(".toast, .home-tip").forEach((t) => t.remove()));
    const png = await p.screenshot();
    /* PNG 2880x1800 -> WebP 2240x1400 de boa qualidade, com o codificador do próprio navegador */
    const webp = await p.evaluate(async (b64) => {
      const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
      const c = document.createElement("canvas"); c.width = 2240; c.height = 1400;
      const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL("image/webp", 0.86).split(",")[1];
    }, png.toString("base64"));
    fs.writeFileSync(path.join(out, n + ".webp"), Buffer.from(webp, "base64"));
    console.log(n + ".webp", Math.round(Buffer.from(webp, "base64").length / 1024) + " KB");
  };
  await p.goto(base); await p.waitForTimeout(800);
  const guest = p.locator("text=Explorar sem criar conta"); if (await guest.count()) { await guest.first().click(); await p.waitForTimeout(800); }
  // 1. criação ao vivo
  /* a IA "escreve" aos poucos e a foto é tirada no meio, com a folha sendo montada */
  await p.evaluate((doc) => {
    AV.AI.document = (req, opts) => new Promise(() => { let i = 0; const t = setInterval(() => { i += 45; opts.onText({ text: doc.slice(0, i) }); if (i > doc.length * 0.86) clearInterval(t); }, 25); });
    AV.liveCreate({ kind: "apostila", topic: "O ciclo da água", subject: "Ciências", level: "5º ano do Ensino Fundamental", lang: "pt", bncc: [] });
  }, DOC);
  await p.waitForTimeout(2600); await save(1);
  await p.keyboard.press("Escape"); await p.evaluate(() => AV.closeDialogs && AV.closeDialogs()); await p.waitForTimeout(400);
  // 2. vídeos animados: estúdio com um modelo
  await go("animacao"); await p.locator("text=Usar modelo").first().click().catch(() => {}); await p.waitForTimeout(1500); await save(2);
  // 3. livros
  await go("acervo"); await p.waitForTimeout(1500); await save(3);
  // 4. editor com prévia
  await p.evaluate(async () => { const m = (await AV.loadModelos()).find((x) => /ciclo da água/i.test(x.title)) || (await AV.loadModelos())[0]; const d = JSON.parse(JSON.stringify(m.doc)); d.id = AV.uid(); AV.openDoc(d); });
  await p.waitForTimeout(1500); await save(4);
  // 5. atividades prontas
  await go("atividades"); await p.waitForTimeout(1200); await save(5);
  // 6. estúdio de fontes
  await go("estudio"); await p.waitForTimeout(1200); await save(6);
  await b.close(); srv.close();
})();
