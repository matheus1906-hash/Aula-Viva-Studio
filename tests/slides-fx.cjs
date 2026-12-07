// Efeitos dos slides: todas as formas, animações (entrada, saída, ênfase) e transições geram estados válidos e desenham sem erro.
const { chromium } = require("playwright"); const path = require("path"), fs = require("fs"), http = require("http");
const srv = http.createServer((q, r) => { const f = path.join(__dirname, "..", "dist", decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "content-type": f.endsWith(".json") ? "application/json" : "text/html; charset=utf-8" }); r.end(d); } }); }).listen(8788);
let fails = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on("pageerror", (e) => { errs.push(e.message); console.log("PAGEERR", e.message); });
  await p.addInitScript(() => localStorage.setItem("av:profile", JSON.stringify({ lang: "pt" })));
  await p.goto("http://localhost:8788/aulaviva-studio.html"); await p.waitForFunction(() => window.AV && AV.slides && AV.SLIDE_MODELOS);
  const r = await p.evaluate(async () => {
    const S = AV.slides, F = S.fx, bad = [], fin = (o) => Object.values(o).every((v) => v == null || typeof v === "boolean" || typeof v === "object" || Number.isFinite(v));
    for (const [id] of S.ANIM_IN) for (const q of [0, 0.13, 0.5, 0.87, 1]) { const st = F.inState(id, q, "left"); if (!fin(st)) bad.push("in:" + id + "@" + q); if (q === 1 && (st.a !== 1 || st.s !== 1 || st.x || st.y || st.r)) bad.push("in-final:" + id); }
    for (const [id] of S.ANIM_OUT) for (const q of [0, 0.5, 1]) { const st = F.outState(F.inState("fade", 1), id, q); if (!fin(st)) bad.push("out:" + id); }
    for (const [id] of S.ANIM_LOOP) for (const t of [0, 0.7, 2.3]) { const st = F.loopState(F.inState("fade", 1), id, t); if (!fin(st)) bad.push("loop:" + id); }
    for (const [id] of S.TRANSITIONS) for (const q of [0, 0.3, 0.6, 1]) { const f = F.transFrame(id, q, 1); if (!fin(f.O) || !fin(f.N)) bad.push("tr:" + id); }
    for (const [id] of S.SHAPES) { const d = F.shapePath(id, 300, 200, 0); try { new Path2D(d); } catch (e) { bad.push("shape:" + id); } if (!d || /NaN|undefined/.test(d)) bad.push("shape-nan:" + id); }
    const deck = S.fromTemplate(AV.SLIDE_MODELOS[0]); const sl = deck.slides[0];
    S.SHAPES.forEach(([id], i) => sl.els.push({ id: "s" + i, type: "shape", shape: id, x: (i % 10) * 120, y: 300 + Math.floor(i / 10) * 100, w: 100, h: 80, fill: "#2563EB", stroke: "", sw: 0, opacity: 1, rot: 0 }));
    const c = await S.slideCanvas(S.cleanDeck(deck).slides[0], 640);
    const px = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let blue = 0; for (let i = 0; i < px.length; i += 4) if (px[i + 2] > 200 && px[i] < 80) blue++;
    return { bad, counts: [S.ANIM_IN.length, S.ANIM_OUT.length, S.ANIM_LOOP.length, S.TRANSITIONS.length, S.SHAPES.length, (AV.SLIDE_DATA.STICKERS || []).reduce((n, g) => n + g[1].length, 0)], blue };
  });
  ok(!r.bad.length, "todos os efeitos geram estados válidos " + r.bad.slice(0, 8).join(", "));
  ok(r.counts[0] >= 50, r.counts[0] + " animações de entrada");
  ok(r.counts[1] >= 14, r.counts[1] + " animações de saída");
  ok(r.counts[2] >= 17, r.counts[2] + " ênfases contínuas");
  ok(r.counts[3] >= 35, r.counts[3] + " transições de slide");
  ok(r.counts[4] >= 45, r.counts[4] + " formas");
  ok(r.counts[5] >= 400, r.counts[5] + " adesivos");
  ok(r.blue > 2000, "formas novas desenhadas no slide exportado");
  ok(!errs.length, "sem erros de página " + errs.join(" | "));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
