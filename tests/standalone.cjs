const { chromium } = require("playwright"); const path = require("path");
const root = path.join(__dirname, "..");
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true });
  await ctx.route("https://fonts.**", (r) => r.abort());
  const map = { "docx@8.5.0/build/index.umd.js": "node_modules/docx/build/index.umd.js", "jspdf@4.2.1/dist/jspdf.umd.min.js": "node_modules/jspdf/dist/jspdf.umd.min.js" };
  await ctx.route("https://cdn.jsdelivr.net/npm/**", (rt) => { const k = Object.keys(map).find((k) => rt.request().url().endsWith(k)); k ? rt.fulfill({ path: path.join(root, map[k]), contentType: "application/javascript" }) : rt.abort(); });
  let calls = [];
  /* IA interna simulada: o app fala só com o servidor do AulaViva, nunca direto com o Groq e sem chave */
  await ctx.route("https://api.groq.com/**", (r) => { calls.push("DIRETO-GROQ"); r.abort(); });
  await ctx.route("https://aulavivastudio.vercel.app/api/ia", async (r) => {
    const body = JSON.parse(r.request().postData() || "{}"); calls.push("ia:" + body.engine + (body.json ? ":json" : ""));
    const content = body.json ? JSON.stringify({ title: "Frações", subtitle: "via IA interna", blocks: [{"type":"heading","text":"Fração","level":1},{"type":"callout","style":"definicao","text":"Uma fração representa partes iguais da unidade."},{"type":"paragraph","text":"Divida uma folha em quatro partes iguais."},{"type":"paragraph","text":"Uma parte representa um quarto."},{"type":"paragraph","text":"Duas dessas partes representam dois quartos."},{"type":"paragraph","text":"Dois quartos equivalem à metade da folha."},{"type":"heading","text":"Resumo","level":1},{"type":"bullets","items":["Dois quartos equivalem à metade da folha."]}] }) : "OK";
    if (body.stream) return r.fulfill({ contentType: "text/event-stream", headers: { "access-control-allow-origin": "null" }, body: "data: " + JSON.stringify({ engine: body.engine === "auto" ? "groq" : body.engine, choices: [{ delta: { content: "" } }] }) + "\n\ndata: " + JSON.stringify({ choices: [{ delta: { content } }] }) + "\n\ndata: [DONE]\n\n" });
    r.fulfill({ json: { text: content, engine: body.engine === "auto" ? "groq" : body.engine }, headers: { "access-control-allow-origin": "null" } });
  });
  await ctx.addInitScript(() => { if (!localStorage.getItem("av:profile")) localStorage.setItem("av:profile", JSON.stringify({ lang: "pt" })); });
  const p = await ctx.newPage(); await p.route("**/api/conta**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{\"ativo\":false}" })); /* contas na nuvem desligadas: testa o modo local */
  p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && !/fonts|ERR_FAILED/.test(m.text()) && errs.push(m.text()));
  await p.goto("file://" + path.join(root, "dist/aulaviva-studio-standalone.html")); await p.click("text=Explorar sem criar conta"); await p.waitForTimeout(400);
  await p.evaluate(() => (location.hash = "config")); await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(root, "tests/shot-config.png"), fullPage: false });
  const keyFields = await p.locator('#cfg-ia input[type=password]').evaluateAll((els) => els.filter((e) => e.checkVisibility()).length);
  console.log("visible key fields (free AIs need none):", keyFields);
  if (keyFields) throw new Error("campo de chave visível para IA gratuita");
  console.log("engines:", (await p.locator(".eng b").allInnerTexts()).join(", "));
  await p.click(".eng:has-text('Rápida')"); await p.waitForTimeout(200);
  console.log("active label:", await p.evaluate(() => AV.AI.label()));
  await p.click("text=Testar a IA"); await p.waitForTimeout(800);
  console.log("test:", await p.locator("#cfg-ia p[aria-live]").first().innerText());
  await p.evaluate(() => (location.hash = "inicio")); await p.waitForTimeout(200);
  await p.click("text=Criar com IA"); await p.fill("#ai-topic", "Frações"); await p.waitForSelector("#bncc-level option[value='EF-5']", { state: "attached" }); await p.selectOption("#bncc-level", "EF-5"); await p.selectOption("#bncc-comp", "MA"); await p.waitForSelector(".bncc-item.on"); await p.click("text=Gerar material"); await p.click("text=Abrir no editor", { timeout: 30000 }); await p.waitForSelector(".ed-title");
  console.log("doc via IA interna:", await p.inputValue(".ed-title"), await p.locator(".blk").count(), "blocks");
  const [dl] = await Promise.all([p.waitForEvent("download"), (async () => { await p.click("text=Exportar"); await p.locator(".dlg .menu button", { hasText: "Word" }).click(); })()]);
  console.log("download:", dl.suggestedFilename());
  await p.keyboard.press("Escape");
  await p.evaluate(() => (location.hash = "modelos")); await p.waitForSelector("text=Usar modelo"); console.log("modelos inline:", await p.locator("text=Usar modelo").count());
  // tema
  await p.evaluate(() => (location.hash = "inicio")); await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(root, "tests/shot-home-light.png") });
  await p.click("[data-theme-btn]"); await p.waitForTimeout(200);
  console.log("theme after toggle:", await p.evaluate(() => document.documentElement.getAttribute("data-theme")));
  await p.screenshot({ path: path.join(root, "tests/shot-home-dark.png") });
  await p.evaluate(() => (location.hash = "estudio")); await p.waitForTimeout(300); await p.screenshot({ path: path.join(root, "tests/shot-studio-dark.png") });
  await p.evaluate(() => (location.hash = "atividades")); await p.waitForTimeout(300); await p.screenshot({ path: path.join(root, "tests/shot-act-dark.png") });
  if (calls.includes("DIRETO-GROQ")) throw new Error("app chamou o Groq direto");
  console.log("ia calls:", calls.join(", "));
  console.log("ERRORS:", JSON.stringify(errs));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
