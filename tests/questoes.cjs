/* Banco de questões: filtros, busca, resposta, seleção, prova/lista com os blocos certos, sorteio, IA (simulada), acessibilidade e celular */
const { chromium } = require("playwright"); const path = require("path"), fs = require("fs");
const root = path.join(__dirname, ".."); const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) process.exitCode = 1; };
const axe = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const count = (p) => p.$eval(".qb-count", (e) => parseInt(e.textContent.replace(/\D/g, ""), 10));

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => { localStorage.setItem("av:profile", JSON.stringify({ lang: "pt" })); });
  await ctx.route("https://fonts.**", (r) => r.abort());
  await ctx.route("**/api/conta**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{\"ativo\":false}" }));
  const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(String(e)));
  await p.goto("file://" + path.join(root, "dist/aulaviva-studio-standalone.html")); await p.click("text=Explorar sem criar conta"); await p.waitForSelector("#hero-q");
  ok(await p.$('a[data-nav="questoes"]'), "link Questões no menu");
  await p.click('a[data-nav="questoes"]'); await p.waitForSelector(".qb-q");
  const total = await count(p);
  ok(total > 2500, "banco amplo: " + total + " questões");
  ok(await p.$$eval(".qb-q", (l) => l.length) === 20, "lista paginada (20 por vez)");
  await p.click("text=Mostrar mais"); ok(await p.$$eval(".qb-q", (l) => l.length) === 40, "Mostrar mais carrega outras 20");

  /* filtros */
  await p.selectOption("#qb-ano", "5"); await p.selectOption("#qb-comp", "Matemática");
  const n5 = await count(p); ok(n5 > 50 && n5 < total, "filtro 5º ano + Matemática: " + n5);
  ok(await p.$$eval(".qb-q", (l) => l.every((x) => /5º ano/.test(x.textContent) && /Matemática/.test(x.textContent))), "todos os cards batem com o filtro");
  await p.selectOption("#qb-dif", "3"); const nd = await count(p); ok(nd > 0 && nd < n5, "filtro de dificuldade");
  await p.selectOption("#qb-dif", ""); await p.selectOption("#qb-ano", ""); await p.selectOption("#qb-comp", "");
  await p.selectOption("#qb-tipo", "texto"); ok(await count(p) >= 10 && await p.$(".qb-texto"), "questões com texto-base");
  await p.click(".qb-texto summary"); ok(await p.$eval(".qb-texto", (d) => d.open && d.textContent.length > 120), "texto-base abre");
  await p.selectOption("#qb-tipo", "vf"); ok(await count(p) > 10, "verdadeiro ou falso");
  await p.selectOption("#qb-tipo", "");
  await p.fill("#qb-busca", "fração"); await p.waitForTimeout(400); const nf = await count(p); ok(nf > 10 && nf < total, "busca por palavra: " + nf);
  const code = await p.$eval(".qb-q .chip.code", (e) => e.textContent); await p.fill("#qb-busca", code); await p.waitForTimeout(400); ok(await count(p) > 0 && await p.$$eval(".qb-q", (l, c) => l.every((x) => x.textContent.includes(c)), code), "busca por código BNCC (" + code + ")");
  await p.fill("#qb-busca", "zzzqqq"); await p.waitForTimeout(400); ok(await p.$(".qb-empty"), "mensagem quando não há resultados");
  await p.fill("#qb-busca", ""); await p.waitForTimeout(400);

  /* resposta */
  const first = await p.$(".qb-q"); const tog = await first.$("button[aria-expanded]");
  ok(await first.$eval(".qb-ans", (e) => e.hidden), "resposta escondida por padrão");
  await tog.click(); ok(await first.$eval(".qb-ans", (e) => !e.hidden && /Resposta/.test(e.textContent)), "Ver resposta mostra o gabarito");
  ok(await tog.getAttribute("aria-expanded") === "true", "aria-expanded atualizado");

  /* seleção e prova */
  ok(await p.$eval(".qb-bar", (e) => e.hidden), "barra escondida sem seleção");
  await p.selectOption("#qb-ano", "7"); await p.selectOption("#qb-comp", "Matemática");
  const cbs = await p.$$(".qb-q input[type=checkbox]"); for (const c of cbs.slice(0, 4)) await c.check();
  await p.selectOption("#qb-ano", ""); await p.selectOption("#qb-comp", ""); await p.selectOption("#qb-tipo", "vf");
  await (await p.$(".qb-q input[type=checkbox]")).check();
  ok(await p.$eval(".qb-bar", (e) => !e.hidden && e.textContent.includes("5")), "barra mostra 5 selecionadas (seleção mantida entre filtros)");
  await p.evaluate(() => { const o = AV.createAndOpen; AV.createAndOpen = (k, t, bl, m) => { window.__made = { k, t, bl, m }; return o(k, t, bl, m); }; });
  await p.click("#qb-prova"); await p.waitForTimeout(500);
  const made = await p.evaluate(() => window.__made);
  ok(made && made.k === "prova", "Criar prova abre uma prova");
  ok(made && made.bl.filter((x) => x.type === "choice_question" || x.type === "open_question").length >= 4 && made.bl.some((x) => x.type === "true_false"), "blocos de questão corretos");
  ok(made && made.bl.filter((x) => x.type === "choice_question").every((x) => x.options.length >= 3 && x.correct >= 0 && x.correct < x.options.length), "gabarito dentro das alternativas");
  ok(made && made.m.bncc.length > 0, "habilidades BNCC levadas para a prova");
  ok(/#editor|#doc/.test(p.url()) || await p.$(".doc, .editor, [data-block]"), "editor aberto");

  /* sorteio */
  await p.goto(p.url().replace(/#.*$/, "") + "#questoes"); await p.waitForSelector(".qb-q");
  await p.selectOption("#qb-ano", "3"); await p.click("#qb-sortear"); await p.waitForTimeout(200);
  ok(await p.$eval(".qb-bar", (e) => !e.hidden && /\d/.test(e.textContent)), "Sortear marca questões");

  /* IA simulada */
  await p.evaluate(() => { AV.AI.json = async (prompt) => { window.__iaPrompt = prompt; return { questoes: [
    { t: "mc", enun: "Quanto é 3 × 4?", ops: ["7", "12", "34", "1"], cor: 1, res: "3 grupos de 4.", dif: 1, bncc: ["EF03MA07"] },
    { t: "mc", enun: "Questão inválida", ops: ["a"], cor: 4 },
    { t: "mc", enun: "Qual é a metade de 10?", ops: ["2", "5", "10", "20"], cor: 1, dif: 9, bncc: ["XYZ"] }] }; }; });
  await p.click("#qb-ia"); await p.fill("#qb-ia-tema", "multiplicação"); await p.click("#qb-ia-go");
  await p.waitForFunction(() => /2/.test(document.querySelector(".qb-count").textContent) && document.querySelector("#qb-tipo").value === "minhas");
  ok(await count(p) === 2, "IA: só questões válidas salvas (2 de 3)");
  ok(await p.evaluate(() => /ORIGINAIS/.test(window.__iaPrompt) && /BNCC/.test(window.__iaPrompt)), "pedido à IA exige questões originais e BNCC");
  const minhas = await p.evaluate(() => AV.LS.get("questoes:minhas", []));
  ok(minhas.length === 2 && minhas[1].dif === 2 && minhas[1].bncc.length === 0, "dados da IA higienizados");
  await p.click(".qb-q .btn.danger"); await p.waitForTimeout(200); ok(await count(p) === 1, "excluir questão própria");

  /* acessibilidade */
  await p.selectOption("#qb-tipo", ""); await p.evaluate(axe);
  const v = await p.evaluate(async () => (await axe.run(document.querySelector("main") || document, { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations.map((x) => x.id + ":" + x.nodes.length + " " + x.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")));
  ok(!v.length, "sem violações de acessibilidade " + v.join("; "));

  /* celular */
  await p.setViewportSize({ width: 390, height: 800 }); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "sem rolagem horizontal no celular");
  ok(!errs.length, "sem erros de JS " + errs.join(" | "));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
