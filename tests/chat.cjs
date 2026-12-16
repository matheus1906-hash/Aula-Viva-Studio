// Chat livre: entende o pedido, formata bem (tópicos, numeração, tabelas), cria imagens e vídeos: node tests/chat.cjs
const { chromium } = require("playwright"); const path = require("path"), zlib = require("zlib");
const root = path.join(__dirname, ".."); const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) process.exitCode = 1; };
function png() {
  const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(4, 0); ihdr.writeUInt32BE(3, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc(3 * 13); for (let y = 0; y < 3; y++) { raw[y * 13] = 0; for (let x = 0; x < 4; x++) { raw[y * 13 + 1 + x * 3] = 40 + x * 50; raw[y * 13 + 2 + x * 3] = 120; raw[y * 13 + 3 + x * 3] = 200 - y * 40; } }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
/* respostas no estilo dos modelos reais: Markdown com cerca, numeração com subitens, tabela, citação */
const RESUMO = "```markdown\n**Ideia central:** a fotossíntese transforma a energia da luz em energia química (glicose).\n\n## Tópicos\n1. **Onde ocorre**\n   - Nos **cloroplastos** das folhas\n   - A clorofila absorve a luz\n2. **Fase clara**\n   * A luz quebra a água e libera **O₂**\n   * Produz ATP e NADPH\n3. **Ciclo de Calvin**\n   - O CO2 é fixado e vira glicose\n\n| Fator | Efeito na taxa |\n|---|---|\n| Luz | aumenta até um limite |\n| CO₂ | aumenta até um limite |\n\n---\n> É a base das cadeias alimentares e a principal fonte do oxigênio do ar.\n```";
const SEM_LISTA = "A fotossíntese ocorre nos cloroplastos. Ela transforma luz em glicose. Libera oxigênio para o ar.";
const STORY = JSON.stringify({ title: "A viagem da gotinha", scenes: [
  { bg: "ceu", duration: 6, narration: "A gotinha Lia mora numa nuvem.", actors: [{ type: "menina", x: 0.3, y: 0.8, anim: "acenar", say: "Oi!" }], texts: [{ text: "Evaporação", x: 0.5, y: 0.12, size: 1, anim: "aparecer" }] },
  { bg: "parque", duration: 6, narration: "Ela cai como chuva no parque.", actors: [{ type: "menino", x: 0.6, y: 0.8, anim: "pular" }], texts: [] },
  { bg: "oceano", duration: 6, narration: "E volta para o mar.", actors: [{ type: "peixe", x: 0.5, y: 0.8, anim: "flutuar" }], texts: [] }] });
const CHAT = "## Projeto: Água no Cerrado\n\n**Turma:** 5º ano\n\n1. Aula 1 — investigação\n2. Aula 2 — experimento\n\nPróximo passo: posso transformar em material.";
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: "pt-BR", acceptDownloads: true });
  await ctx.route("https://fonts.**", (r) => r.abort());
  const calls = []; let mode = "";
  await ctx.route("https://aulavivastudio.vercel.app/api/ia", async (r) => {
    const body = JSON.parse(r.request().postData() || "{}"); calls.push(body);
    const all = JSON.stringify(body.messages || "") + (body.system || "");
    let content = CHAT;
    if (/gerador de imagens/.test(all)) content = JSON.stringify({ prompt: "an astronaut reading a book on the Moon, children's book illustration", alt: "Astronauta lendo um livro na Lua", busca: "astronaut moon", titulo: "Astronauta leitor" });
    else if (/desenho animado educativo/.test(all)) content = STORY;
    else if (/editor e professor cuidadoso/.test(all)) content = mode === "plain" ? SEM_LISTA : RESUMO;
    if (!body.stream) return r.fulfill({ json: { text: content, engine: "groq" }, headers: { "access-control-allow-origin": "null" } });
    /* streaming em pedaços, como a IA de verdade */
    const parts = content.match(/[\s\S]{1,40}/g) || [""];
    r.fulfill({ contentType: "text/event-stream", headers: { "access-control-allow-origin": "null" }, body: "data: " + JSON.stringify({ engine: "groq", choices: [{ delta: { content: "" } }] }) + "\n\n" + parts.map((c) => "data: " + JSON.stringify({ choices: [{ delta: { content: c } }] }) + "\n\n").join("") + "data: [DONE]\n\n" });
  });
  let imgHits = 0;
  await ctx.route("https://image.pollinations.ai/**", (r) => { imgHits++; r.fulfill({ status: 200, contentType: "image/png", headers: { "access-control-allow-origin": "*" }, body: png() }); });
  await ctx.addInitScript(() => { localStorage.setItem("av:profile", JSON.stringify({ lang: "pt" })); localStorage.setItem("av:aicfg", JSON.stringify({ active: "groq", keys: {}, models: {}, base: {} })); });
  const p = await ctx.newPage();
  await p.route("**/api/conta**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{\"ativo\":false}" }));
  p.on("pageerror", (e) => errs.push(e.message));
  await p.goto("file://" + path.join(root, "dist/aulaviva-studio-standalone.html")); await p.click("text=Explorar sem criar conta"); await p.waitForSelector("#hero-q");

  /* 1) entende o que foi pedido */
  const it = await p.evaluate(() => [
    "crie uma imagem de um astronauta lendo", "Você pode criar uma ilustração do sistema solar?", "Gere 3 fotos de vulcões", "Faça um vídeo animado sobre o ciclo da água para o 2º ano",
    "quero um desenho animado sobre dinossauros", "crie slides sobre frações para o 4º ano", "Resuma em tópicos: A fotossíntese é...", "crie uma atividade com imagens sobre animais",
    "me explique o que é fotossíntese", "Monte um projeto sobre água", "Faça uma apresentação sobre o Cerrado"].map((t) => AV.chatIntent(t)));
  ok(it[0].type === "image" && it[0].subject === "um astronauta lendo", "\"crie uma imagem de...\" é imagem (" + JSON.stringify(it[0]) + ")");
  ok(it[1].type === "image" && /sistema solar/.test(it[1].subject) && it[2].type === "image" && it[2].subject === "vulcões", "ilustração e fotos também");
  ok(it[3].type === "video" && it[3].subject === "o ciclo da água para o 2º ano" && it[4].type === "video", "vídeo e desenho animado (" + it[3].subject + ")");
  ok(it[5].type === "slides" && it[10].type === "slides", "slides e apresentação");
  ok(it[6].type === "transform", "resumo em tópicos");
  ok(it[7].type === "chat" && it[8].type === "chat" && it[9].type === "chat", "atividade com imagens, explicação e projeto seguem para a conversa");

  /* 2) resumo em tópicos: direto, fiel e bem formatado */
  await p.goto(p.url().replace(/#.*$/, "") + "#chat"); await p.waitForSelector("#chat-in");
  const texto = "A fotossíntese é o processo pelo qual plantas convertem luz em energia química. Ocorre nos cloroplastos. Na fase clara a água é quebrada e o oxigênio liberado. No ciclo de Calvin o CO2 vira glicose.";
  await p.fill("#chat-in", "Resuma em tópicos:\n" + texto); await p.click(".composer .btn.pri");
  await p.waitForSelector(".msg.a .acts", { timeout: 15000 });
  const last = calls[calls.length - 1];
  ok(/editor e professor cuidadoso/.test(last.system) && !/perguntas curtas e numeradas/.test(last.system), "resumo usa a orientação de transformar texto, sem perguntas antes");
  ok(!/Base de conhecimento|BNCC \(Base/.test(last.system || ""), "resumo não recebe o guia pedagógico (fica fiel ao texto)");
  const md = await p.evaluate(() => { const o = document.querySelector(".msg.a .out.md"); return { ol: o.querySelectorAll(":scope > ol > li").length, nested: o.querySelectorAll("ol > li > ul > li").length, table: o.querySelectorAll("table tbody tr").length, th: o.querySelectorAll("th").length, quote: !!o.querySelector("blockquote"), hr: !!o.querySelector("hr"), strong: o.querySelectorAll("strong").length, h: o.querySelectorAll("h3,h4").length, text: o.innerText }; });
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + "/chat-resumo.png" });
  ok(md.ol === 3 && md.nested === 5, "lista numerada com subtópicos aninhados (" + md.ol + " itens, " + md.nested + " subitens)");
  ok(md.table === 2 && md.th === 2, "tabela vira tabela de verdade");
  ok(md.quote && md.hr && md.strong >= 5 && md.h === 1, "citação, linha, negrito e título formatados");
  ok(!/\*\*|```|\|---|^\s*[-*]\s/m.test(md.text), "nenhum símbolo de Markdown sobrando na tela");
  /* sem lista na resposta: vira tópicos mesmo assim */
  mode = "plain";
  await p.fill("#chat-in", "Coloque em tópicos: " + texto); await p.click(".composer .btn.pri");
  await p.waitForFunction(() => document.querySelectorAll(".msg.a .acts").length === 2, null, { timeout: 15000 });
  ok(await p.evaluate(() => document.querySelectorAll(".msg.a")[1].querySelectorAll("li").length === 3), "resposta corrida é convertida em tópicos");
  /* copiar sai sem símbolos */
  ok(await p.evaluate(() => !/\*\*|^#/m.test(AV.mdPlain("## Título\n**negrito** e `código`"))), "copiar/WhatsApp sem símbolos de Markdown");
  /* refazer */
  const before = calls.length; await p.click("text=Refazer"); await p.waitForFunction((n) => document.querySelectorAll(".msg.a .acts").length === 2, before, { timeout: 15000 });
  ok(calls.length === before + 1 && (await p.locator(".msg.u").count()) === 2, "Refazer gera de novo sem repetir a pergunta");
  mode = "";

  /* 3) conversa normal: guia pedagógico só quando é criação de material */
  await p.fill("#chat-in", "Monte um projeto sobre água no Cerrado para o 5º ano"); await p.click(".composer .btn.pri");
  await p.waitForFunction(() => document.querySelectorAll(".msg.a .acts").length === 3, null, { timeout: 15000 });
  ok(/AulaViva Studio: um colega professor/.test(calls[calls.length - 1].system), "conversa usa o papel do assistente no sistema");
  ok(await p.evaluate(() => { const m = [...document.querySelectorAll(".msg.a")].pop(); return !!m.querySelector("h3,h4") && m.querySelectorAll("ol li").length === 2 && /Virar slides/.test(m.innerText); }), "projeto formatado, com Virar slides");

  /* 4) imagem */
  await p.fill("#chat-in", "Crie uma imagem de um astronauta lendo um livro na Lua"); await p.click(".composer .btn.pri");
  await p.waitForSelector(".chat-img.ok", { timeout: 15000 });
  const srcs = await p.$$eval(".chat-imgs img", (l) => l.map((i) => i.src));
  ok(srcs.length === 2 && srcs.every((s) => /^https:\/\/image\.pollinations\.ai\/prompt\/an%20astronaut/.test(s) && /safe=true/.test(s)) && srcs[0] !== srcs[1], "duas versões geradas a partir de um prompt em inglês, com filtro de segurança");
  ok(/Astronauta lendo um livro na Lua/.test(await p.innerText(".chat-media")) && (await p.getAttribute(".chat-imgs img", "alt")) === "Astronauta lendo um livro na Lua", "descrição em português e texto alternativo");
  if (process.env.SHOTS) { await p.evaluate(() => { const m = [...document.querySelectorAll(".chat-media")].pop(); m.scrollIntoView(); }); await p.screenshot({ path: process.env.SHOTS + "/chat-imagem.png" }); }
  const s0 = srcs[0]; await p.locator(".chat-img >> nth=0 >> text=Nova versão").click(); await p.waitForTimeout(200);
  ok((await p.getAttribute(".chat-imgs img >> nth=0", "src")) !== s0, "Nova versão troca a imagem");
  await p.selectOption(".chat-media select", "aquarela"); await p.waitForSelector(".chat-img.ok", { timeout: 15000 });
  ok(/watercolor/.test(await p.getAttribute(".chat-imgs img", "src")), "trocar o estilo gera de novo no estilo escolhido");
  const dl = p.waitForEvent("download", { timeout: 10000 }).catch(() => null); await p.locator(".chat-img >> nth=0 >> text=Baixar").click(); const d = await dl;
  ok(d && /\.jpg$/.test(d.suggestedFilename()), "baixar a imagem (" + (d && d.suggestedFilename()) + ")");
  await p.locator(".chat-img >> nth=0 >> text=Usar em material").click();
  await p.waitForSelector(".ed-title, #ed-title, .editor", { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(500);
  ok(await p.evaluate(() => /#editor|#ed/.test(location.hash) || !!document.querySelector("img[src^='data:image/jpeg']")), "imagem entra em um material novo");

  /* 5) vídeo animado */
  await p.goto(p.url().replace(/#.*$/, "") + "#chat"); await p.waitForSelector("#chat-in");
  await p.fill("#chat-in", "Faça um vídeo animado sobre o ciclo da água para o 2º ano"); await p.click(".composer .btn.pri");
  await p.waitForSelector(".chat-video canvas", { timeout: 15000 });
  const vcall = calls.find((c) => /desenho animado educativo/.test(JSON.stringify(c.messages)));
  ok(vcall && /1º e 2º ano/.test(JSON.stringify(vcall.messages)) && /ciclo da água/.test(JSON.stringify(vcall.messages)), "vídeo para a idade certa e o tema pedido");
  const vt = await p.innerText(".chat-media:has(.chat-video)"); ok(/A viagem da gotinha/.test(vt) && /3 cenas/.test(vt), "vídeo com título e cenas");
  await p.click(".chat-media:has(.chat-video) >> text=Assistir"); await p.waitForTimeout(400);
  if (process.env.SHOTS) { await p.evaluate(() => document.querySelector(".chat-video").scrollIntoView({ block: "center" })); await p.screenshot({ path: process.env.SHOTS + "/chat-video.png" }); }
  ok(await p.evaluate(() => { const c = document.querySelector(".chat-video canvas"); const d = c.getContext("2d").getImageData(c.width / 2, c.height / 2, 1, 1).data; return d[3] > 0; }), "o vídeo toca dentro do chat");
  await p.click(".chat-media:has(.chat-video) >> text=Editar no estúdio");
  await p.waitForSelector(".anim-studio:not([hidden])", { timeout: 10000 }).catch(() => {});
  ok(await p.evaluate(() => location.hash === "#animacao" && !document.querySelector(".anim-studio").hidden && document.querySelector(".ed-title").value === "A viagem da gotinha"), "abre o vídeo no estúdio para editar");

  /* 6) slides: vai para o estúdio de slides com o pedido */
  await p.goto(p.url().replace(/#.*$/, "") + "#chat"); await p.waitForSelector("#chat-in");
  await p.fill("#chat-in", "Crie slides sobre frações equivalentes para o 4º ano"); await p.click(".composer .btn.pri");
  await p.waitForSelector(".chat-media >> text=Criar a apresentação");
  await p.click(".chat-media >> text=Criar a apresentação"); await p.waitForSelector("#sl-topic", { timeout: 10000 });
  ok(/frações equivalentes/i.test(await p.inputValue("#sl-topic")), "estúdio de slides recebe o tema do chat (" + (await p.inputValue("#sl-topic")) + ")");

  /* 7) Markdown seguro */
  const safe = await p.evaluate(() => { const o = AV.richText("[clique](javascript:alert(1)) <img src=x onerror=alert(1)> **ok** https://exemplo.com.br/a."); return { a: [...o.querySelectorAll("a")].map((x) => x.href), img: o.querySelectorAll("img").length, txt: o.textContent }; });
  ok(safe.a.length === 1 && safe.a[0] === "https://exemplo.com.br/a" && !safe.img && /<img/.test(safe.txt), "links só http(s), HTML aparece como texto");
  const lists = await p.evaluate(() => { const o = AV.richText("Passos:\n1. Um\n2. Dois\n   a) sub a\n   b) sub b\n3. Três\n\n- x\n  - y\n    - z\n- w"); return { p: o.querySelectorAll("p").length, ol: o.querySelectorAll(":scope > ol > li").length, alpha: o.querySelector("ol ol") && o.querySelector("ol ol").type, deep: o.querySelectorAll("ul ul ul li").length, ul: o.querySelectorAll(":scope > ul > li").length }; });
  ok(lists.p === 1 && lists.ol === 3 && lists.alpha === "a" && lists.deep === 1 && lists.ul === 2, "listas numeradas, com letras e aninhadas em 3 níveis " + JSON.stringify(lists));

  ok(!errs.length, "sem erros de JavaScript " + errs.join(" | "));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
