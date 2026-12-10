// Testa o ditado por voz em todo o site e as perguntas da IA antes de criar algo grande: node tests/voz.cjs
const { chromium } = require("playwright"); const path = require("path");
const root = path.join(__dirname, ".."); const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) process.exitCode = 1; };
const DOC = JSON.stringify({ title: "Projeto Água", subtitle: "5º ano", blocks: [
  { type: "heading", text: "Justificativa", level: 1 }, { type: "paragraph", text: "A água é essencial para a vida e para a comunidade." },
  { type: "heading", text: "Objetivos", level: 1 }, { type: "bullets", items: ["Explicar o ciclo da água.", "Propor ações de economia."] },
  { type: "heading", text: "Etapas", level: 1 }, { type: "table", rows: [["Semana", "Ação"], ["1", "Pesquisa"], ["2", "Experimento"]] },
  { type: "heading", text: "Avaliação", level: 1 }, { type: "paragraph", text: "Rubrica com três níveis e autoavaliação." },
  { type: "heading", text: "Produto final", level: 1 }, { type: "paragraph", text: "Feira de ciências aberta às famílias." },
  { type: "heading", text: "Referências", level: 1 }, { type: "paragraph", text: "BNCC (MEC, 2018)." } ] });
const QS = JSON.stringify({ perguntas: [{ q: "Quantas semanas o projeto deve durar?", opcoes: ["2 semanas", "4 semanas", "1 bimestre"], multi: false }, { q: "Qual o produto final?", opcoes: ["Feira de ciências", "Campanha na escola", "Vídeo"], multi: true }] });
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 }, locale: "pt-BR" });
  await ctx.route("https://fonts.**", (r) => r.abort());
  const calls = [];
  await ctx.route("https://aulavivastudio.vercel.app/api/ia", async (r) => {
    const body = JSON.parse(r.request().postData() || "{}"); calls.push(body);
    const prompt = JSON.stringify(body.messages || "");
    const content = /perguntas rápidas/.test(prompt) ? QS : /Habilidades oficiais da BNCC/.test(prompt) ? JSON.stringify({ codes: ["EF05CI01"] }) : DOC;
    if (!body.stream) return r.fulfill({ json: { text: content, engine: "groq" }, headers: { "access-control-allow-origin": "null" } });
    r.fulfill({ contentType: "text/event-stream", headers: { "access-control-allow-origin": "null" }, body: "data: " + JSON.stringify({ engine: "groq", choices: [{ delta: { content: "" } }] }) + "\n\ndata: " + JSON.stringify({ choices: [{ delta: { content } }] }) + "\n\ndata: [DONE]\n\n" });
  });
  /* reconhecimento de voz simulado: o teste "fala" chamando window.__falar(texto) */
  await ctx.addInitScript(() => {
    localStorage.setItem("av:profile", JSON.stringify({ lang: "pt" }));
    localStorage.setItem("av:aicfg", JSON.stringify({ active: "groq", keys: {}, models: {}, base: {} }));
    class FakeSR { constructor() { window.__sr = this; this.started = false; } start() { this.started = true; window.__srStarts = (window.__srStarts || 0) + 1; } stop() { this.started = false; setTimeout(() => this.onend && this.onend(), 0); } abort() { this.stop(); } }
    window.webkitSpeechRecognition = FakeSR; window.SpeechRecognition = FakeSR;
    window.__falar = (t, final = true) => { const sr = window.__sr; const res = [{ transcript: t }]; res.isFinal = final; sr.onresult({ resultIndex: 0, results: [res] }); };
  });
  const p = await ctx.newPage();
  await p.route("**/api/conta**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{\"ativo\":false}" }));
  p.on("pageerror", (e) => errs.push(e.message));
  await p.goto("file://" + path.join(root, "dist/aulaviva-studio-standalone.html")); await p.click("text=Explorar sem criar conta"); await p.waitForSelector("#hero-q");

  // 1) microfone aparece ao tocar em qualquer campo e escreve o que é falado
  await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.waitForTimeout(300);
  ok(!(await p.isVisible(".voz-fab")), "microfone escondido sem campo em foco");
  await p.focus("#hero-q"); await p.waitForSelector(".voz-fab:not([hidden])");
  ok(true, "microfone aparece ao focar o campo do pedido");
  await p.click(".voz-fab"); await p.waitForFunction(() => window.__sr && window.__sr.started);
  ok(await p.evaluate(() => window.__sr && window.__sr.started && window.__sr.lang === "pt-BR"), "começa a ouvir em português do Brasil");
  ok((await p.getAttribute(".voz-fab", "aria-pressed")) === "true", "botão indica que está ouvindo");
  await p.evaluate(() => window.__falar("projeto sobre o ciclo", false));
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + "/microfone.png", clip: { x: 0, y: 150, width: 1280, height: 450 } });
  ok(/projeto sobre o ciclo/.test(await p.innerText(".voz-bolha")), "mostra a fala parcial enquanto a pessoa fala");
  await p.evaluate(() => window.__falar("projeto sobre a água vírgula com feira de ciências"));
  ok((await p.inputValue("#hero-q")) === "Projeto sobre a água, com feira de ciências", "fala vira texto com pontuação e maiúscula (" + (await p.inputValue("#hero-q")) + ")");
  await p.evaluate(() => window.__falar("para o 5º ano de ciências"));
  ok((await p.inputValue("#hero-q")) === "Projeto sobre a água, com feira de ciências para o 5º ano de ciências", "continua no ponto do cursor, com espaço");
  await p.evaluate(() => window.__falar("de ciências"));
  await p.evaluate(() => window.__falar("apagar"));
  ok((await p.inputValue("#hero-q")) === "Projeto sobre a água, com feira de ciências para o 5º ano de ciências", "\"apagar\" desfaz o último trecho");
  ok(await p.evaluate(() => window.__srStarts === 1), "um único reconhecimento ativo");

  // 2) "enviar" cria; pedido grande (projeto): a IA faz perguntas antes
  await p.evaluate(() => window.__falar("enviar"));
  await p.waitForSelector(".saber-q", { timeout: 15000 }).catch(async (e) => { await p.screenshot({ path: "/tmp/claude-0/-home-user-aula-viva-studio/0573d516-bfe2-5258-975c-378fb5cb4c35/scratchpad/voz-fail.png" }); console.log("calls", calls.length, calls.map((c) => JSON.stringify(c.messages).slice(0, 200))); throw e; });
  ok((await p.getAttribute(".voz-fab", "aria-pressed")) !== "true", "\"enviar\" encerra o ditado");
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + "/perguntas.png" });
  ok((await p.locator(".saber-q").count()) === 2, "projeto: a IA faz 2 perguntas com opções");
  await p.click(".saber-q >> nth=0 >> text=4 semanas");
  await p.click(".saber-q >> nth=1 >> text=Feira de ciências"); await p.click(".saber-q >> nth=1 >> text=Vídeo");
  await p.fill("#saber-o0", "com saída de campo");
  await p.click("text=Criar com essas respostas");
  await p.waitForSelector("text=Abrir no editor", { timeout: 20000 });
  const gen = calls.map((c) => JSON.stringify(c.messages)).find((m) => /Tema:/.test(m)) || "";
  ok(/Respostas do professor/.test(gen) && /4 semanas; com saída de campo/.test(gen) && /Feira de ciências; Vídeo/.test(gen), "as respostas vão para o pedido à IA");
  ok(/REFERÊNCIAS PEDAGÓGICAS/.test(gen) && /PROJETO EDUCACIONAL/.test(gen), "o pedido leva a base de conhecimento pedagógico do tipo");
  await p.click("text=Abrir no editor");

  // 3) funciona em outros campos (chat) e no botão do próprio chat; Configurações desliga
  await p.evaluate(() => (location.hash = "chat")); await p.waitForSelector("#chat-in");
  await p.click(".composer .btn.icon"); await p.waitForFunction(() => window.__sr && window.__sr.started);
  await p.evaluate(() => window.__falar("monte uma sequência didática ponto final"));
  ok((await p.inputValue("#chat-in")) === "Monte uma sequência didática.", "microfone do chat escreve na caixa de mensagem");
  await p.evaluate(() => window.__falar("parar")); await p.waitForTimeout(100);
  ok((await p.getAttribute(".composer .btn.icon", "aria-pressed")) === "false", "\"parar\" encerra o ditado no chat");
  await p.evaluate(() => (location.hash = "config")); await p.waitForSelector("#cfg-voz");
  ok(await p.isChecked("#cfg-perguntar"), "opção das perguntas da IA aparece ligada em Configurações");
  await p.uncheck("#cfg-voz");
  await p.focus("#cfg-name"); await p.waitForTimeout(250);
  ok(!(await p.isVisible(".voz-fab")), "desligado nas Configurações, o microfone some");
  ok(!errs.length, "sem erros de página " + JSON.stringify(errs));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
