/* Slides com IA (simulada): entende pedidos variados, roteiro editável, revisão de qualidade, com e sem imagens, idioma e exportações */
const { chromium } = require("playwright"); const path = require("path"), fs = require("fs"), http = require("http");
const root = path.join(__dirname, ".."); const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) process.exitCode = 1; };
const JSZip = require(path.join(root, "node_modules/jszip"));
const srv = http.createServer((q, r) => { const f = path.join(root, "dist", decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "content-type": f.endsWith(".json") ? "application/json" : "text/html; charset=utf-8" }); r.end(d); } }); }).listen(8786);
const LIBS = { "pptxgenjs@4.0.1/dist/pptxgen.bundle.js": "pptxgenjs/dist/pptxgen.bundle.js", "jspdf@4.2.1/dist/jspdf.umd.min.js": "jspdf/dist/jspdf.umd.min.js" };
/* imagem PNG 64x40 válida para "fotos" e "ilustrações" */
const PNG_BUF = (() => { const { deflateSync } = require("zlib"); const w = 64, hh = 40; const raw = Buffer.alloc((w * 3 + 1) * hh); for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = 40 + x * 3; raw[o + 1] = 120; raw[o + 2] = 200 - y * 2; } const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } c = 0xffffffff; for (const v of b) c = t[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }; const chunk = (ty, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(ty), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); }; const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(hh, 4); ih[8] = 8; ih[9] = 2; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]); })();
const PNG = "data:image/png;base64," + PNG_BUF.toString("base64");
const until = async (fn, ms) => { const t0 = Date.now(); let v; while (Date.now() - t0 < (ms || 20000)) { try { v = await fn(); if (v) return v; } catch (e) {} await new Promise((r) => setTimeout(r, 120)); } return v; };

/* IA simulada com respostas realistas: segue o roteiro do prompt, erra de propósito em um slide (texto enorme, sem notas) para a revisão corrigir */
function mockAI(png) {
  window.__calls = []; window.__photoQ = [];
  const content = (layout, title, k) => {
    const notes = "Comente o slide \"" + title + "\" com um exemplo do cotidiano.";
    switch (layout) {
      case "cover": return { layout, title, subtitle: "Aula para a turma", notes };
      case "closing": return { layout, title, subtitle: "Obrigado!", notes };
      case "section": return { layout, title, subtitle: "Parte " + k, notes };
      case "text": case "image": return { layout, title, text: "Ideia central de " + title.toLowerCase() + " em poucas palavras.", notes, imageQuery: "steam engine" };
      case "two": case "compare": return { layout, title, left: { title: "Antes", bullets: ["Trabalho manual", "Oficinas"] }, right: { title: "Depois", bullets: ["Máquinas", "Fábricas"] }, notes };
      case "timeline": return { layout, title, items: [{ t: "1760", d: "Máquina a vapor" }, { t: "1830", d: "Ferrovias" }, { t: "1870", d: "Eletricidade" }], notes };
      case "stats": case "cards": return { layout, title, items: [{ t: "Vapor", d: "energia" }, { t: "Ferro", d: "matéria-prima" }, { t: "Carvão", d: "combustível" }], notes };
      case "quote": return { layout, title, quote: "O trabalho dignifica.", author: "Ditado popular", notes };
      case "quiz": return { layout, title, options: ["Vapor", "Vento", "Sol", "Água"], answer: 0, notes };
      default: return { layout: "list", title, bullets: ["Primeiro ponto de " + title, "Segundo ponto", "Terceiro ponto"], notes, imageQuery: k === 2 ? "factory 19th century" : "" };
    }
  };
  AV.AI.json = async (prompt) => {
    window.__calls.push(prompt);
    await new Promise((r) => setTimeout(r, 60));
    if (/"perguntas"/.test(prompt)) return { perguntas: [] };
    if (/ROTEIRO ATUAL \(JSON\)/.test(prompt)) {
      const cur = JSON.parse(prompt.match(/ROTEIRO ATUAL \(JSON\): (\[.*?\])\n/s)[1]);
      cur.splice(cur.length - 1, 0, { layout: "timeline", title: "Linha do tempo das invenções", ideia: "datas principais", imageQuery: "" });
      return { title: "Revolução Industrial (ajustado)", slides: cur };
    }
    if (/ROTEIRO de uma apresentação/.test(prompt)) {
      const quiz = /Inclua slides de quiz/.test(prompt);
      const n = +((prompt.match(/(\d+) slides/) || [])[1] || 8);
      const t = (prompt.match(/Tema: (.*?)\.\n/) || [])[1] || "Tema";
      const mid = ["list", "two", "timeline", "cards", "text", "image", "stats", "quote", "list", "compare", "list", "list", "list"];
      const slides = [{ layout: "cover", title: t }];
      for (let i = 1; i < n - 1; i++) slides.push({ layout: quiz && i === n - 2 ? "quiz" : mid[i - 1], title: "Parte " + i + " de " + t, ideia: "o que a turma precisa saber (" + i + ")", imageQuery: i === 2 ? "factory 19th century" : "" });
      slides.push({ layout: "closing", title: "Para lembrar" });
      return { title: t, slides };
    }
    if (/^Revise slides/.test(prompt)) {
      const ask = JSON.parse(prompt.match(/Slides com problema \(JSON\): (\[.*?\])\n/s)[1]);
      window.__repair = ask;
      return { slides: ask.map((a) => Object.assign({}, a.slide, { n: a.n, bullets: ["Ideia curta um", "Ideia curta dois", "Ideia curta três"], text: "", notes: "Notas revisadas pela IA." })) };
    }
    if (/^Crie uma apresentação/.test(prompt)) {
      const lines = [...prompt.matchAll(/^(\d+)\. \[(\w+)\] (.*?)(?: — .*?)?(?: \(imagem: .*?\))?$/gm)];
      const t = (prompt.match(/Tema: (.*?)\.\n/) || [])[1] || "Tema";
      const plan = lines.length ? lines.map((m) => [m[2], m[3]]) : [["cover", t], ["list", "O que é"], ["two", "Comparando"], ["timeline", "Etapas"], ["cards", "Exemplos"], ["closing", "Para lembrar"]];
      const slides = plan.map(([l, ti], k) => content(l, ti, k));
      /* erro proposital: um slide com tópicos enormes e sem notas */
      const bad = slides.findIndex((s, k) => k > 0 && s.layout === "list");
      if (bad > 0) slides[bad] = { layout: "list", title: slides[bad].title, bullets: ["Este tópico ficou longo demais porque a IA escreveu um parágrafo inteiro com muitas palavras que não cabem em um slide e cansam a turma"], notes: "" };
      return { title: t, slides };
    }
    return {};
  };
  AV.findImages = async (q) => { window.__photoQ.push(q); return [{ data: png, title: "Foto de " + q, credit: "Fulano de Tal", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:X.png" }]; };
  window.__saved = [];
  AV.saveFile = async (name, blob) => { const u8 = new Uint8Array(await blob.arrayBuffer()); let s = ""; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); window.__saved.push({ name, size: blob.size, b64: btoa(s) }); return true; };
}

(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  let genHits = 0;
  await p.route("https://**", (r) => r.abort());
  await p.route("https://image.pollinations.ai/**", (r) => { genHits++; r.fulfill({ status: 200, contentType: "image/png", headers: { "access-control-allow-origin": "*" }, body: PNG_BUF }); });
  await p.route("https://cdn.jsdelivr.net/npm/**", (r) => { const k = Object.keys(LIBS).find((x) => r.request().url().endsWith(x)); if (!k) return r.abort(); r.fulfill({ status: 200, contentType: "application/javascript", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(path.join(root, "node_modules", LIBS[k])) }); });
  await p.addInitScript(() => { if (!localStorage.getItem("av:profile")) localStorage.setItem("av:profile", JSON.stringify({ lang: "pt" })); });
  const U = "http://localhost:8786/aulaviva-studio.html";
  const decks = () => p.evaluate(() => AV.LS.get("decks", []));
  const fresh = async () => { if (await p.locator(".sl-top button[aria-label='Voltar para a galeria']").count()) await p.click(".sl-top button[aria-label='Voltar para a galeria']"); else await p.goto(U + "#slides"); await p.waitForSelector("#sl-topic"); await p.evaluate(mockAI, PNG); };
  const ask = async (text) => { await p.fill("#sl-topic", text); await p.waitForTimeout(450); return (await p.locator(".sl-understood").innerText()).replace(/\s+/g, " "); };
  const waitDeck = async (n) => { await p.waitForSelector(".sl-ed .sl-live", { timeout: 60000 }); return until(async () => { const d = await decks(); return d.length >= n && d[0]; }); };

  /* ===== A) pedido completo em uma frase: quantidade, turma, componente e quiz; roteiro editado à mão e pela IA; fotos ===== */
  await fresh();
  const und = await ask("Quero 10 slides sobre a Revolução Industrial para o 8º ano de História, com quiz no final");
  ok(/Entendi/.test(und) && /Revolução Industrial/.test(und) && /10 slides/.test(und) && /8º ano/.test(und) && /com quiz/.test(und), "entende o pedido escrito do jeito do professor: " + und);
  ok((await p.inputValue("#sl-count")) === "10", "quantidade de slides ajustada sozinha");
  ok(await until(async () => /8º ano/.test(await p.locator("#sl-ai .bncc-pick select").first().inputValue().catch(() => "")) || /8/.test(await p.locator("#sl-ai .bncc-pick").innerText())), "turma ajustada no seletor da BNCC");
  ok(await p.isChecked("#sl-img") && await p.isVisible("#sl-imgmode"), "imagens ligadas mostram o tipo de imagem");
  await p.selectOption("#sl-imgmode", "fotos");
  await p.click("#sl-go"); await p.waitForSelector("#sl-write", { timeout: 30000 });
  const outPrompt = await p.evaluate(() => window.__calls.find((c) => /ROTEIRO de uma apresentação/.test(c)));
  ok(/Tema: A Revolução Industrial/.test(outPrompt) && /Pedido do professor, com as palavras dele/.test(outPrompt) && /Inclua slides de quiz/.test(outPrompt), "roteiro pedido com tema limpo, palavras do professor e quiz");
  ok((await p.locator(".sl-olist li").count()) === 10, "roteiro com 10 slides para revisar");
  await p.locator(".sl-olist li").nth(1).locator("input").first().fill("Como era a vida antes das fábricas");
  await p.locator(".sl-olist li").nth(3).locator("button[aria-label^='Subir']").click();
  const t2 = await p.locator(".sl-olist li").nth(2).locator("input").first().inputValue();
  ok(/Parte 3/.test(t2), "reordenar o roteiro (subir slide)");
  await p.locator(".sl-olist li").nth(5).locator("button[aria-label^='Remover']").click();
  ok((await p.locator(".sl-olist li").count()) === 9, "remover slide do roteiro");
  await p.fill("#sl-oask", "acrescente uma linha do tempo das invenções"); await p.click("button:has-text('Ajustar com a IA')");
  ok(await until(async () => (await p.locator(".sl-olist li").count()) === 10 && /Linha do tempo das invenções/.test(await p.locator(".sl-olist").evaluate((e) => [...e.querySelectorAll("input")].map((i) => i.value).join("|")))), "ajuste do roteiro com a IA");
  await p.click("#sl-write");
  const A = await waitDeck(1);
  const wprompt = await p.evaluate(() => window.__calls.find((c) => /^Crie uma apresentação/.test(c)));
  ok(/ROTEIRO APROVADO/.test(wprompt) && /Como era a vida antes das fábricas/.test(wprompt) && /Linha do tempo das invenções/.test(wprompt), "slides escritos seguindo o roteiro aprovado e editado");
  ok(A.slides.length === 10, "apresentação com os 10 slides do roteiro (" + A.slides.length + ")");
  const txt = (s) => s.els.filter((e) => e.type === "text").map((e) => e.text).join(" ");
  ok(A.slides.some((s) => /Como era a vida antes das fábricas/.test(txt(s))), "título editado entra na apresentação");
  ok(A.slides.some((s) => s.layout === "quiz" || s.els.some((e) => e.quiz || /Vapor/.test(e.text || ""))), "quiz pedido aparece");
  const rep = await p.evaluate(() => window.__repair || []);
  ok(rep.length >= 1 && !A.slides.some((s) => /parágrafo inteiro/.test(txt(s))), "revisão automática corrige slide com texto longo (" + rep.length + ")");
  ok(A.slides.some((s) => /Notas revisadas pela IA/.test(s.notes || "")), "slide corrigido ganha notas do apresentador");
  const imgA = A.slides.filter((s) => s.els.some((e) => e.type === "image" && e.src));
  ok(imgA.length >= 1 && imgA.every((s) => s.els.some((e) => e.role === "credit" && /Fulano/.test(e.text))) && genHits === 0, "só fotos com licença livre, com crédito (" + imgA.length + " slides)");

  /* exportações da apresentação criada pela IA */
  await p.waitForSelector(".sl-top button:has-text('Exportar')");
  const exp = async (kind) => { const n0 = await p.evaluate(() => window.__saved.length); await p.click(".sl-top button:has-text('Exportar')"); await p.click("[data-export=" + kind + "]"); await p.waitForFunction((n) => window.__saved.length > n, n0, { timeout: 180000 }); await until(async () => (await p.locator(".dlg").count()) === 0, 30000); const f = (await p.evaluate(() => window.__saved)).slice(-1)[0]; return Object.assign(f, { buf: Buffer.from(f.b64, "base64") }); };
  const px = await exp("pptx");
  const z = await JSZip.loadAsync(px.buf); const zs = Object.keys(z.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f));
  const allX = (await Promise.all(zs.map((f) => z.file(f).async("string")))).join("");
  ok(zs.length === 10 && allX.includes("Revolução Industrial") && allX.includes("<p:pic>"), "PPTX com os 10 slides, texto editável e fotos");
  const pdf = await exp("pdf"); ok(pdf.buf.slice(0, 5).toString() === "%PDF-" && pdf.size > 20000, "PDF exportado (" + pdf.size + " bytes)");
  const pz = await exp("pngzip"); const z2 = await JSZip.loadAsync(pz.buf); ok(Object.keys(z2.files).filter((f) => f.endsWith(".png")).length === 10, "ZIP com 10 imagens PNG");
  const ht = await exp("html"); ok(ht.name.endsWith(".html") && ht.buf.toString().includes("<img"), "HTML para apresentar offline");
  const nt = await exp("pdfnotes"); ok(nt.buf.slice(0, 5).toString() === "%PDF-", "PDF com notas do apresentador");
  if (await (async () => { await p.click(".sl-top button:has-text('Exportar')"); const c = await p.locator("[data-export=webm1]").count(); await p.keyboard.press("Escape"); return c; })()) {
    const wb = await exp("webm1"); ok(wb.name.endsWith(".webm") && wb.buf.readUInt32BE(0) === 0x1A45DFA3, "vídeo WebM do slide (" + wb.size + " bytes)");
  }

  /* ===== B) educação infantil, sem imagens, sem roteiro, sem quiz ===== */
  await fresh();
  const und2 = await ask("O ciclo da água para crianças de 5 anos, sem imagens");
  ok(/ciclo da água/i.test(und2) && /Educação Infantil/i.test(und2) && /sem imagens/.test(und2) && !(await p.isChecked("#sl-img")), "entende idade → Educação Infantil e desliga as imagens: " + und2);
  await p.uncheck("#sl-outline");
  await p.click("#sl-go");
  const B = await waitDeck(2);
  const bp = await p.evaluate(() => window.__calls.find((c) => /^Crie uma apresentação/.test(c)));
  ok(/Não inclua perguntas, exercícios nem quiz/.test(bp) && !/ROTEIRO APROVADO/.test(bp), "sem quiz pedido e direto, sem roteiro");
  ok(B.slides.length >= 5 && !B.slides.some((s) => s.layout === "quiz") && !B.slides.some((s) => s.els.some((e) => e.type === "image" && e.src)), "apresentação sem imagens e sem quiz (" + B.slides.length + " slides)");
  ok(await p.evaluate(() => window.__photoQ.length === 0) && genHits === 0, "nenhuma busca de imagem quando o professor pede sem imagens");

  /* ===== C) idioma e ilustrações criadas por IA ===== */
  await fresh();
  const und3 = await ask("6 slides sobre o sistema solar em inglês para o 6º ano");
  ok((await p.inputValue("#sl-lang")) === "en" && (await p.inputValue("#sl-count")) === "6" && /Sistema solar/i.test(und3), "entende idioma e quantidade: " + und3);
  await p.check("#sl-img"); await p.selectOption("#sl-imgmode", "ia");
  await p.click("#sl-go"); await p.waitForSelector("#sl-write", { timeout: 30000 }); await p.click("#sl-write");
  const C = await waitDeck(3);
  const cslides = C.slides.filter((s) => s.els.some((e) => e.type === "image" && e.src));
  ok(genHits >= 1 && cslides.length >= 1 && cslides.every((s) => s.els.some((e) => e.role === "credit" && /criada por IA/.test(e.text))) && await p.evaluate(() => window.__photoQ.length === 0), "ilustrações criadas por IA, identificadas no slide (" + genHits + ")");
  ok(cslides.every((s) => /ilustração criada por IA/.test(s.notes || "")), "nota avisa para conferir a ilustração");

  /* ===== D) IA devolve roteiro ruim: avisa e não trava ===== */
  await fresh();
  await p.evaluate(() => { const old = AV.AI.json; AV.AI.json = async (pr, o) => (/ROTEIRO de uma apresentação/.test(pr) ? { slides: [{ title: "só um" }] } : old(pr, o)); });
  await ask("Frações equivalentes");
  await p.click("#sl-go");
  ok(await until(async () => /roteiro/i.test(await p.locator(".toast").last().innerText().catch(() => ""))) && !(await p.locator("#sl-go").isDisabled()), "roteiro inválido: avisa e libera o botão");

  /* ===== E) celular: roteiro cabe na tela ===== */
  await fresh(); await p.setViewportSize({ width: 390, height: 820 });
  await ask("8 slides sobre os biomas brasileiros com imagens");
  await p.click("#sl-go"); await p.waitForSelector("#sl-write", { timeout: 30000 });
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "roteiro cabe no celular sem rolagem lateral");
  if (process.env.SHOTS) await p.evaluate(() => { document.querySelectorAll(".toast").forEach((t) => t.remove()); document.querySelector(".sl-outline").scrollIntoView(); });
  if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, "slides-outline-mobile.png"), fullPage: false });

  ok(!errs.length, "sem erros de página " + JSON.stringify(errs));
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exitCode = 1; srv.close(); process.exit(1); });
