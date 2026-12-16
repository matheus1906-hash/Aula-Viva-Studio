/* Estúdio de slides: galeria, modelos, editor, desfazer, salvar/recarregar, IA (simulada), apresentar e exportar PPTX/PDF/PNG */
const { chromium } = require("playwright"); const path = require("path"), fs = require("fs"), http = require("http");
const root = path.join(__dirname, ".."); const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) process.exitCode = 1; };
const axe = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const JSZip = require(path.join(root, "node_modules/jszip"));
const srv = http.createServer((q, r) => { const f = path.join(root, "dist", decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "content-type": f.endsWith(".json") ? "application/json" : "text/html; charset=utf-8" }); r.end(d); } }); }).listen(8785);
/* bibliotecas do CDN servidas do node_modules (mesmos arquivos do SRI do build) */
const LIBS = { "pptxgenjs@4.0.1/dist/pptxgen.bundle.js": "pptxgenjs/dist/pptxgen.bundle.js", "jspdf@4.2.1/dist/jspdf.umd.min.js": "jspdf/dist/jspdf.umd.min.js" };
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAIAAABxZ0isAAAAHUlEQVR4nGNgGAWjYBSMglEwCkbBKBgFo2AUDAkAAKXwAQGtTJmYAAAAAElFTkSuQmCC";
const until = async (fn, ms) => { const t0 = Date.now(); let v; while (Date.now() - t0 < (ms || 20000)) { try { v = await fn(); if (v) return v; } catch (e) {} await new Promise((r) => setTimeout(r, 120)); } return v; };
const axeRun = (p, exclude) => p.evaluate(async (ex) => (await axe.run({ exclude: ex }, { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations.map((v) => v.id + " (" + v.nodes.length + "): " + v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")), exclude || []);
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 860 }, acceptDownloads: true }); const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  /* o CI é lento: o teste roda com a CPU 4× mais lenta (SLIDES_CPU=1 desliga) */
  const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: +(process.env.SLIDES_CPU || 4) });
  await p.route("https://**", (r) => r.abort());
  await p.route("https://cdn.jsdelivr.net/npm/**", (r) => { const k = Object.keys(LIBS).find((x) => r.request().url().endsWith(x)); if (!k) return r.abort(); r.fulfill({ status: 200, contentType: "application/javascript", headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(path.join(root, "node_modules", LIBS[k])) }); });
  await p.addInitScript(() => { if (!localStorage.getItem("av:profile")) localStorage.setItem("av:profile", JSON.stringify({ lang: "pt" })); });
  const U = "http://localhost:8785/aulaviva-studio.html";
  const deck = () => p.evaluate(() => AV.LS.get("decks", [])[0]);
  const els = async () => (await deck()).slides[0].els;
  await p.goto(U + "#slides"); await p.waitForSelector(".sl-gal");

  // 1. galeria
  ok(await p.locator("#sl-ai #sl-topic").count() === 1 && await p.locator("#sl-ai .bncc-pick").count() === 1, "galeria mostra o card de IA com BNCC");
  const nt = await p.locator(".sl-tpls .sl-card").count(); ok(nt >= 30, "pelo menos 30 modelos prontos (" + nt + ")");
  ok(await p.evaluate(() => AV.SLIDE_MODELOS.every((t) => t.slides.length >= 4 && t.slides.length <= 8) && AV.slides.LAYOUTS.length >= 14 && Object.keys(AV.SLIDE_DATA.THEMES).length >= 13), "cada modelo tem 4 a 8 slides; 14 layouts e 13 estilos");
  await p.fill("#sl-search", "mapa mental"); ok(await until(async () => (await p.locator(".sl-tpls .sl-card").count()) === 2), "busca de modelos filtra a grade");
  await p.fill("#sl-search", ""); await until(async () => (await p.locator(".sl-tpls .sl-card").count()) === nt);
  await p.locator(".sl-tpls .sl-card .sl-thumbbtn").first().click(); ok(await until(() => p.locator(".dlg button:has-text('Usar este modelo')").isVisible()), "clique no modelo abre a pré-visualização");
  await p.keyboard.press("ArrowRight"); ok(await until(async () => /Slide 2 de/.test(await p.locator(".sl-pvwrap").innerText())), "pré-visualização navega pelos slides");
  await p.click(".dlg button:has-text('Fechar')");
  ok(await p.evaluate(() => AV.SLIDE_DATA.FIGURES.length >= 20 && AV.SLIDE_DATA.STICKERS.reduce((a, c) => a + c[1].length, 0) >= 150), "20+ figuras e 150+ adesivos");
  await p.evaluate(axe);
  const ag = await axeRun(p); ok(!ag.length, "axe sem violações na galeria " + JSON.stringify(ag));

  // 2. abrir um modelo pronto
  await p.locator(".sl-card button:has-text('Usar modelo')").first().click(); await p.waitForSelector(".sl-ed .sl-live");
  ok(await until(async () => (await p.locator(".sl-th").count()) === 7), "modelo abre no editor com os 7 slides na faixa de páginas");
  ok(await until(async () => (await p.locator(".sl-th .sl-mini").count()) >= 3), "miniaturas da faixa desenhadas sob demanda");
  await until(() => deck());
  const n0 = (await els()).length;

  // 3. adicionar texto, forma, adesivo e figura
  await p.click("#sl-tab-texto"); await p.click("button.sl-tadd:has-text('Adicionar título')"); await p.waitForTimeout(150);
  await p.click("#sl-tab-elementos"); await p.click("button[aria-label='Adicionar Retângulo']"); await p.waitForTimeout(100);
  await p.click("button[aria-label='Adicionar figura Lâmpada (ideia)']"); await p.waitForTimeout(100);
  await p.locator("button.sl-st").first().click();
  let E = await until(async () => { const x = await els(); return x.length === n0 + 4 && x; }); ok(E && E.length === n0 + 4 && ["text", "shape", "figure", "sticker"].every((t) => E.slice(n0).some((e) => e.type === t)), "texto, forma, figura e adesivo adicionados e salvos");
  const st = E[E.length - 1];

  // 4. mover arrastando e desfazer
  const elById = async (id) => (await els()).find((e) => e.id === id);
  const box = await p.locator(".sl-live .sl-el[data-id='" + st.id + "']").boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down();
  await p.mouse.move(box.x + box.width / 2 - 150, box.y + box.height / 2 - 90, { steps: 6 }); await p.mouse.up();
  let moved = await until(async () => { const m = await elById(st.id); return m.x < st.x - 100 && m.y < st.y - 50 && m; });
  ok(!!moved, "adesivo movido arrastando");
  await p.keyboard.press("Control+z");
  ok(await until(async () => { const m = await elById(st.id); return m.x === st.x && m.y === st.y; }), "Ctrl+Z desfaz o movimento");
  await p.keyboard.press("Control+y");
  ok(await until(async () => (await elById(st.id)).x < st.x - 100), "Ctrl+Y refaz");
  moved = await elById(st.id);
  const hd = await p.locator(".sl-hd-se").boundingBox(); await p.mouse.move(hd.x + hd.width / 2, hd.y + hd.height / 2); await p.mouse.down(); await p.mouse.move(hd.x + 60, hd.y + 60, { steps: 4 }); await p.mouse.up();
  ok(await until(async () => { const r = await elById(st.id); return r.w > moved.w + 30 && Math.abs(r.w - r.h) < 2; }), "alça redimensiona mantendo a proporção do adesivo");
  await p.keyboard.press("Control+d"); ok(await until(async () => (await els()).length === n0 + 5), "Ctrl+D duplica");
  await p.keyboard.press("Delete"); ok(await until(async () => (await els()).length === n0 + 4), "Delete exclui");
  await p.locator(".sl-live .sl-el[data-id='" + st.id + "']").click(); await p.click(".sl-pop.r summary"); await p.click("button[aria-label='Centralizar na horizontal']");
  ok(await until(async () => { const a = await elById(st.id); return Math.abs(a.x + a.w / 2 - 640) <= 1; }), "alinhar ao centro do slide");
  ok(await p.locator(".sl-float").isVisible(), "menu flutuante junto do elemento selecionado");

  // 4b. guias entre elementos, seleção por retângulo e agrupar
  await p.keyboard.press("Escape");
  const title = (await els()).find((e) => e.role === "title"), sub = (await els()).find((e) => e.role === "subtitle");
  const sb = await p.locator(".sl-live .sl-el[data-id='" + sub.id + "']").boundingBox();
  await p.mouse.move(sb.x + 30, sb.y + 10); await p.mouse.down(); await p.mouse.move(sb.x + 34, sb.y + 50, { steps: 5 }); await p.mouse.up();
  ok(await until(async () => { const m = await elById(sub.id); return m.y > sub.y + 20 && m.x === title.x; }), "guia inteligente encaixa na borda de outro elemento");
  const vb = await p.locator(".sl-live").boundingBox(), k = vb.width / 1280;
  await p.keyboard.press("Escape"); await p.mouse.move(vb.x + 20 * k, vb.y + 20 * k); await p.mouse.down(); await p.mouse.move(vb.x + 740 * k, vb.y + 700 * k, { steps: 6 }); await p.mouse.up();
  ok(await until(async () => (await p.locator(".sl-selayer .sl-sel:not(.grpbox)").count()) >= 2), "seleção por retângulo pega vários elementos");
  await p.keyboard.press("Control+g");
  ok(await until(async () => { const g = (await els()).filter((e) => e.group); return g.length >= 2 && g.every((e) => e.group === g[0].group); }), "Ctrl+G agrupa");
  await p.keyboard.press("Escape"); await p.locator(".sl-live .sl-el[data-id='" + title.id + "']").click({ position: { x: 30, y: 30 } });
  ok(await until(async () => (await p.locator(".sl-selayer .sl-sel:not(.grpbox)").count()) >= 2), "clicar num elemento do grupo seleciona o grupo");
  await p.keyboard.press("Control+Shift+g"); ok(await until(async () => !(await els()).some((e) => e.group)), "Ctrl+Shift+G desagrupa");
  await p.keyboard.press("Escape");

  // 4c. colar texto, soltar imagem, filtros e virar
  await p.evaluate(() => { const dt = new DataTransfer(); dt.setData("text/plain", "Texto colado"); document.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true })); });
  ok(await until(async () => (await els()).some((e) => e.type === "text" && e.text === "Texto colado")), "colar texto cria uma caixa de texto");
  await p.evaluate((png) => { const bin = atob(png.split(",")[1]), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); const dt = new DataTransfer(); dt.items.add(new File([u], "foto.png", { type: "image/png" })); const vp = document.querySelector(".sl-viewport"), r = vp.getBoundingClientRect(); vp.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); }, PNG);
  const img = await until(async () => (await els()).find((e) => e.type === "image" && e.alt === "foto"));
  ok(!!img, "arrastar imagem do computador para o palco");
  await until(() => p.locator(".sl-tools summary[aria-label='Filtros']").isVisible());
  await p.click(".sl-tools summary[aria-label='Filtros']"); await p.click(".sl-popm button:has-text('P&B')");
  ok(await until(async () => (await elById(img.id)).fg === 100), "filtro de imagem (preto e branco)");
  await p.click(".sl-tools summary[aria-label='Virar']"); await p.click(".sl-popm button:has-text('Virar na horizontal')");
  ok(await until(async () => (await elById(img.id)).flipX === true), "virar imagem na horizontal");
  await p.keyboard.press("Escape");

  // 5. editar texto no palco
  await p.locator(".sl-live .sl-el[data-id='" + title.id + "']").dblclick({ position: { x: 40, y: 30 } });
  await until(() => p.locator(".sl-txt[contenteditable]").count());
  await p.keyboard.type("Água em movimento"); await p.mouse.click(5, 400);
  ok(await until(async () => (await elById(title.id)).text === "Água em movimento"), "texto editado direto no palco");

  // 5b. zoom, grade e atalhos
  const z0 = await p.locator(".sl-zoomv").innerText(); await p.click("button[aria-label='Aumentar zoom']");
  ok(await until(async () => parseInt(await p.locator(".sl-zoomv").innerText()) > parseInt(z0)), "zoom aumenta (" + z0 + ")");
  await p.click(".sl-zoomv"); ok(await until(async () => (await p.locator(".sl-zoomv").innerText()) === z0), "ajustar à tela volta ao zoom inicial");
  await p.click("button[aria-label='Ver todos os slides em grade']"); ok(await until(async () => (await p.locator(".sl-gridview .sl-gcard").count()) === 7), "modo grade mostra todos os slides");
  await p.locator(".sl-gridview .sl-gcard .sl-thb").first().click(); ok(await until(() => p.locator(".sl-viewport").isVisible()), "clicar na grade volta ao palco");
  await p.locator(".sl-viewport").click({ position: { x: 5, y: 5 } }); await p.keyboard.press("?");
  ok(await until(() => p.locator(".dlg:has-text('Atalhos do teclado')").isVisible()), "? mostra os atalhos"); await p.keyboard.press("Escape");

  // 6. adicionar slide, notas
  await p.click("button[aria-label='Inserir slide depois do 1']");
  ok(await until(async () => (await p.locator(".sl-th").count()) === 8 && (await deck()).slides.length === 8), "slide inserido pelo + da faixa");
  await p.click("button[aria-label='Notas do apresentador e transição']"); await p.fill(".sl-notes", "Notas de teste");
  ok(await until(async () => (await deck()).slides[1].notes === "Notas de teste"), "notas do apresentador salvas");

  // layout, reordenar, tabela e gráfico
  await p.click("#sl-tab-modelos"); await p.click("button[aria-label='Layout: Duas colunas']");
  ok(await until(async () => { const d = await deck(); return d.slides[1].layout === "two" && d.slides[1].notes === "Notas de teste"; }), "aplicar layout mantém as notas");
  const id1 = (await deck()).slides[1].id; await p.hover(".sl-th >> nth=1"); await p.click("button[aria-label='Mover slide 2 para a direita']");
  ok(await until(async () => (await deck()).slides[2].id === id1), "reordenar slides");
  await p.click("#sl-tab-dados"); await p.click("button:has-text('Inserir tabela')"); await p.locator(".dlg .sl-tgrid input").first().fill("Planeta"); await p.click(".dlg button:has-text('Aplicar')");
  await p.click("button:has-text('Gráfico de pizza')"); await p.click(".dlg button:has-text('Aplicar')");
  ok(await until(async () => { const s3 = (await deck()).slides[2].els; return s3.some((e) => e.type === "table" && e.rows[0][0] === "Planeta") && s3.some((e) => e.type === "chart" && e.chart === "pie"); }), "tabela editável e gráfico de pizza inseridos");
  await p.click(".sl-strip .sl-thb >> nth=0"); await p.waitForTimeout(300);

  // 7. salvar e recarregar
  await until(async () => (await p.locator(".sl-status").innerText()).includes("Salvo"));
  await p.reload(); await p.waitForSelector(".sl-ed .sl-live");
  ok(await until(async () => (await p.locator(".sl-th").count()) === 8 && (await els()).some((e) => e.id === st.id)), "apresentação reabre igual após recarregar");

  // 8. apresentar
  const pcount = () => p.locator(".sl-pcount").innerText();
  await p.click(".sl-top button:has-text('Apresentar')"); await p.waitForSelector(".sl-present");
  await p.keyboard.press("ArrowRight");
  ok(await until(async () => /^2 \/ 8$/.test(await pcount())), "modo apresentação navega com as setas");
  await p.keyboard.press("Escape"); ok(await until(async () => (await p.locator(".sl-present").count()) === 0), "Esc sai da apresentação");

  // 8b. animações: entrada, duração, passo no clique, apresentar, mágica e transição
  ok(await p.evaluate(() => AV.slides.ANIM_IN.length >= 16 && AV.slides.PAGE_PRESETS.length >= 8 && AV.slides.TRANSITIONS.length >= 9), "16+ estilos de entrada, 8+ presets e 8+ transições");
  ok(await p.evaluate(() => { const d = AV.slides.cleanDeck({ slides: [{ transition: "explodir", els: [{ type: "text", text: "a", group: "<x>", anim: { in: "foguete", out: "x", loop: "pulse" } }, { type: "sticker", emoji: "⭐", anim: { in: "type", dur: 99, loop: "spin" } }, { type: "image", fb: 900, fg: -5, flipX: 1 }] }] }); const [t, st, im] = d.slides[0].els; return d.slides[0].transition === "none" && !t.anim && !t.group && st.anim.in === "fade" && st.anim.dur === 8 && st.anim.loop === "spin" && im.fb === 200 && im.fg === 0 && im.flipX === true; }), "sanitizador aceita só valores conhecidos (animação, grupo, filtros)");
  await p.click("#sl-tab-animar");
  const sl0 = (await deck()).slides[0], ttl0 = sl0.els.find((e) => e.role === "title"), sub0 = sl0.els.find((e) => e.role === "subtitle");
  await p.keyboard.press("Escape"); await p.locator(".sl-live .sl-el[data-id='" + ttl0.id + "']").click({ position: { x: 20, y: 20 } });
  await p.locator(".sl-acard[aria-label='Entrada: Pular (pop)']").hover();
  await p.click(".sl-acard[aria-label='Entrada: Pular (pop)']");
  ok(await until(async () => (await elById(ttl0.id)).anim.in === "pop"), "animação de entrada aplicada ao elemento");
  await p.fill("#sl-an-dur", "2"); await p.dispatchEvent("#sl-an-dur", "change");
  ok(await until(async () => (await elById(ttl0.id)).anim.dur === 2), "duração alterada");
  await p.selectOption("#sl-an-speed", "0.45");
  ok(await until(async () => (await elById(ttl0.id)).anim.dur === 0.45), "velocidade rápida");
  await p.keyboard.press("Escape"); await p.locator(".sl-live .sl-el[data-id='" + sub0.id + "']").click({ position: { x: 20, y: 10 } });
  await p.click(".sl-acard[aria-label='Entrada: Digitar']"); await until(() => p.locator("#sl-an-start").count());
  await p.selectOption("#sl-an-start", "click");
  ok(await until(async () => (await elById(sub0.id)).anim.start === "click" && (await p.locator(".sl-order li").count()) >= 2 && /Clique 1/.test(await p.locator(".sl-order").innerText())), "ordem das animações mostra o passo no clique");
  const oi = await p.evaluate((id) => [...document.querySelectorAll(".sl-order li")].findIndex((li) => li.classList.contains("on")), sub0.id);
  await p.locator(".sl-order li").nth(oi).locator("button[aria-label='Animar antes']").click();
  ok(oi > 0 && await until(async () => (await deck()).slides[0].order.indexOf(sub0.id) === oi - 1), "reordenar animações");
  await p.locator(".sl-order li").nth(oi - 1).locator("button[aria-label='Animar depois']").click(); await until(async () => (await deck()).slides[0].order.indexOf(sub0.id) === oi);
  await p.click(".sl-top button:has-text('Apresentar')"); await p.waitForSelector(".sl-present");
  const subOp = () => p.evaluate((id) => { const n = [...document.querySelectorAll(".sl-present .sl-pslot")].pop().querySelector("[data-id='" + id + "']"); return n ? n.style.opacity : "?"; }, sub0.id);
  ok(await until(async () => (await subOp()) === "0" && /^1 \//.test(await pcount())), "elemento no clique começa escondido");
  await p.waitForTimeout(600); await p.keyboard.press("ArrowRight");
  ok(await until(async () => /^1 \//.test(await pcount()) && (await subOp()) !== "0"), "1º clique anima o elemento sem trocar de slide");
  await p.waitForTimeout(1200); await p.keyboard.press("ArrowRight");
  ok(await until(async () => /^2 \//.test(await pcount())), "2º clique vai para o próximo slide (com transição)");
  await p.waitForTimeout(1500); await p.keyboard.press("ArrowLeft");
  ok(await until(async () => /^1 \//.test(await pcount()) && (await subOp()) !== "0"), "voltar mostra o slide anterior completo");
  await p.waitForTimeout(1500); await p.keyboard.press("ArrowLeft");
  ok(await until(async () => /^1 \//.test(await pcount()) && (await subOp()) === "0"), "voltar de novo desfaz o passo do clique");
  await p.click(".sl-pbar button:has-text('Reduzir movimento')");
  ok(await until(async () => (await p.locator(".sl-pbar button:has-text('Reduzir movimento')").getAttribute("aria-pressed")) === "true"), "opção de reduzir movimento ao apresentar");
  await p.keyboard.press("Escape"); await until(async () => (await p.locator(".sl-present").count()) === 0);
  await p.click("button[aria-label='Pré-visualizar animações']");
  ok(await until(async () => (await p.locator(".sl-pv").count()) === 1), "prévia das animações no palco"); await p.locator(".sl-pv").click().catch(() => {});
  await p.click("#sl-magic");
  ok(await until(async () => { const d = await deck(); return d.slides.every((s) => s.els.some((e) => e.anim && e.anim.in)) && d.slides[0].els.find((e) => e.role === "title").anim.delay === 0; }), "animação mágica aplicada em todos os slides");
  await p.click(".sl-acard[aria-label='Animar o slide: Pop em cascata']");
  ok(await until(async () => (await deck()).slides[0].els.filter((e) => e.anim).every((e) => e.anim.in === "pop")), "preset anima o slide inteiro");
  await p.locator(".sl-pv").click().catch(() => {});
  await p.click("button[aria-label='Notas do apresentador e transição']");
  await p.selectOption(".sl-under select[aria-label='Transição do slide']", "flip"); await p.selectOption(".sl-under select[aria-label='Duração da transição']", "1.2");
  await until(async () => { const s0 = (await deck()).slides[0]; return s0.transition === "flip" && s0.tdur === 1.2; });
  await until(async () => (await p.locator(".sl-status").innerText()).includes("Salvo"));
  await p.reload(); await p.waitForSelector(".sl-ed .sl-live");
  await p.click("button[aria-label='Notas do apresentador e transição']");
  ok(await until(async () => { const tr0 = (await deck()).slides[0]; return tr0.transition === "flip" && tr0.tdur === 1.2 && (await p.inputValue(".sl-under select[aria-label='Transição do slide']")) === "flip"; }), "transição salva e recarregada");

  // 9. exportar (PPTX, PDF, PNG)
  await p.evaluate(() => { window.__saved = []; AV.saveFile = async (name, blob) => { const u8 = new Uint8Array(await blob.arrayBuffer()); let s = ""; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); window.__saved.push({ name, size: blob.size, b64: btoa(s) }); return true; }; });
  for (const kind of ["pptx", "pdf", "png"]) { await p.click(".sl-top button:has-text('Exportar')"); await p.click("[data-export=" + kind + "]"); await p.waitForFunction((n) => window.__saved.length >= n, ["pptx", "pdf", "png"].indexOf(kind) + 1, { timeout: 120000 }); await until(async () => (await p.locator(".dlg").count()) === 0); }
  const saved = await p.evaluate(() => window.__saved);
  const pptx = saved.find((s) => s.name.endsWith(".pptx")), pdf = saved.find((s) => s.name.endsWith(".pdf")), png = saved.find((s) => s.name.endsWith(".png"));
  ok(pptx && pptx.size > 20000, "PPTX gerado (" + (pptx && pptx.size) + " bytes)");
  if (pptx) {
    const z = await JSZip.loadAsync(Buffer.from(pptx.b64, "base64"));
    const slides = Object.keys(z.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)), notes = Object.keys(z.files).filter((f) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(f));
    const x1 = await z.file("ppt/slides/slide1.xml").async("string");
    ok(slides.length === 8, "PPTX com 8 slides (" + slides.length + ")");
    ok(x1.includes("Água em movimento") && /prstGeom prst="(rect|roundRect|ellipse)"/.test(x1) && x1.includes("<p:pic>"), "PPTX tem texto editável, formas e imagens");
    ok(notes.length >= 1 && (await Promise.all(notes.map((n) => z.file(n).async("string")))).some((s) => s.includes("Notas de teste")), "PPTX leva as notas do apresentador");
  }
  ok(pdf && pdf.size > 20000 && Buffer.from(pdf.b64, "base64").slice(0, 5).toString() === "%PDF-", "PDF gerado (" + (pdf && pdf.size) + " bytes)");
  ok(png && Buffer.from(png.b64, "base64").slice(1, 4).toString() === "PNG", "PNG do slide atual gerado");
  /* a janela de exportação fica na frente do estúdio (antes ficava escondida atrás dele) e tem formatos variados */
  await p.click(".sl-top button:has-text('Exportar')"); await p.waitForSelector("[data-export=pdfnotes]");
  ok(await p.evaluate(() => { const b = document.querySelector("[data-export=pdf]").getBoundingClientRect(); const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return !!(el && el.closest(".dlg")); }), "janela de exportação aparece na frente do estúdio");
  ok((await p.locator("[data-export]").count()) >= 14, "exportação com muitos formatos (" + (await p.locator("[data-export]").count()) + ")");
  await p.keyboard.press("Escape");
  for (const [kind, ext] of [["pdfnotes", ".pdf"], ["hand3", ".pdf"], ["jpgzip", ".zip"], ["html", ".html"], ["txt", ".txt"], ["canva", ".pptx"]]) {
    const n0 = (await p.evaluate(() => window.__saved.length));
    await p.click(".sl-top button:has-text('Exportar')"); await p.click("[data-export=" + kind + "]");
    await p.waitForFunction((n) => window.__saved.length > n, n0, { timeout: 120000 });
    const f = (await p.evaluate(() => window.__saved)).slice(-1)[0];
    const buf = Buffer.from(f.b64, "base64");
    const good = f.name.endsWith(ext) && f.size > 200 && (ext === ".pdf" ? buf.slice(0, 5).toString() === "%PDF-" : ext === ".zip" || ext === ".pptx" ? buf.slice(0, 2).toString() === "PK" : ext === ".html" ? buf.toString().includes("<img") : buf.toString().includes("Slide 1"));
    ok(good, "exporta " + kind + " (" + f.name + ", " + f.size + " bytes)");
  }
  ok(await until(async () => !(await p.locator(".dlg").count())), "janela fecha depois de exportar");
  await p.click(".sl-top button:has-text('Exportar')"); ok(await until(async () => (await p.locator(".sl-anote").count()) === 1), "exportar avisa que animações não vão para PPTX/PDF/PNG");
  if (await p.locator("[data-export=webm1]").count()) {
    const n1 = await p.evaluate(() => window.__saved.length);
    await p.click("[data-export=webm1]"); await p.waitForFunction((n) => window.__saved.length > n, n1, { timeout: 120000 });
    const wb = (await p.evaluate(() => window.__saved)).slice(-1)[0]; ok(wb.name.endsWith(".webm") && Buffer.from(wb.b64, "base64").readUInt32BE(0) === 0x1A45DFA3, "vídeo WebM do slide com animações (" + wb.size + " bytes)");
  } else { ok(true, "WebM indisponível neste navegador (opção escondida)"); await p.keyboard.press("Escape"); }
  await until(async () => (await p.locator(".dlg").count()) === 0);

  // 10. axe no editor (o conteúdo do palco é do professor e fica de fora)
  for (const t of ["ia", "elementos", "animar"]) { await p.click("#sl-tab-" + t); await p.waitForTimeout(300); await p.evaluate(axe); const ae = await axeRun(p, [[".sl-viewport"]]); ok(!ae.length, "axe sem violações no editor (" + t + ") " + JSON.stringify(ae)); }

  // 11. voltar à galeria: aparece em Minhas apresentações
  await p.click(".sl-top button[aria-label='Voltar para a galeria']");
  ok(await until(async () => (await p.locator("section[aria-label='Minhas apresentações'] .sl-card").count()) === 1), "apresentação listada em Minhas apresentações");
  await p.click("section[aria-label='Minhas apresentações'] .sl-cmenu summary"); await p.click("section[aria-label='Minhas apresentações'] .sl-popm button:has-text('Duplicar')");
  ok(await until(async () => (await p.evaluate(() => AV.LS.get("decks", []).length)) === 2), "duplicar apresentação pelo menu");

  // 12. IA (simulada): AV.openSlidesAI preenche o formulário; geração com imagens com crédito
  await p.evaluate((png) => {
    AV.AI.json = async (prompt) => {
      window.__prompt = prompt;
      if (/Textos atuais \(JSON\)/.test(prompt)) { const n = JSON.parse(prompt.match(/Textos atuais \(JSON\): (\[.*?\])\n/)[1]).length; return { texts: Array.from({ length: n }, (_, i) => "Melhorado " + (i + 1)), notes: "Notas novas" }; }
      return { title: "O ciclo da água", slides: [
        { layout: "cover", title: "O ciclo da água", subtitle: "5º ano" },
        { layout: "list", title: "Etapas", bullets: ["Evaporação", "Condensação", "Precipitação"], notes: "Explique cada etapa.", imageQuery: "water cycle" },
        { layout: "timeline", title: "Caminho da água", items: [{ t: "Sol", d: "aquece" }, { t: "Nuvem", d: "forma" }, { t: "Chuva", d: "cai" }] },
        { layout: "text", title: "Texto longo", text: "A água evapora com o calor do Sol. O vapor sobe e esfria. Formam-se as nuvens. A chuva cai e volta aos rios. Parte infiltra no solo e abastece os aquíferos subterrâneos que guardam água. Outra parte escoa pela superfície até chegar novamente aos oceanos." },
        { layout: "quiz", title: "Pergunta?", options: ["a", "b"], answer: 0 },
        { layout: "closing", title: "Obrigado!" }] };
    };
    AV.findImages = async () => [{ data: png, title: "Ciclo", credit: "Fulano", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:X.png" }];
    AV.openSlidesAI({ topic: "ciclo da água", level: "5º ano do Ensino Fundamental", subject: "Ciências", count: 6, extra: "linguagem simples", images: true });
  }, PNG);
  await p.waitForSelector("#sl-topic");
  ok(await until(async () => (await p.inputValue("#sl-topic")) === "ciclo da água" && (await p.inputValue("#sl-count")) === "6" && (await p.inputValue("#sl-extra")) === "linguagem simples"), "AV.openSlidesAI preenche o formulário");
  await p.waitForFunction(() => document.querySelectorAll("#sl-ai .bncc-item input:checked").length > 0, null, { timeout: 30000 }).catch(() => {});
  await p.click("#sl-go"); await p.waitForSelector("#sl-write", { timeout: 30000 });
  ok(await p.locator(".sl-olist li").count() === 6, "roteiro editável aparece antes de escrever (" + await p.locator(".sl-olist li").count() + ")");
  await p.click("#sl-write"); await p.waitForSelector(".sl-ed .sl-live", { timeout: 30000 });
  const ai = await until(() => deck());
  ok(ai.title === "O ciclo da água" && ai.slides.length === 6 && ai.bncc.length > 0, "apresentação criada pela IA com BNCC (" + ai.slides.length + " slides)");
  ok(/HABILIDADES DA BNCC/.test(await p.evaluate(() => window.__prompt)) && !/layout \\"quiz\\"/.test(await p.evaluate(() => window.__prompt)), "prompt leva as habilidades e não pede quiz sem pedido");
  ok(!ai.slides.some((s) => s.layout === "quiz"), "quiz não pedido vira lista");
  ok(ai.slides[3].layout === "list", "texto longo vira tópicos (slide não é apostila)");
  const imgSlide = ai.slides.find((s) => s.els.some((e) => e.type === "image" && e.src));
  ok(imgSlide && imgSlide.els.some((e) => e.role === "credit" && /Fulano/.test(e.text) && /CC BY-SA/.test(e.text)) && /Fonte da imagem/.test(imgSlide.notes), "imagem entra como imagem, com crédito no slide e nas notas");
  // melhorar com IA (atalhos da aba IA)
  await p.click("#sl-tab-ia"); await p.click(".sl-aibtn:has-text('Resumir')");
  ok(await until(async () => (await deck()).slides[0].els.some((e) => e.type === "text" && /^Melhorado/.test(e.text))), "atalho Resumir reescreve os textos do slide");
  await p.click(".sl-aibtn:has-text('Gerar notas')");
  ok(await until(async () => (await deck()).slides[0].notes === "Notas novas"), "atalho Gerar notas cria as notas do apresentador");

  // 13. tema escuro: galeria acessível; celular: galeria sem rolagem lateral
  await p.click(".sl-top button[aria-label='Voltar para a galeria']"); await p.waitForSelector(".sl-gal");
  await p.emulateMedia({ colorScheme: "dark" }); await p.waitForTimeout(1500);
  await p.evaluate(axe); const ad = await axeRun(p); ok(!ad.length, "axe sem violações na galeria (tema escuro) " + JSON.stringify(ad));
  await p.emulateMedia({ colorScheme: "light" });
  await p.setViewportSize({ width: 390, height: 800 });
  ok(await until(() => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)), "galeria cabe no celular");
  await p.locator("section[aria-label='Minhas apresentações'] .sl-thumbbtn").first().click();
  ok(await until(() => p.locator(".sl-narrow").isVisible()), "editor no celular mostra aviso de tela maior");

  ok(!errs.length, "sem erros de página " + JSON.stringify(errs));
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exitCode = 1; srv.close(); process.exit(1); });
