/* Estúdio de slides: galeria, modelos, editor, desfazer, salvar/recarregar, IA (simulada), apresentar e exportar PPTX/PDF/PNG */
const { chromium } = require("playwright"); const path = require("path"), fs = require("fs"), http = require("http");
const root = path.join(__dirname, ".."); const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) process.exitCode = 1; };
const axe = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const JSZip = require(path.join(root, "node_modules/jszip"));
const srv = http.createServer((q, r) => { const f = path.join(root, "dist", decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "content-type": f.endsWith(".json") ? "application/json" : "text/html; charset=utf-8" }); r.end(d); } }); }).listen(8785);
/* bibliotecas do CDN servidas do node_modules (mesmos arquivos do SRI do build) */
const LIBS = { "pptxgenjs@4.0.1/dist/pptxgen.bundle.js": "pptxgenjs/dist/pptxgen.bundle.js", "jspdf@4.2.1/dist/jspdf.umd.min.js": "jspdf/dist/jspdf.umd.min.js" };
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAIAAABxZ0isAAAAHUlEQVR4nGNgGAWjYBSMglEwCkbBKBgFo2AUDAkAAKXwAQGtTJmYAAAAAElFTkSuQmCC";
const axeRun = (p, exclude) => p.evaluate(async (ex) => (await axe.run({ exclude: ex }, { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations.map((v) => v.id + " (" + v.nodes.length + "): " + v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")), exclude || []);
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 860 }, acceptDownloads: true }); const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  await p.route("https://**", (r) => r.abort());
  await p.route("https://cdn.jsdelivr.net/npm/**", (r) => { const k = Object.keys(LIBS).find((x) => r.request().url().endsWith(x)); if (!k) return r.abort(); r.fulfill({ status: 200, contentType: "application/javascript", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(path.join(root, "node_modules", LIBS[k])) }); });
  await p.addInitScript(() => { if (!localStorage.getItem("av:profile")) localStorage.setItem("av:profile", JSON.stringify({ lang: "pt" })); });
  const U = "http://localhost:8785/aulaviva-studio.html";
  const deck = () => p.evaluate(() => AV.LS.get("decks", [])[0]);
  const els = async () => (await deck()).slides[0].els;
  await p.goto(U + "#slides"); await p.waitForSelector(".sl-gal");

  // 1. galeria
  ok(await p.locator("#sl-ai #sl-topic").count() === 1 && await p.locator("#sl-ai .bncc-pick").count() === 1, "galeria mostra o card de IA com BNCC");
  const nt = await p.locator(".sl-card").count(); ok(nt >= 16, "pelo menos 16 modelos prontos (" + nt + ")");
  ok(await p.evaluate(() => AV.SLIDE_MODELOS.every((t) => t.slides.length >= 4 && t.slides.length <= 8)), "cada modelo tem 4 a 8 slides");
  ok(await p.evaluate(() => AV.SLIDE_DATA.FIGURES.length >= 20 && AV.SLIDE_DATA.STICKERS.reduce((a, c) => a + c[1].length, 0) >= 150), "20+ figuras e 150+ adesivos");
  await p.evaluate(axe);
  const ag = await axeRun(p); ok(!ag.length, "axe sem violações na galeria " + JSON.stringify(ag));

  // 2. abrir um modelo pronto
  await p.locator(".sl-card button:has-text('Usar modelo')").first().click(); await p.waitForSelector(".sl-ed .sl-live");
  ok(await p.locator(".sl-th").count() === 7, "modelo abre no editor com os 7 slides");
  const n0 = (await els()).length;

  // 3. adicionar texto, forma, adesivo e figura
  await p.click("#sl-tab-texto"); await p.click("button.sl-tadd:has-text('Adicionar título')"); await p.waitForTimeout(150);
  await p.click("#sl-tab-elementos"); await p.click("button[aria-label='Adicionar Retângulo']"); await p.waitForTimeout(100);
  await p.click("button[aria-label='Adicionar figura Lâmpada (ideia)']"); await p.waitForTimeout(100);
  await p.locator("button.sl-st").first().click(); await p.waitForTimeout(800);
  let E = await els(); ok(E.length === n0 + 4 && ["text", "shape", "figure", "sticker"].every((t) => E.slice(n0).some((e) => e.type === t)), "texto, forma, figura e adesivo adicionados e salvos");
  const st = E[E.length - 1];

  // 4. mover arrastando (com guia de centro) e desfazer
  const box = await p.locator(".sl-live .sl-el[data-id='" + st.id + "']").boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down();
  await p.mouse.move(box.x + box.width / 2 - 150, box.y + box.height / 2 - 90, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(800);
  let moved = (await els()).find((e) => e.id === st.id); ok(moved.x < st.x - 100 && moved.y < st.y - 50, "adesivo movido arrastando (" + st.x + "," + st.y + " → " + moved.x + "," + moved.y + ")");
  await p.keyboard.press("Control+z"); await p.waitForTimeout(800);
  moved = (await els()).find((e) => e.id === st.id); ok(moved.x === st.x && moved.y === st.y, "Ctrl+Z desfaz o movimento");
  await p.keyboard.press("Control+y"); await p.waitForTimeout(700);
  moved = (await els()).find((e) => e.id === st.id); ok(moved.x < st.x - 100, "Ctrl+Y refaz");
  // redimensionar pela alça
  const hd = await p.locator(".sl-hd-se").boundingBox(); await p.mouse.move(hd.x + hd.width / 2, hd.y + hd.height / 2); await p.mouse.down(); await p.mouse.move(hd.x + 60, hd.y + 60, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(700);
  const rs = (await els()).find((e) => e.id === st.id); ok(rs.w > moved.w + 30 && Math.abs(rs.w - rs.h) < 2, "alça redimensiona mantendo a proporção do adesivo");
  // teclado: duplicar e excluir
  await p.keyboard.press("Control+d"); await p.waitForTimeout(700); ok((await els()).length === n0 + 5, "Ctrl+D duplica");
  await p.keyboard.press("Delete"); await p.waitForTimeout(700); ok((await els()).length === n0 + 4, "Delete exclui");
  // alinhar ao centro pelo menu Posição
  await p.locator(".sl-live .sl-el[data-id='" + st.id + "']").click(); await p.click(".sl-pop.r summary"); await p.click("button[aria-label='Centralizar na horizontal']"); await p.waitForTimeout(700);
  const al = (await els()).find((e) => e.id === st.id); ok(Math.abs(al.x + al.w / 2 - 640) <= 1, "alinhar ao centro do slide");

  // 5. editar texto no palco
  const title = (await els()).find((e) => e.role === "title");
  await p.keyboard.press("Escape"); await p.locator(".sl-live .sl-el[data-id='" + title.id + "']").dblclick({ position: { x: 40, y: 30 } }); await p.waitForTimeout(150);
  await p.keyboard.type("Água em movimento"); await p.mouse.click(5, 400); await p.waitForTimeout(800);
  ok((await els()).find((e) => e.id === title.id).text === "Água em movimento", "texto editado direto no palco");

  // 6. adicionar slide, notas
  await p.click(".sl-add"); await p.waitForTimeout(700);
  ok(await p.locator(".sl-th").count() === 8 && (await deck()).slides.length === 8, "slide adicionado");
  await p.fill(".sl-notes", "Notas de teste"); await p.waitForTimeout(900);
  ok((await deck()).slides[1].notes === "Notas de teste", "notas do apresentador salvas");

  // layout, reordenar, tabela e gráfico
  await p.click("#sl-tab-modelos"); await p.click("button[aria-label='Layout: Duas colunas']"); await p.waitForTimeout(700);
  let dk = await deck(); ok(dk.slides[1].layout === "two" && dk.slides[1].notes === "Notas de teste", "aplicar layout mantém as notas");
  const id1 = dk.slides[1].id; await p.click("button[aria-label='Mover slide 2 para baixo']"); await p.waitForTimeout(700);
  ok((await deck()).slides[2].id === id1, "reordenar slides");
  await p.click("#sl-tab-dados"); await p.click("button:has-text('Inserir tabela')"); await p.locator(".dlg .sl-tgrid input").first().fill("Planeta"); await p.click(".dlg button:has-text('Aplicar')"); await p.waitForTimeout(200);
  await p.click("button:has-text('Gráfico de pizza')"); await p.click(".dlg button:has-text('Aplicar')"); await p.waitForTimeout(700);
  dk = await deck(); const s3 = dk.slides[2].els; ok(s3.some((e) => e.type === "table" && e.rows[0][0] === "Planeta") && s3.some((e) => e.type === "chart" && e.chart === "pie"), "tabela editável e gráfico de pizza inseridos");
  await p.click(".sl-thb >> nth=0"); await p.waitForTimeout(200);

  // 7. salvar e recarregar
  await p.reload(); await p.waitForSelector(".sl-ed .sl-live");
  ok(await p.locator(".sl-th").count() === 8 && (await els()).some((e) => e.id === st.id), "apresentação reabre igual após recarregar");

  // 8. apresentar
  await p.click(".sl-top button:has-text('Apresentar')"); await p.waitForSelector(".sl-present");
  await p.keyboard.press("ArrowRight"); await p.waitForTimeout(100);
  ok(/^2 \/ 8$/.test(await p.locator(".sl-pcount").innerText()), "modo apresentação navega com as setas");
  await p.keyboard.press("Escape"); await p.waitForTimeout(150); ok(await p.locator(".sl-present").count() === 0, "Esc sai da apresentação");

  // 8b. animações: entrada, duração, passo no clique, apresentar, mágica e transição
  ok(await p.evaluate(() => AV.slides.ANIM_IN.length >= 16 && AV.slides.PAGE_PRESETS.length >= 8 && AV.slides.TRANSITIONS.length >= 9), "16+ estilos de entrada, 8+ presets e 8+ transições");
  ok(await p.evaluate(() => { const d = AV.slides.cleanDeck({ slides: [{ transition: "explodir", els: [{ type: "text", text: "a", anim: { in: "foguete", out: "x", loop: "pulse" } }, { type: "sticker", emoji: "⭐", anim: { in: "type", dur: 99, loop: "spin" } }] }] }); const [t, st] = d.slides[0].els; return d.slides[0].transition === "none" && !t.anim && st.anim.in === "fade" && st.anim.dur === 8 && st.anim.loop === "spin"; }), "sanitizador aceita só valores conhecidos de animação");
  await p.click("#sl-tab-animar"); await p.waitForTimeout(150);
  const sl0 = (await deck()).slides[0], ttl0 = sl0.els.find((e) => e.role === "title"), sub0 = sl0.els.find((e) => e.role === "subtitle");
  await p.keyboard.press("Escape"); await p.locator(".sl-live .sl-el[data-id='" + ttl0.id + "']").click({ position: { x: 20, y: 20 } }); await p.waitForTimeout(150);
  await p.locator(".sl-acard[aria-label='Entrada: Pular (pop)']").hover(); await p.waitForTimeout(200);
  await p.click(".sl-acard[aria-label='Entrada: Pular (pop)']"); await p.waitForTimeout(700);
  ok((await els()).find((e) => e.id === ttl0.id).anim.in === "pop", "animação de entrada aplicada ao elemento");
  await p.fill("#sl-an-dur", "2"); await p.dispatchEvent("#sl-an-dur", "change"); await p.waitForTimeout(700);
  ok((await els()).find((e) => e.id === ttl0.id).anim.dur === 2, "duração alterada");
  await p.selectOption("#sl-an-speed", "0.45"); await p.waitForTimeout(700);
  ok((await els()).find((e) => e.id === ttl0.id).anim.dur === 0.45, "velocidade rápida");
  await p.keyboard.press("Escape"); await p.locator(".sl-live .sl-el[data-id='" + sub0.id + "']").click({ position: { x: 20, y: 10 } }); await p.waitForTimeout(150);
  await p.click(".sl-acard[aria-label='Entrada: Digitar']"); await p.waitForTimeout(200);
  await p.selectOption("#sl-an-start", "click"); await p.waitForTimeout(700);
  const sl0b = (await deck()).slides[0];
  ok(sl0b.els.find((e) => e.id === sub0.id).anim.start === "click" && await p.locator(".sl-order li").count() >= 2 && /Clique 1/.test(await p.locator(".sl-order").innerText()), "ordem das animações mostra o passo no clique");
  // reordenar: subtítulo antes do título
  await p.locator(".sl-order li").nth(1).locator("button[aria-label='Animar antes']").click(); await p.waitForTimeout(700);
  ok((await deck()).slides[0].order[0] === sub0.id, "reordenar animações");
  await p.locator(".sl-order li").nth(0).locator("button[aria-label='Animar depois']").click(); await p.waitForTimeout(700);
  // apresentar: o clique mostra o passo antes de trocar de slide; voltar desfaz
  await p.click(".sl-top button:has-text('Apresentar')"); await p.waitForSelector(".sl-present"); await p.waitForTimeout(400);
  const subOp = () => p.evaluate((id) => { const n = [...document.querySelectorAll(".sl-present .sl-pslot")].pop().querySelector("[data-id='" + id + "']"); return n ? n.style.opacity : "?"; }, sub0.id);
  ok(await subOp() === "0" && /^1 \//.test(await p.locator(".sl-pcount").innerText()), "elemento no clique começa escondido");
  await p.keyboard.press("ArrowRight"); await p.waitForTimeout(1500);
  ok(/^1 \//.test(await p.locator(".sl-pcount").innerText()) && await subOp() !== "0", "1º clique anima o elemento sem trocar de slide");
  await p.keyboard.press("ArrowRight"); await p.waitForTimeout(1200);
  ok(/^2 \//.test(await p.locator(".sl-pcount").innerText()), "2º clique vai para o próximo slide (com transição)");
  await p.keyboard.press("ArrowLeft"); await p.waitForTimeout(1200);
  ok(/^1 \//.test(await p.locator(".sl-pcount").innerText()) && await subOp() !== "0", "voltar mostra o slide anterior completo");
  await p.keyboard.press("ArrowLeft"); await p.waitForTimeout(200);
  ok(/^1 \//.test(await p.locator(".sl-pcount").innerText()) && await subOp() === "0", "voltar de novo desfaz o passo do clique");
  await p.click(".sl-pbar button:has-text('Reduzir movimento')"); await p.waitForTimeout(100);
  ok(await p.locator(".sl-pbar button:has-text('Reduzir movimento')").getAttribute("aria-pressed") === "true", "opção de reduzir movimento ao apresentar");
  await p.keyboard.press("Escape"); await p.waitForTimeout(150);
  // prévia no editor
  await p.click("button[aria-label='Pré-visualizar animações']"); await p.waitForTimeout(300);
  ok(await p.locator(".sl-pv").count() === 1, "prévia das animações no palco"); await p.locator(".sl-pv").click(); await p.waitForTimeout(100);
  // animação mágica em todos os slides
  await p.click("#sl-magic"); await p.waitForTimeout(800);
  ok((await deck()).slides.every((s) => s.els.some((e) => e.anim && e.anim.in)) && (await deck()).slides[0].els.find((e) => e.role === "title").anim.delay === 0, "animação mágica aplicada em todos os slides");
  // slide inteiro e transição salva/recarregada
  await p.click(".sl-acard[aria-label='Animar o slide: Pop em cascata']"); await p.waitForTimeout(800);
  ok((await deck()).slides[0].els.filter((e) => e.anim).every((e) => e.anim.in === "pop"), "preset anima o slide inteiro");
  await p.locator(".sl-pv").click().catch(() => {});
  await p.selectOption(".sl-under select[aria-label='Transição do slide']", "flip"); await p.selectOption(".sl-under select[aria-label='Duração da transição']", "1.2"); await p.waitForTimeout(800);
  await p.reload(); await p.waitForSelector(".sl-ed .sl-live");
  const tr0 = (await deck()).slides[0]; ok(tr0.transition === "flip" && tr0.tdur === 1.2 && await p.inputValue(".sl-under select[aria-label='Transição do slide']") === "flip", "transição salva e recarregada");

  // 9. exportar (PPTX, PDF, PNG)
  await p.evaluate(() => { window.__saved = []; AV.saveFile = async (name, blob) => { const u8 = new Uint8Array(await blob.arrayBuffer()); let s = ""; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); window.__saved.push({ name, size: blob.size, b64: btoa(s) }); return true; }; });
  for (const kind of ["pptx", "pdf", "png"]) { await p.click(".sl-top button:has-text('Exportar')"); await p.click("[data-export=" + kind + "]"); await p.waitForFunction((n) => window.__saved.length >= n, ["pptx", "pdf", "png"].indexOf(kind) + 1, { timeout: 60000 }); }
  const saved = await p.evaluate(() => window.__saved);
  const pptx = saved.find((s) => s.name.endsWith(".pptx")), pdf = saved.find((s) => s.name.endsWith(".pdf")), png = saved.find((s) => s.name.endsWith(".png"));
  ok(pptx && pptx.size > 20000, "PPTX gerado (" + (pptx && pptx.size) + " bytes)");
  if (pptx) {
    const z = await JSZip.loadAsync(Buffer.from(pptx.b64, "base64"));
    const slides = Object.keys(z.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)), notes = Object.keys(z.files).filter((f) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(f));
    const x1 = await z.file("ppt/slides/slide1.xml").async("string");
    ok(slides.length === 8, "PPTX com 8 slides (" + slides.length + ")");
    ok(x1.includes("Água em movimento") && /<a:t>[^<]*💧|prstGeom prst="rect"/.test(x1) && x1.includes("<p:pic>"), "PPTX tem texto editável, formas e imagens");
    ok(notes.length >= 1 && (await Promise.all(notes.map((n) => z.file(n).async("string")))).some((s) => s.includes("Notas de teste")), "PPTX leva as notas do apresentador");
  }
  ok(pdf && pdf.size > 20000 && Buffer.from(pdf.b64, "base64").slice(0, 5).toString() === "%PDF-", "PDF gerado (" + (pdf && pdf.size) + " bytes)");
  ok(png && Buffer.from(png.b64, "base64").slice(1, 4).toString() === "PNG", "PNG do slide atual gerado");
  await p.click(".sl-top button:has-text('Exportar')"); ok(await p.locator(".sl-anote").count() === 1, "exportar avisa que animações não vão para PPTX/PDF/PNG");
  if (await p.locator("[data-export=webm1]").count()) {
    await p.click("[data-export=webm1]"); await p.waitForFunction(() => window.__saved.length >= 4, null, { timeout: 60000 });
    const wb = (await p.evaluate(() => window.__saved))[3]; ok(wb.name.endsWith(".webm") && Buffer.from(wb.b64, "base64").readUInt32BE(0) === 0x1A45DFA3, "vídeo WebM do slide com animações (" + wb.size + " bytes)");
  } else { ok(true, "WebM indisponível neste navegador (opção escondida)"); await p.keyboard.press("Escape"); }

  // 10. axe no editor (o conteúdo do palco é do professor e fica de fora)
  await p.evaluate(axe); const ae = await axeRun(p, [[".sl-viewport"]]); ok(!ae.length, "axe sem violações no editor " + JSON.stringify(ae));

  // 11. voltar à galeria: aparece em Minhas apresentações
  await p.click(".sl-top button[aria-label='Voltar para a galeria']"); await p.waitForTimeout(300);
  ok(await p.locator("section[aria-label='Minhas apresentações'] .sl-card").count() === 1, "apresentação listada em Minhas apresentações");
  await p.click("section[aria-label='Minhas apresentações'] button:has-text('Duplicar')"); await p.waitForTimeout(200);
  ok((await p.evaluate(() => AV.LS.get("decks", []).length)) === 2, "duplicar apresentação");

  // 12. IA (simulada): AV.openSlidesAI preenche o formulário; geração com imagens com fonte
  await p.evaluate((png) => {
    AV.AI.json = async (prompt) => {
      window.__prompt = prompt;
      if (/Reescreva os textos/.test(prompt)) { const n = JSON.parse(prompt.match(/Textos atuais \(JSON\): (\[.*?\])\n/)[1]).length; return { texts: Array.from({ length: n }, (_, i) => "Melhorado " + (i + 1)), notes: "Notas novas" }; }
      return { title: "O ciclo da água", slides: [
        { layout: "cover", title: "O ciclo da água", subtitle: "5º ano" },
        { layout: "list", title: "Etapas", bullets: ["Evaporação", "Condensação", "Precipitação"], notes: "Explique cada etapa.", imageQuery: "water cycle" },
        { layout: "timeline", title: "Caminho da água", items: [{ t: "Sol", d: "aquece" }, { t: "Nuvem", d: "forma" }, { t: "Chuva", d: "cai" }] },
        { layout: "compare", title: "Estados", left: { title: "Líquido", bullets: ["rios"] }, right: { title: "Gasoso", bullets: ["vapor"] } },
        { layout: "quiz", title: "Pergunta?", options: ["a", "b"], answer: 0 },
        { layout: "closing", title: "Obrigado!" }] };
    };
    AV.findImages = async () => [{ data: png, caption: "Ciclo", credit: "Fulano", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:X.png" }];
    AV.openSlidesAI({ topic: "ciclo da água", level: "5º ano do Ensino Fundamental", subject: "Ciências", count: 6, extra: "linguagem simples", images: true });
  }, PNG);
  await p.waitForSelector("#sl-topic"); await p.waitForTimeout(800);
  ok(await p.inputValue("#sl-topic") === "ciclo da água" && await p.inputValue("#sl-count") === "6" && await p.inputValue("#sl-extra") === "linguagem simples", "AV.openSlidesAI preenche o formulário");
  await p.waitForFunction(() => document.querySelectorAll("#sl-ai .bncc-item input:checked").length > 0, null, { timeout: 15000 }).catch(() => {});
  await p.click("#sl-go"); await p.waitForSelector(".sl-ed .sl-live", { timeout: 15000 });
  const ai = await deck();
  ok(ai.title === "O ciclo da água" && ai.slides.length === 6 && ai.bncc.length > 0, "apresentação criada pela IA com BNCC (" + ai.slides.length + " slides)");
  ok(/HABILIDADES DA BNCC/.test(await p.evaluate(() => window.__prompt)) && !/layout \\"quiz\\"/.test(await p.evaluate(() => window.__prompt)), "prompt leva as habilidades e não pede quiz sem pedido");
  ok(!ai.slides.some((s) => s.layout === "quiz"), "quiz não pedido vira lista");
  const imgSlide = ai.slides.find((s) => s.els.some((e) => e.type === "image" && e.src));
  ok(imgSlide && imgSlide.els.some((e) => e.role === "credit" && /Fulano/.test(e.text) && /CC BY-SA/.test(e.text)) && /Fonte da imagem/.test(imgSlide.notes), "imagem com fonte: crédito no slide e nas notas");
  // melhorar com IA
  await p.click(".sl-top button:has-text('Melhorar com IA')"); await p.click(".dlg button:has-text('Reescrever')"); await p.waitForTimeout(900);
  ok((await deck()).slides[0].els.some((e) => e.type === "text" && /^Melhorado/.test(e.text)), "Melhorar este slide com IA reescreve os textos");

  // 13. tema escuro: galeria acessível; celular: galeria sem rolagem lateral
  await p.click(".sl-top button[aria-label='Voltar para a galeria']"); await p.waitForTimeout(200);
  await p.emulateMedia({ colorScheme: "dark" }); await p.waitForTimeout(200);
  const ad = await axeRun(p); ok(!ad.length, "axe sem violações na galeria (tema escuro) " + JSON.stringify(ad));
  await p.emulateMedia({ colorScheme: "light" });
  await p.setViewportSize({ width: 390, height: 800 }); await p.waitForTimeout(400);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "galeria cabe no celular");
  await p.locator("section[aria-label='Minhas apresentações'] .sl-card button:has-text('Abrir')").first().click(); await p.waitForTimeout(400);
  ok(await p.locator(".sl-narrow").isVisible(), "editor no celular mostra aviso de tela maior");

  ok(!errs.length, "sem erros de página " + JSON.stringify(errs));
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exitCode = 1; srv.close(); process.exit(1); });
