const { chromium } = require("playwright"); const path = require("path"), fs = require("fs"), http = require("http");
const root = path.join(__dirname, ".."); const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) process.exitCode = 1; };
const srv = http.createServer((q, r) => { const f = path.join(root, "dist", decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "content-type": f.endsWith(".json") ? "application/json" : "text/html; charset=utf-8" }); r.end(d); } }); }).listen(8791);
const U = "http://localhost:8791/aulaviva-studio.html";
async function open(b, opts) {
  const ctx = await b.newContext(Object.assign({ viewport: { width: 1280, height: 900 } }, opts || {}));
  await ctx.route("https://**", (r) => r.abort());
  await ctx.addInitScript(() => { if (!localStorage.getItem("av:profile")) localStorage.setItem("av:profile", JSON.stringify({ lang: "pt" })); });
  const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(U); await p.waitForSelector(".hero");
  return { ctx, p, errs };
}
(async () => {
  const b = await chromium.launch();
  /* ---------- movimento normal ---------- */
  const { ctx, p, errs } = await open(b);
  ok(await p.evaluate(() => document.documentElement.classList.contains("mo-js") && !!document.querySelector(".hero .mo-orbs[aria-hidden='true']")), "hero ganha o fundo animado decorativo (aria-hidden)");

  // 1. transição de tela: o conteúdo novo entra com animação curta, e a navegação continua síncrona
  const tr = await p.evaluate(() => {
    location.hash = "materiais"; AV.route();
    const main = document.getElementById("main"), kid = main.firstElementChild;
    const anims = kid ? kid.getAnimations() : [];
    return { sync: !!main.querySelector(".pagehead"), n: anims.length, max: Math.max(0, ...anims.map((a) => a.effect.getComputedTiming().duration)), view: main.dataset.moView };
  });
  ok(tr.sync, "a tela nova é desenhada na hora (sem atrasar a navegação)");
  ok(tr.n > 0 && tr.max > 0 && tr.max <= 250 && tr.view === "materiais", "transição de tela aplicada (" + tr.n + " animação, " + tr.max + " ms)");
  const ind = await p.evaluate(() => { const i = document.querySelector(".mo-rail-ind"), a = document.querySelector('.rail-nav a[aria-current="page"] svg'); if (!i || !a) return null; const r1 = i.getBoundingClientRect(), r2 = a.getBoundingClientRect(); return Math.abs(r1.top - r2.top) + Math.abs(r1.left - r2.left); });
  await p.waitForTimeout(500);
  const ind2 = await p.evaluate(() => { const i = document.querySelector(".mo-rail-ind"), a = document.querySelector('.rail-nav a[aria-current="page"] svg'); const r1 = i.getBoundingClientRect(), r2 = a.getBoundingClientRect(); return Math.abs(r1.top - r2.top) + Math.abs(r1.left - r2.left); });
  ok(ind !== null && ind2 < 2, "indicador do menu lateral desliza até o item ativo");

  // 2. revelar ao rolar: cards fora da tela esperam, e aparecem ao rolar
  await p.evaluate(() => (location.hash = "modelos")); await p.waitForSelector(".mtile"); await p.waitForTimeout(700);
  const before = await p.evaluate(() => {
    const tiles = [...document.querySelectorAll(".mtile")];
    const below = tiles.find((t) => t.getBoundingClientRect().top > innerHeight + 200);
    if (below) below.id = "mo-probe";
    const vis = tiles.filter((t) => { const r = t.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
    return { pending: !!below && below.hasAttribute("data-reveal"), visibleOk: vis.length > 0 && vis.every((t) => !t.hasAttribute("data-reveal") && getComputedStyle(t).opacity === "1") };
  });
  ok(before.visibleOk, "cards já na tela terminam visíveis (opacidade 1)");
  ok(before.pending, "card abaixo da dobra espera para entrar ao rolar");
  await p.locator("#mo-probe").scrollIntoViewIfNeeded(); await p.waitForTimeout(900);
  ok(await p.evaluate(() => { const t = document.getElementById("mo-probe"); return !t.hasAttribute("data-reveal") && getComputedStyle(t).opacity === "1"; }), "card revelado ao rolar fica visível");
  ok(await p.evaluate(() => [...document.querySelectorAll(".mtile")].filter((t) => { const r = t.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }).every((t) => getComputedStyle(t).opacity === "1")), "todos os cards na área visível estão opacos depois de rolar");
  ok(await p.evaluate(() => !document.querySelector(".mtile [data-reveal]")), "sem revelação aninhada dentro dos cards");

  // 3. placeholder do hero em rodízio, que para no foco e nunca mexe no valor
  await p.evaluate(() => (location.hash = "inicio")); await p.waitForSelector("#hero-q");
  const orig = await p.getAttribute("#hero-q", "placeholder");
  const seen = new Set();
  for (let i = 0; i < 30; i++) { seen.add(await p.getAttribute("#hero-q", "placeholder")); await p.waitForTimeout(100); }
  ok(seen.size >= 5 && [...seen].some((s) => /frações|sistema solar|ciências/.test(s)), "placeholder digita exemplos em rodízio (" + seen.size + " estados)");
  ok((await p.inputValue("#hero-q")) === "", "o rodízio não altera o valor do campo");
  await p.focus("#hero-q"); await p.waitForTimeout(150);
  const fp = await p.getAttribute("#hero-q", "placeholder");
  await p.waitForTimeout(800);
  ok(fp === orig && (await p.getAttribute("#hero-q", "placeholder")) === fp, "no foco o rodízio para e volta o texto original");
  await p.keyboard.type("frações no 4º ano"); await p.locator(".hero-chips button").first().focus(); await p.waitForTimeout(2600);
  ok((await p.inputValue("#hero-q")) === "frações no 4º ano" && (await p.getAttribute("#hero-q", "placeholder")) === orig, "com texto digitado, o valor fica intacto e o rodízio não volta");
  await p.keyboard.press("Escape").catch(() => {});

  // 4. estatísticas contam até o valor final
  await p.evaluate(() => { location.hash = "materiais"; }); await p.waitForTimeout(100);
  await p.evaluate(() => { location.hash = "inicio"; });
  const samples = await p.evaluate(() => new Promise((r) => { window.scrollTo(0, 0); const out = [], t0 = performance.now(); const f = () => { const b = document.querySelectorAll(".stats .stat b")[1]; out.push(b ? b.textContent : ""); if (performance.now() - t0 < 1600) requestAnimationFrame(f); else r(out); }; f(); }));
  const mid = Math.min(...samples.map(Number)), fin = await p.evaluate(() => document.querySelectorAll(".stats .stat b")[1].textContent);
  ok(+mid < +fin && +fin >= 100, "número das estatísticas conta até o valor (" + mid + " → " + fin + ")");

  // 5. diálogo e toast animados; diálogo fecha na hora
  await p.evaluate(() => AV.dialog("Teste", AV.h("p", null, "x")));
  ok(await p.evaluate(() => document.querySelector(".dlg").getAnimations().length > 0 && getComputedStyle(document.querySelector(".ovl")).backdropFilter.includes("blur")), "diálogo abre com animação e fundo desfocado");
  await p.keyboard.press("Escape"); await p.waitForTimeout(50);
  ok((await p.locator(".dlg").count()) === 0, "diálogo fecha sem atraso");
  await p.evaluate(() => AV.toast("Olá", 900)); await p.waitForTimeout(760);
  ok(await p.evaluate(() => !!document.querySelector(".toast.mo-out")), "toast sai deslizando antes de sumir");
  // 6. rolagem suave: velocidade salva e aplicada
  await p.evaluate(() => { AV.closeDialogs(); location.hash = "modelos"; }); await p.waitForSelector(".mtile"); await p.waitForTimeout(600);
  const wheelRun = async (speed, dy) => {
    await p.evaluate((s) => { AV.setMotionPrefs({ speed: s }); window.scrollTo(0, 0); }, speed); await p.waitForTimeout(150);
    await p.mouse.move(700, 500); await p.mouse.wheel(0, dy); await p.waitForTimeout(40);
    const early = await p.evaluate(() => scrollY); await p.waitForTimeout(1200);
    return { early, end: await p.evaluate(() => scrollY) };
  };
  const nat = await wheelRun("normal", 120), slow = await wheelRun("lenta", 120), soft = await wheelRun("suave", 120);
  ok(nat.end >= 100, "Normal: rolagem nativa do navegador (" + nat.end + " px)");
  ok(slow.end > 30 && slow.end < nat.end - 20 && slow.early < slow.end, "Lenta: rolagem animada e mais curta (" + slow.early + " → " + slow.end + " px)");
  ok(soft.end > slow.end && soft.end < nat.end, "Suave: entre Normal e Lenta (" + soft.end + " px)");
  const pad = await wheelRun("lenta", 7);
  ok(pad.early === pad.end && pad.end > 0, "touchpad (passos pequenos) fica com a rolagem nativa (" + pad.end + " px)");
  await p.evaluate(() => { window.scrollTo(0, 0); window.__wp = []; addEventListener("wheel", (e) => window.__wp.push([e.ctrlKey, e.defaultPrevented]), { passive: true }); });
  await p.mouse.wheel(0, 120); await p.waitForTimeout(100); await p.keyboard.down("Control"); await p.mouse.wheel(0, 120); await p.keyboard.up("Control"); await p.waitForTimeout(300);
  const wp = await p.evaluate(() => window.__wp);
  ok(wp.length === 2 && wp[0][1] === true && wp[1][0] === true && wp[1][1] === false, "roda clássica é suavizada, mas Ctrl+roda (zoom) fica com o navegador " + JSON.stringify(wp));
  // 7. painel de ajustes: velocidade e animações
  await p.evaluate(() => AV.dialog("Ajustes de movimento", AV.motionSettingsEl()));
  await p.click(".dlg .mo-speed button[data-speed='lenta']");
  ok(await p.evaluate(() => AV.LS.get("scrollSpeed") === "lenta" && AV.motionPrefs().speed === "lenta"), "velocidade escolhida fica salva em AV.LS (scrollSpeed)");
  ok((await p.getAttribute(".dlg .mo-speed button[data-speed='lenta']", "aria-pressed")) === "true", "botão da velocidade marca a escolha (aria-pressed)");
  await p.uncheck(".dlg .mo-settings input[type=checkbox]");
  ok(await p.evaluate(() => AV.LS.get("motionOff") === true && document.documentElement.classList.contains("mo-off")), "animações desligadas ficam salvas em AV.LS (motionOff)");
  await p.keyboard.press("Escape"); await p.waitForTimeout(100);
  const offState = await p.evaluate(() => { location.hash = "acervo"; AV.route(); const k = document.getElementById("main").firstElementChild; return { anims: k ? k.getAnimations().length : 0 }; });
  await p.waitForTimeout(300);
  ok(offState.anims === 0 && await p.evaluate(() => !document.querySelector("[data-reveal]") && document.getAnimations().filter((a) => !/sp/.test(a.animationName || "")).length === 0), "com animações desligadas: sem transição de tela nem revelação");
  await p.reload(); await p.waitForSelector("#main > *");
  ok(await p.evaluate(() => document.documentElement.classList.contains("mo-off") && AV.motionPrefs().speed === "lenta"), "preferências valem depois de recarregar");
  await p.evaluate(() => AV.setMotionPrefs({ off: false, speed: "suave" }));
  ok(await p.evaluate(() => !document.documentElement.classList.contains("mo-off")), "animações religadas");
  ok(!errs.length, "sem erros de página " + JSON.stringify(errs));
  await ctx.close();

  /* ---------- reduzir movimento ---------- */
  const R = await open(b, { reducedMotion: "reduce" });
  const long = [];
  for (const v of ["materiais", "modelos", "acervo", "atividades", "inicio"]) {
    await R.p.evaluate((v) => (location.hash = v), v); await R.p.waitForTimeout(250);
    long.push(...(await R.p.evaluate(() => document.getAnimations().filter((a) => { const t = a.effect && a.effect.getComputedTiming(); return a.playState === "running" && (!isFinite(t.duration) || t.duration > 200 || t.iterations > 1); }).map((a) => (a.animationName || "waapi") + ":" + (a.effect.target && a.effect.target.className)))));
  }
  ok(!long.length, "com reduzir movimento, nada de animação longa " + JSON.stringify(long.slice(0, 5)));
  ok(await R.p.evaluate(() => !document.querySelector("[data-reveal]")), "com reduzir movimento, nada fica escondido esperando revelação");
  const ph = new Set(); for (let i = 0; i < 12; i++) { ph.add(await R.p.getAttribute("#hero-q", "placeholder")); await R.p.waitForTimeout(150); }
  ok(ph.size === 1, "com reduzir movimento, o placeholder fica parado");
  ok(!R.errs.length, "sem erros de página (reduzir movimento) " + JSON.stringify(R.errs));
  await R.ctx.close();

  /* ---------- sem JavaScript: nada escondido ---------- */
  const html = fs.readFileSync(path.join(root, "dist", "site", "index.html"), "utf8");
  const css = html.slice(html.indexOf("<style>"), html.indexOf("</style>"));
  const hides = css.split("}").filter((r) => r.includes("[data-reveal]") && /opacity:0(?!\.)/.test(r));
  const body = html.slice(html.indexOf("</style>")).replace(/<script[\s\S]*?<\/script>/g, "");
  ok(hides.length > 0 && hides.every((r) => r.includes(".mo-js")) && !/<html[^>]*mo-js/.test(html) && !body.includes("data-reveal"), "sem JavaScript nada fica invisível (a classe que esconde só vem do script)");

  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
