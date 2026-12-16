(function (AV) {
  "use strict";
  /* ================= Estúdio de slides do AulaViva =================
     Galeria (#slides) com criação por IA, modelos prontos e "Minhas apresentações";
     editor de design em tela cheia (palco 1280 × 720), modo apresentação e exportação
     para PPTX (editável), PDF e PNG com renderizador próprio em canvas. */
  const h = AV.h, NS = "http://www.w3.org/2000/svg", W = 1280, H = 720;
  /* limpa uma área sem quebrar: se um campo dela está com foco, o blur/change dele roda antes da troca (e não no meio dela) */
  function clearBox(box) { const a = document.activeElement; if (a && a !== document.body && box.contains(a)) a.blur(); box.replaceChildren(); }
  const DATA = () => AV.SLIDE_DATA || { FIGURES: [], STICKERS: [], FONTS: ["Figtree"], FONT_PAIRS: [], BG_SOLIDS: [], BG_GRADS: [], PATTERNS: [], THEMES: {} };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, d) => (typeof v === "number" && isFinite(v) ? v : d);
  const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c || "");
  const okSrc = (s) => (typeof s === "string" && /^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(s.slice(0, 64) + s.slice(-16)) ? s : "");
  const str = (v, max) => String(v == null ? "" : v).slice(0, max || 4000);
  const svg = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]); return e; };
  function ico(d) { const s = svg("svg", { viewBox: "0 0 24 24", class: "i", "aria-hidden": "true", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round" }); s.appendChild(svg("path", { d })); return s; }
  const IC = {
    undo: "M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3", redo: "M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3",
    lock: "M6 11h12v10H6zM8 11V8a4 4 0 0 1 8 0v3", unlock: "M6 11h12v10H6zM8 11V8a4 4 0 0 1 7.5-2",
    al: "M4 3v18M8 7h10v4H8zM8 14h6v4H8z", ac: "M12 3v18M6 7h12v4H6zM8 14h8v4H8z", ar: "M20 3v18M6 7h10v4H6zM10 14h6v4h-6z",
    at: "M3 4h18M7 8h4v10H7zM14 8h4v6h-4z", am: "M3 12h18M7 6h4v12H7zM14 8h4v8h-4z", ab: "M3 20h18M7 6h4v10H7zM14 10h4v6h-4z",
    tl: "M4 6h16M4 10h10M4 14h16M4 18h10", tc: "M4 6h16M7 10h10M4 14h16M7 18h10", tr: "M4 6h16M10 10h10M4 14h16M10 18h10", tj: "M4 6h16M4 10h16M4 14h16M4 18h16",
    crop: "M6 2v16h16M2 6h16v16", shadow: "M4 4h11v11H4zM19 8v11H8", layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5", bg: "M3 3h18v18H3zM3 15l5-5 4 4 3-3 6 6",
    shapes: "M4 14h7v7H4zM17.5 3l4 7h-8zM17.5 14a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z", table: "M3 4h18v16H3zM3 10h18M3 15h18M9 4v16M15 4v16", chart: "M4 20V10M10 20V4M16 20v-7M2 20h20", anim: "M3 12h3l2.5-6 4 12 2.5-6H21",
    ia: "M12 3l1.8 4.6 4.7 1.9-4.7 1.9L12 16l-1.8-4.6L5.5 9.5l4.7-1.9zM18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z", tpl: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z", text: "M5 7V5h14v2M12 5v14M9 19h6",
    img: "M4 5h16v14H4zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 18M15.5 9.5h.01", palette: "M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.6 0-1.1-1-1.5-1-2.4 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4-4-7.4-9-7.4zM7.5 11.5h.01M10 7.5h.01M15 7.5h.01",
    stack: "M8 8h12v11H8zM4 5h12M4 5v11", collapse: "M15 6l-6 6 6 6", notes: "M5 4h14v16H5zM9 9h6M9 13h6M9 17h3", grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", more: "M5 12h.01M12 12h.01M19 12h.01",
    flip: "M12 3v18M8 7 4 12l4 5V7zM16 7l4 5-4 5V7z", fx: "M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z", filter: "M12 3a9 9 0 1 0 0 18V3zM12 3a9 9 0 0 1 0 18", list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01", group: "M3 3h7v7H3zM14 14h7v7h-7zM10 6.5h4v4M6.5 10v4h4", magic: "M5 19 15 9M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 11l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"
  };

  /* ---------------- modelo de dados ---------------- */
  const BASE = { x: 440, y: 260, w: 400, h: 200, rot: 0, opacity: 1, locked: false, shadow: false, link: "", flipX: false, flipY: false };
  const DEF = {
    text: { text: "Texto", font: "Figtree", size: 32, color: "#1F2A26", bold: false, italic: false, underline: false, align: "left", lh: 1.25, ls: 0, fill: "", pad: 0, radius: 0 },
    shape: { shape: "rect", fill: "#0B6E5F", stroke: "", sw: 0, radius: 0 },
    sticker: { emoji: "⭐" },
    figure: { fig: "estrela", fill: "" },
    image: { src: "", iw: 0, ih: 0, zoom: 1, cx: 0.5, cy: 0.5, radius: 0, stroke: "", sw: 0, alt: "", fb: 100, fc: 100, fs: 100, fbl: 0, fg: 0, fsp: 0 },
    table: { rows: [["Coluna 1", "Coluna 2"], ["", ""]], size: 22, color: "#1F2A26", head: "#0B6E5F", headInk: "#FFFFFF", fill: "#FFFFFF", stroke: "#C7D1CA", font: "Figtree" },
    chart: { chart: "bar", data: [{ label: "A", value: 4 }, { label: "B", value: 7 }, { label: "C", value: 5 }], colors: ["#0B6E5F", "#FF6A3D", "#FFB020", "#2F6FED", "#C2387E", "#4D8A12"], color: "#1F2A26", font: "Figtree", size: 20 }
  };
  const mk = (type, p) => Object.assign({ id: AV.uid(), type }, AV.clone(BASE), AV.clone(DEF[type] || {}), p || {});
  const COLOR_KEYS = ["color", "fill", "stroke", "head", "headInk"];
  function cleanEl(e) {
    if (!e || !DEF[e.type]) return null;
    const o = mk(e.type);
    for (const k in o) {
      if (k === "id" || k === "type" || e[k] == null) continue;
      const d = o[k], v = e[k];
      if (typeof d === "number") o[k] = num(+v, d);
      else if (typeof d === "boolean") o[k] = !!v;
      else if (typeof d === "string") o[k] = str(v, k === "src" ? 8e6 : 4000);
    }
    o.id = typeof e.id === "string" && /^[\w-]{1,40}$/.test(e.id) ? e.id : AV.uid();
    if (typeof e.role === "string" && /^\w{1,12}$/.test(e.role)) o.role = e.role;
    const an = cleanAnim(e.anim, o.type); if (an) o.anim = an;
    if (typeof e.group === "string" && /^[\w-]{1,40}$/.test(e.group)) o.group = e.group;
    COLOR_KEYS.forEach((k) => { if (k in o && o[k] && !isHex(o[k])) o[k] = k === "fill" || k === "stroke" ? "" : DEF[o.type][k] || "#000000"; });
    o.x = clamp(o.x, -2000, 3000); o.y = clamp(o.y, -2000, 3000); o.w = clamp(o.w, 4, 4000); o.h = clamp(o.h, 2, 4000);
    o.rot = clamp(o.rot, -360, 360); o.opacity = clamp(o.opacity, 0.05, 1); o.link = /^https?:/i.test(o.link) ? AV.safeUrl(o.link) : "";
    if (o.type === "text") { o.size = clamp(o.size, 6, 400); o.lh = clamp(o.lh, 0.7, 3); o.ls = clamp(o.ls, -10, 40); if (!DATA().FONTS.includes(o.font)) o.font = "Figtree"; if (!["left", "center", "right", "justify"].includes(o.align)) o.align = "left"; }
    if (o.type === "shape" && !SHAPES.some((s) => s[0] === o.shape)) o.shape = "rect";
    if (o.type === "figure" && !DATA().FIGURES.some((f) => f.id === o.fig)) o.fig = "estrela";
    if (o.type === "sticker") o.emoji = str(o.emoji, 16) || "⭐";
    if (o.type === "image") { o.fb = clamp(o.fb, 0, 200); o.fc = clamp(o.fc, 0, 200); o.fs = clamp(o.fs, 0, 300); o.fbl = clamp(o.fbl, 0, 20); o.fg = clamp(o.fg, 0, 100); o.fsp = clamp(o.fsp, 0, 100); o.src = okSrc(o.src); o.zoom = clamp(o.zoom, 1, 6); o.cx = clamp(o.cx, 0, 1); o.cy = clamp(o.cy, 0, 1); }
    if (o.type === "table") {
      const rows = Array.isArray(e.rows) ? e.rows.slice(0, 14).map((r) => (Array.isArray(r) ? r.slice(0, 8).map((c) => str(c, 300)) : [])) : DEF.table.rows;
      const cols = Math.max(1, ...rows.map((r) => r.length)); o.rows = rows.length ? rows.map((r) => r.concat(Array(cols - r.length).fill(""))) : AV.clone(DEF.table.rows);
      if (!DATA().FONTS.includes(o.font)) o.font = "Figtree";
    }
    if (o.type === "chart") {
      o.chart = e.chart === "pie" ? "pie" : "bar";
      o.data = (Array.isArray(e.data) ? e.data : DEF.chart.data).slice(0, 12).map((d) => ({ label: str(d && d.label, 40), value: clamp(num(+(d && d.value), 0), 0, 1e9) }));
      o.colors = (Array.isArray(e.colors) ? e.colors : DEF.chart.colors).filter(isHex).slice(0, 12); if (!o.colors.length) o.colors = DEF.chart.colors.slice();
      if (!DATA().FONTS.includes(o.font)) o.font = "Figtree";
    }
    return o;
  }
  function cleanBg(b) {
    b = b || {};
    const c = (x, d) => (isHex(x) ? x : d);
    if (b.type === "grad") return { type: "grad", c1: c(b.c1, "#FFFFFF"), c2: c(b.c2, "#DDDDDD"), angle: clamp(num(+b.angle, 135), 0, 360) };
    if (b.type === "pattern") return { type: "pattern", pattern: DATA().PATTERNS.some((p) => p[0] === b.pattern) ? b.pattern : "dots", color: c(b.color, "#FFFFFF"), c2: c(b.c2, "#DDDDDD") };
    if (b.type === "image" && okSrc(b.src)) return { type: "image", src: okSrc(b.src), color: c(b.color, "#000000"), dim: clamp(num(+b.dim, 0), 0, 0.85) };
    return { type: "solid", color: c(b.color, "#FFFFFF") };
  }
  function cleanSlide(s) {
    s = s || {};
    return { id: typeof s.id === "string" && /^[\w-]{1,40}$/.test(s.id) ? s.id : AV.uid(), layout: str(s.layout, 20), bg: cleanBg(s.bg), els: (Array.isArray(s.els) ? s.els : []).slice(0, 120).map(cleanEl).filter(Boolean), notes: str(s.notes, 6000), transition: inList(TRANSITIONS, s.transition) ? s.transition : "none", tdur: clamp(num(+s.tdur, 0.7), 0.2, 3), order: (Array.isArray(s.order) ? s.order : []).filter((x) => typeof x === "string" && /^[\w-]{1,40}$/.test(x)).slice(0, 120) };
  }
  function cleanDeck(d) {
    d = d || {};
    const slides = (Array.isArray(d.slides) ? d.slides : []).slice(0, 80).map(cleanSlide);
    return { id: typeof d.id === "string" && /^[\w-]{1,40}$/.test(d.id) ? d.id : AV.uid(), title: str(d.title, 200) || "Apresentação", theme: DATA().THEMES[d.theme] ? d.theme : "caderno", lang: AV.LANGS && AV.LANGS[d.lang] ? d.lang : "pt", bncc: Array.isArray(d.bncc) ? d.bncc.slice(0, 6).map((x) => str(x, 12)) : [], level: str(d.level, 120), subject: str(d.subject, 120), created: num(d.created, Date.now()), updated: num(d.updated, Date.now()), slides: slides.length ? slides : [blankSlide(d.theme)] };
  }
  const theme = (id) => DATA().THEMES[id] || DATA().THEMES.caderno || { bg: { type: "solid", color: "#FFFFFF" }, cover: { type: "solid", color: "#0B6E5F" }, ink: "#1F2A26", muted: "#4F5D57", accent: "#0B6E5F", accent2: "#FF6A3D", coverInk: "#FFFFFF", card: "#FFFFFF", fontT: "Figtree", fontB: "Figtree", deco: "line" };
  function lum(hex) { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  const inkOn = (bg) => (isHex(bg) && lum(bg) > 0.4 ? "#111111" : "#FFFFFF");

  /* ---------------- formas ---------------- */
  const SHAPES = [["rect", "Retângulo"], ["round", "Retângulo arredondado"], ["circle", "Círculo"], ["triangle", "Triângulo"], ["star", "Estrela"], ["arrow", "Seta"], ["line", "Linha"], ["bubble", "Balão de fala"], ["diamond", "Losango"], ["hexagon", "Hexágono"], ["heart", "Coração"], ["parallelogram", "Paralelogramo"],
    ["pentagon", "Pentágono"], ["octagon", "Octógono"], ["trapezoid", "Trapézio"], ["rtriangle", "Triângulo retângulo"], ["plus", "Cruz (mais)"], ["ring", "Anel"], ["frame", "Moldura"], ["halfcircle", "Semicírculo"],
    ["star4", "Estrela de 4 pontas"], ["star6", "Estrela de 6 pontas"], ["star8", "Estrela de 8 pontas"], ["burst", "Explosão"], ["seal", "Selo"], ["moon", "Lua"], ["cloud", "Nuvem"], ["bolt", "Raio"],
    ["drop", "Gota"], ["shield", "Escudo"], ["tag", "Etiqueta"], ["ribbon", "Faixa"], ["check", "Visto (certo)"], ["xmark", "X (errado)"],
    ["arrowl", "Seta para a esquerda"], ["arrowu", "Seta para cima"], ["arrowd", "Seta para baixo"], ["arrow2", "Seta dupla"], ["chevron", "Divisa (chevron)"], ["homeplate", "Seta pentágono"],
    ["callout", "Balão retangular"], ["ellipsebubble", "Balão redondo"], ["thought", "Balão de pensamento"], ["wave", "Bandeira ondulada"],
    ["triangledown", "Triângulo invertido"], ["star12", "Estrela de 12 pontas"], ["sun", "Sol"], ["flower", "Flor"], ["kite", "Pipa"], ["arch", "Arco"], ["steps", "Degraus"], ["calloutl", "Balão à esquerda"]];
  const poly = (pts) => "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + "Z";
  function rrect(x, y, w, hh, r) {
    r = clamp(r, 0, Math.min(w, hh) / 2);
    if (!r) return "M" + x + " " + y + "H" + (x + w) + "V" + (y + hh) + "H" + x + "Z";
    return "M" + (x + r) + " " + y + "H" + (x + w - r) + "A" + r + " " + r + " 0 0 1 " + (x + w) + " " + (y + r) + "V" + (y + hh - r) + "A" + r + " " + r + " 0 0 1 " + (x + w - r) + " " + (y + hh) + "H" + (x + r) + "A" + r + " " + r + " 0 0 1 " + x + " " + (y + hh - r) + "V" + (y + r) + "A" + r + " " + r + " 0 0 1 " + (x + r) + " " + y + "Z";
  }
  function shapePath(s, w, hh, r) {
    switch (s) {
      case "round": return rrect(0, 0, w, hh, r || Math.min(w, hh) * 0.2);
      case "circle": return "M0 " + hh / 2 + "A" + w / 2 + " " + hh / 2 + " 0 1 0 " + w + " " + hh / 2 + "A" + w / 2 + " " + hh / 2 + " 0 1 0 0 " + hh / 2 + "Z";
      case "triangle": return poly([[w / 2, 0], [w, hh], [0, hh]]);
      case "diamond": return poly([[w / 2, 0], [w, hh / 2], [w / 2, hh], [0, hh / 2]]);
      case "hexagon": return poly([[w * 0.25, 0], [w * 0.75, 0], [w, hh / 2], [w * 0.75, hh], [w * 0.25, hh], [0, hh / 2]]);
      case "parallelogram": return poly([[w * 0.22, 0], [w, 0], [w * 0.78, hh], [0, hh]]);
      case "arrow": return poly([[0, hh * 0.3], [w * 0.62, hh * 0.3], [w * 0.62, 0], [w, hh / 2], [w * 0.62, hh], [w * 0.62, hh * 0.7], [0, hh * 0.7]]);
      case "line": return "M0 " + hh / 2 + "H" + w;
      case "star": { const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? 0.4 : 1; pts.push([w / 2 + (w / 2) * k * Math.cos(a), hh * 0.55 + hh * 0.55 * k * Math.sin(a)]); } return poly(pts); }
      case "bubble": { const b = hh * 0.78, q = clamp(Math.min(w, b) * 0.18, 0, 60); return "M" + q + " 0H" + (w - q) + "A" + q + " " + q + " 0 0 1 " + w + " " + q + "V" + (b - q) + "A" + q + " " + q + " 0 0 1 " + (w - q) + " " + b + "H" + w * 0.38 + "L" + w * 0.16 + " " + hh + "L" + w * 0.22 + " " + b + "H" + q + "A" + q + " " + q + " 0 0 1 0 " + (b - q) + "V" + q + "A" + q + " " + q + " 0 0 1 " + q + " 0Z"; }
      case "heart": { const X = (v) => (v * w / 100).toFixed(1), Y = (v) => (v * hh / 100).toFixed(1); return "M" + X(50) + " " + Y(92) + "C" + X(18) + " " + Y(68) + " " + X(2) + " " + Y(50) + " " + X(2) + " " + Y(30) + "C" + X(2) + " " + Y(14) + " " + X(14) + " " + Y(4) + " " + X(28) + " " + Y(4) + "C" + X(39) + " " + Y(4) + " " + X(46) + " " + Y(10) + " " + X(50) + " " + Y(19) + "C" + X(54) + " " + Y(10) + " " + X(61) + " " + Y(4) + " " + X(72) + " " + Y(4) + "C" + X(86) + " " + Y(4) + " " + X(98) + " " + Y(14) + " " + X(98) + " " + Y(30) + "C" + X(98) + " " + Y(50) + " " + X(82) + " " + Y(68) + " " + X(50) + " " + Y(92) + "Z"; }
      case "pentagon": return regular(5, w, hh, -90);
      case "octagon": return regular(8, w, hh, -67.5);
      case "trapezoid": return poly([[w * 0.2, 0], [w * 0.8, 0], [w, hh], [0, hh]]);
      case "rtriangle": return poly([[0, 0], [w, hh], [0, hh]]);
      case "plus": { const a = 0.32, b = 0.68; return poly([[w * a, 0], [w * b, 0], [w * b, hh * a], [w, hh * a], [w, hh * b], [w * b, hh * b], [w * b, hh], [w * a, hh], [w * a, hh * b], [0, hh * b], [0, hh * a], [w * a, hh * a]]); }
      case "ring": return ellipse(w / 2, hh / 2, w / 2, hh / 2) + ellipse(w / 2, hh / 2, w * 0.3, hh * 0.3);
      case "frame": { const t = Math.min(w, hh) * 0.14; return "M0 0H" + w + "V" + hh + "H0Z" + "M" + t + " " + t + "V" + (hh - t) + "H" + (w - t) + "V" + t + "Z"; }
      case "halfcircle": return "M0 " + hh + "A" + w / 2 + " " + hh + " 0 0 1 " + w + " " + hh + "Z";
      case "star4": return starPath(4, 0.38, w, hh);
      case "star6": return starPath(6, 0.55, w, hh);
      case "star8": return starPath(8, 0.6, w, hh);
      case "burst": return starPath(14, 0.72, w, hh);
      case "seal": { let d = ""; const n = 24; for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, k = i % 2 ? 0.9 : 1; d += (i ? "L" : "M") + (w / 2 + (w / 2) * k * Math.cos(a)).toFixed(1) + " " + (hh / 2 + (hh / 2) * k * Math.sin(a)).toFixed(1); } return d + "Z"; }
      case "moon": return "M" + w * 0.62 + " 0A" + w / 2 + " " + hh / 2 + " 0 1 0 " + w * 0.62 + " " + hh + "A" + w * 0.38 + " " + hh * 0.5 + " 0 1 1 " + w * 0.62 + " 0Z";
      case "cloud": { const X = (v) => (v * w / 100).toFixed(1), Y = (v) => (v * hh / 100).toFixed(1); return "M" + X(22) + " " + Y(90) + "C" + X(4) + " " + Y(90) + " " + X(0) + " " + Y(66) + " " + X(14) + " " + Y(58) + "C" + X(8) + " " + Y(36) + " " + X(30) + " " + Y(26) + " " + X(40) + " " + Y(36) + "C" + X(44) + " " + Y(10) + " " + X(78) + " " + Y(8) + " " + X(80) + " " + Y(34) + "C" + X(98) + " " + Y(34) + " " + X(104) + " " + Y(62) + " " + X(88) + " " + Y(70) + "C" + X(96) + " " + Y(86) + " " + X(82) + " " + Y(92) + " " + X(74) + " " + Y(90) + "Z"; }
      case "bolt": return poly([[w * 0.58, 0], [w * 0.12, hh * 0.56], [w * 0.46, hh * 0.56], [w * 0.36, hh], [w * 0.88, hh * 0.4], [w * 0.54, hh * 0.4], [w * 0.7, 0]]);
      case "drop": return "M" + w / 2 + " 0C" + w * 0.5 + " 0 " + w + " " + hh * 0.48 + " " + w + " " + hh * 0.66 + "A" + w / 2 + " " + hh * 0.34 + " 0 0 1 0 " + hh * 0.66 + "C0 " + hh * 0.48 + " " + w * 0.5 + " 0 " + w / 2 + " 0Z";
      case "shield": return "M" + w / 2 + " 0L" + w + " " + hh * 0.14 + "V" + hh * 0.46 + "C" + w + " " + hh * 0.74 + " " + w * 0.74 + " " + hh * 0.9 + " " + w / 2 + " " + hh + "C" + w * 0.26 + " " + hh * 0.9 + " 0 " + hh * 0.74 + " 0 " + hh * 0.46 + "V" + hh * 0.14 + "Z";
      case "tag": return poly([[0, 0], [w * 0.75, 0], [w, hh / 2], [w * 0.75, hh], [0, hh]]) + ellipse(w * 0.72, hh / 2, Math.min(w, hh) * 0.07, Math.min(w, hh) * 0.07);
      case "ribbon": return poly([[0, hh * 0.2], [w * 0.12, hh * 0.2], [w * 0.12, 0], [w * 0.88, 0], [w * 0.88, hh * 0.2], [w, hh * 0.2], [w * 0.92, hh * 0.55], [w, hh * 0.9], [w * 0.8, hh * 0.9], [w * 0.8, hh * 0.7], [w * 0.2, hh * 0.7], [w * 0.2, hh * 0.9], [0, hh * 0.9], [w * 0.08, hh * 0.55]]);
      case "check": return poly([[0, hh * 0.55], [w * 0.16, hh * 0.38], [w * 0.38, hh * 0.62], [w * 0.84, 0], [w, hh * 0.16], [w * 0.38, hh]]);
      case "xmark": { const t = 0.17; return poly([[w * t, 0], [w * 0.5, hh * (0.5 - t * 1.4)], [w * (1 - t), 0], [w, hh * t], [w * (0.5 + t * 1.4), hh * 0.5], [w, hh * (1 - t)], [w * (1 - t), hh], [w * 0.5, hh * (0.5 + t * 1.4)], [w * t, hh], [0, hh * (1 - t)], [w * (0.5 - t * 1.4), hh * 0.5], [0, hh * t]]); }
      case "arrowl": return poly([[w, hh * 0.3], [w * 0.38, hh * 0.3], [w * 0.38, 0], [0, hh / 2], [w * 0.38, hh], [w * 0.38, hh * 0.7], [w, hh * 0.7]]);
      case "arrowu": return poly([[w * 0.3, hh], [w * 0.3, hh * 0.38], [0, hh * 0.38], [w / 2, 0], [w, hh * 0.38], [w * 0.7, hh * 0.38], [w * 0.7, hh]]);
      case "arrowd": return poly([[w * 0.3, 0], [w * 0.3, hh * 0.62], [0, hh * 0.62], [w / 2, hh], [w, hh * 0.62], [w * 0.7, hh * 0.62], [w * 0.7, 0]]);
      case "arrow2": return poly([[0, hh / 2], [w * 0.25, 0], [w * 0.25, hh * 0.3], [w * 0.75, hh * 0.3], [w * 0.75, 0], [w, hh / 2], [w * 0.75, hh], [w * 0.75, hh * 0.7], [w * 0.25, hh * 0.7], [w * 0.25, hh]]);
      case "chevron": return poly([[0, 0], [w * 0.7, 0], [w, hh / 2], [w * 0.7, hh], [0, hh], [w * 0.3, hh / 2]]);
      case "homeplate": return poly([[0, 0], [w * 0.75, 0], [w, hh / 2], [w * 0.75, hh], [0, hh]]);
      case "callout": { const b = hh * 0.78; return "M0 0H" + w + "V" + b + "H" + w * 0.42 + "L" + w * 0.2 + " " + hh + "L" + w * 0.26 + " " + b + "H0Z"; }
      case "ellipsebubble": return "M" + w * 0.24 + " " + hh * 0.8 + "A" + w / 2 + " " + hh * 0.4 + " 0 1 1 " + w * 0.4 + " " + hh * 0.79 + "L" + w * 0.14 + " " + hh + "Z";
      case "thought": return shapePath("cloud", w, hh * 0.8) + ellipse(w * 0.2, hh * 0.86, w * 0.06, hh * 0.05) + ellipse(w * 0.1, hh * 0.96, w * 0.035, hh * 0.03);
      case "wave": { const a = hh * 0.12; return "M0 " + a + "C" + w * 0.25 + " " + -a + " " + w * 0.5 + " " + 3 * a + " " + w + " " + a + "V" + (hh - a) + "C" + w * 0.75 + " " + (hh + a) + " " + w * 0.5 + " " + (hh - 3 * a) + " 0 " + (hh - a) + "Z"; }
      case "triangledown": return poly([[0, 0], [w, 0], [w / 2, hh]]);
      case "star12": return starPath(12, 0.5, w, hh);
      case "sun": return starPath(16, 0.8, w, hh) + ellipse(w / 2, hh / 2, w * 0.3, hh * 0.3);
      case "flower": { let d = ""; const n = 120; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, k = 0.55 + 0.45 * Math.abs(Math.cos(a * 3)); d += (i ? "L" : "M") + (w / 2 + (w / 2) * k * Math.cos(a)).toFixed(1) + " " + (hh / 2 + (hh / 2) * k * Math.sin(a)).toFixed(1); } return d + "Z"; }
      case "kite": return poly([[w / 2, 0], [w, hh * 0.35], [w / 2, hh], [0, hh * 0.35]]);
      case "arch": return "M0 " + hh + "V" + hh * 0.45 + "A" + w / 2 + " " + hh * 0.45 + " 0 0 1 " + w + " " + hh * 0.45 + "V" + hh + "H" + w * 0.75 + "V" + hh * 0.5 + "A" + w * 0.25 + " " + hh * 0.25 + " 0 0 0 " + w * 0.25 + " " + hh * 0.5 + "V" + hh + "Z";
      case "steps": return poly([[0, hh], [0, hh * 0.67], [w / 3, hh * 0.67], [w / 3, hh * 0.33], [w * 2 / 3, hh * 0.33], [w * 2 / 3, 0], [w, 0], [w, hh]]);
      case "calloutl": { const b = hh * 0.78; return "M0 0H" + w + "V" + b + "H" + w * 0.74 + "L" + w * 0.8 + " " + hh + "L" + w * 0.58 + " " + b + "H0Z"; }
      default: return rrect(0, 0, w, hh, r || 0);
    }
  }
  function regular(n, w, hh, rot) { const pts = []; for (let i = 0; i < n; i++) { const a = (rot + (360 / n) * i) * Math.PI / 180; pts.push([w / 2 + (w / 2) * Math.cos(a), hh / 2 + (hh / 2) * Math.sin(a)]); } return poly(pts); }
  function starPath(n, k, w, hh) { const pts = []; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, r = i % 2 ? k : 1; pts.push([w / 2 + (w / 2) * r * Math.cos(a), hh / 2 + (hh / 2) * r * Math.sin(a)]); } return poly(pts); }
  function ellipse(cx, cy, rx, ry) { return "M" + (cx - rx).toFixed(1) + " " + cy.toFixed(1) + "A" + rx.toFixed(1) + " " + ry.toFixed(1) + " 0 1 0 " + (cx + rx).toFixed(1) + " " + cy.toFixed(1) + "A" + rx.toFixed(1) + " " + ry.toFixed(1) + " 0 1 0 " + (cx - rx).toFixed(1) + " " + cy.toFixed(1) + "Z"; }
  const fontCss = (f) => '"' + f + '", ' + (/Georgia|Times/.test(f) ? "serif" : /Courier/.test(f) ? "monospace" : /Comic/.test(f) ? "cursive" : "sans-serif");
  const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';

  /* ---------------- padrões de fundo (desenhados em canvas, usados no DOM e na exportação) ---------------- */
  const tiles = new Map();
  function patternTile(p, c1, c2) {
    const key = p + c1 + c2; if (tiles.has(key)) return tiles.get(key);
    const S = { dots: 32, grid: 32, lines: 40, diag: 28, check: 48, waves: 60, stars: 120, confetti: 110 }[p] || 32;
    const cv = document.createElement("canvas"); cv.width = S; cv.height = p === "waves" ? 30 : S; const g = cv.getContext("2d");
    g.fillStyle = c1; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = c2; g.strokeStyle = c2;
    const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
    if (p === "dots") { dot(8, 8, 3); dot(24, 24, 3); }
    else if (p === "grid") { g.lineWidth = 1.5; g.beginPath(); g.moveTo(0.75, 0); g.lineTo(0.75, S); g.moveTo(0, 0.75); g.lineTo(S, 0.75); g.stroke(); }
    else if (p === "lines") { g.lineWidth = 2; g.beginPath(); g.moveTo(0, S - 1); g.lineTo(S, S - 1); g.stroke(); }
    else if (p === "diag") { g.lineWidth = 7; g.beginPath(); for (let i = -1; i <= 1; i++) { g.moveTo(i * S, S); g.lineTo(i * S + S, 0); } g.stroke(); }
    else if (p === "check") { g.fillRect(0, 0, S / 2, S / 2); g.fillRect(S / 2, S / 2, S / 2, S / 2); }
    else if (p === "waves") { g.lineWidth = 2.5; g.beginPath(); for (let x = 0; x <= S; x++) { const y = 15 + 6 * Math.sin((x / S) * Math.PI * 2); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    else if (p === "stars") { [[12, 18, 1.6], [70, 9, 1.2], [40, 60, 2], [100, 44, 1.4], [20, 96, 1.2], [84, 100, 1.8], [58, 30, 1]].forEach((d) => dot(d[0], d[1], d[2])); g.globalAlpha = 0.9; g.beginPath(); [[96, 78]].forEach(([x, y]) => { g.moveTo(x, y - 6); g.lineTo(x + 1.5, y - 1.5); g.lineTo(x + 6, y); g.lineTo(x + 1.5, y + 1.5); g.lineTo(x, y + 6); g.lineTo(x - 1.5, y + 1.5); g.lineTo(x - 6, y); g.lineTo(x - 1.5, y - 1.5); }); g.closePath(); g.fill(); }
    else if (p === "confetti") { const cols = [c2, "#FFC83D", "#7CC6A4", "#F28B82", "#8AB4F8"]; [[10, 14, 0.3], [60, 8, 1.2], [92, 40, 0.7], [30, 52, 2.1], [76, 78, 0.2], [14, 90, 1.6], [50, 100, 2.6], [96, 98, 1]].forEach((d, i) => { g.save(); g.translate(d[0], d[1]); g.rotate(d[2]); g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.75; g.fillRect(-5, -2, 10, 4); g.restore(); }); }
    tiles.set(key, cv); if (tiles.size > 60) tiles.delete(tiles.keys().next().value);
    return cv;
  }
  const tileUrl = new Map();
  function patternUrl(b) { const key = b.pattern + b.color + b.c2; if (!tileUrl.has(key)) tileUrl.set(key, patternTile(b.pattern, b.color, b.c2).toDataURL()); return tileUrl.get(key); }
  function applyBg(node, b) {
    const st = node.style; st.background = "";
    if (b.type === "grad") st.backgroundImage = "linear-gradient(" + b.angle + "deg," + b.c1 + "," + b.c2 + ")";
    else if (b.type === "pattern") { st.backgroundColor = b.color; st.backgroundImage = 'url("' + patternUrl(b) + '")'; st.backgroundSize = ""; }
    else if (b.type === "image") { st.backgroundColor = b.color || "#000"; st.backgroundImage = "linear-gradient(rgba(0,0,0," + (b.dim || 0) + "),rgba(0,0,0," + (b.dim || 0) + ")),url(\"" + b.src + "\")"; st.backgroundSize = "cover"; st.backgroundPosition = "center"; }
    else st.backgroundColor = b.color;
  }

  /* ---------------- gráficos (primitivas usadas no SVG e no canvas) ---------------- */
  function chartPrims(e) {
    const P = [], w = e.w, hh = e.h, data = e.data.length ? e.data : [{ label: "", value: 0 }], fs = e.size, colr = (i) => e.colors[i % e.colors.length];
    if (e.chart === "pie") {
      const total = data.reduce((a, d) => a + d.value, 0) || 1, r = Math.max(10, Math.min(hh / 2 - 8, w * 0.28)), cx = r + 8, cy = hh / 2;
      let a0 = -Math.PI / 2;
      data.forEach((d, i) => {
        const a1 = a0 + (d.value / total) * Math.PI * 2;
        if (d.value > 0) {
          if (data.filter((x) => x.value > 0).length === 1) P.push({ t: "path", d: "M" + (cx - r) + " " + cy + "A" + r + " " + r + " 0 1 0 " + (cx + r) + " " + cy + "A" + r + " " + r + " 0 1 0 " + (cx - r) + " " + cy + "Z", fill: colr(i) });
          else P.push({ t: "path", d: "M" + cx + " " + cy + "L" + (cx + r * Math.cos(a0)).toFixed(2) + " " + (cy + r * Math.sin(a0)).toFixed(2) + "A" + r + " " + r + " 0 " + (a1 - a0 > Math.PI ? 1 : 0) + " 1 " + (cx + r * Math.cos(a1)).toFixed(2) + " " + (cy + r * Math.sin(a1)).toFixed(2) + "Z", fill: colr(i), stroke: "#FFFFFF", sw: 2 });
        }
        a0 = a1;
      });
      const lx = cx + r + 24, lh = Math.min(fs * 1.6, (hh - 16) / data.length);
      data.forEach((d, i) => { const y = hh / 2 - (data.length * lh) / 2 + i * lh + lh / 2; P.push({ t: "rect", x: lx, y: y - fs * 0.35, w: fs * 0.7, h: fs * 0.7, fill: colr(i) }); P.push({ t: "text", x: lx + fs, y, s: fs * 0.85, fill: e.color, anchor: "start", txt: d.label + " (" + Math.round((d.value / total) * 100) + "%)" }); });
      return P;
    }
    const max = Math.max(1e-9, ...data.map((d) => d.value)), raw = max / 4, mag = Math.pow(10, Math.floor(Math.log10(raw))), nn = raw / mag, top = (nn <= 1 ? 1 : nn <= 2 ? 2 : nn <= 2.5 ? 2.5 : nn <= 5 ? 5 : 10) * mag * 4;
    const L = fs * 3, B = fs * 2.2, Tp = fs * 1.2, R = 10, cw = w - L - R, ch = hh - B - Tp;
    for (let i = 0; i <= 4; i++) { const y = Tp + ch - (ch * i) / 4; P.push({ t: "line", x1: L, y1: y, x2: w - R, y2: y, stroke: "#94A3B8", sw: i ? 1 : 2, op: i ? 0.45 : 1 }); P.push({ t: "text", x: L - 8, y, s: fs * 0.75, fill: e.color, anchor: "end", txt: String(+((top * i) / 4).toFixed(2)) }); }
    const slot = cw / data.length;
    data.forEach((d, i) => { const bh = (d.value / top) * ch, x = L + slot * i + slot * 0.18, bw = slot * 0.64; P.push({ t: "rect", x, y: Tp + ch - bh, w: bw, h: bh, fill: colr(i) }); P.push({ t: "text", x: x + bw / 2, y: Tp + ch - bh - fs * 0.6, s: fs * 0.8, fill: e.color, anchor: "middle", txt: String(d.value), bold: true }); P.push({ t: "text", x: x + bw / 2, y: Tp + ch + fs * 0.95, s: fs * 0.8, fill: e.color, anchor: "middle", txt: d.label }); });
    return P;
  }

  /* ---------------- renderizador DOM ---------------- */
  const figById = (id) => DATA().FIGURES.find((f) => f.id === id) || DATA().FIGURES[0];
  function imgGeom(e) {
    const iw = e.iw || e.w, ih = e.ih || e.h, s0 = Math.max(e.w / iw, e.h / ih), dw = iw * s0 * e.zoom, dh = ih * s0 * e.zoom;
    return { dw, dh, left: (e.w - dw) * e.cx, top: (e.h - dh) * e.cy };
  }
  const flipCss = (e) => (e.flipX || e.flipY ? " scale(" + (e.flipX ? -1 : 1) + "," + (e.flipY ? -1 : 1) + ")" : "");
  /* filtros de imagem (CSS e canvas usam a mesma sintaxe); k escala o desfoque no canvas */
  function imgFilter(e, k) {
    const f = []; if (e.fb !== 100) f.push("brightness(" + e.fb + "%)"); if (e.fc !== 100) f.push("contrast(" + e.fc + "%)"); if (e.fs !== 100) f.push("saturate(" + e.fs + "%)");
    if (e.fbl) f.push("blur(" + (e.fbl * (k || 1)).toFixed(1) + "px)"); if (e.fg) f.push("grayscale(" + e.fg + "%)"); if (e.fsp) f.push("sepia(" + e.fsp + "%)");
    return f.join(" ");
  }
  function place(d, e, sel) {
    const st = d.style; st.left = e.x + "px"; st.top = e.y + "px"; st.width = e.w + "px"; st.height = e.h + "px"; st.transform = ((e.rot ? "rotate(" + e.rot + "deg)" : "") + (sel ? "" : flipCss(e))).trim();
    if (!sel) { st.opacity = e.opacity < 1 ? String(e.opacity) : ""; st.filter = e.shadow ? "drop-shadow(0 10px 14px rgba(0,0,0,.28))" : ""; }
  }
  function textNode(e) {
    const n = h("div", { class: "sl-txt" }); n.textContent = e.text;
    Object.assign(n.style, { fontFamily: fontCss(e.font), fontSize: e.size + "px", color: e.color, fontWeight: e.bold ? "700" : "400", fontStyle: e.italic ? "italic" : "normal", textDecoration: e.underline ? "underline" : "none", textAlign: e.align, lineHeight: String(e.lh), letterSpacing: e.ls + "px", padding: e.pad + "px", background: e.fill || "transparent", borderRadius: e.radius + "px" });
    return n;
  }
  function renderEl(e, opts) {
    const d = h("div", { class: "sl-el sl-" + e.type, "data-id": e.id }); place(d, e);
    if (e.type === "text") d.appendChild(textNode(e));
    else if (e.type === "shape") {
      const s = svg("svg", { viewBox: "0 0 " + e.w + " " + e.h, width: "100%", height: "100%", preserveAspectRatio: "none", overflow: "visible", "aria-hidden": "true" });
      const line = e.shape === "line";
      s.appendChild(svg("path", { d: shapePath(e.shape, e.w, e.h, e.radius), fill: line || !e.fill ? "none" : e.fill, stroke: line ? (e.stroke || e.fill || "#1F2A26") : e.stroke && e.sw ? e.stroke : "none", "stroke-width": line ? (e.sw || 6) : e.sw || 0, "stroke-linecap": "round", "stroke-linejoin": "round", "fill-rule": "evenodd" }));
      d.appendChild(s);
    } else if (e.type === "sticker") {
      const n = h("div", { class: "sl-emo" }, e.emoji); Object.assign(n.style, { fontSize: e.h * 0.84 + "px", lineHeight: e.h + "px", fontFamily: EMOJI_FONT }); d.appendChild(n);
    } else if (e.type === "figure") d.appendChild(figureSvg(e.fig, e.fill));
    else if (e.type === "image") {
      if (e.src) {
        const g = imgGeom(e), box = h("div", { class: "sl-imgbox" }), im = h("img", { src: e.src, alt: e.alt || "", draggable: "false" });
        Object.assign(im.style, { width: g.dw + "px", height: g.dh + "px", left: g.left + "px", top: g.top + "px", filter: imgFilter(e) });
        box.style.borderRadius = e.radius + "px"; box.appendChild(im); d.appendChild(box);
        if (e.stroke && e.sw) { const b = h("div", { class: "sl-imgborder" }); Object.assign(b.style, { border: e.sw + "px solid " + e.stroke, borderRadius: e.radius + "px" }); d.appendChild(b); }
      } else { const ic = svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }); ic.appendChild(svg("path", { d: "M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.5 9.5h.01", "stroke-linecap": "round", "stroke-linejoin": "round" })); d.appendChild(h("div", { class: "sl-ph", style: { borderRadius: e.radius + "px" } }, ic, h("span", null, AV.t("Arraste uma imagem ou clique duas vezes")))); }
    } else if (e.type === "table") {
      const t = h("table", { class: "sl-table" }); Object.assign(t.style, { fontFamily: fontCss(e.font), fontSize: e.size + "px", color: e.color });
      e.rows.forEach((r, ri) => { const tr = h("tr", { style: { height: 100 / e.rows.length + "%" } }); r.forEach((c) => { const td = h(ri ? "td" : "th", null, c); Object.assign(td.style, { borderColor: e.stroke || "transparent", background: ri ? (e.fill || "transparent") : e.head, color: ri ? e.color : e.headInk }); tr.appendChild(td); }); t.appendChild(tr); });
      d.appendChild(t);
    } else if (e.type === "chart") {
      const s = svg("svg", { viewBox: "0 0 " + e.w + " " + e.h, width: "100%", height: "100%", overflow: "visible", "aria-hidden": "true" });
      chartPrims(e).forEach((p) => {
        if (p.t === "rect") s.appendChild(svg("rect", { x: p.x, y: p.y, width: Math.max(0, p.w), height: Math.max(0, p.h), fill: p.fill, rx: 3 }));
        else if (p.t === "line") s.appendChild(svg("line", { x1: p.x1, y1: p.y1, x2: p.x2, y2: p.y2, stroke: p.stroke, "stroke-width": p.sw, opacity: p.op }));
        else if (p.t === "path") s.appendChild(svg("path", { d: p.d, fill: p.fill, stroke: p.stroke, "stroke-width": p.sw }));
        else { const t = svg("text", { x: p.x, y: p.y, "font-size": p.s, fill: p.fill, "text-anchor": p.anchor, "dominant-baseline": "middle", "font-family": fontCss(e.font), "font-weight": p.bold ? 700 : 400 }); t.textContent = p.txt; s.appendChild(t); }
      });
      d.appendChild(s);
    }
    if (opts && opts.present && e.link) d.appendChild(h("a", { class: "sl-link", href: e.link, target: "_blank", rel: "noopener noreferrer", "aria-label": AV.t("Abrir link") + ": " + e.link }));
    return d;
  }
  function figureSvg(id, color) {
    const f = figById(id), s = svg("svg", { viewBox: "0 0 100 100", width: "100%", height: "100%", "aria-hidden": "true", overflow: "visible" });
    if (!f) return s;
    f.parts.forEach((p) => s.appendChild(svg("path", { d: p[0], fill: p[1] === "$1" ? (color || f.c) : p[1], stroke: p[2] ? (p[2] === "$1" ? (color || f.c) : p[2]) : null, "stroke-width": p[3] || null, opacity: p[4] != null ? p[4] : null, "stroke-linecap": "round", "stroke-linejoin": "round" })));
    return s;
  }
  function renderSlide(s, opts) {
    const box = h("div", { class: "sl-slide", "data-notr": "" }); applyBg(box, s.bg);
    s.els.forEach((e) => box.appendChild(renderEl(e, opts)));
    return box;
  }
  /* miniatura: o slide real, escalado */
  let miniRO = null;
  function mini(s, fixed) {
    const wrap = h("div", { class: "sl-mini", "aria-hidden": "true" }), sl = renderSlide(s); wrap.appendChild(sl);
    if (fixed) { sl.style.transform = "scale(" + fixed / W + ")"; wrap.style.width = fixed + "px"; wrap.style.height = fixed * 9 / 16 + "px"; }
    else {
      if (!miniRO && "ResizeObserver" in window) miniRO = new ResizeObserver((es) => es.forEach((en) => { const c = en.target.firstChild, w = en.contentRect.width; if (c && w) c.style.transform = "scale(" + w / W + ")"; if (!en.target.isConnected) miniRO.unobserve(en.target); }));
      sl.style.transform = "scale(" + 300 / W + ")";
      if (miniRO) miniRO.observe(wrap);
    }
    return wrap;
  }

  /* miniaturas preguiçosas: só desenha quando aparece na tela */
  let lazyIO = null;
  function lazy(w, make, bg) {
    const box = h("div", { class: "sl-lazy", "aria-hidden": "true", style: { width: w + "px", height: (w * 9) / 16 + "px", background: bg || "#E5E7EB" } });
    box.__make = make;
    if (!("IntersectionObserver" in window)) { box.appendChild(make()); return box; }
    if (!lazyIO) lazyIO = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting && en.target.__make) { lazyIO.unobserve(en.target); const m = en.target.__make; en.target.__make = null; en.target.appendChild(m()); } }), { rootMargin: "300px" });
    lazyIO.observe(box); return box;
  }

  /* ---------------- renderizador canvas (PDF, PNG e imagens do PPTX) ---------------- */
  const imgCache = new Map();
  function loadImg(src) {
    if (!imgCache.has(src)) { imgCache.set(src, new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; })); if (imgCache.size > 40) imgCache.delete(imgCache.keys().next().value); }
    return imgCache.get(src);
  }
  function wrapLines(ctx, text, maxW) {
    const out = [];
    String(text).split("\n").forEach((par) => {
      if (!par.trim()) { out.push(""); return; }
      let line = "";
      par.split(" ").forEach((word) => {
        const test = line ? line + " " + word : word;
        if (ctx.measureText(test).width <= maxW || !line) {
          if (!line && ctx.measureText(word).width > maxW) { let chunk = ""; for (const ch of word) { if (chunk && ctx.measureText(chunk + ch).width > maxW) { out.push(chunk); chunk = ch; } else chunk += ch; } line = chunk; }
          else line = test;
        } else { out.push(line); line = word; if (ctx.measureText(word).width > maxW) { let chunk = ""; for (const ch of word) { if (chunk && ctx.measureText(chunk + ch).width > maxW) { out.push(chunk); chunk = ch; } else chunk += ch; } line = chunk; } }
      });
      out.push(line);
    });
    return out;
  }
  function canvasText(ctx, txt, x, y, s, color, align, font, bold, italic) {
    ctx.font = (italic ? "italic " : "") + (bold ? 700 : 400) + " " + s + "px " + font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(txt, x, y);
  }
  function setShadow(ctx, e, k) { if (e.shadow) { ctx.shadowColor = "rgba(0,0,0,.28)"; ctx.shadowBlur = 14 * k; ctx.shadowOffsetY = 10 * k; } }
  function noShadow(ctx) { ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
  function gradFor(ctx, b, w, hh) {
    const a = b.angle * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), len = Math.abs(w * dx) + Math.abs(hh * dy);
    const g = ctx.createLinearGradient(w / 2 - dx * len / 2, hh / 2 - dy * len / 2, w / 2 + dx * len / 2, hh / 2 + dy * len / 2);
    g.addColorStop(0, b.c1); g.addColorStop(1, b.c2); return g;
  }
  function drawBg(ctx, b, imgs) {
    if (b.type === "grad") ctx.fillStyle = gradFor(ctx, b, W, H);
    else if (b.type === "pattern") { ctx.fillStyle = b.color; ctx.fillRect(0, 0, W, H); ctx.fillStyle = ctx.createPattern(patternTile(b.pattern, b.color, b.c2), "repeat"); }
    else if (b.type === "image") {
      ctx.fillStyle = b.color || "#000"; ctx.fillRect(0, 0, W, H);
      const im = imgs[b.src]; if (im) { const s = Math.max(W / im.naturalWidth, H / im.naturalHeight), dw = im.naturalWidth * s, dh = im.naturalHeight * s; ctx.drawImage(im, (W - dw) / 2, (H - dh) / 2, dw, dh); }
      ctx.fillStyle = "rgba(0,0,0," + (b.dim || 0) + ")";
    } else ctx.fillStyle = b.color;
    ctx.fillRect(0, 0, W, H);
  }
  function drawEl(ctx, e, imgs, k, st) {
    if (st && st.a <= 0.001) return;
    ctx.save();
    ctx.globalAlpha = e.opacity * (st ? st.a : 1);
    ctx.translate(e.x + e.w / 2 + (st ? st.x : 0), e.y + e.h / 2 + (st ? st.y : 0)); const rr = e.rot + (st ? st.r : 0); if (rr) ctx.rotate(rr * Math.PI / 180);
    if (st && (st.s !== 1 || st.sx !== 1)) ctx.scale(Math.max(0.001, st.s * st.sx), Math.max(0.001, st.s));
    if (e.flipX || e.flipY) ctx.scale(e.flipX ? -1 : 1, e.flipY ? -1 : 1);
    ctx.translate(-e.w / 2, -e.h / 2);
    if (st && st.blur > 0.2) ctx.filter = "blur(" + (st.blur * k).toFixed(1) + "px)";
    if (st && st.clip) { const f = clamp(st.clip.f, 0, 1), d = st.clip.from; ctx.beginPath(); if (d === "right") ctx.rect(e.w * (1 - f) - 2, -4000, e.w * f + 4004, 8000 + e.h); else if (d === "top") ctx.rect(-4000, -4000, 8000 + e.w, 4000 + e.h * f); else if (d === "bottom") ctx.rect(-4000, e.h * (1 - f), 8000 + e.w, 4000 + e.h * f); else ctx.rect(-4000, -4000, 4000 + e.w * f, 8000 + e.h); ctx.clip(); }
    setShadow(ctx, e, k);
    if (st && st.glow > 0.5) { ctx.shadowColor = e.color || e.fill || "#FFFFFF"; ctx.shadowBlur = st.glow * k; ctx.shadowOffsetY = 0; }
    if (e.type === "text") {
      if (e.fill) { ctx.fillStyle = e.fill; ctx.fill(new Path2D(rrect(0, 0, e.w, e.h, e.radius))); noShadow(ctx); }
      const font = (e.italic ? "italic " : "") + (e.bold ? 700 : 400) + " " + e.size + "px " + fontCss(e.font);
      ctx.font = font; try { ctx.letterSpacing = e.ls + "px"; } catch (x) {}
      ctx.fillStyle = e.color; ctx.textBaseline = "middle";
      const maxW = Math.max(4, e.w - e.pad * 2), LH = e.size * e.lh, paras = String(e.text).split("\n"), lines = [], pidx = [];
      paras.forEach((pa, pi) => wrapLines(ctx, pa, maxW).forEach((ln) => { lines.push(ln); pidx.push(pi); }));
      const align = e.align === "justify" ? "left" : e.align; ctx.textAlign = align;
      const x = align === "center" ? e.w / 2 : align === "right" ? e.w - e.pad : e.pad;
      let budget = st && st.chars < 1 ? Math.floor(st.chars * lines.reduce((a, l) => a + Array.from(l).length, 0)) : Infinity;
      const a0 = ctx.globalAlpha;
      lines.forEach((ln0, i) => {
        let ln = ln0, dy = 0;
        if (budget !== Infinity) { const ch = Array.from(ln0); ln = ch.slice(0, Math.max(0, budget)).join(""); budget -= ch.length; if (!ln) return; }
        if (st && st.lines < 1) { const lp = clamp(st.lines * paras.length - pidx[i], 0, 1); if (lp <= 0) return; ctx.globalAlpha = a0 * lp; dy = 24 * (1 - lp); }
        const y = e.pad + i * LH + LH / 2 + dy; ctx.fillText(ln, x, y);
        if (e.underline && ln) { const tw = ctx.measureText(ln).width, x0 = align === "center" ? x - tw / 2 : align === "right" ? x - tw : x; ctx.fillRect(x0, y + e.size * 0.36, tw, Math.max(1, e.size / 16)); }
        ctx.globalAlpha = a0;
      });
      try { ctx.letterSpacing = "0px"; } catch (x) {}
    } else if (e.type === "shape") {
      const p = new Path2D(shapePath(e.shape, e.w, e.h, e.radius));
      if (e.shape === "line") { ctx.strokeStyle = e.stroke || e.fill || "#1F2A26"; ctx.lineWidth = e.sw || 6; ctx.lineCap = "round"; ctx.stroke(p); }
      else { if (e.fill) { ctx.fillStyle = e.fill; ctx.fill(p, "evenodd"); noShadow(ctx); } if (e.stroke && e.sw) { ctx.strokeStyle = e.stroke; ctx.lineWidth = e.sw; ctx.lineJoin = "round"; ctx.stroke(p); } }
    } else if (e.type === "sticker") {
      ctx.font = e.h * 0.84 + "px " + EMOJI_FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#000"; ctx.fillText(e.emoji, e.w / 2, e.h * 0.54);
    } else if (e.type === "figure") {
      const f = figById(e.fig), s = Math.min(e.w, e.h) / 100;
      if (f) {
        ctx.translate((e.w - 100 * s) / 2, (e.h - 100 * s) / 2); ctx.scale(s, s);
        f.parts.forEach((p) => {
          const path = new Path2D(p[0]), a = ctx.globalAlpha; if (p[4] != null) ctx.globalAlpha = a * p[4];
          if (p[1] && p[1] !== "none") { ctx.fillStyle = p[1] === "$1" ? (e.fill || f.c) : p[1]; ctx.fill(path); }
          if (p[2] && p[3]) { ctx.strokeStyle = p[2] === "$1" ? (e.fill || f.c) : p[2]; ctx.lineWidth = p[3]; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke(path); }
          ctx.globalAlpha = a;
        });
      }
    } else if (e.type === "image") {
      const im = e.src && imgs[e.src];
      if (im) {
        const clip = new Path2D(rrect(0, 0, e.w, e.h, e.radius));
        if (e.shadow) { ctx.fillStyle = "#000"; ctx.fill(clip); noShadow(ctx); }
        ctx.save(); ctx.clip(clip); const fi = imgFilter(e, k); if (fi) ctx.filter = (ctx.filter && ctx.filter !== "none" ? ctx.filter + " " : "") + fi; const g = imgGeom(Object.assign({}, e, { iw: e.iw || im.naturalWidth, ih: e.ih || im.naturalHeight })); ctx.drawImage(im, g.left, g.top, g.dw, g.dh); ctx.restore();
        if (e.stroke && e.sw) { ctx.strokeStyle = e.stroke; ctx.lineWidth = e.sw; ctx.stroke(new Path2D(rrect(e.sw / 2, e.sw / 2, e.w - e.sw, e.h - e.sw, Math.max(0, e.radius - e.sw / 2)))); }
      }
    } else if (e.type === "table") {
      noShadow(ctx);
      const rows = e.rows, nr = rows.length, nc = rows[0] ? rows[0].length : 1, rh = e.h / nr, cw = e.w / nc;
      rows.forEach((r, ri) => r.forEach((c, ci) => {
        const x = ci * cw, y = ri * rh; ctx.fillStyle = ri ? (e.fill || "rgba(0,0,0,0)") : e.head; if (!ri || e.fill) ctx.fillRect(x, y, cw, rh);
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, cw, rh); ctx.clip();
        ctx.font = (ri ? 400 : 700) + " " + e.size + "px " + fontCss(e.font); ctx.fillStyle = ri ? e.color : e.headInk; ctx.textAlign = "left"; ctx.textBaseline = "middle";
        const lines = wrapLines(ctx, c, cw - 20), LH = e.size * 1.2, y0 = y + rh / 2 - (lines.length * LH) / 2 + LH / 2;
        lines.forEach((ln, i) => ctx.fillText(ln, x + 10, y0 + i * LH)); ctx.restore();
      }));
      if (e.stroke) { ctx.strokeStyle = e.stroke; ctx.lineWidth = 1.5; for (let i = 0; i <= nr; i++) { ctx.beginPath(); ctx.moveTo(0, i * rh); ctx.lineTo(e.w, i * rh); ctx.stroke(); } for (let j = 0; j <= nc; j++) { ctx.beginPath(); ctx.moveTo(j * cw, 0); ctx.lineTo(j * cw, e.h); ctx.stroke(); } }
    } else if (e.type === "chart") {
      noShadow(ctx);
      chartPrims(e).forEach((p) => {
        if (p.t === "rect") { ctx.fillStyle = p.fill; ctx.fill(new Path2D(rrect(p.x, p.y, Math.max(0, p.w), Math.max(0, p.h), Math.min(3, p.h / 2)))); }
        else if (p.t === "line") { ctx.save(); ctx.globalAlpha *= p.op == null ? 1 : p.op; ctx.strokeStyle = p.stroke; ctx.lineWidth = p.sw; ctx.beginPath(); ctx.moveTo(p.x1, p.y1); ctx.lineTo(p.x2, p.y2); ctx.stroke(); ctx.restore(); }
        else if (p.t === "path") { const pa = new Path2D(p.d); ctx.fillStyle = p.fill; ctx.fill(pa); if (p.stroke) { ctx.strokeStyle = p.stroke; ctx.lineWidth = p.sw; ctx.stroke(pa); } }
        else canvasText(ctx, p.txt, p.x, p.y, p.s, p.fill, p.anchor === "middle" ? "center" : p.anchor === "end" ? "right" : "left", fontCss(e.font), p.bold);
      });
    }
    ctx.restore();
  }
  async function prepare(s, imgs) {
    const fonts = new Set(["Figtree"]); s.els.forEach((e) => e.font && fonts.add(e.font));
    try { if (document.fonts) await Promise.all([...fonts].flatMap((f) => [document.fonts.load('700 20px "' + f + '"'), document.fonts.load('400 20px "' + f + '"')])); } catch (x) {}
    imgs = imgs || {}; const srcs = s.els.filter((e) => e.type === "image" && e.src).map((e) => e.src).concat(s.bg.type === "image" ? [s.bg.src] : []);
    for (const src of srcs) imgs[src] = await loadImg(src);
    return imgs;
  }
  function paint(ctx, s, k, imgs, stFn) {
    ctx.save(); ctx.scale(k, k); drawBg(ctx, s.bg, imgs); s.els.forEach((e) => drawEl(ctx, e, imgs, k, stFn ? stFn(e) : null)); ctx.restore();
  }
  async function drawSlide(ctx, s, k) { paint(ctx, s, k, await prepare(s)); }
  async function slideCanvas(s, width) { const c = document.createElement("canvas"); c.width = width; c.height = Math.round(width * H / W); await drawSlide(c.getContext("2d"), s, width / W); return c; }
  async function elCanvas(e, f) {
    const c = document.createElement("canvas"); c.width = Math.max(8, Math.round(e.w * f)); c.height = Math.max(8, Math.round(e.h * f));
    const ctx = c.getContext("2d"), imgs = {}; if (e.src) imgs[e.src] = await loadImg(e.src);
    ctx.scale(f, f); drawEl(ctx, Object.assign({}, e, { x: 0, y: 0, rot: 0, opacity: 1, shadow: false }), imgs, f); return c;
  }
  async function bgCanvas(b) { const c = document.createElement("canvas"); c.width = W; c.height = H; const ctx = c.getContext("2d"), imgs = {}; if (b.src) imgs[b.src] = await loadImg(b.src); drawBg(ctx, b, imgs); return c; }

  /* ---------------- animações (um só motor para o palco, a apresentação e o vídeo) ---------------- */
  const ANIM_IN = [["rise", "Surgir"], ["slide", "Deslizar"], ["fade", "Esmaecer"], ["pop", "Pular (pop)"], ["reveal", "Revelar"], ["grow", "Crescer"], ["spin", "Girar entrando"], ["bounce", "Quicar"], ["wobble", "Balançar"], ["type", "Digitar"], ["lines", "Linha por linha"], ["blur", "Desfocar para nítido"], ["float", "Flutuar"], ["zoom", "Zoom suave"], ["stamp", "Carimbo"], ["neon", "Brilho neon"], ["drop", "Cair"], ["flip", "Virar"], ["swing", "Pêndulo"], ["roll", "Rolar"], ["elastic", "Elástico"], ["rubber", "Borracha"], ["jello", "Gelatina"], ["flash", "Piscar entrando"], ["tada", "Tcharam"], ["heartbeat", "Batida de coração"],
    ["lightspeed", "Velocidade da luz"], ["zoomrot", "Ampliar girando"], ["fall", "Cair do céu"], ["unfold", "Desdobrar"], ["drift", "Deslizar na diagonal"], ["focus", "Focar"], ["glitch", "Falha digital"],
    ["spiral", "Espiral"], ["peek", "Espiar"], ["boom", "Explodir"], ["fly", "Voar de longe"], ["sink", "Pousar"], ["shake", "Tremer"], ["ghost", "Fantasma"], ["rollup", "Subir girando"], ["pinwheel", "Cata-vento"],
    ["wipe", "Limpar"], ["expand", "Expandir"], ["squeeze", "Espremer"], ["backin", "Voltar de trás"], ["jackbox", "Caixa-surpresa"], ["hinge", "Dobradiça"],
    ["slidebounce", "Deslizar com mola"], ["risebig", "Subir de baixo"], ["popspin", "Pop girando"], ["dropbounce", "Cair quicando"], ["swirl", "Redemoinho"], ["gentle", "Suave e lento"]];
  const DIR_STYLES = ["slide", "reveal", "wipe", "fly", "lightspeed", "roll", "slidebounce"], TEXT_ONLY = ["type", "lines"];
  const ANIM_OUT = [["", "Sem saída"], ["fade", "Esmaecer"], ["slide", "Deslizar para baixo"], ["shrink", "Encolher"], ["rise", "Subir e sumir"], ["zoomout", "Ampliar e sumir"], ["spinout", "Girar e sumir"], ["blurout", "Desfocar e sumir"],
    ["left", "Sair pela esquerda"], ["right", "Sair pela direita"], ["flipout", "Virar e sumir"], ["dropout", "Cair"], ["popout", "Estourar"], ["hingeout", "Dobradiça"], ["flashout", "Piscar e sumir"]];
  const ANIM_LOOP = [["", "Sem ênfase contínua"], ["pulse", "Pulsar"], ["wobble", "Balançar"], ["spin", "Girar devagar"], ["float", "Flutuar"], ["blink", "Piscar"],
    ["bounce", "Quicar"], ["swing", "Pêndulo"], ["shake", "Tremer"], ["heartbeat", "Coração batendo"], ["glow", "Brilhar"], ["jelly", "Gelatina"], ["drift", "Vaivém"], ["breathe", "Respirar"], ["orbit", "Órbita"], ["tada", "Tcharam"], ["spinfast", "Girar rápido"], ["rock", "Balanço suave"]];
  const DIRS = [["left", "Da esquerda"], ["right", "Da direita"], ["top", "De cima"], ["bottom", "De baixo"]];
  const SPEEDS = [[1.4, "Lento"], [0.8, "Normal"], [0.45, "Rápido"]];
  const TRANSITIONS = [["none", "Sem transição"], ["fade", "Esmaecer"], ["dissolve", "Dissolver"], ["slide", "Deslizar"], ["push", "Empurrar"], ["cover", "Cobrir"], ["reveal", "Revelar"], ["zoom", "Ampliar"], ["flip", "Virar"], ["curtain", "Cortina"],
    ["wipe", "Limpar"], ["wipeup", "Limpar para cima"], ["split", "Dividir"], ["splitv", "Dividir na vertical"], ["circle", "Círculo"], ["diamond", "Losango"], ["pushup", "Empurrar para cima"], ["pushdown", "Empurrar para baixo"],
    ["coverup", "Cobrir de baixo"], ["uncover", "Descobrir"], ["zoomout", "Afastar"], ["zoomblur", "Zoom com desfoque"], ["rotate", "Girar"], ["vortex", "Vórtice"], ["blur", "Desfocar"], ["fall", "Cair"],
    ["drop", "Despencar"], ["cube", "Cubo"], ["page", "Virar página"], ["glitch", "Falha digital"], ["dip", "Passar pelo preto"], ["swing", "Balançar"], ["shrink", "Encolher"], ["morph", "Transformar (morph)"], ["gallery", "Galeria"]];
  const EXIT_DUR = 0.5;
  const inList = (list, v) => list.some((x) => x[0] === v);
  function cleanAnim(a, type) {
    if (!a || typeof a !== "object") return undefined;
    const o = { in: inList(ANIM_IN, a.in) ? a.in : "", dur: clamp(num(+a.dur, 0.8), 0.2, 8), delay: clamp(num(+a.delay, 0), 0, 30), dir: inList(DIRS, a.dir) ? a.dir : "left", start: a.start === "click" ? "click" : "enter", out: inList(ANIM_OUT, a.out) ? a.out : "", loop: inList(ANIM_LOOP, a.loop) ? a.loop : "" };
    if (type !== "text" && TEXT_ONLY.includes(o.in)) o.in = "fade";
    if (type === "text") o.loop = "";
    return o.in || o.out || o.loop ? o : undefined;
  }
  const reduceMotion = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  const eOut = (p) => 1 - Math.pow(1 - p, 3), eInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const backOut = (p) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const bounceOut = (p) => { const n = 7.5625, d = 2.75; if (p < 1 / d) return n * p * p; if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75; if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375; return n * (p -= 2.625 / d) * p + 0.984375; };
  const FROM = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };
  const ST0 = () => ({ a: 1, x: 0, y: 0, s: 1, sx: 1, r: 0, blur: 0, clip: null, chars: 1, lines: 1, glow: 0 });
  const HIDDEN = Object.freeze({ a: 0 });
  function inState(style, p, dir) {
    const S = ST0(); p = clamp(p, 0, 1); if (p >= 1) return S;
    const e = eOut(p), f = FROM[dir] || FROM.left;
    switch (style) {
      case "rise": S.y = 70 * (1 - e); S.a = Math.min(1, p * 1.8); break;
      case "slide": S.x = f[0] * 340 * (1 - e); S.y = f[1] * 240 * (1 - e); S.a = Math.min(1, p * 2); break;
      case "fade": S.a = eInOut(p); break;
      case "pop": S.s = Math.max(0.01, backOut(p)); S.a = Math.min(1, p * 3); break;
      case "reveal": S.clip = { from: dir || "left", f: eInOut(p) }; break;
      case "grow": S.s = 0.3 + 0.7 * e; S.a = e; break;
      case "spin": S.r = -200 * (1 - e); S.s = 0.3 + 0.7 * e; S.a = Math.min(1, p * 2); break;
      case "bounce": S.y = -260 * (1 - bounceOut(p)); S.a = Math.min(1, p * 4); break;
      case "wobble": S.r = 14 * Math.sin(p * Math.PI * 5) * (1 - p); S.s = 0.85 + 0.15 * e; S.a = Math.min(1, p * 4); break;
      case "type": S.chars = p; break;
      case "lines": S.lines = p; break;
      case "blur": S.blur = 24 * (1 - e); S.a = e; S.s = 1.06 - 0.06 * e; break;
      case "float": S.y = 44 * (1 - eInOut(p)); S.a = eInOut(p); break;
      case "zoom": S.s = 1.4 - 0.4 * e; S.a = e; break;
      case "stamp": S.s = p < 0.65 ? 2.4 - 1.5 * Math.pow(p / 0.65, 2) : 0.9 + 0.1 * eOut((p - 0.65) / 0.35); S.r = -10 * (1 - p); S.a = Math.min(1, p * 3); break;
      case "neon": S.a = p < 0.55 ? (Math.sin(p * 70) > -0.2 ? 0.25 + p : 0.08) : 1; S.glow = 34 * (1 - p); break;
      case "drop": S.y = -220 * (1 - e); S.a = Math.min(1, p * 2.5); break;
      case "flip": S.sx = Math.max(0.02, e); S.a = Math.min(1, p * 3); break;
      case "swing": S.r = 40 * Math.cos(p * Math.PI * 3) * (1 - p); S.a = Math.min(1, p * 3); break;
      case "roll": S.x = f[0] * 420 * (1 - e) || -420 * (1 - e); S.r = -360 * (1 - e) * (f[0] >= 0 ? -1 : 1); S.a = Math.min(1, p * 2); break;
      case "elastic": { const el = p === 0 ? 0 : Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * (2 * Math.PI / 3)) + 1; S.s = Math.max(0.01, el); S.a = Math.min(1, p * 4); break; }
      case "rubber": S.sx = 1 + 0.35 * Math.sin(p * Math.PI * 4) * (1 - p); S.s = 1 - 0.2 * Math.sin(p * Math.PI * 4) * (1 - p); S.a = Math.min(1, p * 4); break;
      case "jello": S.sx = 1 + 0.25 * Math.sin(p * Math.PI * 6) * (1 - p); S.r = 6 * Math.sin(p * Math.PI * 6) * (1 - p); S.a = Math.min(1, p * 4); break;
      case "flash": S.a = p < 0.8 ? (Math.floor(p * 10) % 2 ? 1 : 0.15) : 1; break;
      case "tada": S.s = p < 0.2 ? 0.8 + p : 1 + 0.1 * Math.sin(p * Math.PI) ; S.r = p < 0.9 ? 6 * Math.sin(p * Math.PI * 8) : 0; S.a = Math.min(1, p * 4); break;
      case "heartbeat": S.s = 1 + 0.25 * Math.max(0, Math.sin(p * Math.PI * 4)) * (1 - p); S.a = Math.min(1, p * 4); break;
      case "lightspeed": S.x = 520 * (1 - e) * (f[0] || 1); S.sx = 1 + 0.6 * (1 - e); S.r = 0; S.blur = 10 * (1 - e); S.a = e; break;
      case "zoomrot": S.s = Math.max(0.01, e); S.r = 120 * (1 - e); S.a = e; break;
      case "fall": S.y = -560 * (1 - bounceOut(p)); S.r = 8 * (1 - p); S.a = Math.min(1, p * 5); break;
      case "unfold": S.sx = Math.max(0.01, backOut(p)); S.s = 0.6 + 0.4 * e; S.a = Math.min(1, p * 3); break;
      case "drift": S.x = -260 * (1 - e); S.y = 160 * (1 - e); S.r = -6 * (1 - e); S.a = e; break;
      case "focus": S.blur = 40 * (1 - e); S.s = 0.8 + 0.2 * e; S.a = Math.min(1, p * 1.5); break;
      case "glitch": S.x = p < 0.85 ? (Math.sin(p * 97) * 30 * (1 - p)) : 0; S.a = p < 0.85 ? (Math.sin(p * 53) > -0.3 ? 0.4 + p * 0.6 : 0.1) : 1; S.sx = p < 0.85 ? 1 + 0.08 * Math.sin(p * 71) : 1; break;
      case "spiral": S.r = -540 * (1 - e); S.s = Math.max(0.01, e); S.x = 120 * Math.cos(p * 6) * (1 - e); S.y = 120 * Math.sin(p * 6) * (1 - e); S.a = e; break;
      case "peek": S.clip = { from: "top", f: eInOut(p) }; S.y = 30 * (1 - e); break;
      case "boom": S.s = 3 - 2 * e; S.blur = 18 * (1 - e); S.a = e; break;
      case "fly": S.x = (f[0] || -1) * 900 * (1 - e); S.y = (f[1] || 0) * 600 * (1 - e) - 120 * Math.sin(p * Math.PI) ; S.s = 0.4 + 0.6 * e; S.a = Math.min(1, p * 2); break;
      case "sink": S.s = 1.25 - 0.25 * e; S.y = -36 * (1 - e); S.a = e; break;
      case "shake": S.x = 26 * Math.sin(p * Math.PI * 10) * (1 - p); S.a = Math.min(1, p * 4); break;
      case "ghost": S.a = e * 0.9 + (p >= 1 ? 0.1 : 0); S.blur = 14 * (1 - e); S.y = -40 * (1 - e); S.s = 1.08 - 0.08 * e; break;
      case "rollup": S.y = 160 * (1 - e); S.r = 18 * (1 - e); S.a = e; break;
      case "pinwheel": S.r = 360 * (1 - e); S.s = Math.max(0.01, e); S.a = e; break;
      case "wipe": S.clip = { from: dir === "left" ? "right" : dir === "right" ? "left" : dir || "right", f: e }; break;
      case "expand": S.sx = Math.max(0.01, e); S.s = 1; S.a = Math.min(1, p * 2); S.clip = null; break;
      case "squeeze": S.sx = 1.6 - 0.6 * backOut(p); S.s = 0.7 + 0.3 * e; S.a = Math.min(1, p * 3); break;
      case "backin": S.s = 0.3 + 0.7 * backOut(p); S.y = 60 * (1 - e); S.blur = 6 * (1 - e); S.a = Math.min(1, p * 2); break;
      case "jackbox": S.s = Math.max(0.01, p < 0.5 ? p * 2 * 1.1 : 1.1 - 0.1 * Math.sin((p - 0.5) * Math.PI)); S.r = p < 0.7 ? 30 * Math.sin(p * Math.PI * 4) * (1 - p) : 0; S.a = Math.min(1, p * 3); break;
      case "slidebounce": S.x = f[0] * 380 * (1 - backOut(p)); S.y = f[1] * 260 * (1 - backOut(p)); S.a = Math.min(1, p * 2.5); break;
      case "risebig": S.y = 420 * (1 - e); S.a = Math.min(1, p * 1.5); break;
      case "popspin": S.s = Math.max(0.01, backOut(p)); S.r = -90 * (1 - e); S.a = Math.min(1, p * 3); break;
      case "dropbounce": S.y = -320 * (1 - bounceOut(p)); S.s = 1 + 0.08 * Math.sin(p * Math.PI * 3) * (1 - p); S.a = Math.min(1, p * 4); break;
      case "swirl": S.r = 180 * (1 - e); S.s = 0.6 + 0.4 * e; S.blur = 8 * (1 - e); S.a = e; break;
      case "gentle": S.y = 20 * (1 - eInOut(p)); S.a = eInOut(p); S.blur = 4 * (1 - p); break;
      case "hinge": S.r = -70 * (1 - backOut(p)); S.x = -40 * (1 - e); S.y = -60 * (1 - e); S.a = Math.min(1, p * 2); break;
    }
    return S;
  }
  function outState(S, style, q) {
    q = clamp(q, 0, 1); const e = eInOut(q);
    switch (style) {
      case "fade": S.a *= 1 - e; break;
      case "slide": S.y += 140 * e; S.a *= 1 - e; break;
      case "shrink": S.s *= Math.max(0.01, 1 - e); S.a *= 1 - e * 0.6; break;
      case "rise": S.y -= 160 * e; S.a *= 1 - e; break;
      case "zoomout": S.s *= 1 + 0.8 * e; S.a *= 1 - e; break;
      case "spinout": S.r += 300 * e; S.s *= Math.max(0.01, 1 - e); S.a *= 1 - e * 0.5; break;
      case "blurout": S.blur += 24 * e; S.a *= 1 - e; break;
      case "left": S.x -= 700 * e; S.a *= 1 - e * 0.6; break;
      case "right": S.x += 700 * e; S.a *= 1 - e * 0.6; break;
      case "flipout": S.sx *= Math.max(0.01, 1 - e); break;
      case "dropout": S.y += 520 * e * e; S.r += 25 * e; S.a *= 1 - e * 0.4; break;
      case "popout": S.s *= q < 0.4 ? 1 + q * 0.5 : Math.max(0.01, 1.2 - (q - 0.4) * 2); S.a *= q < 0.4 ? 1 : 1 - (q - 0.4) / 0.6; break;
      case "hingeout": S.r += 80 * e; S.y += 300 * e * e; S.a *= 1 - Math.max(0, (q - 0.6) / 0.4); break;
      case "flashout": S.a *= q < 0.8 ? (Math.floor(q * 10) % 2 ? 0.15 : 1) : 0; break;
    }
    return S;
  }
  function loopState(S, loop, t) {
    const T = Math.PI * 2;
    if (loop === "pulse") S.s *= 1 + 0.07 * Math.sin((T * t) / 1.4); else if (loop === "wobble") S.r += 7 * Math.sin((T * t) / 1.2);
    else if (loop === "spin") S.r += (t * 40) % 360; else if (loop === "float") S.y += 10 * Math.sin((T * t) / 3);
    else if (loop === "blink") S.a *= 0.45 + 0.55 * (0.5 + 0.5 * Math.cos((T * t) / 1.4));
    else if (loop === "bounce") S.y -= 22 * Math.abs(Math.sin((T * t) / 2.4));
    else if (loop === "swing") S.r += 12 * Math.sin((T * t) / 2);
    else if (loop === "shake") S.x += (Math.floor(t * 4) % 3 === 0 ? 6 * Math.sin(T * t * 6) : 0);
    else if (loop === "heartbeat") { const k = (t % 1.3) / 1.3; S.s *= 1 + 0.12 * Math.max(0, Math.sin(k * Math.PI * 4)) * (k < 0.5 ? 1 : 0); }
    else if (loop === "glow") S.glow = Math.max(S.glow || 0, 14 + 14 * Math.sin((T * t) / 1.8));
    else if (loop === "jelly") S.sx *= 1 + 0.06 * Math.sin((T * t) / 0.9);
    else if (loop === "drift") S.x += 14 * Math.sin((T * t) / 3.5);
    else if (loop === "breathe") { S.s *= 1 + 0.035 * Math.sin((T * t) / 4); S.a *= 0.9 + 0.1 * Math.sin((T * t) / 4); }
    else if (loop === "orbit") { S.x += 10 * Math.cos((T * t) / 3); S.y += 10 * Math.sin((T * t) / 3); }
    else if (loop === "tada") { const k = t % 3; if (k < 0.8) { S.s *= 1 + 0.08 * Math.sin(k / 0.8 * Math.PI); S.r += 5 * Math.sin(k * 30); } }
    else if (loop === "spinfast") S.r += (t * 180) % 360;
    else if (loop === "rock") S.r += 3 * Math.sin((T * t) / 2.6);
    return S;
  }
  function animOrder(s) {
    const animated = s.els.filter((e) => e.anim && e.anim.in), ids = (s.order || []).filter((id) => animated.some((e) => e.id === id));
    animated.forEach((e) => { if (!ids.includes(e.id)) ids.push(e.id); });
    return ids;
  }
  /* passos: 0 = ao entrar no slide; cada animação "no clique" abre um passo, e as "ao entrar" seguintes vão junto com ela */
  function schedule(s, reduced) {
    const ids = animOrder(s), items = {}, durs = [0]; let step = 0;
    ids.forEach((id) => {
      const e = s.els.find((x) => x.id === id), a = e.anim;
      if (a.start === "click") { step++; durs.push(0); }
      const dur = reduced ? Math.min(0.3, a.dur) : a.dur, delay = reduced ? 0 : a.delay;
      items[id] = { step, dur, delay, style: reduced ? "fade" : a.in, dir: a.dir };
      durs[step] = Math.max(durs[step], delay + dur);
    });
    return { ids, items, durs, count: durs.length };
  }
  function stateAt(e, sch, starts, t, o) {
    o = o || {};
    const it = sch.items[e.id]; let S;
    if (it) { const t0 = starts[it.step]; if (t0 == null) return HIDDEN; const p = (t - t0 - it.delay) / it.dur; if (p <= 0) return HIDDEN; S = p >= 1 ? ST0() : inState(it.style, p, it.dir); }
    else S = ST0();
    if (e.anim && e.anim.loop && !o.reduced) loopState(S, e.anim.loop, t);
    if (o.exitAt != null && e.anim && e.anim.out) outState(S, e.anim.out, (t - o.exitAt) / EXIT_DUR);
    return S;
  }
  const hasAnim = (s) => s.els.some((e) => e.anim);
  /* aplica um estado de animação a um nó do DOM */
  function prepText(node, e, style) {
    const t = node.querySelector(".sl-txt"); if (!t || t.__anim) return; t.__anim = style;
    if (style === "type") { const a = h("span"), b = h("span", { style: { visibility: "hidden" } }); t.replaceChildren(a, b); t.__parts = [a, b, Array.from(e.text), -1]; }
    else if (style === "lines") { t.__lines = String(e.text).split("\n").map((ln) => h("div", { class: "sl-ln" }, ln || "​")); t.replaceChildren(...t.__lines); }
  }
  function applyDom(node, e, S) {
    const st = node.style;
    if (S.a <= 0.001) { st.opacity = "0"; return; }
    st.opacity = e.opacity * S.a < 1 ? String(e.opacity * S.a) : "";
    const tr = []; if (S.x || S.y) tr.push("translate(" + S.x.toFixed(1) + "px," + S.y.toFixed(1) + "px)");
    const r = e.rot + S.r; if (r) tr.push("rotate(" + r.toFixed(2) + "deg)");
    if (S.s !== 1 || S.sx !== 1) tr.push("scale(" + Math.max(0.001, S.s * S.sx).toFixed(4) + "," + Math.max(0.001, S.s).toFixed(4) + ")");
    st.transform = tr.join(" ") + flipCss(e);
    const fl = []; if (S.blur > 0.2) fl.push("blur(" + S.blur.toFixed(1) + "px)"); if (e.shadow) fl.push("drop-shadow(0 10px 14px rgba(0,0,0,.28))"); if (S.glow > 0.5) fl.push("drop-shadow(0 0 " + S.glow.toFixed(1) + "px " + (e.color || e.fill || "#FFFFFF") + ")");
    st.filter = fl.join(" ");
    if (S.clip) { const q = ((1 - clamp(S.clip.f, 0, 1)) * 100).toFixed(2) + "%"; st.clipPath = { right: "inset(0 0 0 " + q + ")", top: "inset(0 0 " + q + " 0)", bottom: "inset(" + q + " 0 0 0)" }[S.clip.from] || "inset(0 " + q + " 0 0)"; } else st.clipPath = "";
    const t = e.type === "text" && node.querySelector(".sl-txt");
    if (t && t.__parts) { const P = t.__parts, n = Math.floor(clamp(S.chars, 0, 1) * P[2].length); if (n !== P[3]) { P[3] = n; P[0].textContent = P[2].slice(0, n).join(""); P[1].textContent = P[2].slice(n).join(""); } }
    if (t && t.__lines) { const L = t.__lines; L.forEach((d, i) => { const lp = S.lines >= 1 ? 1 : clamp(S.lines * L.length - i, 0, 1); d.style.opacity = lp < 1 ? String(lp) : ""; d.style.transform = lp < 1 ? "translateY(" + (24 * (1 - lp)).toFixed(1) + "px)" : ""; }); }
  }
  /* toca as animações de um slide renderizado no DOM */
  function SlidePlayer(box, s, opts) {
    opts = opts || {};
    const sch = schedule(s, opts.reduced), nodes = {}, clock = () => performance.now() / 1000, t0 = clock();
    s.els.forEach((e) => { const n = box.querySelector('[data-id="' + (window.CSS && CSS.escape ? CSS.escape(e.id) : e.id) + '"]'); if (!n) return; nodes[e.id] = n; const it = sch.items[e.id]; if (it && e.type === "text" && TEXT_ONLY.includes(it.style)) prepText(n, e, it.style); });
    let starts = opts.done ? sch.durs.map(() => -1e6) : [], exitAt = null, raf = 0, alive = true;
    const now = () => clock() - t0;
    function frame() {
      if (!alive) return;
      const t = now(); s.els.forEach((e) => { const n = nodes[e.id]; if (n) applyDom(n, e, stateAt(e, sch, starts, t, { reduced: opts.reduced, exitAt })); });
      raf = requestAnimationFrame(frame);
    }
    frame();
    return {
      count: sch.count, get step() { return starts.length - 1; },
      start() { if (!starts.length) starts = [now()]; },
      next() { if (starts.length && starts.length < sch.count) { starts.push(now()); return true; } return false; },
      prev() { if (starts.length > 1) { starts.pop(); return true; } return false; },
      endsAt() { const k = starts.length - 1; return k < 0 ? Infinity : starts[k] + sch.durs[k]; },
      now,
      exit(cb) { if (opts.reduced || !s.els.some((e) => e.anim && e.anim.out)) { cb(); return; } exitAt = now(); setTimeout(cb, EXIT_DUR * 1000); },
      finish() { starts = sch.durs.map(() => -1e6); },
      destroy() { alive = false; cancelAnimationFrame(raf); }
    };
  }
  /* transições entre slides: estado do slide que sai (O) e do que entra (N) */
  function transFrame(name, p, dir) {
    const mk = () => ({ x: 0, y: 0, s: 1, ry: 0, r: 0, a: 1, clip: 0, shape: null, blur: 0, hide: false });
    const O = mk(), N = mk(), e = eInOut(clamp(p, 0, 1)), q = clamp(p, 0, 1);
    switch (name) {
      case "fade": N.a = e; break;
      case "dissolve": O.a = 1 - e; N.a = e; break;
      case "slide": N.x = dir * 0.3 * (1 - e); N.a = e; break;
      case "push": O.x = -dir * e; N.x = dir * (1 - e); break;
      case "cover": N.x = dir * (1 - e); break;
      case "reveal": O.x = -dir * e; break;
      case "zoom": N.s = 0.6 + 0.4 * e; N.a = e; break;
      case "flip": if (p < 0.5) { O.ry = dir * 180 * p; N.hide = true; } else { O.hide = true; N.ry = -dir * 180 * (1 - p); } break;
      case "curtain": N.clip = 1 - e; break;
      case "wipe": N.shape = { t: dir > 0 ? "fromleft" : "fromright", f: e }; break;
      case "wipeup": N.shape = { t: "frombottom", f: e }; break;
      case "split": N.shape = { t: "splitv", f: e }; break;
      case "splitv": N.shape = { t: "splith", f: e }; break;
      case "circle": N.shape = { t: "circle", f: e }; break;
      case "diamond": N.shape = { t: "diamond", f: e }; break;
      case "pushup": O.y = -e; N.y = 1 - e; break;
      case "pushdown": O.y = e; N.y = -(1 - e); break;
      case "coverup": N.y = 1 - e; break;
      case "uncover": O.y = e; break;
      case "zoomout": O.s = 1 + 0.5 * e; O.a = 1 - e; N.s = 0.85 + 0.15 * e; N.a = e; break;
      case "zoomblur": O.s = 1 + 0.3 * e; O.blur = 16 * e; O.a = 1 - e; N.s = 1.3 - 0.3 * e; N.blur = 16 * (1 - e); N.a = e; break;
      case "rotate": N.r = dir * 90 * (1 - e); N.s = 0.5 + 0.5 * e; N.a = e; O.a = 1 - e * 0.5; break;
      case "vortex": O.r = 220 * e; O.s = Math.max(0.01, 1 - e); O.a = 1 - e; N.a = e; N.s = 0.9 + 0.1 * e; break;
      case "blur": O.blur = 24 * e; O.a = 1 - e; N.blur = 24 * (1 - e); N.a = e; break;
      case "fall": O.y = e * e * 1.1; O.r = dir * 14 * e; O.a = 1 - e * 0.3; break;
      case "drop": N.y = -(1 - bounceOut(q)); break;
      case "cube": O.x = -dir * e * 0.5; O.ry = dir * 90 * e; O.s = 1 - 0.15 * Math.sin(q * Math.PI); N.x = dir * (1 - e) * 0.5; N.ry = -dir * 90 * (1 - e); N.s = 1 - 0.15 * Math.sin(q * Math.PI); if (q < 0.5) N.hide = q < 0.05; else O.hide = q > 0.95; break;
      case "page": O.ry = -dir * 100 * e; O.x = -dir * 0.25 * e; O.a = 1 - e * 0.6; break;
      case "glitch": if (q < 0.7) { O.x = Math.sin(q * 90) * 0.03; O.a = Math.sin(q * 60) > 0 ? 1 : 0.3; N.hide = Math.sin(q * 45) < 0.4; N.x = -Math.sin(q * 80) * 0.03; } else { O.hide = true; N.a = (q - 0.7) / 0.3 + 0.2; } break;
      case "dip": if (q < 0.5) { O.a = 1 - q * 2; N.hide = true; } else { O.hide = true; N.a = (q - 0.5) * 2; } break;
      case "swing": N.r = dir * 25 * Math.cos(q * Math.PI * 1.5) * (1 - q); N.y = -0.08 * (1 - e); N.a = Math.min(1, q * 3); break;
      case "shrink": O.s = Math.max(0.01, 1 - e); O.r = -dir * 10 * e; break;
      case "morph": O.a = 1 - e; O.s = 1 + 0.06 * e; O.blur = 6 * Math.sin(q * Math.PI); N.a = e; N.s = 0.96 + 0.04 * e; N.blur = 6 * Math.sin(q * Math.PI); break;
      case "gallery": O.x = -dir * e * 1.05; O.s = 1 - 0.2 * Math.sin(q * Math.PI); N.x = dir * (1 - e) * 1.05; N.s = 1 - 0.2 * Math.sin(q * Math.PI); break;
    }
    return { O, N };
  }
  /* forma do recorte (limpar, dividir, círculo, losango) em CSS e no canvas */
  function shapeCss(sh) {
    const f = clamp(sh.f, 0, 1), P = (v) => v.toFixed(2) + "%";
    switch (sh.t) {
      case "fromleft": return "inset(0 " + P((1 - f) * 100) + " 0 0)";
      case "fromright": return "inset(0 0 0 " + P((1 - f) * 100) + ")";
      case "frombottom": return "inset(" + P((1 - f) * 100) + " 0 0 0)";
      case "splitv": return "inset(0 " + P((1 - f) * 50) + " 0 " + P((1 - f) * 50) + ")";
      case "splith": return "inset(" + P((1 - f) * 50) + " 0 " + P((1 - f) * 50) + " 0)";
      case "circle": return "circle(" + P(f * 75) + " at 50% 50%)";
      case "diamond": { const k = f * 100; return "polygon(50% " + P(50 - k) + ", " + P(50 + k) + " 50%, 50% " + P(50 + k) + ", " + P(50 - k) + " 50%)"; }
    }
    return "";
  }
  function shapeClip(ctx, sh) {
    const f = clamp(sh.f, 0, 1); ctx.beginPath();
    switch (sh.t) {
      case "fromleft": ctx.rect(0, 0, W * f, H); break;
      case "fromright": ctx.rect(W * (1 - f), 0, W * f, H); break;
      case "frombottom": ctx.rect(0, H * (1 - f), W, H * f); break;
      case "splitv": ctx.rect(W * (1 - f) / 2, 0, W * f, H); break;
      case "splith": ctx.rect(0, H * (1 - f) / 2, W, H * f); break;
      case "circle": ctx.arc(W / 2, H / 2, f * 0.75 * Math.hypot(W, H) / Math.SQRT2, 0, Math.PI * 2); break;
      case "diamond": { const kx = W * f, ky = H * f; ctx.moveTo(W / 2, H / 2 - ky); ctx.lineTo(W / 2 + kx, H / 2); ctx.lineTo(W / 2, H / 2 + ky); ctx.lineTo(W / 2 - kx, H / 2); ctx.closePath(); break; }
    }
    ctx.clip();
  }
  function applySlot(el, T, wpx) {
    const st = el.style; st.visibility = T.hide ? "hidden" : ""; st.opacity = T.a < 1 ? String(Math.max(0, T.a)) : "";
    const hpx = wpx * 9 / 16;
    st.transform = (T.x ? "translateX(" + (T.x * wpx).toFixed(1) + "px) " : "") + (T.y ? "translateY(" + (T.y * hpx).toFixed(1) + "px) " : "") + (T.ry ? "perspective(1400px) rotateY(" + T.ry.toFixed(1) + "deg) " : "") + (T.r ? "rotate(" + T.r.toFixed(2) + "deg) " : "") + (T.s !== 1 ? "scale(" + T.s.toFixed(4) + ")" : "");
    st.clipPath = T.shape ? shapeCss(T.shape) : T.clip ? "inset(0 " + (T.clip * 50).toFixed(2) + "% 0 " + (T.clip * 50).toFixed(2) + "%)" : "";
    st.filter = T.blur > 0.3 ? "blur(" + (T.blur * wpx / W).toFixed(1) + "px)" : "";
  }
  const OLD_ON_TOP = ["reveal", "uncover", "fall", "page", "shrink", "vortex", "zoomout", "zoomblur"];
  function runTransition(oldEl, newEl, name, dur, dir, done) {
    const t0 = performance.now(), wpx = () => newEl.parentElement ? newEl.parentElement.clientWidth : 1000;
    if (OLD_ON_TOP.includes(name) && oldEl.parentElement) oldEl.parentElement.appendChild(oldEl);
    const step = () => {
      const p = clamp((performance.now() - t0) / (dur * 1000), 0, 1), f = transFrame(name, p, dir);
      applySlot(oldEl, f.O, wpx()); applySlot(newEl, f.N, wpx());
      if (p < 1) requestAnimationFrame(step); else { applySlot(newEl, transFrame("none", 1, dir).N, 1); done(); }
    };
    step();
  }
  function drawSlot(ctx, img, T) {
    if (T.hide || T.a <= 0) return;
    ctx.save(); ctx.globalAlpha = clamp(T.a, 0, 1);
    if (T.shape) shapeClip(ctx, T.shape);
    ctx.translate(W / 2 + T.x * W, H / 2 + (T.y || 0) * H); if (T.r) ctx.rotate(T.r * Math.PI / 180);
    ctx.scale(T.s * (T.ry ? Math.max(0.01, Math.abs(Math.cos(T.ry * Math.PI / 180))) : 1), T.s); ctx.translate(-W / 2, -H / 2);
    if (T.clip) { ctx.beginPath(); ctx.rect((W * T.clip) / 2, 0, W * (1 - T.clip), H); ctx.clip(); }
    if (T.blur > 0.3 && "filter" in ctx) ctx.filter = "blur(" + T.blur.toFixed(1) + "px)";
    ctx.drawImage(img, 0, 0, W, H); ctx.restore();
  }
  /* presets para o slide inteiro, animação mágica e aplicação */
  const PAGE_PRESETS = [
    ["suave", "Suave", 0.18, () => ({ in: "fade", dur: 0.9 })],
    ["dinamico", "Dinâmico", 0.12, (e, i) => ({ in: "slide", dir: i % 2 ? "right" : "left", dur: 0.6 })],
    ["cinema", "Cinematográfico", 0.35, (e) => ({ in: e.role === "title" ? "zoom" : "blur", dur: 1.3 })],
    ["divertido", "Divertido", 0.15, (e) => ({ in: e.type === "text" ? "bounce" : "pop", dur: 0.9, loop: e.type === "sticker" ? "wobble" : "" })],
    ["elegante", "Elegante", 0.28, () => ({ in: "rise", dur: 1.1 })],
    ["digitacao", "Digitação", -1, (e) => (e.type === "text" ? (e.text.split("\n").length > 1 ? { in: "lines", dur: clamp(0.45 * e.text.split("\n").length, 0.8, 3) } : { in: "type", dur: clamp(Array.from(e.text).length * 0.04, 0.5, 3) }) : { in: "fade", dur: 0.5 })],
    ["cascata", "Deslizar em cascata", 0.1, () => ({ in: "slide", dir: "right", dur: 0.55 })],
    ["popcascata", "Pop em cascata", 0.12, () => ({ in: "pop", dur: 0.5 })],
    ["neon", "Neon", 0.25, (e) => (e.role === "title" ? { in: "neon", dur: 1.4 } : { in: "fade", dur: 0.7 })],
    ["carimbo", "Carimbo", 0.2, (e) => (e.type !== "text" || e.role === "title" ? { in: "stamp", dur: 0.6 } : { in: "fade", dur: 0.6 })],
    ["elastico", "Elástico", 0.14, () => ({ in: "elastic", dur: 1 })],
    ["espiral", "Espiral", 0.18, (e) => (e.type === "text" ? { in: "rise", dur: 0.8 } : { in: "spiral", dur: 1.1 })],
    ["foco", "Foco", 0.22, () => ({ in: "focus", dur: 1.1 })],
    ["voo", "Voar de longe", 0.14, (e, i) => ({ in: "fly", dir: i % 2 ? "right" : "left", dur: 0.9 })],
    ["limpar", "Limpar em sequência", 0.16, () => ({ in: "wipe", dir: "left", dur: 0.7 })],
    ["festa", "Festa", 0.12, (e) => (e.type === "text" ? { in: "tada", dur: 0.9 } : { in: "jackbox", dur: 0.9, loop: "tada" })],
    ["digital", "Digital", 0.15, (e) => (e.role === "title" ? { in: "glitch", dur: 1 } : { in: "lightspeed", dir: "right", dur: 0.7 })],
    ["fantasma", "Fantasma", 0.25, () => ({ in: "ghost", dur: 1.2 })],
    ["queda", "Cair do céu", 0.16, () => ({ in: "fall", dur: 1.1 })],
    ["revista", "Revista", 0.2, (e) => (e.role === "title" ? { in: "unfold", dur: 0.9 } : { in: "peek", dur: 0.8 })],
    ["explosao", "Explosão", 0.12, (e) => (e.role === "title" ? { in: "boom", dur: 0.9 } : { in: "pop", dur: 0.6 })],
    ["calmo", "Calmo e flutuante", 0.3, (e) => ({ in: "float", dur: 1.4, loop: e.type === "text" ? "" : "breathe" })]
  ];
  const animTargets = (s) => { const els = s.els.filter((e) => e.role !== "deco"), t = els.filter((e) => e.role === "title"); return t.concat(els.filter((e) => e.role !== "title")); };
  function applyAnims(s, fn, gap) {
    let acc = 0; const order = [];
    s.els.forEach((e) => { delete e.anim; });
    animTargets(s).forEach((e, i) => {
      const a = fn(e, i); if (!a) return;
      e.anim = cleanAnim(Object.assign({ delay: Math.round(acc * 100) / 100, start: "enter" }, a), e.type);
      if (e.anim) { order.push(e.id); acc += gap < 0 ? e.anim.dur : gap == null ? Math.min(0.5, e.anim.dur * 0.6) : gap; }
    });
    s.order = order;
  }
  function applyPreset(s, id) { const P = PAGE_PRESETS.find((p) => p[0] === id); if (P) applyAnims(s, P[3], P[2]); }
  function magicFor(e, cov) {
    if (e.type === "text") {
      if (e.role === "title") return { in: cov ? "zoom" : "rise", dur: 0.8 };
      if (e.role === "subtitle") return { in: "fade", dur: 0.8 };
      const n = e.text.split("\n").filter((x) => x.trim()).length;
      if (n >= 2) return { in: "lines", dur: clamp(0.45 * n, 0.8, 3) };
      return { in: e.text.length < 30 ? "fade" : "rise", dur: 0.7 };
    }
    if (e.type === "image") return { in: "zoom", dur: 1.2 };
    if (e.type === "sticker" || e.type === "figure") return { in: "pop", dur: 0.6 };
    if (e.type === "chart" || e.type === "table") return { in: "reveal", dir: "left", dur: 1 };
    return { in: "fade", dur: 0.5 };
  }
  function magic(deck) {
    deck.slides.forEach((s, i) => { const cov = COVERISH.includes(s.layout); applyAnims(s, (e) => magicFor(e, cov)); if (i) { s.transition = cov ? "zoom" : "push"; s.tdur = 0.7; } });
  }
  /* vídeo WebM: canvas + MediaRecorder com o mesmo renderizador e as animações */
  async function toWebM(deck, idxs, onProgress, signal, fmt) {
    if (typeof MediaRecorder === "undefined") throw new Error("Seu navegador não permite gravar vídeo (MediaRecorder). Use uma versão recente do Chrome, Edge ou Firefox.");
    const slides = idxs.map((i) => deck.slides[i]), imgs = {};
    for (const s of slides) await prepare(s, imgs);
    const plan = []; let T = 0;
    slides.forEach((s, j) => {
      const sch = schedule(s), starts = [0]; for (let k = 1; k < sch.count; k++) starts.push(starts[k - 1] + sch.durs[k - 1] + 0.7);
      const end = starts[sch.count - 1] + sch.durs[sch.count - 1], hold = Math.max(3, end + 2), exit = s.els.some((e) => e.anim && e.anim.out) ? EXIT_DUR : 0;
      const trans = j && s.transition !== "none" ? s.tdur || 0.7 : 0;
      plan.push({ s, sch, starts, t0: T + trans, trans, hold, exit, name: s.transition }); T += trans + hold + exit;
    });
    const total = T, mk2 = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
    const cv = mk2(), A = mk2(), B = mk2(), ctx = cv.getContext("2d"), actx = A.getContext("2d"), bctx = B.getContext("2d");
    if (!cv.captureStream) throw new Error("Seu navegador não permite capturar o quadro para gravação. Tente o Chrome ou o Edge.");
    const body = (c, P, tl) => paint(c, P.s, 1, imgs, (e) => stateAt(e, P.sch, P.starts, tl, { exitAt: P.exit ? P.hold : null }));
    const frameAt = (t) => {
      let j = plan.findIndex((P) => t < P.t0 + P.hold + P.exit); if (j < 0) j = plan.length - 1;
      const P = plan[j];
      if (t < P.t0 && j > 0) {
        const Q = plan[j - 1]; body(actx, Q, Q.hold + Q.exit + 1); body(bctx, P, 0);
        const f = transFrame(P.name, 1 - (P.t0 - t) / P.trans, 1); ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
        if (OLD_ON_TOP.includes(P.name)) { drawSlot(ctx, B, f.N); drawSlot(ctx, A, f.O); } else { drawSlot(ctx, A, f.O); drawSlot(ctx, B, f.N); }
      } else body(ctx, P, Math.max(0, t - P.t0));
    };
    return new Promise((resolve, reject) => {
      let finished = false, timer = 0;
      const stream = cv.captureStream(30), stop = () => { try { stream.getTracks().forEach((tr) => tr.stop()); } catch (e) {} };
      const fail = (msg) => { if (finished) return; finished = true; clearTimeout(timer); stop(); reject(Object.assign(new Error(msg), msg === "Exportação cancelada." ? { name: "AbortError" } : {})); };
      let mime = ""; for (const ty of (fmt === "mp4" ? ["video/mp4;codecs=avc1", "video/mp4"] : ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"])) { try { if (!MediaRecorder.isTypeSupported || MediaRecorder.isTypeSupported(ty)) { mime = ty; break; } } catch (e) {} }
      const rec = new MediaRecorder(stream, Object.assign({ videoBitsPerSecond: 6000000 }, mime ? { mimeType: mime } : {})), chunks = [];
      rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) chunks.push(ev.data); };
      rec.onerror = () => fail("Não foi possível gravar o vídeo. Tente novamente.");
      rec.onstop = () => { if (finished) return; finished = true; stop(); const blob = new Blob(chunks, { type: fmt === "mp4" ? "video/mp4" : "video/webm" }); if (!blob.size) reject(new Error("O vídeo ficou vazio. Mantenha esta aba visível durante a exportação.")); else resolve(blob); };
      if (signal) signal.addEventListener("abort", () => { try { if (rec.state !== "inactive") rec.stop(); } catch (e) {} fail("Exportação cancelada."); });
      frameAt(0); rec.start(250);
      const t0 = performance.now();
      const step = () => {
        if (finished) return;
        try {
          const el = (performance.now() - t0) / 1000; frameAt(Math.min(el, total)); onProgress && onProgress(Math.min(1, el / total));
          if (el >= total + 0.3) { if (rec.state !== "inactive") rec.stop(); return; }
          timer = setTimeout(step, 1000 / 30);
        } catch (e) { fail("Falha ao renderizar o vídeo."); }
      };
      step();
    });
  }

  /* ---------------- exportação ---------------- */
  const hx = (c) => String(c || "#000000").replace("#", "").toUpperCase();
  const PFONT = { Figtree: "Calibri", "Bricolage Grotesque": "Arial" };
  async function toPPTX(deck) {
    if (!window.PptxGenJS) await AV.loadScript(AV.LIBS.pptx);
    const G = window.PptxGenJS, Pptx = typeof G === "function" ? G : G && G.default;
    if (!Pptx) throw new Error("Não foi possível carregar o gerador de PowerPoint.");
    const p = new Pptx(); p.layout = "LAYOUT_16x9"; p.title = deck.title; p.author = (AV.profile && AV.profile().name) || "AulaViva Studio"; p.company = "AulaViva Studio";
    const I = 10 / W, PT = 0.5625, S = p.ShapeType || {};
    const SH = { rect: S.rect || "rect", round: S.roundRect || "roundRect", circle: S.ellipse || "ellipse", triangle: S.triangle || "triangle", star: S.star5 || "star5", arrow: S.rightArrow || "rightArrow", bubble: S.wedgeRoundRectCallout || "wedgeRoundRectCallout", diamond: S.diamond || "diamond", hexagon: S.hexagon || "hexagon", heart: S.heart || "heart", parallelogram: S.parallelogram || "parallelogram" };
    for (const s of deck.slides) {
      const sl = p.addSlide();
      if (s.bg.type === "solid") sl.background = { color: hx(s.bg.color) };
      else sl.background = { data: (await bgCanvas(s.bg)).toDataURL("image/jpeg", 0.88).replace(/^data:/, "") };
      for (const e of s.els) {
        const box = { x: e.x * I, y: e.y * I, w: e.w * I, h: e.h * I }, tr = Math.round((1 - e.opacity) * 100);
        if (e.rot) box.rotate = e.rot;
        const shadow = e.shadow ? { type: "outer", blur: 8, offset: 5, angle: 90, color: "000000", opacity: 0.3 } : undefined;
        const link = e.link ? { url: e.link } : undefined;
        if (e.type === "text") {
          sl.addText(e.text, Object.assign({}, box, { fontFace: PFONT[e.font] || e.font, fontSize: Math.max(6, +(e.size * PT).toFixed(1)), color: hx(e.color), bold: e.bold, italic: e.italic, underline: e.underline ? { style: "sng" } : undefined, align: e.align, valign: "top", margin: Math.round(e.pad * PT), lineSpacingMultiple: e.lh, charSpacing: e.ls ? +(e.ls * PT).toFixed(1) : undefined, fill: e.fill ? { color: hx(e.fill), transparency: tr } : undefined, transparency: tr || undefined, shape: e.fill && e.radius ? SH.round : undefined, rectRadius: e.fill && e.radius ? e.radius * I : undefined, shadow, hyperlink: link }));
        } else if (e.type === "shape") {
          if (e.shape === "line") sl.addShape(S.line || "line", { x: box.x, y: (e.y + e.h / 2) * I, w: box.w, h: 0, rotate: box.rotate, line: { color: hx(e.stroke || e.fill || "#1F2A26"), width: +((e.sw || 6) * PT).toFixed(1), transparency: tr } });
          else if (!SH[e.shape] && e.shape !== "rect") { const c = await elCanvas(e, clamp(1400 / Math.max(e.w, e.h), 1, 2.5)); sl.addImage(Object.assign({}, box, { data: c.toDataURL("image/png").replace(/^data:/, ""), transparency: tr || undefined, altText: (SHAPES.find((x) => x[0] === e.shape) || ["", "Forma"])[1] })); }
          else sl.addShape(SH[e.shape] || SH.rect, Object.assign({}, box, { fill: e.fill ? { color: hx(e.fill), transparency: tr } : { color: "FFFFFF", transparency: 100 }, line: e.stroke && e.sw ? { color: hx(e.stroke), width: +(e.sw * PT).toFixed(1), transparency: tr } : { color: "FFFFFF", transparency: 100, width: 0 }, rectRadius: e.shape === "round" ? (e.radius || Math.min(e.w, e.h) * 0.2) * I : e.shape === "rect" && e.radius ? e.radius * I : undefined, shadow, hyperlink: link }));
          if (e.shape === "rect" && e.radius) { /* retângulo com cantos arredondados sai como roundRect */ }
        } else if (e.type === "sticker") {
          sl.addText(e.emoji, Object.assign({}, box, { fontFace: "Segoe UI Emoji", fontSize: Math.max(8, +(e.h * 0.7 * PT).toFixed(1)), align: "center", valign: "middle", margin: 0, transparency: tr || undefined, hyperlink: link }));
        } else if (e.type === "figure" || (e.type === "image" && e.src)) {
          const f = clamp(1600 / Math.max(e.w, e.h), 1, 2.5), c = await elCanvas(e, f);
          const jpg = e.type === "image" && !e.radius && /^data:image\/jpe?g/i.test(e.src);
          sl.addImage(Object.assign({}, box, { data: c.toDataURL(jpg ? "image/jpeg" : "image/png", 0.9).replace(/^data:/, ""), transparency: tr || undefined, altText: e.alt || (e.type === "figure" ? (figById(e.fig) || {}).name : "Imagem"), hyperlink: link }));
        } else if (e.type === "table") {
          const nc = e.rows[0].length;
          sl.addTable(e.rows.map((r, ri) => r.map((c) => ({ text: c, options: ri ? { color: hx(e.color), fill: e.fill ? { color: hx(e.fill) } : undefined } : { bold: true, color: hx(e.headInk), fill: { color: hx(e.head) } } }))), { x: box.x, y: box.y, w: box.w, colW: Array(nc).fill(box.w / nc), rowH: box.h / e.rows.length, fontSize: Math.max(6, +(e.size * PT).toFixed(1)), fontFace: PFONT[e.font] || e.font, valign: "middle", border: { type: e.stroke ? "solid" : "none", pt: 1, color: hx(e.stroke || "#FFFFFF") } });
        } else if (e.type === "chart") {
          const CT = p.ChartType || {}, fs = Math.max(6, +(e.size * PT * 0.8).toFixed(1));
          const data = [{ name: "Valores", labels: e.data.map((d) => d.label), values: e.data.map((d) => d.value) }];
          if (e.chart === "pie") sl.addChart(CT.pie || "pie", data, Object.assign({}, box, { chartColors: e.colors.map(hx), showPercent: true, showLegend: true, legendPos: "r", legendFontSize: fs, legendColor: hx(e.color), dataLabelColor: "FFFFFF", dataLabelFontSize: fs }));
          else sl.addChart(CT.bar || "bar", data, Object.assign({}, box, { barDir: "col", chartColors: e.colors.map(hx), showValue: true, showLegend: false, dataLabelFontSize: fs, dataLabelColor: hx(e.color), dataLabelPosition: "outEnd", catAxisLabelFontSize: fs, valAxisLabelFontSize: fs, catAxisLabelColor: hx(e.color), valAxisLabelColor: hx(e.color), valGridLine: { color: "D5DBE1", size: 1 } }));
        }
      }
      if (s.notes) sl.addNotes(s.notes);
    }
    let out;
    try { out = await p.write({ outputType: "blob" }); } catch (x) { out = await p.write({ outputType: "arraybuffer" }); }
    return out instanceof Blob ? out : new Blob([out], { type: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
  }
  async function toPDF(deck, onProgress) {
    if (!(window.jspdf && window.jspdf.jsPDF)) await AV.loadScript(AV.LIBS.jspdf);
    const J = window.jspdf && (window.jspdf.jsPDF || window.jspdf.default);
    if (!J) throw new Error("Não foi possível carregar o gerador de PDF.");
    const pdf = new J({ orientation: "landscape", unit: "pt", format: [960, 540], compress: true }), k = 960 / W;
    for (let i = 0; i < deck.slides.length; i++) {
      const s = deck.slides[i]; if (i) pdf.addPage([960, 540], "landscape");
      const c = await slideCanvas(s, 1920);
      pdf.addImage(c.toDataURL("image/jpeg", 0.9), "JPEG", 0, 0, 960, 540, undefined, "FAST");
      s.els.filter((e) => e.link).forEach((e) => { try { pdf.link(e.x * k, e.y * k, e.w * k, e.h * k, { url: e.link }); } catch (x) {} });
      onProgress && onProgress((i + 1) / deck.slides.length);
    }
    pdf.setProperties({ title: deck.title, creator: "AulaViva Studio" });
    return pdf.output("blob");
  }
  /* PDF com notas do apresentador (A4 em pé: slide em cima, notas embaixo) e folheto para imprimir (2, 3, 4 ou 6 por página) */
  async function loadPDF() {
    if (!(window.jspdf && window.jspdf.jsPDF)) await AV.loadScript(AV.LIBS.jspdf);
    const J = window.jspdf && (window.jspdf.jsPDF || window.jspdf.default);
    if (!J) throw new Error("Não foi possível carregar o gerador de PDF.");
    return J;
  }
  async function toPDFHandout(deck, per, onProgress) {
    const J = await loadPDF(), pdf = new J({ orientation: "portrait", unit: "pt", format: "a4", compress: true });
    const PW = 595.28, PH = 841.89, M = 36, notes = per === "notes", n = notes ? 1 : per;
    const cols = n >= 4 ? 2 : 1, rows = Math.ceil(n / cols), gap = 16;
    const lines = per === 3; /* 3 por página: linhas para anotação ao lado */
    for (let i = 0; i < deck.slides.length; i++) {
      const k = i % n; if (i && !k) pdf.addPage("a4", "portrait");
      const s = deck.slides[i], c = await slideCanvas(s, notes ? 1600 : 1100);
      let w = (PW - 2 * M - (cols - 1) * gap) / cols; if (lines) w = (PW - 2 * M) * 0.55;
      let h = w * H / W; const cellH = notes ? h : (PH - 2 * M - 20 - (rows - 1) * gap) / rows;
      if (!notes && h > cellH) { h = cellH; w = h * W / H; }
      const x = M + (k % cols) * (w + gap), y = M + 20 + Math.floor(k / cols) * (cellH + gap);
      if (!k) { pdf.setFontSize(9); pdf.setTextColor(110); pdf.text(deck.title.slice(0, 90), M, M + 4); }
      pdf.addImage(c.toDataURL("image/jpeg", 0.88), "JPEG", x, y, w, h, undefined, "FAST");
      pdf.setDrawColor(200); pdf.rect(x, y, w, h);
      pdf.setFontSize(8); pdf.setTextColor(120); pdf.text(String(i + 1), x, y + h + 10);
      if (lines) { pdf.setDrawColor(210); for (let l = 0; l < 8; l++) { const ly = y + 14 + l * (h - 14) / 8; pdf.line(x + w + 16, ly, PW - M, ly); } }
      if (notes) {
        pdf.setFontSize(12); pdf.setTextColor(30); pdf.text("Notas do apresentador", M, y + h + 34);
        pdf.setFontSize(11); pdf.setTextColor(60);
        const txt = pdf.splitTextToSize(s.notes || "—", PW - 2 * M); pdf.text(txt.slice(0, 34), M, y + h + 54);
      }
      onProgress && onProgress((i + 1) / deck.slides.length);
    }
    pdf.setProperties({ title: deck.title, creator: "AulaViva Studio" });
    return pdf.output("blob");
  }
  async function slideBlob(s, type, width) { const c = await slideCanvas(s, width || 1920); return new Promise((res) => c.toBlob(res, type, 0.92)); }
  async function toImagesZip(deck, type, onProgress) {
    if (!window.JSZip) await AV.loadScript(AV.LIBS.jszip);
    const zip = new window.JSZip(), ext = type === "image/jpeg" ? "jpg" : "png";
    for (let i = 0; i < deck.slides.length; i++) { zip.file("slide-" + String(i + 1).padStart(2, "0") + "." + ext, await slideBlob(deck.slides[i], type)); onProgress && onProgress((i + 1) / deck.slides.length); }
    return zip.generateAsync({ type: "blob" });
  }
  /* apresentação em HTML: um arquivo só, abre em qualquer navegador, com setas, tela cheia e transição suave */
  async function toHTML(deck, onProgress) {
    const imgs = [];
    for (let i = 0; i < deck.slides.length; i++) { imgs.push((await slideCanvas(deck.slides[i], 1600)).toDataURL("image/jpeg", 0.86)); onProgress && onProgress((i + 1) / deck.slides.length); }
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    const notes = deck.slides.map((s) => s.notes || "");
    return new Blob(['<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(deck.title) + '</title><style>html,body{margin:0;height:100%;background:#0b0f0e;color:#fff;font-family:system-ui,sans-serif;overflow:hidden}#s{position:fixed;inset:0;display:grid;place-items:center}#s img{position:absolute;max-width:100vw;max-height:100vh;width:auto;height:auto;opacity:0;transform:scale(.985);transition:opacity .5s ease,transform .5s ease}#s img.on{opacity:1;transform:none}#b{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:8px;align-items:center;background:rgba(0,0,0,.55);padding:6px 10px;border-radius:999px;font-size:14px;opacity:.15;transition:opacity .2s}#b:hover{opacity:1}button{background:none;border:0;color:#fff;font-size:20px;cursor:pointer;padding:4px 10px}#n{position:fixed;left:0;right:0;bottom:64px;margin:auto;max-width:900px;background:rgba(0,0,0,.75);padding:12px 16px;border-radius:12px;display:none;white-space:pre-wrap}</style></head><body><div id="s">' + imgs.map((u, i) => '<img alt="Slide ' + (i + 1) + '" src="' + u + '">').join("") + '</div><div id="n"></div><div id="b"><button id="p" aria-label="Anterior">‹</button><span id="c"></span><button id="x" aria-label="Próximo">›</button><button id="f" aria-label="Tela cheia">⛶</button><button id="t" aria-label="Notas">✎</button></div><script>var I=[].slice.call(document.querySelectorAll("#s img")),N=' + JSON.stringify(notes).replace(/</g, "\\u003c") + ',k=0;function go(i){k=Math.max(0,Math.min(I.length-1,i));I.forEach(function(m,j){m.classList.toggle("on",j===k)});c.textContent=(k+1)+" / "+I.length;n.textContent=N[k]||"Sem notas.";location.hash=k+1}var c=document.getElementById("c"),n=document.getElementById("n");document.getElementById("p").onclick=function(){go(k-1)};document.getElementById("x").onclick=function(){go(k+1)};document.getElementById("f").onclick=function(){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()};document.getElementById("t").onclick=function(){n.style.display=n.style.display==="block"?"none":"block"};document.getElementById("s").onclick=function(e){go(e.clientX<innerWidth/3?k-1:k+1)};addEventListener("keydown",function(e){if(["ArrowRight","PageDown"," ","Enter"].indexOf(e.key)>=0)go(k+1);else if(["ArrowLeft","PageUp","Backspace"].indexOf(e.key)>=0)go(k-1);else if(e.key==="Home")go(0);else if(e.key==="End")go(I.length-1);else if(e.key==="f")document.getElementById("f").onclick()});go((parseInt(location.hash.slice(1))||1)-1);<\/script></body></html>'], { type: "text/html" });
  }
  /* roteiro em texto: títulos, textos e notas de cada slide */
  function slideTexts(s) { return s.els.filter((e) => e.type === "text" && e.text.trim()).sort((a, b) => a.y - b.y || a.x - b.x).map((e) => e.text.trim()); }
  function toOutline(deck) {
    return new Blob([deck.title + "\n" + "=".repeat(Math.min(60, deck.title.length)) + "\n\n" + deck.slides.map((s, i) => "Slide " + (i + 1) + "\n" + slideTexts(s).map((t) => "  " + t.replace(/\n/g, "\n  ")).join("\n") + (s.notes ? "\n  [Notas] " + s.notes : "")).join("\n\n") + "\n"], { type: "text/plain;charset=utf-8" });
  }
  async function toPNG(s) { const c = await slideCanvas(s, 1920); return new Promise((res) => c.toBlob(res, "image/png")); }

  /* ---------------- armazenamento ---------------- */
  const DeckStore = {
    list() { const l = AV.LS.get("decks", []); return Array.isArray(l) ? l.filter((d) => d && d.id && Array.isArray(d.slides)) : []; },
    get(id) { const d = DeckStore.list().find((x) => x.id === id); return d ? cleanDeck(d) : null; },
    save(deck) {
      const d = Object.assign({}, deck, { updated: Date.now() }), l = DeckStore.list().filter((x) => x.id !== d.id); l.unshift(d);
      if (l.length > 30) AV.toast("Limite de 30 apresentações: a mais antiga saiu da lista.");
      const ok = AV.LS.set("decks", l.slice(0, 30));
      if (!ok) AV.toast("Espaço do navegador cheio: a apresentação não foi salva. Exclua apresentações antigas ou use imagens menores.", 6000);
      return ok;
    },
    remove(id) { AV.LS.set("decks", DeckStore.list().filter((x) => x.id !== id)); }
  };
  AV.DeckStore = DeckStore;

  /* ---------------- construtor de layouts ---------------- */
  const LAYOUTS = [["cover", "Capa"], ["section", "Seção"], ["text", "Título e texto"], ["list", "Lista em destaque"], ["two", "Duas colunas"], ["image", "Imagem e texto"], ["quote", "Citação"], ["compare", "Comparação"], ["timeline", "Linha do tempo"], ["stats", "Números (infográfico)"], ["cards", "Cartões (infográfico)"], ["mindmap", "Mapa mental"], ["quiz", "Pergunta (quiz)"], ["closing", "Encerramento"]];
  const COVERISH = ["cover", "section", "closing"];
  const bl = (arr) => (arr || []).filter((x) => x != null && String(x).trim()).map((b) => "• " + String(b).replace(/^\s*[•\-*]\s*/, "")).join("\n");
  function mixHex(a, b, t) {
    if (!isHex(a) || !isHex(b)) return a || b || "#888888";
    const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), m = (s) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t);
    return "#" + ((1 << 24) + (m(16) << 16) + (m(8) << 8) + m(0)).toString(16).slice(1).toUpperCase();
  }
  const bgBase = (b) => (b.type === "grad" ? b.c1 : b.color || "#FFFFFF");
  /* enfeites do estilo: discretos nos slides de conteúdo, mais presentes nas capas */
  function deco(els, th, layout) {
    const cov = COVERISH.includes(layout);
    const S = (shape, x, y, w, hh, fill, o) => { const e = mk("shape", Object.assign({ shape, x, y, w, h: hh, fill }, o || {})); e.role = "deco"; els.push(e); };
    switch (th.deco) {
      case "band": if (cov) { S("rect", 0, 660, 1280, 60, th.accent2); S("rect", 0, 648, 1280, 12, "#FFFFFF", { opacity: 0.25 }); } else S("rect", 0, 0, 14, 720, th.accent); break;
      case "circles": if (cov) { S("circle", 920, -190, 560, 560, "#FFFFFF", { opacity: 0.16 }); S("circle", -160, 480, 400, 400, "#FFFFFF", { opacity: 0.12 }); } else S("circle", 1130, -110, 260, 260, th.accent2, { opacity: 0.1 }); break;
      case "bubbles": if (cov) { [[1000, 70, 150], [1130, 290, 84], [1050, 500, 118], [70, 590, 64]].forEach((c) => S("circle", c[0], c[1], c[2], c[2], "#FFFFFF", { opacity: 0.1 })); } else { S("circle", 1160, 610, 84, 84, th.accent, { opacity: 0.09 }); S("circle", 1220, 570, 36, 36, th.accent, { opacity: 0.14 }); } break;
      case "corner": if (cov) S("circle", 1060, -250, 480, 480, th.accent2, { opacity: 0.8 }); else S("rect", 0, 704, 1280, 16, th.accent, { opacity: 0.9 }); break;
      case "line": if (!cov) break; S("rect", 88, 180, 96, 6, th.accent); break;
      case "frame": S("rect", 28, 28, 1224, 664, "", { stroke: cov ? th.coverInk : th.accent, sw: 2, opacity: 0.45 }); break;
      case "chalk": S("rect", 0, 0, 1280, 720, "", { stroke: "#7A5236", sw: 24 }); if (cov) S("round", 220, 694, 840, 12, "#9C6E49", { radius: 6 }); break;
      case "stars": [[1110, 70, 30], [1190, 200, 18], [990, 140, 14], [80, 610, 22], [1210, 630, 26]].slice(0, cov ? 5 : 2).forEach((c) => S("star", c[0], c[1], c[2], c[2], th.accent, { opacity: 0.85 })); break;
      case "blobs": if (cov) { S("circle", 980, -140, 440, 440, "#FFFFFF", { opacity: 0.35 }); S("circle", -110, 520, 320, 320, "#FFFFFF", { opacity: 0.3 }); } else S("circle", -100, 600, 230, 230, th.accent2, { opacity: 0.1 }); break;
      case "confetti": [[64, 56, "round", 0.4], [1190, 84, "circle", 0], [1130, 630, "triangle", 0.5], [96, 620, "star", 0], [660, 26, "circle", 0], [1226, 372, "round", 1.2]].slice(0, cov ? 6 : 3).forEach((c, i) => S(c[2], c[0], c[1], c[2] === "round" ? 40 : 30, c[2] === "round" ? 14 : 30, [th.accent, th.accent2, "#F6B93B"][i % 3], { rot: c[3] * 57, opacity: cov ? 0.9 : 0.7, radius: 7 })); break;
      case "stripes": if (cov) { S("rect", 0, 610, 1280, 18, th.accent2); S("rect", 0, 640, 1280, 18, "#FFFFFF", { opacity: 0.45 }); S("rect", 0, 670, 1280, 18, th.accent2, { opacity: 0.6 }); } else { S("rect", 0, 0, 1280, 8, th.accent); S("rect", 0, 12, 1280, 4, th.accent2); } break;
      case "hex": if (cov) { [[1010, 60, 190], [1130, 260, 130], [960, 420, 112]].forEach((c) => S("hexagon", c[0], c[1], c[2], c[2] * 0.87, "", { stroke: "#FFFFFF", sw: 3, opacity: 0.28 })); } else S("hexagon", 1150, 34, 96, 84, "", { stroke: th.accent, sw: 3, opacity: 0.22 }); break;
    }
  }
  const T = (text, x, y, w, hh, o) => mk("text", Object.assign({ text: str(text), x, y, w, h: hh }, o));
  function build(layout, c, th, notes) {
    th = typeof th === "string" ? theme(th) : th; c = c || {};
    const els = [], add = (e, role) => { e.role = role; els.push(e); return e; };
    const soft = th.soft || mixHex(th.accent, bgBase(th.bg), 0.86), line = mixHex(th.ink, bgBase(th.bg), 0.84), onAcc = inkOn(th.accent), onAcc2 = inkOn(th.accent2);
    const S = (shape, x, y, w, hh, o, role) => add(mk("shape", Object.assign({ shape, x, y, w, h: hh }, o)), role || "deco");
    const head = (text, o) => { const t = add(T(text, 88, 60, 1104, 80, Object.assign({ font: th.fontT, size: 46, bold: true, color: th.ink, lh: 1.1 }, o)), "title"); if (!o || o.bar !== false) S("round", t.x, 150, 64, 7, { fill: th.accent, radius: 4 }); return t; };
    const body = (text, x, y, w, hh, role, o) => add(T(text, x, y, w, hh, Object.assign({ font: th.fontB, size: 28, color: th.ink, lh: 1.45 }, o)), role || "body");
    const sticker = (x, y, s, rot, role) => { if (c.sticker) add(mk("sticker", { emoji: str(c.sticker, 16), x, y, w: s, h: s, rot: rot || 0 }), role || "sticker"); };
    const card = (x, y, w, hh, o) => S("round", x, y, w, hh, Object.assign({ fill: th.card, radius: 26, stroke: line, sw: 2 }, o), "card");
    const L = LAYOUTS.some((l) => l[0] === layout) ? layout : "text", cv = th.cv || "left";
    const left = c.left || {}, right = c.right || {};
    if (!(COVERISH.includes(L) && cv === "split")) deco(els, th, L);
    const items = (n, d) => (c.items && c.items.length ? c.items : d).slice(0, n);
    switch (L) {
      case "cover": case "closing": {
        const isC = L === "cover", t = c.title || (isC ? "Título da apresentação" : "Obrigado!");
        if (cv === "split") {
          S("rect", 780, 0, 500, 720, { fill: th.accent2 });
          S("circle", 860, 190, 340, 340, { fill: "#FFFFFF", opacity: 0.92 });
          if (c.sticker) sticker(925, 255, 210, isC ? 6 : -6); else S("star", 960, 290, 140, 140, { fill: th.accent2, opacity: 0.85 });
          S("round", 88, isC ? 214 : 250, 72, 7, { fill: th.accent2, radius: 4 });
          add(T(t, 88, isC ? 244 : 280, 640, 200, { font: th.fontT, size: isC ? 70 : 76, bold: true, color: th.coverInk, lh: 1.04 }), "title");
          add(T(c.subtitle || "", 88, isC ? 470 : 470, 640, 80, { font: th.fontB, size: 28, color: th.coverInk, lh: 1.3, opacity: 0.92 }), "subtitle");
        } else if (cv === "center" || !isC) {
          sticker(570, 82, 140, isC ? 0 : -4);
          add(T(t, 140, 248, 1000, 160, { font: th.fontT, size: isC ? 74 : 80, bold: true, color: th.coverInk, align: "center", lh: 1.05 }), "title");
          S("round", 604, 424, 72, 6, { fill: th.accent2, radius: 3 });
          add(T(c.subtitle || "", 160, 452, 960, 80, { font: th.fontB, size: 28, color: th.coverInk, align: "center", lh: 1.3, opacity: 0.92 }), "subtitle");
        } else {
          if (c.sticker) { S("circle", 900, 150, 330, 330, { fill: "#FFFFFF", opacity: 0.16 }); sticker(960, 210, 210, 8); }
          add(T(t, 100, 210, c.sticker ? 780 : 1080, 200, { font: th.fontT, size: 76, bold: true, color: th.coverInk, lh: 1.04 }), "title");
          add(T(c.subtitle || "", 100, 440, c.sticker ? 780 : 1080, 70, { font: th.fontB, size: 30, color: th.coverInk, lh: 1.3, opacity: 0.92 }), "subtitle");
        }
        break;
      }
      case "section":
        add(T(c.kicker || "Parte", 140, 196, 1000, 40, { font: th.fontB, size: 22, bold: true, ls: 4, color: th.coverInk, align: "center", opacity: 0.8 }), "kicker");
        add(T(c.title || "Nova seção", 140, 250, 1000, 150, { font: th.fontT, size: 70, bold: true, color: th.coverInk, align: "center", lh: 1.05 }), "title");
        add(T(c.subtitle || "", 160, 430, 960, 70, { font: th.fontB, size: 28, color: th.coverInk, align: "center", opacity: 0.9 }), "subtitle");
        break;
      case "text": {
        const side = !!c.sticker;
        head(c.title || "Título do slide");
        body(c.text || bl(c.bullets) || "Clique duas vezes para escrever.", 88, 196, side ? 690 : 1104, 450, "body", { size: 29, lh: 1.5 });
        if (side) { card(850, 196, 342, 420, { fill: soft, stroke: "", sw: 0, radius: 32 }); sticker(926, 300, 190, -4); }
        break;
      }
      case "list":
        S("rect", 0, 0, 440, 720, { fill: th.accent });
        S("circle", 300, 540, 260, 260, { fill: "#FFFFFF", opacity: 0.1 });
        add(T(c.title || "Tópicos", 64, 200, 330, 300, { font: th.fontT, size: 46, bold: true, color: onAcc, lh: 1.1 }), "title");
        S("round", 64, 168, 56, 7, { fill: onAcc, radius: 4, opacity: 0.85 });
        body(bl(c.bullets) || "• Primeiro item\n• Segundo item\n• Terceiro item", 520, 130, 680, 470, "body", { size: 30, lh: 1.7 });
        sticker(70, 560, 110, -6);
        break;
      case "two":
        head(c.title || "Duas colunas");
        card(88, 196, 532, 450); card(660, 196, 532, 450);
        S("round", 88, 196, 532, 10, { fill: th.accent, radius: 5 }); S("round", 660, 196, 532, 10, { fill: th.accent2, radius: 5 });
        add(T(left.title || "Coluna 1", 124, 232, 460, 50, { font: th.fontT, size: 32, bold: true, color: th.accent }), "h1");
        body(bl(left.bullets) || left.text || "", 124, 296, 460, 330, "b1", { size: 26 });
        add(T(right.title || "Coluna 2", 696, 232, 460, 50, { font: th.fontT, size: 32, bold: true, color: th.accent2 }), "h2");
        body(bl(right.bullets) || right.text || "", 696, 296, 460, 330, "b2", { size: 26 });
        break;
      case "image": {
        const im = c.image && okSrc(c.image.src) ? c.image : null;
        add(T(c.title || "Imagem e texto", 88, 120, 500, 170, { font: th.fontT, size: 46, bold: true, color: th.ink, lh: 1.1 }), "title");
        S("round", 88, 300, 64, 7, { fill: th.accent, radius: 4 });
        body(c.text || bl(c.bullets) || "", 88, 336, 500, 300, "body", { size: 26 });
        if (im) { add(mk("image", { src: im.src, iw: im.iw || 0, ih: im.ih || 0, x: 660, y: 0, w: 620, h: 720, alt: str(im.caption || c.imageQuery || c.title, 200) }), "img"); add(T(im.credit || "", 88, 670, 540, 30, { font: th.fontB, size: 13, color: th.muted, lh: 1.25 }), "credit"); }
        else if (c.sticker) { S("rect", 660, 0, 620, 720, { fill: soft }, "card"); S("circle", 790, 180, 360, 360, { fill: "#FFFFFF", opacity: 0.7 }); sticker(860, 250, 220); }
        else add(mk("image", { x: 660, y: 0, w: 620, h: 720 }), "img");
        break;
      }
      case "quote":
        S("round", 88, 92, 1104, 536, { fill: soft, radius: 36 });
        add(T("“", 140, 70, 200, 200, { font: "Georgia", size: 220, color: th.accent, lh: 1 }), "qmark");
        add(T(c.quote || c.text || "Escreva aqui uma frase marcante.", 180, 220, 920, 240, { font: th.fontT, size: 46, italic: true, align: "center", color: th.ink, lh: 1.25 }), "quote");
        add(T(c.author ? "— " + c.author : "", 180, 500, 920, 50, { font: th.fontB, size: 26, bold: true, align: "center", color: th.accent }), "author");
        break;
      case "compare":
        head(c.title || "Comparação");
        card(88, 196, 512, 452); card(680, 196, 512, 452);
        S("round", 88, 196, 512, 78, { fill: th.accent, radius: 26 }); S("round", 680, 196, 512, 78, { fill: th.accent2, radius: 26 });
        add(T(left.title || "Lado A", 120, 216, 448, 44, { font: th.fontT, size: 30, bold: true, color: onAcc, align: "center" }), "h1");
        body(bl(left.bullets) || "", 124, 300, 444, 320, "b1", { size: 25 });
        add(T(right.title || "Lado B", 712, 216, 448, 44, { font: th.fontT, size: 30, bold: true, color: onAcc2, align: "center" }), "h2");
        body(bl(right.bullets) || "", 716, 300, 444, 320, "b2", { size: 25 });
        S("circle", 598, 380, 84, 84, { fill: th.ink }, "vs");
        add(T("VS", 598, 404, 84, 40, { font: th.fontT, size: 28, bold: true, align: "center", color: inkOn(th.ink) }), "vst");
        break;
      case "timeline": {
        head(c.title || "Linha do tempo");
        const it = items(6, [{ t: "Etapa 1", d: "" }, { t: "Etapa 2", d: "" }, { t: "Etapa 3", d: "" }]), sp = 1104 / it.length;
        S("round", 88, 404, 1104, 6, { fill: line, radius: 3 }, "tline");
        it.forEach((x, i) => {
          const cx = 88 + sp * (i + 0.5), col = i % 2 ? th.accent2 : th.accent;
          S("circle", cx - 16, 391, 32, 32, { fill: col, stroke: bgBase(th.bg), sw: 6 }, "dot");
          S("round", cx - Math.min(sp - 20, 190) / 2, 300, Math.min(sp - 20, 190), 62, { fill: col, radius: 31 }, "pill");
          add(T(x.t || "", cx - Math.min(sp - 20, 190) / 2, 314, Math.min(sp - 20, 190), 36, { font: th.fontT, size: it.length > 4 ? 21 : 24, bold: true, color: inkOn(col), align: "center", lh: 1.1 }), "t" + i);
          add(T(x.d || "", cx - sp / 2 + 10, 446, sp - 20, 200, { font: th.fontB, size: it.length > 4 ? 19 : 22, color: th.ink, align: "center", lh: 1.35 }), "d" + i);
        });
        break;
      }
      case "stats": {
        head(c.title || "Em números");
        const it = items(4, [{ t: "70%", d: "da superfície da Terra é água" }, { t: "97%", d: "dessa água é salgada" }, { t: "3%", d: "é água doce" }]), sp = 1104 / it.length;
        it.forEach((x, i) => {
          const x0 = 88 + sp * i;
          card(x0 + 10, 220, sp - 20, 400, { fill: i % 2 ? th.card : soft, stroke: i % 2 ? line : "", sw: i % 2 ? 2 : 0 });
          add(T(x.t || "", x0 + 24, 280, sp - 48, 110, { font: th.fontT, size: it.length > 3 ? 66 : 80, bold: true, color: i % 2 ? th.accent2 : th.accent, align: "center", lh: 1 }), "t" + i);
          S("round", x0 + sp / 2 - 24, 404, 48, 5, { fill: line, radius: 3 });
          add(T(x.d || "", x0 + 30, 428, sp - 60, 170, { font: th.fontB, size: 24, color: th.ink, align: "center", lh: 1.35 }), "d" + i);
        });
        break;
      }
      case "cards": {
        head(c.title || "Pontos principais");
        const it = items(4, [{ t: "Ideia 1", d: "Explique em uma frase.", e: "💡" }, { t: "Ideia 2", d: "Explique em uma frase.", e: "📚" }, { t: "Ideia 3", d: "Explique em uma frase.", e: "🌱" }]), sp = 1104 / it.length;
        it.forEach((x, i) => {
          const x0 = 88 + sp * i, col = i % 2 ? th.accent2 : th.accent;
          card(x0 + 10, 210, sp - 20, 430);
          S("circle", x0 + sp / 2 - 54, 244, 108, 108, { fill: mixHex(col, bgBase(th.bg), 0.82) }, "dot");
          add(mk("sticker", { emoji: str(x.e || "⭐", 16), x: x0 + sp / 2 - 38, y: 260, w: 76, h: 76 }), "i" + i);
          add(T(x.t || "", x0 + 30, 380, sp - 60, 50, { font: th.fontT, size: 28, bold: true, color: col, align: "center", lh: 1.1 }), "t" + i);
          add(T(x.d || "", x0 + 30, 440, sp - 60, 180, { font: th.fontB, size: 21, color: th.ink, align: "center", lh: 1.4 }), "d" + i);
        });
        break;
      }
      case "mindmap": {
        const it = items(6, [{ t: "Ideia 1" }, { t: "Ideia 2" }, { t: "Ideia 3" }, { t: "Ideia 4" }]), n = it.length, cx = 640, cy = 370;
        it.forEach((x, i) => {
          const a = -Math.PI / 2 + (i * Math.PI * 2) / n + (n % 2 ? 0 : Math.PI / n), nx = cx + Math.cos(a) * 430, ny = cy + Math.sin(a) * 250, len = Math.hypot(nx - cx, ny - cy);
          S("line", (cx + nx) / 2 - len / 2, (cy + ny) / 2 - 10, len, 20, { stroke: i % 2 ? th.accent2 : th.accent, sw: 5, fill: "", rot: Math.round((a * 180) / Math.PI * 10) / 10 }, "link");
        });
        it.forEach((x, i) => {
          const a = -Math.PI / 2 + (i * Math.PI * 2) / n + (n % 2 ? 0 : Math.PI / n), nx = cx + Math.cos(a) * 430, ny = cy + Math.sin(a) * 250, col = i % 2 ? th.accent2 : th.accent;
          card(nx - 140, ny - 54, 280, 108, { stroke: col, sw: 3, radius: 54 });
          add(T(x.t || "", nx - 124, ny - 20, 248, 40, { font: th.fontT, size: 24, bold: true, color: th.ink, align: "center", lh: 1.15 }), "t" + i);
        });
        S("circle", cx - 150, cy - 95, 300, 190, { fill: th.accent }, "hub");
        add(T(c.title || "Tema central", cx - 130, cy - 34, 260, 70, { font: th.fontT, size: 32, bold: true, color: onAcc, align: "center", lh: 1.1 }), "title");
        break;
      }
      case "quiz": {
        S("round", 88, 56, 1104, 150, { fill: soft, radius: 30 });
        add(T(c.title || c.question || "Pergunta?", 128, 88, 1024, 100, { font: th.fontT, size: 42, bold: true, color: th.ink, align: "center", lh: 1.15 }), "title");
        const opts = (c.options && c.options.length ? c.options : ["Alternativa A", "Alternativa B", "Alternativa C", "Alternativa D"]).slice(0, 4), two = opts.length <= 2;
        opts.forEach((o, i) => {
          const col = i % 2, row = Math.floor(i / 2), x = 88 + col * 564, y = two ? 290 : 250 + row * 200, bw = 540, bh = two ? 220 : 172, cc = col ? th.accent2 : th.accent;
          card(x, y, bw, bh, { stroke: cc, sw: 3, radius: 24 });
          S("circle", x + 26, y + bh / 2 - 38, 76, 76, { fill: cc }, "dot");
          add(T("ABCD"[i], x + 26, y + bh / 2 - 22, 76, 44, { font: th.fontT, size: 34, bold: true, align: "center", color: inkOn(cc) }), "l" + i);
          add(T(o, x + 124, y + bh / 2 - 19, bw - 150, 80, { font: th.fontB, size: 30, color: th.ink, lh: 1.2 }), "o" + i);
        });
        if (typeof c.answer === "number" && opts[c.answer] != null && !/resposta|answer|respuesta/i.test(notes || c.notes || "")) notes = ((notes || c.notes || "") + "\nResposta: " + "ABCD"[c.answer] + ") " + opts[c.answer]).trim();
        break;
      }
    }
    return { id: AV.uid(), layout: L, bg: AV.clone(COVERISH.includes(L) ? th.cover : th.bg), els, notes: str(notes != null ? notes : c.notes || ""), transition: "none", tdur: 0.7, order: [] };
  }
  function extract(s) {
    const by = (r) => s.els.find((e) => e.role === r), tx = (r) => ((by(r) || {}).text || "").trim();
    const unb = (t) => String(t || "").split("\n").map((x) => x.replace(/^\s*[•\-*]\s*/, "").trim()).filter(Boolean);
    const c = { title: tx("title"), subtitle: tx("subtitle"), kicker: tx("kicker"), text: tx("body"), quote: tx("quote"), author: tx("author").replace(/^—\s*/, ""), notes: s.notes };
    c.bullets = unb(c.text);
    c.left = { title: tx("h1"), bullets: unb(tx("b1")) }; c.right = { title: tx("h2"), bullets: unb(tx("b2")) };
    c.items = []; for (let i = 0; i < 6; i++) if (by("t" + i)) c.items.push({ t: tx("t" + i), d: tx("d" + i), e: (by("i" + i) || {}).emoji });
    c.options = []; for (let i = 0; i < 4; i++) if (by("o" + i)) c.options.push(tx("o" + i));
    const img = by("img"); if (img && img.src) c.image = { src: img.src, iw: img.iw, ih: img.ih, credit: tx("credit"), caption: img.alt };
    const st = by("sticker"); if (st) c.sticker = st.emoji;
    const pool = c.bullets.length ? c.bullets : [...c.left.bullets, ...c.right.bullets, ...c.items.map((i) => (i.d ? i.t + ": " + i.d : i.t)), ...c.options].filter(Boolean);
    if (!c.bullets.length) c.bullets = pool;
    if (!c.text && !pool.length && c.quote) c.text = c.quote;
    if (!c.title) c.title = c.quote ? "" : c.left.title || "";
    if (!c.quote) c.quote = c.text || c.subtitle || pool.join(" ");
    if (!c.left.bullets.length && !c.right.bullets.length && pool.length) { const m = Math.ceil(pool.length / 2); c.left.bullets = pool.slice(0, m); c.right.bullets = pool.slice(m); }
    if (!c.items.length && pool.length) c.items = pool.slice(0, 5).map((b) => { const i = b.indexOf(":"); return i > 0 ? { t: b.slice(0, i).trim(), d: b.slice(i + 1).trim() } : { t: b, d: "" }; });
    if (!c.options.length && pool.length) c.options = pool.slice(0, 4);
    return c;
  }
  function blankSlide(themeId) { return build("text", { title: "Título do slide", text: "Clique duas vezes para escrever." }, theme(themeId)); }
  function newDeck(themeId, title) { return { id: AV.uid(), title: title || "Minha apresentação", theme: DATA().THEMES[themeId] ? themeId : "caderno", lang: AV.lang ? AV.lang() : "pt", bncc: [], level: "", subject: "", created: Date.now(), updated: Date.now(), slides: [] }; }
  const tplCache = new Map();
  function fromTemplate(t) {
    const d = newDeck(t.theme, t.title); d.tpl = t.id;
    d.slides = t.slides.map((sp) => build(sp[0], sp[1], theme(t.theme), sp[2] || ""));
    if (t.anim === "magica") magic(d);
    else if (t.anim) d.slides.forEach((s) => applyPreset(s, t.anim));
    if (t.trans) d.slides.forEach((s, i) => { if (i) { s.transition = t.trans; s.tdur = 0.7; } });
    return d;
  }
  function tplCover(t) { if (!tplCache.has(t.id)) { const sp = t.slides[0]; tplCache.set(t.id, build(sp[0], sp[1], theme(t.theme), "")); } return tplCache.get(t.id); }

  /* ---------------- imagens: leitura e redução ---------------- */
  const MAX_BYTES = 2 * 1024 * 1024;
  function readImage(file) {
    return new Promise((res, rej) => {
      if (!file || !/^image\/(png|jpe?g|gif|webp)$/i.test(file.type)) { rej(new Error("Escolha uma imagem PNG, JPG, GIF ou WEBP.")); return; }
      if (file.size > 25 * 1024 * 1024) { rej(new Error("Imagem grande demais (máximo 25 MB).")); return; }
      const fr = new FileReader();
      fr.onerror = () => rej(new Error("Não foi possível ler a imagem."));
      fr.onload = () => {
        const im = new Image();
        im.onerror = () => rej(new Error("Imagem inválida ou corrompida."));
        im.onload = () => {
          const big = Math.max(im.naturalWidth, im.naturalHeight), lim = 1600;
          let src = fr.result;
          if (big > lim || file.size > MAX_BYTES || !/png|jpe?g/i.test(file.type)) {
            const k = Math.min(1, lim / big), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
            c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
            src = /png|gif|webp/i.test(file.type) ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.86);
            if (src.length > MAX_BYTES * 1.37) src = c.toDataURL("image/jpeg", 0.8);
          }
          if (src.length > MAX_BYTES * 1.37) { rej(new Error("Mesmo reduzida, a imagem passou de 2 MB. Use uma imagem menor.")); return; }
          res({ src, iw: im.naturalWidth, ih: im.naturalHeight });
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function imgSize(src) { return loadImg(src).then((im) => (im ? { iw: im.naturalWidth, ih: im.naturalHeight } : { iw: 0, ih: 0 })); }
  function pickFile(cb) { const inp = h("input", { type: "file", accept: "image/png,image/jpeg,image/gif,image/webp", style: { display: "none" }, onchange: () => { const f = inp.files && inp.files[0]; inp.remove(); if (f) cb(f); } }); document.body.appendChild(inp); inp.click(); }

  /* ---------------- entender o pedido em linguagem natural ---------------- */
  const NUMW = { tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, vinte: 20 };
  const nrm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const SUBJ_RE = "(?:matem[aá]tica|portugu[eê]s|l[ií]ngua portuguesa|ci[eê]ncias|hist[oó]ria|geografia|artes?|educa[cç][aã]o f[ií]sica|ingl[eê]s|espanhol|f[ií]sica|qu[ií]mica|biologia|filosofia|sociologia|ensino religioso)";
  function ageLevel(age) {
    if (age <= 1) return "Educação Infantil · Bebês (0 a 1a6m)";
    if (age <= 3) return "Educação Infantil · Crianças bem pequenas (1a7m a 3a11m)";
    if (age <= 5) return "Educação Infantil · Crianças pequenas (4 a 5 anos)";
    if (age <= 14) return (age - 5) + "º ano do Ensino Fundamental";
    return Math.min(3, age - 14) + "ª série do Ensino Médio";
  }
  AV.slidesParse = function (text) {
    const raw = String(text || "").replace(/\s+/g, " ").trim(), t = nrm(raw);
    const pr = AV.parseRequest ? AV.parseRequest(raw) : {};
    const out = { topic: "", count: 0, level: pr.level || "", subject: pr.subject || "", quiz: undefined, images: pr.images, lang: undefined };
    const cm = /\b(\d{1,2}|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|catorze|quinze|dezesseis|dezessete|dezoito|vinte)\s+(?:slides?|telas?|laminas?|paginas?)\b/.exec(t);
    if (cm) out.count = Math.max(3, Math.min(20, +cm[1] || NUMW[cm[1]] || 0));
    out.quiz = /\bsem\s+(?:nenhum\s+|nenhuma\s+)?(?:quiz|perguntas?|questoes|exercicios|atividades?)\b/.test(t) ? false : /\b(?:quiz+|perguntas?|questoes|exercicios|desafios?|jogo|gincana|teste\s+rapido|verificacao)\b/.test(t) ? true : undefined;
    if (/\b(?:em|in)\s+(?:ingles|english)\b/.test(t)) out.lang = "en"; else if (/\b(?:em|en)\s+(?:espanhol|espanol|spanish|castelhano)\b/.test(t)) out.lang = "es";
    if (out.lang && /lingua (?:inglesa|espanhola)/i.test(nrm(out.subject)) && !/\b(?:aula|disciplina|materia)\s+de\s+(?:ingles|espanhol)\b/.test(t)) out.subject = "";
    const age = /\b(?:criancas|alunos|estudantes|turma|idade)\s+(?:de|com)\s+(\d{1,2})\s+anos\b/.exec(t) || /\b(\d{1,2})\s+anos\s+de\s+idade\b/.exec(t);
    if (!out.level && age) out.level = ageLevel(+age[1]);
    if (!out.level && /\beducacao infantil\b/.test(t)) out.level = "Educação Infantil · Crianças pequenas (4 a 5 anos)";
    /* o tema: tira do texto o que já foi entendido (quantidade, turma, quiz, idioma, imagens) */
    let s = " " + raw + " ";
    const cut = [
      /^\s*(?:por favor,?\s*)?(?:(?:voc[eê]\s+)?(?:pode|poderia|consegue)\s+)?(?:me\s+)?(?:crie|cria|criar|fa[çc]a|faz|fazer|gere|gera|gerar|monte|monta|montar|prepare|preparar|elabore|elaborar|quero|queria|gostaria de|preciso de|preciso)?\s*(?:uma?\s+|umas?\s+)?(?:\d{1,2}\s+)?(?:apresenta[çc](?:[ãa]o|[õo]es)(?:\s+de\s+slides)?|slides?|aula\s+em\s+slides|powerpoint)?\s*(?:com\s+\d{1,2}\s+slides\s*)?(?:(?:para|pra)\s+(?:a\s+)?aula\s+)?(?:sobre|acerca\s+d[eoa]s?|a\s+respeito\s+d[eoa]s?|de|do|da|dos|das)?\s+/i,
      /,?\s*\b(?:com|em|de)?\s*(?:\d{1,2}|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|catorze|quinze|vinte)\s+(?:slides?|telas?|l[aâ]minas?|p[aá]ginas?)\b/gi,
      /,?\s*\b(?:para|pra|pro|no|na)\s+(?:o\s+|a\s+|os\s+|as\s+)?(?:\d{1,2}\s*[ºo°ª]?\s*(?:e\s+\d{1,2}\s*[ºo°ª]?\s*)?(?:anos?|s[ée]ries?)(?:\s+do\s+(?:ensino\s+)?(?:fundamental|m[ée]dio))?(?:\s+[A-E]\b)?|educa[çc][ãa]o\s+infantil|ensino\s+m[ée]dio|ensino\s+fundamental(?:\s+(?:I{1,2}|1|2))?|EJA|fundamental\s+(?:I{1,2}|1|2))/gi,
      /,?\s*\b(?:para|pra)\s+(?:crian[çc]as|alunos|estudantes|uma\s+turma|a\s+turma)(?:\s+(?:de|com)\s+\d{1,2}\s+anos(?:\s+de\s+idade)?)?/gi,
      /,?\s*\b(?:e\s+|com\s+|incluindo\s+|inclua\s+)?(?:um\s+|uma\s+|algumas?\s+)?(?:quiz+|perguntas?|quest[õo]es|exerc[ií]cios|desafios?|gincana)(?:\s+(?:no|ao)\s+(?:final|fim)|\s+(?:de|para)\s+(?:revis[ãa]o|fixa[çc][ãa]o)|\s+(?:para|pra)\s+(?:a\s+)?turma)*\b/gi,
      /,?\s*\b\d{1,2}\s*[ºo°ª]\s*(?:anos?|s[ée]ries?)(?:\s+do\s+(?:ensino\s+)?(?:fundamental|m[ée]dio))?\b/gi,
      /,?\s*\bsem\s+(?:nenhum\s+|nenhuma\s+)?(?:imagens?|fotos?|figuras?|quiz|perguntas?|quest[õo]es|exerc[ií]cios)\b/gi,
      /,?\s*\b(?:e\s+|com\s+)(?:muitas\s+|v[aá]rias\s+|bastante\s+)?(?:imagens?|fotos?|figuras?|ilustra[çc](?:[ãa]o|[õo]es))\b/gi,
      /,?\s*\b(?:em|in|en)\s+(?:ingl[eê]s|english|espanhol|espa[ñn]ol|spanish|castelhano)\b/gi,
      new RegExp(",?\\s*\\b(?:(?:na|para\\s+a)\\s+)?(?:aula|disciplina|mat[eé]ria)\\s+de\\s+" + SUBJ_RE + "\\b", "gi"),
      new RegExp("^\\s*(?:de\\s+)?" + SUBJ_RE + "\\s+(?=sobre\\b)", "i")
    ];
    cut.forEach((re) => { s = s.replace(re, " "); });
    s = s.replace(/\s+/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim()
      .replace(/^(?:sobre|acerca de|de|do|da|dos|das)\s+/i, "").replace(/^(?:o|a|os|as)\s+(?=\S+\s)/i, (m) => m)
      .replace(/(?:[\s,.;:!?-]+|\s+(?:para|pra|com|e|em|no|na|de))+$/i, "").replace(/^[\s,.;:-]+/, "");
    out.topic = s ? s.charAt(0).toUpperCase() + s.slice(1) : (pr.topic || raw);
    return out;
  };

  /* ---------------- IA ---------------- */
  const AI_LAYOUTS = ["cover", "section", "text", "list", "two", "image", "quote", "compare", "timeline", "stats", "cards", "quiz", "closing"];
  function bnccText(codes) { return (codes || []).map((c) => AV.BNCC && AV.BNCC.get(c)).filter(Boolean).map((r) => "- " + r[0] + ": " + r[4]).join("\n"); }
  function normalizeAI(out, n, quizOk, keep) {
    const list = Array.isArray(out && out.slides) ? out.slides : Array.isArray(out) ? out : [];
    const S = (v, m) => str(typeof v === "string" ? v : v == null ? "" : Array.isArray(v) ? v.join("\n") : String(v), m || 600).trim();
    const arr = (v, m) => (Array.isArray(v) ? v : typeof v === "string" ? v.split("\n") : []).map((x) => S(typeof x === "object" && x ? x.text || x.t || "" : x, 200)).filter(Boolean).slice(0, m || 6);
    const col = (v) => ({ title: S(v && v.title, 80), bullets: arr(v && (v.bullets || v.items || v.text), 5) });
    let out2 = list.slice(0, 20).map((x) => {
      x = x || {};
      let layout = AI_LAYOUTS.includes(x.layout) ? x.layout : x.options ? "quiz" : x.items ? "timeline" : x.left ? "two" : x.quote ? "quote" : x.bullets ? "list" : "text";
      if (layout === "quiz" && !quizOk) layout = "list";
      const c = { layout, title: S(x.title, 140), subtitle: S(x.subtitle, 200), text: S(x.text || x.body, 900), bullets: arr(x.bullets, 6), left: col(x.left), right: col(x.right), quote: S(x.quote, 300), author: S(x.author, 100), notes: S(x.notes || x.speakerNotes, 2000), imageQuery: S(x.imageQuery, 80), sticker: "" };
      c.items = (Array.isArray(x.items) ? x.items : []).slice(0, 6).map((it) => (typeof it === "string" ? { t: S(it, 40), d: "" } : { e: S(it && it.e, 8), t: S(it && (it.t || it.title || it.year), 40), d: S(it && (it.d || it.text || it.description), 120) }));
      c.options = arr(x.options, 4); c.answer = typeof x.answer === "number" ? x.answer : null;
      if (layout === "quiz" && !c.options.length) c.layout = "list";
      if (layout === "quiz" && c.options.length && !c.title) c.title = S(x.question, 160);
      return c;
    });
    if (out2.length && !keep) { out2[0].layout = "cover"; if (out2.length > 2) out2[out2.length - 1].layout = "closing"; }
    /* slide não é apostila: texto longo vira tópicos; listas longas encurtam; evita o mesmo layout três vezes seguidas */
    out2.forEach((c, i) => {
      if (["text", "image"].includes(c.layout) && c.text.length > 200) { const parts = c.text.split(/(?<=[.!?;])\s+/).map((x) => x.trim()).filter(Boolean); if (parts.length > 1) { c.bullets = parts.slice(0, 5).map((x) => x.replace(/[.;]$/, "")); c.text = ""; if (c.layout === "text") c.layout = "list"; } }
      c.bullets = c.bullets.slice(0, 5);
      if (["stats", "cards", "timeline"].includes(c.layout) && c.items.length < 2) { if (c.bullets.length) c.items = c.bullets.slice(0, 4).map((b) => { const k = b.search(/[:–—]/); return k > 0 ? { t: b.slice(0, k).trim(), d: b.slice(k + 1).trim() } : { t: b, d: "" }; }); else c.layout = "text"; }
      if (["stats", "cards", "timeline"].includes(c.layout) && c.items.length < 2) c.layout = c.bullets.length ? "list" : "text";
      const p1 = keep ? null : out2[i - 1], p2 = keep ? null : out2[i - 2];
      if (p1 && p2 && p1.layout === c.layout && p2.layout === c.layout && c.layout === "list" && c.bullets.length >= 2 && c.bullets.length <= 4) { c.layout = "cards"; c.items = c.bullets.map((b) => { const k = b.search(/[:–—]/); return k > 0 ? { t: b.slice(0, k).trim(), d: b.slice(k + 1).trim() } : { t: b, d: "" }; }); }
      else if (p1 && p2 && p1.layout === c.layout && p2.layout === c.layout && c.layout === "text") c.layout = "quote", c.quote = c.text;
    });
    return keep ? out2 : out2.slice(0, Math.max(n + 2, 5));
  }
  const AUTO_THEME = (subject, level) => { const s = String(subject || "").toLowerCase(), l = String(level || "").toLowerCase(); if (/infantil/.test(l)) return "giz"; if (/ciên|cien|biolog|quím|fís/.test(s)) return "laboratorio"; if (/hist/.test(s)) return "kraft"; if (/geog/.test(s)) return "retro"; if (/matem/.test(s)) return "caderno"; if (/ingl|espan|língua estrangeira/.test(s)) return "festa"; if (/arte/.test(s)) return "pastel"; if (/portugu/.test(s)) return "caderno"; return "oceano"; };
  /* JSON parcial do streaming: devolve os slides que já chegaram completos */
  function partialSlides(raw) {
    const t = String(raw || ""), k = t.indexOf('"slides"'); if (k < 0) return [];
    let i = t.indexOf("[", k); if (i < 0) return [];
    const out = []; let depth = 0, start = -1, inStr = false, esc = false;
    for (i = i + 1; i < t.length; i++) {
      const ch = t[i];
      if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
      if (ch === '"') { inStr = true; continue; }
      if (ch === "{") { if (!depth) start = i; depth++; }
      else if (ch === "}") { depth--; if (!depth && start >= 0) { try { out.push(JSON.parse(t.slice(start, i + 1))); } catch (e) {} start = -1; } }
      else if (ch === "]" && !depth) break;
    }
    return out;
  }
  /* painel ao vivo: etapas, texto chegando e miniaturas dos slides aparecendo um a um */
  function liveDeckPanel(title, stages, themeId) {
    const lp = typeof AV.liveProgress === "function" ? AV.liveProgress(stages, { title }) : null;
    const thumbs = h("div", { class: "sl-livethumbs", "aria-label": "Slides prontos até agora" });
    const el = h("div", { class: "sl-live-wrap" }, lp ? lp.el : null, thumbs);
    let shown = 0;
    return {
      el, stage: (k) => lp && lp.stage(k), done: (m) => lp && lp.done && lp.done(m), fail: (m) => lp && lp.fail && lp.fail(m),
      text(raw) {
        lp && lp.text(raw);
        const arr = partialSlides(raw); if (arr.length <= shown) return;
        const specs = normalizeAI({ slides: arr }, 99, true);
        for (; shown < arr.length; shown++) { const c = specs[shown]; if (!c) continue; if (shown === 0) c.layout = "cover"; else if (c.layout === "closing" && shown < arr.length - 1) c.layout = "text"; thumbs.appendChild(h("figure", { class: "sl-lt" }, mini(build(c.layout, c, theme(themeId)), 150), h("figcaption", { class: "small muted" }, (shown + 1) + ". " + (c.title || "").slice(0, 34)))); }
      }
    };
  }
  const LAYOUT_NAMES = { cover: "Capa", section: "Abertura de seção", text: "Texto curto", list: "Tópicos", two: "Duas colunas", image: "Imagem e texto", quote: "Citação", compare: "Comparação", timeline: "Linha do tempo", stats: "Números", cards: "Cartões", quiz: "Quiz", closing: "Encerramento" };
  const wantsQuiz = (req) => (req.quiz === true || req.quiz === false ? req.quiz : /quiz|pergunt|quest(ã|a)o|quest(õ|o)es|exerc|desafio|teste|jogo|gincana|question|pregunta/i.test((req.extra || "") + " " + (req.request || "") + " " + req.topic));
  /* o que a IA precisa saber do pedido (igual no roteiro e na escrita) */
  function reqContext(req, quizOk) {
    const bn = bnccText(req.codes);
    return "Tema: " + req.topic + ".\nTurma: " + (req.level || "não informada (use linguagem de ensino fundamental, clara)") + ". Componente: " + (req.subject || "não informado") + "." +
      (req.request && req.request !== req.topic ? "\nPedido do professor, com as palavras dele (respeite TUDO o que ele pediu): \"" + String(req.request).slice(0, 1500) + "\"" : "") +
      (bn ? "\nHABILIDADES DA BNCC (obrigatórias, texto oficial):\n" + bn + "\nTodo o conteúdo deve desenvolver SOMENTE essas habilidades, no nível do ano indicado. Não cite outros códigos da BNCC." : "") +
      (quizOk ? "\nInclua slides de quiz (layout \"quiz\") com 4 alternativas e a resposta correta, como o professor pediu (normalmente perto do final, antes do encerramento)." : "\nNão inclua perguntas, exercícios nem quiz.") +
      (req.extra ? "\nPedidos extras do professor: " + String(req.extra).slice(0, 6000) : "");
  }
  /* ----- 1) roteiro: a estrutura da aula antes do texto ----- */
  function normalizeOutline(out, quizOk) {
    const list = Array.isArray(out && out.slides) ? out.slides : Array.isArray(out) ? out : [];
    let o = list.slice(0, 20).map((x) => {
      x = x || {};
      let layout = AI_LAYOUTS.includes(x.layout) ? x.layout : "list";
      if (layout === "quiz" && !quizOk) layout = "list";
      return { layout, title: str(String(x.title || x.titulo || "").trim(), 90), ideia: str(String(x.ideia || x.idea || x.subtitle || x.text || (Array.isArray(x.bullets) ? x.bullets.slice(0, 3).join("; ") : "") || "").trim(), 220), imageQuery: str(String(x.imageQuery || "").trim(), 80) };
    }).filter((x) => x.title);
    if (o.length) { o[0].layout = "cover"; if (o.length > 2) o[o.length - 1].layout = "closing"; }
    o.slice(1, -1).forEach((x) => { if (x.layout === "cover" || x.layout === "closing") x.layout = "section"; });
    return { title: str(String((out && (out.title || out.titulo)) || "").trim(), 160), slides: o };
  }
  async function aiOutline(req, signal, onText) {
    const quizOk = wantsQuiz(req);
    const prompt = "Você vai planejar o ROTEIRO de uma apresentação de slides para uma aula (ainda não escreva o texto dos slides).\n" + reqContext(req, quizOk) +
      "\nREGRAS DO ROTEIRO: exatamente " + req.count + " slides. O 1º é a capa (\"cover\") e o último é o encerramento (\"closing\"). Siga uma progressão didática: abertura que desperta a curiosidade (pergunta, situação do cotidiano ou curiosidade) → conceitos principais, um por slide, do mais simples ao mais complexo → exemplos e aplicações do dia a dia → " + (quizOk ? "quiz → " : "") + "síntese do que foi aprendido → encerramento. Cada slide tem UMA ideia clara. Títulos curtos e concretos (até 7 palavras; nada de \"Introdução\" ou \"Conclusão\" genéricos). Escolha o layout pelo conteúdo e varie (nunca o mesmo três vezes seguidas): section para abrir partes, list para tópicos, two/compare para contrastes, timeline para processos e datas, stats para números reais, cards para 3 ou 4 ideias-chave, quote para uma frase marcante de um autor real, image para algo que se vê." +
      (AV.Saber ? "\n" + AV.Saber.guide("slides") : "") +
      "\nFormato JSON: {\"title\":título da apresentação,\"slides\":[{\"layout\":um de [\"cover\",\"section\",\"text\",\"list\",\"two\",\"image\",\"quote\",\"compare\",\"timeline\",\"stats\",\"cards\"" + (quizOk ? ",\"quiz\"" : "") + ",\"closing\"],\"title\":título do slide,\"ideia\":o que o slide vai mostrar, em uma frase,\"imageQuery\":2 a 4 palavras em inglês para buscar uma foto ou ilustração (ou \"\")}]}";
    const out = await AV.AI.json(prompt, { tier: "complex", lang: req.lang, signal, onText });
    const o = normalizeOutline(out, quizOk);
    if (o.slides.length < 3) throw Object.assign(new Error("A IA não montou o roteiro. Tente de novo."), { code: "empty" });
    return o;
  }
  async function aiReviseOutline(outline, ask, req, signal) {
    const quizOk = wantsQuiz(req) || /quiz|pergunt|quest/i.test(ask);
    const out = await AV.AI.json("Este é o roteiro de uma apresentação de slides para uma aula.\n" + reqContext(Object.assign({}, req, { quiz: quizOk }), quizOk) + "\nROTEIRO ATUAL (JSON): " + JSON.stringify(outline.slides) +
      "\nO professor pediu este ajuste: \"" + String(ask).slice(0, 800) + "\". Faça exatamente o ajuste pedido e mantenha o resto (mesma ordem e títulos, a não ser que o pedido mude isso). Capa no início e encerramento no fim. Devolva o roteiro completo no mesmo formato: {\"title\":\"" + String(outline.title || req.topic).replace(/"/g, "'") + "\",\"slides\":[{\"layout\",\"title\",\"ideia\",\"imageQuery\"}]}", { tier: "complex", lang: req.lang, signal });
    const o = normalizeOutline(out, quizOk);
    if (o.slides.length < 3) throw Object.assign(new Error("A IA não conseguiu ajustar o roteiro. Tente de outro jeito."), { code: "empty" });
    if (!o.title) o.title = outline.title;
    return o;
  }
  /* ----- 2) revisão de qualidade: acha slides fracos e pede à IA para refazer só eles ----- */
  const words = (s) => String(s || "").split(/\s+/).filter(Boolean).length;
  function slideIssues(c, quizOk) {
    const out = [];
    if (!c.title) out.push("sem título");
    if (COVERISH.includes(c.layout)) return out;
    if (["list", "image"].includes(c.layout) && c.bullets.length < 2 && !c.text && !(c.layout === "image" && c.items.length)) out.push("sem conteúdo: precisa de 3 a 5 tópicos curtos");
    if (c.layout === "text" && !c.text && c.bullets.length < 2) out.push("sem texto");
    if (["two", "compare"].includes(c.layout) && (!c.left.bullets.length || !c.right.bullets.length)) out.push("as duas colunas precisam de título e 2 a 4 tópicos cada");
    if (c.layout === "quote" && !c.quote) out.push("citação vazia");
    if (c.layout === "quiz" && (c.options.length < 3 || c.answer == null || c.answer < 0 || c.answer >= c.options.length)) out.push(quizOk ? "quiz precisa de 4 alternativas e o índice da resposta correta" : "quiz não foi pedido: transforme em tópicos");
    if (c.bullets.some((b) => words(b) > 16) || c.left.bullets.concat(c.right.bullets).some((b) => words(b) > 14)) out.push("tópicos longos demais: no máximo 12 palavras cada");
    if (c.text && words(c.text) > 45) out.push("texto longo demais para um slide");
    if (!c.notes || words(c.notes) < 8) out.push("faltam as notas do apresentador (2 a 4 frases)");
    return out;
  }
  async function repairSlides(specs, req, quizOk, signal) {
    const bad = specs.map((c, i) => ({ i, c, issues: slideIssues(c, quizOk) })).filter((x) => x.issues.length);
    /* só notas faltando em poucos slides não vale uma nova chamada */
    if (!bad.length || bad.every((x) => x.issues.length === 1 && /notas/.test(x.issues[0])) && bad.length <= 2) return 0;
    const ask = bad.slice(0, 12).map((x) => ({ n: x.i + 1, problemas: x.issues, slide: { layout: x.c.layout, title: x.c.title, subtitle: x.c.subtitle, text: x.c.text, bullets: x.c.bullets, left: x.c.left, right: x.c.right, items: x.c.items, quote: x.c.quote, author: x.c.author, options: x.c.options, answer: x.c.answer, notes: x.c.notes } }));
    let out;
    try {
      out = await AV.AI.json("Revise slides de uma apresentação para uma aula.\n" + reqContext(req, quizOk) + "\nEstes slides têm problemas. Corrija cada um mantendo o layout e o assunto (a não ser que o problema peça outra coisa), com conteúdo correto e adequado à turma. Slides com problema (JSON): " + JSON.stringify(ask) +
        "\nDevolva SOMENTE os slides corrigidos, na mesma ordem e com o mesmo \"n\": {\"slides\":[{\"n\":número,\"layout\",\"title\",\"subtitle\",\"text\",\"bullets\",\"left\",\"right\",\"items\",\"quote\",\"author\"" + (quizOk ? ",\"options\",\"answer\"" : "") + ",\"notes\"}]}", { tier: "complex", lang: req.lang, signal });
    } catch (e) { if (signal && signal.aborted) throw e; return 0; }
    const fixed = Array.isArray(out && out.slides) ? out.slides : [];
    /* sem "n" e com outra quantidade não dá para saber qual slide foi corrigido: mantém os originais */
    const hasN = fixed.length && fixed.every((f) => f && Number.isInteger(+f.n));
    if (!hasN && fixed.length !== ask.length) return 0;
    let n = 0;
    fixed.forEach((f, k) => {
      const idx = Number.isInteger(+(f && f.n)) && +f.n >= 1 && +f.n <= specs.length ? +f.n - 1 : (ask[k] ? ask[k].n - 1 : -1);
      if (idx < 0 || !specs[idx]) return;
      const old = specs[idx];
      const c = normalizeAI({ slides: [Object.assign({ layout: old.layout, imageQuery: old.imageQuery }, f)] }, 1, quizOk, true)[0];
      if (!c) return;
      if (slideIssues(c, quizOk).length <= slideIssues(old, quizOk).length) { c.image = old.image; specs[idx] = c; n++; }
    });
    return n;
  }
  /* ----- 3) imagens: fotos com licença livre; se faltar (ou se o professor preferir), ilustração criada por IA ----- */
  async function blobToData(b) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); }); }
  async function genIllustration(query, signal) {
    if (typeof AV.genImageUrl !== "function") return null;
    const url = AV.genImageUrl(query + ", clean flat educational illustration for a school slide, vibrant colors, no text, no letters, no watermark", { w: 1280, h: 800, seed: Math.floor(Math.random() * 1e6) });
    const ctrl = new AbortController(), stop = () => ctrl.abort(); signal && signal.addEventListener("abort", stop);
    const t = setTimeout(stop, 45000);
    try {
      const r = await fetch(url, { signal: ctrl.signal, credentials: "omit", referrerPolicy: "no-referrer" });
      if (!r.ok) return null;
      const b = await r.blob(); if (!/^image\/(png|jpe?g|webp)$/.test(b.type) || b.size > 6e6) return null;
      const data = await blobToData(b);
      return okSrc(data) ? { data, title: query, credit: "Ilustração criada por IA", license: "", source: "", ai: true } : null;
    } catch (e) { if (signal && signal.aborted) throw e; return null; } finally { clearTimeout(t); signal && signal.removeEventListener("abort", stop); }
  }
  async function fillImages(specs, req, signal, step, live) {
    const mode = req.imgMode || "ambas";
    const want = specs.filter((c) => !COVERISH.includes(c.layout) && c.layout !== "quiz" && (c.imageQuery || c.layout === "image")).slice(0, 10);
    want.forEach((c) => { if (!c.imageQuery) c.imageQuery = String(c.title || req.topic).slice(0, 60); });
    let done = 0;
    const one = async (c) => {
      let im = null;
      if (mode !== "ia" && typeof AV.findImages === "function") {
        for (const q of [c.imageQuery, c.imageQuery.split(/\s+/).slice(0, 2).join(" ")].filter((q, k, a) => q && a.indexOf(q) === k)) {
          try { const res = await AV.findImages(q, 1, signal); im = res && res[0] && okSrc(res[0].data) ? res[0] : null; } catch (e) { if (signal.aborted || (e && e.name === "AbortError")) throw e; }
          if (im) break;
        }
      }
      if (!im && mode !== "fotos") im = await genIllustration(c.imageQuery, signal);
      done++; step("Imagens " + done + "/" + want.length + "…", 0.62 + (0.3 * done) / want.length);
      if (!im) return;
      const sz = await imgSize(im.data);
      const credit = im.ai ? "Ilustração criada por IA" : ["Imagem: " + str(im.credit || "autor desconhecido", 120), str(im.license, 60), "Wikimedia Commons"].filter(Boolean).join(" · ");
      c.image = { src: im.data, iw: sz.iw, ih: sz.ih, credit, caption: str(im.title || im.caption, 200) };
      if (c.layout !== "image") { if (!c.text) c.text = bl(c.bullets) || bl(c.left.bullets.concat(c.right.bullets)) || bl(c.items.map((it) => it.t + (it.d ? ": " + it.d : ""))); c.layout = "image"; }
      c.notes = (c.notes ? c.notes + "\n\n" : "") + (im.ai ? "Imagem: ilustração criada por IA a partir de \"" + c.imageQuery + "\" (confira os detalhes antes de apresentar)." : "Fonte da imagem: " + [im.title || im.caption, im.credit, im.license].filter(Boolean).map((x) => str(x, 200)).join(" — ") + (im.source && /^https?:/i.test(im.source) ? " (" + AV.safeUrl(im.source) + ")" : ""));
    };
    if (want.length && live) live.stage("img");
    /* até 3 ao mesmo tempo */
    const queue = want.slice();
    await Promise.all([0, 1, 2].map(async () => { while (queue.length) { if (signal.aborted) throw Object.assign(new Error("Geração cancelada."), { name: "AbortError" }); await one(queue.shift()); } }));
  }
  async function aiDeck(req, signal, step, live, outline) {
    const quizOk = wantsQuiz(req);
    const plan = outline && outline.slides && outline.slides.length >= 3 ? outline.slides : null;
    const count = plan ? plan.length : req.count;
    const spec = '{"title":string,"slides":[{"layout":um de ["cover","section","text","list","two","image","quote","compare","timeline","stats","cards"' + (quizOk ? ',"quiz"' : "") + ',"closing"],"title":título curto (até 8 palavras),"subtitle":string (capa/seção/encerramento),"text":no máximo 2 frases curtas (layouts text/image),"bullets":[3 a 5 itens de até 10 palavras] (layout list ou image),"left":{"title":string,"bullets":[...]},"right":{"title":string,"bullets":[...]} (layouts two/compare),"items":[{"t":rótulo curto,"d":descrição curta (até 10 palavras),"e":um emoji}] (timeline: 3 a 5 etapas em ordem; stats: 2 a 4 números grandes com o que significam, só com dados corretos; cards: 3 ou 4 ideias-chave com emoji),"quote":string,"author":string (layout quote),' + (quizOk ? '"options":[4 alternativas],"answer":índice 0-3 (layout quiz),' : "") + '"notes":notas do apresentador (2 a 4 frases: o que o professor explica, exemplos e perguntas para a turma),"imageQuery":2 a 4 palavras em inglês para buscar uma foto ou ilustração com licença livre, ou ""}]}';
    const prompt = "Crie uma apresentação de slides para uma aula.\n" + reqContext(req, quizOk) +
      (plan ? "\nROTEIRO APROVADO PELO PROFESSOR — siga EXATAMENTE (mesma ordem, mesmos títulos e layouts, um slide por linha):\n" + plan.map((x, i) => (i + 1) + ". [" + x.layout + "] " + x.title + (x.ideia ? " — " + x.ideia : "") + (x.imageQuery ? " (imagem: " + x.imageQuery + ")" : "")).join("\n") : "") +
      "\nREGRAS: exatamente " + count + " slides. O primeiro é a capa (layout \"cover\") e o último é o encerramento (\"closing\")." + (plan ? "" : " Escolha o layout pelo conteúdo e VARIE (nunca o mesmo layout três vezes seguidas): seção para abrir partes, lista para tópicos, duas colunas ou comparação para contrastes, linha do tempo para processos e datas, números (stats) para dados, cartões para ideias-chave, citação para frases marcantes, imagem e texto para algo que se vê.") +
      " Slide não é apostila: pouco texto, frases curtas e palavras-chave; a explicação completa vai nas notas do apresentador. Preencha TODOS os campos do layout de cada slide (nenhum slide vazio). Conteúdo correto, atualizado e adequado à faixa etária; não invente dados, datas nem citações." +
      " Use \"imageQuery\" nos slides que ficam melhores com uma foto ou ilustração real (prefira o layout \"image\" nesses slides)." +
      (AV.Saber ? "\n" + AV.Saber.guide("slides") : "") + "\nFormato JSON: " + spec;
    step("Escrevendo os slides com a IA…", 0.12); live && live.stage("write");
    let wrote = false;
    const out = await AV.AI.json(prompt, { tier: "complex", lang: req.lang, signal, onText: live ? (u) => { if (!wrote) { wrote = true; live.stage("write"); } live.text(u && u.text != null ? u.text : u); } : undefined });
    const specs = normalizeAI(out, count, quizOk);
    if (specs.length < 2) throw Object.assign(new Error("A IA não montou os slides. Tente de novo."), { code: "empty" });
    /* slides que faltaram no roteiro aprovado entram para a revisão completar */
    if (plan && specs.length < plan.length) {
      const closing = specs[specs.length - 1].layout === "closing" ? specs.pop() : null;
      for (let i = specs.length; i < plan.length - (closing ? 1 : 0); i++) specs.push(normalizeAI({ slides: [{ layout: plan[i].layout === "closing" ? "list" : plan[i].layout, title: plan[i].title, imageQuery: plan[i].imageQuery }] }, 1, quizOk, true)[0]);
      if (closing) specs.push(closing);
    }
    if (plan) specs.forEach((c, i) => { if (!c.imageQuery && plan[i] && plan[i].imageQuery) c.imageQuery = plan[i].imageQuery; });
    step("Revisando a qualidade dos slides…", 0.5); live && live.stage("review");
    const fixedN = await repairSlides(specs, req, quizOk, signal);
    const th = theme(req.theme);
    if (req.images && req.imgMode !== "nenhuma") await fillImages(specs, req, signal, step, live);
    step("Montando a apresentação…", 0.95); live && live.stage("design");
    const deck = newDeck(req.theme, str(out && out.title, 160) || (outline && outline.title) || req.topic);
    deck.lang = req.lang; deck.bncc = req.codes || []; deck.level = req.level || ""; deck.subject = req.subject || "";
    deck.slides = specs.map((c) => { if (c.layout === "image" && !c.image) c.image = null; return build(c.layout, c, th, c.notes); });
    deck.aiReview = { fixed: fixedN };
    return deck;
  }

  /* ---------------- modo apresentação ---------------- */
  function present(deck, start, host) {
    let i = clamp(start || 0, 0, deck.slides.length - 1), showNotes = false, reduced = reduceMotion(), cur = null, busy = false, k = 1;
    const prev = document.activeElement;
    const stage = h("div", { class: "sl-pstage", "data-notr": "" });
    const notes = h("div", { class: "sl-pnotes", hidden: true, "aria-live": "polite" });
    const counter = h("span", { class: "sl-pcount", "aria-live": "polite" });
    const nb = h("button", { class: "btn sm", "aria-pressed": "false", onclick: () => { showNotes = !showNotes; nb.setAttribute("aria-pressed", String(showNotes)); notes.hidden = !showNotes; fit(); } }, "Notas");
    const rb = h("button", { class: "btn sm", "aria-pressed": String(reduced), title: "Troca as animações por um esmaecer curto", onclick: () => { reduced = !reduced; rb.setAttribute("aria-pressed", String(reduced)); show(i, 0, true); } }, "Reduzir movimento");
    const ov = h("div", { class: "sl-present", role: "dialog", "aria-modal": "true", "aria-label": "Apresentação: " + deck.title, tabindex: "-1" },
      stage, notes,
      h("div", { class: "sl-pbar" },
        h("button", { class: "btn sm icon", "aria-label": "Voltar", onclick: () => back() }, AV.icon("back")), counter,
        h("button", { class: "btn sm icon sl-flip", "aria-label": "Avançar", onclick: () => next() }, AV.icon("back")),
        nb, rb, h("span", { class: "spacer" }),
        h("button", { class: "btn sm", onclick: () => close() }, AV.icon("x"), "Sair")));
    function fit() {
      const bar = 56 + (showNotes ? notes.offsetHeight : 0); k = Math.max(0.05, Math.min(ov.clientWidth / W, (ov.clientHeight - bar) / H));
      stage.style.width = W * k + "px"; stage.style.height = H * k + "px";
      stage.querySelectorAll(".sl-pslot>.sl-slide").forEach((n) => { n.style.transform = "scale(" + k + ")"; });
    }
    function slot(idx, done) {
      const s = deck.slides[idx], node = renderSlide(s, { present: true }), el = h("div", { class: "sl-pslot" }, node);
      node.style.transform = "scale(" + k + ")"; stage.appendChild(el);
      return { el, s, pl: SlidePlayer(node, s, { reduced, done }) };
    }
    function show(idx, dir, keep) {
      const old = cur, s = deck.slides[idx], nx = slot(idx, dir < 0 || keep);
      let name = dir > 0 ? s.transition : dir < 0 ? (deck.slides[idx + 1] || {}).transition || "none" : "none", dur = dir > 0 ? s.tdur : (deck.slides[idx + 1] || {}).tdur || 0.6;
      if (reduced && name !== "none") { name = "fade"; dur = 0.25; }
      cur = nx; counter.textContent = (idx + 1) + " / " + deck.slides.length;
      notes.textContent = s.notes || AV.t("Sem notas neste slide.");
      if (!old || name === "none") { if (old) { old.pl.destroy(); old.el.remove(); } nx.pl.start(); return; }
      busy = true;
      runTransition(old.el, nx.el, name, dur || 0.6, dir < 0 ? -1 : 1, () => { old.pl.destroy(); old.el.remove(); busy = false; nx.pl.start(); });
    }
    function next() { if (busy || !cur) return; if (cur.pl.next()) return; if (i >= deck.slides.length - 1) return; busy = true; cur.pl.exit(() => { busy = false; i++; show(i, 1); }); }
    function back() { if (busy || !cur) return; if (cur.pl.prev()) return; if (i <= 0) return; i--; show(i, -1); }
    function close() {
      document.removeEventListener("keydown", onKey, true); ro && ro.disconnect(); if (cur) cur.pl.destroy();
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      ov.remove(); if (prev && prev.focus && prev.isConnected) prev.focus();
    }
    const onKey = (e) => {
      if (!ov.isConnected) return;
      const key = e.key;
      if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(key)) { if (e.target.closest && e.target.closest(".sl-pbar button") && (key === " " || key === "Enter")) return; e.preventDefault(); e.stopPropagation(); next(); }
      else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(key)) { e.preventDefault(); e.stopPropagation(); back(); }
      else if (key === "Home") { e.preventDefault(); i = 0; show(0, 0); }
      else if (key === "End") { e.preventDefault(); i = deck.slides.length - 1; show(i, 0, true); }
      else if (key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
      else if (key.toLowerCase() === "n") nb.click();
    };
    stage.addEventListener("click", (e) => { if (!e.target.closest("a")) next(); });
    document.addEventListener("keydown", onKey, true);
    (host || document.body).appendChild(ov);
    const ro = "ResizeObserver" in window ? new ResizeObserver(fit) : null; ro && ro.observe(ov);
    fit(); show(i, 0); ov.focus();
    if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {});
    return { close, next, back, get index() { return i; }, get step() { return cur ? cur.pl.step : 0; } };
  }

  /* ---------------- abertura externa ---------------- */
  let pendingPreset = null;
  AV.openSlidesAI = function (preset) {
    pendingPreset = Object.assign({}, preset || {});
    if (location.hash === "#slides") AV.route(); else AV.go("slides");
  };
  AV.slides = { build, extract, cleanDeck, toPPTX, toPDF, toPNG, toWebM, slideCanvas, renderSlide, LAYOUTS, SHAPES, ANIM_IN, PAGE_PRESETS, TRANSITIONS, magic, applyPreset, schedule, store: DeckStore, fromTemplate, present: (d, i) => present(cleanDeck(d), i), mini, ANIM_OUT, ANIM_LOOP, fx: { inState, outState, loopState, transFrame, shapePath } };

  /* ================= página #slides ================= */
  AV.views.slides = {
    title: "Slides e apresentações",
    render(main) {
      const root = h("div", { class: "wrap sl-gal", style: { maxWidth: "1300px" } });
      main.appendChild(root);
      let editor = null, ctrl = null;
      const preset = pendingPreset; pendingPreset = null;
      drawGallery();
      const reopen = AV.LS.get("deckOpen", null);
      if (!preset && reopen) { const d = DeckStore.get(reopen); if (d) openEditor(d); else AV.LS.del("deckOpen"); }

      function drawGallery() {
        clearBox(root);
        const blank = () => { const d = newDeck("minimal", "Minha apresentação"); d.slides = [build("cover", { title: "Título da apresentação", subtitle: "Subtítulo" }, theme("minimal"))]; DeckStore.save(d); openEditor(d); };
        root.append(AV.pageHead("Slides e apresentações", "Apresentações bonitas para a aula: comece com a IA, com um modelo pronto ou em branco. Edite no estúdio, anime, apresente em tela cheia e exporte para PowerPoint, PDF, imagem ou vídeo.", "slides", "violet"),
          h("div", { class: "sl-quick" },
            h("button", { class: "sl-qcard", onclick: () => { const f = document.getElementById("sl-topic"); f && (f.scrollIntoView({ block: "center" }), f.focus()); } }, h("span", { class: "sl-qi a" }, ico(IC.ia)), h("b", null, "Criar com IA"), h("span", null, "Tema + turma, a IA monta tudo")),
            h("button", { class: "sl-qcard", onclick: blank }, h("span", { class: "sl-qi b" }, AV.icon("plus")), h("b", null, "Apresentação em branco"), h("span", null, "Comece do zero")),
            h("button", { class: "sl-qcard", onclick: () => { const s = root.querySelector("section[aria-label='Modelos prontos']"); s && s.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth" }); } }, h("span", { class: "sl-qi c" }, ico(IC.tpl)), h("b", null, "Ver modelos prontos"), h("span", null, (AV.SLIDE_MODELOS || []).length + " modelos com design profissional"))));
        root.append(aiCard());
        const mine = DeckStore.list();
        if (mine.length) root.append(h("section", { class: "sl-sec", "aria-label": "Minhas apresentações" }, h("div", { class: "sl-sechead" }, h("h2", null, "Minhas apresentações"), h("span", { class: "chip" }, String(mine.length))), h("div", { class: "sl-grid sl-mine" }, mine.map((d) => mineCard(cleanDeck(d))))));
        const cats = ["Todos"].concat([...new Set((AV.SLIDE_MODELOS || []).map((t) => t.cat))]);
        const grid = h("div", { class: "sl-grid sl-tpls" });
        const q = h("input", { class: "in sl-search", id: "sl-search", type: "search", placeholder: "Buscar modelos: revisão, mapa mental, quiz…", "aria-label": "Buscar modelos prontos" });
        let cat = "Todos";
        const chips = h("div", { class: "chips sl-chips", role: "group", "aria-label": "Categorias de modelos" }, cats.map((c, i) => h("button", { type: "button", class: "chip", "aria-pressed": i === 0 ? "true" : "false", onclick: (e) => { chips.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); cat = c; fill(); } }, c)));
        const count = h("p", { class: "small muted", "aria-live": "polite" });
        const fill = () => {
          clearBox(grid); const k = q.value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
          const list = (AV.SLIDE_MODELOS || []).filter((t) => (cat === "Todos" || t.cat === cat) && (!k || (t.title + " " + t.desc + " " + t.cat).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(k)));
          list.forEach((t) => grid.appendChild(tplCard(t)));
          count.textContent = list.length ? list.length + " " + AV.t(list.length > 1 ? "modelos" : "modelo") : AV.t("Nenhum modelo encontrado. Tente outra palavra.");
        };
        q.addEventListener("input", AV.debounce(fill, 150));
        fill();
        root.append(h("section", { class: "sl-sec", "aria-label": "Modelos prontos" }, h("div", { class: "sl-sechead" }, h("h2", null, "Modelos prontos"), h("span", { class: "spacer" }), q), chips, count, grid));
      }
      /* miniatura responsiva e preguiçosa */
      function fluid(make, bg) {
        const box = h("div", { class: "sl-mini sl-fluid", "aria-hidden": "true", style: { background: bg || "#E5E7EB" } });
        const go = () => { const m = make(); box.replaceWith(m); m.style.background = bg || ""; };
        if (!("IntersectionObserver" in window)) { setTimeout(go); return box; }
        const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: "300px" }); io.observe(box);
        return box;
      }
      function tplCard(t) {
        const use = () => { const d = fromTemplate(t); DeckStore.save(d); openEditor(d); };
        return h("article", { class: "sl-card" },
          h("button", { class: "sl-thumbbtn", "aria-label": "Visualizar o modelo " + t.title, onclick: () => previewTpl(t, use) }, fluid(() => mini(tplCover(t)), bgBase(theme(t.theme).cover)), h("span", { class: "sl-cnt" }, t.slides.length + " slides"), t.anim ? h("span", { class: "sl-cnt sl-canim" }, ico(IC.anim), "animado") : null),
          h("div", { class: "sl-cbody" }, h("span", { class: "sl-ccat" }, t.cat), h("h3", null, t.title), h("p", null, t.desc),
            h("div", { class: "row" }, h("button", { class: "btn sm pri", onclick: use }, "Usar modelo"), h("button", { class: "btn sm ghost", onclick: () => previewTpl(t, use) }, AV.icon("eye"), "Visualizar"))));
      }
      function previewTpl(t, use) {
        const d = fromTemplate(t); let i = 0;
        const big = h("div", { class: "sl-pvbig" }), cap = h("p", { class: "small muted", "aria-live": "polite" });
        const strip2 = h("div", { class: "sl-pvstrip", role: "list" });
        const show = (k) => { i = clamp(k, 0, d.slides.length - 1); clearBox(big); big.appendChild(mini(d.slides[i])); cap.textContent = "Slide " + (i + 1) + " de " + d.slides.length + " · " + ((LAYOUTS.find((l) => l[0] === d.slides[i].layout) || ["", ""])[1]); strip2.querySelectorAll("button").forEach((b, n) => b.setAttribute("aria-current", String(n === i))); };
        d.slides.forEach((s, k) => strip2.appendChild(h("button", { role: "listitem", "aria-label": "Slide " + (k + 1), onclick: () => show(k) }, lazy(120, () => mini(s, 120), bgBase(s.bg)))));
        const dlg = AV.dialog(t.title, h("div", { class: "sl-pvwrap" },
          h("div", { class: "sl-pvmain" }, h("button", { class: "btn icon sl-pvnav", "aria-label": "Slide anterior", onclick: () => show(i - 1) }, ico("M15 6l-6 6 6 6")), big, h("button", { class: "btn icon sl-pvnav", "aria-label": "Próximo slide", onclick: () => show(i + 1) }, ico("M9 6l6 6-6 6"))),
          cap, strip2,
          h("div", { class: "sl-pvfoot" }, h("div", null, h("span", { class: "sl-ccat" }, t.cat), h("p", { class: "muted" }, t.desc), h("p", { class: "small muted" }, "Estilo " + theme(t.theme).name + (t.anim ? " · com animações" : ""))),
            h("div", { class: "row end" }, h("button", { class: "btn", onclick: () => dlg.close() }, "Fechar"), h("button", { class: "btn pri", onclick: () => { dlg.close(); use(); } }, "Usar este modelo")))), { large: true });
        dlg.el.classList.add("sl-pvdlg");
        dlg.el.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") show(i + 1); else if (e.key === "ArrowLeft") show(i - 1); });
        show(0);
      }
      function mineCard(d) {
        const open = () => openEditor(d);
        const menu = h("details", { class: "sl-cmenu" }, h("summary", { class: "btn sm icon ghost", "aria-label": "Mais ações para " + d.title }, ico(IC.more)),
          h("div", { class: "sl-popm" },
            h("button", { class: "btn sm ghost", onclick: open }, "Abrir"),
            h("button", { class: "btn sm ghost", onclick: () => { const c = cleanDeck(AV.clone(d)); c.id = AV.uid(); c.title = d.title + " (cópia)"; c.created = Date.now(); DeckStore.save(c); drawGallery(); AV.toast("Cópia criada."); } }, "Duplicar"),
            h("button", { class: "btn sm ghost", onclick: () => { const inp = h("input", { class: "in", value: d.title, "aria-label": "Novo nome", "data-notr": "" }); const dl = AV.dialog("Renomear apresentação", h("div", { style: { display: "grid", gap: "12px" } }, inp, h("div", { class: "row end" }, h("button", { class: "btn", onclick: () => dl.close() }, "Cancelar"), h("button", { class: "btn pri", onclick: () => { d.title = str(inp.value.trim(), 200) || d.title; DeckStore.save(d); dl.close(); drawGallery(); } }, "Salvar")))); } }, "Renomear"),
            h("button", { class: "btn sm ghost danger", onclick: async () => { if (await AV.confirm("Excluir apresentação?", "\"" + d.title + "\" será apagada deste navegador.", "Excluir")) { DeckStore.remove(d.id); drawGallery(); } } }, "Excluir")));
        return h("article", { class: "sl-card sl-mcard2" },
          h("button", { class: "sl-thumbbtn", "aria-label": "Abrir " + d.title, onclick: open }, fluid(() => mini(d.slides[0]), bgBase(d.slides[0].bg)), h("span", { class: "sl-cnt" }, d.slides.length + " slides")),
          h("div", { class: "sl-cbody row" }, h("div", { style: { flex: 1, minWidth: 0 } }, h("h3", { "data-notr": "" }, d.title), h("p", { class: "small muted" }, AV.t("Editado em") + " " + AV.fmtDate(d.updated))), menu));
      }
      function aiCard() {
        const pre = preset || {};
        const topic = h("input", { class: "in", id: "sl-topic", placeholder: "Ex.: 10 slides sobre a Revolução Industrial para o 8º ano, com quiz no final", value: pre.request && pre.request.length < 300 ? pre.request : pre.topic || "", maxlength: 600 });
        const picker = AV.bnccPicker ? AV.bnccPicker({ level: pre.level, subject: pre.subject, topic: pre.topic || "", codes: pre.bncc || pre.codes }) : null;
        const cnt = clamp(+pre.count || 8, 5, 15);
        const touched = new Set();
        const count = h("select", { class: "in", id: "sl-count", onchange: (e) => e.isTrusted && touched.add("count") }, Array.from({ length: 16 }, (_, k) => k + 5).map((n) => h("option", { value: n, selected: n === cnt }, n + " slides")));
        const style = h("select", { class: "in", id: "sl-style" }, h("option", { value: "auto" }, "Automático (combina com o tema)"), Object.keys(DATA().THEMES).map((k) => h("option", { value: k }, DATA().THEMES[k].name)));
        const lang = h("select", { class: "in", id: "sl-lang", "data-notr": "", onchange: (e) => e.isTrusted && touched.add("lang") }, Object.keys(AV.LANGS).map((k) => h("option", { value: k, selected: k === (pre.lang || AV.lang()) }, AV.LANGS[k][2] + " " + AV.LANGS[k][0])));
        const hasImg = typeof AV.findImages === "function" || typeof AV.genImageUrl === "function";
        const imgs = h("input", { type: "checkbox", id: "sl-img", checked: hasImg && pre.images !== false, disabled: !hasImg, onchange: (e) => { if (e.isTrusted) touched.add("img"); imgModeBox.hidden = !imgs.checked; } });
        const imgMode = h("select", { class: "in sm", id: "sl-imgmode", "aria-label": "Tipo de imagem" },
          h("option", { value: "ambas" }, "Fotos com licença livre; se faltar, ilustração criada por IA"),
          h("option", { value: "fotos" }, "Só fotos com licença livre (com crédito)"),
          h("option", { value: "ia" }, "Ilustrações criadas por IA"));
        const imgModeBox = h("div", { class: "sl-imgmode", hidden: !imgs.checked }, imgMode);
        const outlineChk = h("input", { type: "checkbox", id: "sl-outline", checked: pre.outline !== false });
        const extra = h("textarea", { class: "in", id: "sl-extra", rows: 2, placeholder: "Ex.: com um quiz no final; linguagem bem simples; incluir exemplos do dia a dia" }, pre.request ? "" : pre.extra || "");
        const understood = h("div", { class: "sl-understood", "aria-live": "polite" });
        const status = h("p", { class: "small", "aria-live": "polite" });
        const bar = h("div", { class: "sl-prog" }, h("i"));
        const cancel = h("button", { class: "btn sm", type: "button", onclick: () => ctrl && ctrl.abort() }, AV.icon("x"), "Cancelar");
        const liveBox = h("div", { class: "sl-livebox", hidden: true, "aria-live": "polite" });
        const prog = h("div", { class: "sl-progbox", hidden: true }, status, bar, liveBox, cancel);
        const outlineBox = h("div", { class: "sl-outline", hidden: true });
        const go = h("button", { class: "btn pri", id: "sl-go", onclick: () => run() }, AV.icon("sparkle"), "Criar apresentação com IA");
        const showcase = ["mapa-seres-vivos", "infografico-agua"].map((id) => (AV.SLIDE_MODELOS || []).find((t) => t.id === id)).filter(Boolean);
        /* "Entendi": mostra o que foi compreendido do pedido e ajusta o formulário (sem desfazer escolhas feitas à mão) */
        let parsed = AV.slidesParse(topic.value);
        const understand = () => {
          parsed = AV.slidesParse(topic.value);
          if (picker) picker.setTopic(parsed.topic || topic.value);
          if (parsed.count && !touched.has("count")) count.value = String(clamp(parsed.count, 5, 20));
          if (parsed.lang && !touched.has("lang")) lang.value = parsed.lang;
          if (parsed.images !== undefined && !touched.has("img") && hasImg) { imgs.checked = parsed.images; imgModeBox.hidden = !imgs.checked; }
          if (picker && parsed.level && picker.setLevel) picker.setLevel(parsed.level, parsed.subject);
          clearBox(understood);
          if (!topic.value.trim()) return;
          const chips = [["Tema", parsed.topic], ["", count.value + " slides"], ["", parsed.level], ["", parsed.subject], ["", parsed.quiz === true ? "com quiz" : parsed.quiz === false ? "sem quiz" : ""], ["", !imgs.checked ? "sem imagens" : "com imagens"], ["", lang.value !== AV.lang() ? AV.LANGS[lang.value][0] : ""]].filter((c) => c[1]);
          understood.append(h("b", null, AV.t("Entendi:")), ...chips.map((c) => h("span", { class: "chip" }, c[0] ? h("i", null, AV.t(c[0]) + ": ") : null, c[1])));
        };
        topic.addEventListener("input", AV.debounce(understand, 250));
        const card = h("section", { class: "sl-ai", id: "sl-ai", "aria-labelledby": "sl-ai-h" },
          h("div", { class: "sl-aiart", "aria-hidden": "true" }, showcase.map((t, i) => h("div", { class: "sl-aist s" + i }, fluid(() => mini(fromTemplate(t).slides[1]), bgBase(theme(t.theme).bg)))),
            h("ul", { class: "sl-aiul" }, ["Entende o pedido escrito do seu jeito", "Roteiro para você revisar antes", "Revisão automática de cada slide", "Alinhada às habilidades da BNCC", "Notas do apresentador e imagens com crédito"].map((x) => h("li", null, ico("M5 12l4 4 10-10"), x)))),
          h("div", { class: "sl-aiform" },
            h("span", { class: "sl-kick" }, ico(IC.ia), "Estúdio com IA"),
            h("h2", { id: "sl-ai-h" }, "Criar apresentação com IA"),
            h("p", { class: "muted" }, "Escreva o pedido do seu jeito: tema, turma, quantidade de slides, se quer quiz ou imagens. A IA monta o roteiro para você revisar, escreve slides enxutos alinhados à BNCC, revisa cada um e monta tudo com o estilo visual que você preferir."),
            h("label", { class: "f" }, "O que você quer apresentar? *", topic), understood,
            picker ? picker.el : null,
            h("div", { class: "form" }, h("label", { class: "f" }, "Número de slides", count), h("label", { class: "f" }, "Estilo visual", style), h("label", { class: "f" }, "Idioma", lang)),
            h("label", { class: "check" }, imgs, hasImg ? "Colocar imagens nos slides" : "Imagens (indisponíveis nesta versão: envie suas imagens no editor)"), imgModeBox,
            h("label", { class: "check" }, outlineChk, "Mostrar o roteiro para eu revisar antes de escrever os slides"),
            h("label", { class: "f" }, "Pedidos extras (opcional)", extra),
            h("div", { class: "row" }, go), prog, outlineBox));
        setTimeout(understand, 0);
        if (preset) setTimeout(() => { card.scrollIntoView({ block: "start" }); (topic.value ? go : topic).focus(); }, 60);
        /* preset.autostart: quem chamou já validou tema e BNCC; começa assim que a BNCC carregar */
        if (preset && preset.autostart && topic.value.trim()) { let tries = 0; const wait = () => { if (!card.isConnected) return; const r = picker ? picker.read() : { ok: true }; if (r.ok || ++tries >= 40) run(); else setTimeout(wait, 150); }; setTimeout(wait, 150); }
        function busy(on) { go.disabled = on; prog.hidden = !on; if (!on) { liveBox.hidden = true; clearBox(liveBox); } }
        const stepper = (msg, f) => { status.textContent = AV.t(msg); bar.firstChild.style.width = Math.round(f * 100) + "%"; };
        async function run() {
          const t = topic.value.trim();
          if (!t) { topic.focus(); AV.toast("Escreva o tema da apresentação."); return; }
          parsed = AV.slidesParse(t);
          const r = picker ? picker.read() : { ok: true, codes: [], level: "", subject: "" };
          /* sem BNCC marcada a apresentação segue o tema e a turma entendidos no pedido */
          const level = r.level || parsed.level || "", subject = r.ok ? r.subject : (parsed.subject || r.subject || "");
          let req = { topic: parsed.topic || t, request: t, level, subject, codes: r.ok ? r.codes : [], count: +count.value, theme: style.value === "auto" ? AUTO_THEME(subject, level) : style.value, lang: lang.value, images: imgs.checked, imgMode: imgMode.value, extra: extra.value.trim() || (pre.request ? "" : ""), quiz: parsed.quiz };
          if (pre.extra && pre.request) req.extra = [req.extra, pre.extra].filter(Boolean).join("\n").slice(0, 8000);
          /* pedido grande: a IA confirma o essencial antes (o professor pode pular) */
          if (AV.Saber && !pre.skipAsk && !pre.autostart) { go.disabled = true; const fin = await AV.Saber.refine(Object.assign({ kind: "slides" }, req)); go.disabled = false; if (!fin) return; req = Object.assign(req, { extra: fin.extra }); }
          if (outlineChk.checked) return planOutline(req);
          return write(req, null);
        }
        async function planOutline(req) {
          ctrl = new AbortController(); busy(true); outlineBox.hidden = true;
          const live = liveDeckPanel("Planejando o roteiro", [["plan", "Entendendo o pedido"], ["write", "Montando o roteiro"]], req.theme);
          liveBox.appendChild(live.el); liveBox.hidden = false; live.stage("plan"); stepper("Planejando o roteiro da aula…", 0.2);
          try {
            const o = await aiOutline(req, ctrl.signal, (u) => { live.stage("write"); });
            busy(false); ctrl = null; showOutline(req, o);
          } catch (e) { busy(false); AV.toast(ctrl && ctrl.signal.aborted ? "Geração cancelada." : AV.AI.explain(e), 6000); ctrl = null; }
        }
        function showOutline(req, o) {
          clearBox(outlineBox); outlineBox.hidden = false;
          const list = h("ol", { class: "sl-olist" });
          const draw = () => {
            clearBox(list);
            o.slides.forEach((x, i) => {
              const sel = h("select", { class: "in sm", "aria-label": "Tipo do slide " + (i + 1), onchange: () => { x.layout = sel.value; } }, AI_LAYOUTS.filter((k) => k !== "quiz" || wantsQuiz(req) || x.layout === "quiz").map((k) => h("option", { value: k, selected: k === x.layout }, LAYOUT_NAMES[k])));
              const ti = h("input", { class: "in", value: x.title, "aria-label": "Título do slide " + (i + 1), maxlength: 90, oninput: () => { x.title = ti.value; } });
              const id = h("input", { class: "in sm sl-oidea", value: x.ideia, placeholder: "O que o slide mostra (opcional)", "aria-label": "Ideia do slide " + (i + 1), maxlength: 220, oninput: () => { x.ideia = id.value; } });
              const mv = (d) => { const j = i + d; if (j < 0 || j >= o.slides.length) return; [o.slides[i], o.slides[j]] = [o.slides[j], o.slides[i]]; draw(); list.querySelectorAll("li")[j].querySelector("input").focus(); };
              list.appendChild(h("li", { class: "sl-orow" }, h("div", { class: "sl-omain" }, ti, id), sel,
                h("div", { class: "sl-obtns" },
                  h("button", { class: "btn sm icon ghost", type: "button", "aria-label": "Subir o slide " + (i + 1), disabled: i === 0, onclick: () => mv(-1) }, ico("M6 15l6-6 6 6")),
                  h("button", { class: "btn sm icon ghost", type: "button", "aria-label": "Descer o slide " + (i + 1), disabled: i === o.slides.length - 1, onclick: () => mv(1) }, ico("M6 9l6 6 6-6")),
                  h("button", { class: "btn sm icon ghost", type: "button", "aria-label": "Remover o slide " + (i + 1), disabled: o.slides.length <= 3, onclick: () => { o.slides.splice(i, 1); draw(); } }, AV.icon("x")))));
            });
            cntLbl.textContent = o.slides.length + " slides";
          };
          const cntLbl = h("span", { class: "chip" });
          const ask = h("input", { class: "in", id: "sl-oask", placeholder: "Peça um ajuste: ex. troque o slide 4 por uma linha do tempo; acrescente um quiz", maxlength: 500, onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); adjust(); } } });
          const adjBtn = h("button", { class: "btn", type: "button", onclick: () => adjust() }, AV.icon("sparkle"), "Ajustar com a IA");
          async function adjust() {
            const a = ask.value.trim(); if (!a) { ask.focus(); return; }
            AV.busy(adjBtn, true, "Ajustando...");
            try { const n2 = await aiReviseOutline(o, a, req, undefined); o.slides = n2.slides; o.title = n2.title || o.title; ask.value = ""; if (/quiz|pergunt|quest/i.test(a)) req.quiz = true; draw(); AV.toast("Roteiro ajustado."); }
            catch (e) { AV.toast(AV.AI.explain(e)); }
            AV.busy(adjBtn, false);
          }
          const titleIn = h("input", { class: "in sl-otitle", value: o.title || req.topic, "aria-label": "Título da apresentação", maxlength: 160, oninput: () => { o.title = titleIn.value; } });
          outlineBox.append(
            h("div", { class: "sl-ohead" }, h("div", null, h("h3", null, AV.t("Roteiro da apresentação")), h("p", { class: "small muted" }, AV.t("Revise antes de escrever: mude títulos, troque o tipo do slide, reordene, remova ou peça um ajuste à IA."))), cntLbl),
            h("label", { class: "f" }, "Título", titleIn),
            list,
            h("button", { class: "btn sm", type: "button", onclick: () => { if (o.slides.length >= 20) return; o.slides.splice(Math.max(1, o.slides.length - 1), 0, { layout: "list", title: "Novo slide", ideia: "", imageQuery: "" }); draw(); const ins = list.querySelectorAll("li"); ins[ins.length - 2].querySelector("input").select(); } }, AV.icon("plus"), "Adicionar slide"),
            h("div", { class: "sl-oask" }, ask, adjBtn),
            h("div", { class: "row" }, h("button", { class: "btn pri", id: "sl-write", type: "button", onclick: () => { const ok = o.slides.filter((x) => String(x.title).trim()); if (ok.length < 3) { AV.toast("O roteiro precisa de pelo menos 3 slides."); return; } o.slides = ok; outlineBox.hidden = true; write(req, o); } }, AV.icon("sparkle"), "Escrever os slides"),
              h("button", { class: "btn", type: "button", onclick: () => planOutline(req) }, AV.icon("refresh"), "Refazer roteiro"),
              h("button", { class: "btn ghost", type: "button", onclick: () => { outlineBox.hidden = true; clearBox(outlineBox); } }, "Cancelar")));
          draw();
          outlineBox.scrollIntoView({ block: "nearest", behavior: reduceMotion() ? "auto" : "smooth" });
          const first = list.querySelector("input"); if (first) first.focus({ preventScroll: true });
        }
        async function write(req, outline) {
          ctrl = new AbortController(); busy(true);
          const live = liveDeckPanel("Criando sua apresentação", [["write", "Escrevendo os slides"], ["review", "Revisando a qualidade"], ["img", "Buscando imagens"], ["design", "Montando o design"]], req.theme);
          liveBox.appendChild(live.el); liveBox.hidden = false;
          try {
            const deck = await aiDeck(req, ctrl.signal, stepper, live, outline); live.done("Pronto!");
            DeckStore.save(deck);
            if (!root.isConnected) { AV.toast("Apresentação criada: está em Slides e apresentações."); return; }
            AV.toast(deck.aiReview && deck.aiReview.fixed ? AV.t("Apresentação criada. A revisão automática melhorou") + " " + deck.aiReview.fixed + " " + AV.t("slide(s). Confira os textos e as notas antes de apresentar.") : "Apresentação criada. Revise os textos e as notas antes de apresentar.", 6000);
            openEditor(deck);
          } catch (e) { AV.toast(ctrl && ctrl.signal.aborted ? "Geração cancelada." : AV.AI.explain(e), 6000); if (outline) { outlineBox.hidden = false; } }
          finally { ctrl = null; busy(false); }
        }
        return card;
      }
      function openEditor(d) {
        if (editor) editor.destroy();
        AV.LS.set("deckOpen", d.id);
        editor = Editor(cleanDeck(d), main, () => { editor = null; AV.LS.del("deckOpen"); drawGallery(); root.hidden = false; window.scrollTo(0, 0); }, (id) => { const o = DeckStore.get(id); if (o) openEditor(o); });
        root.hidden = true;
      }
      return () => { if (ctrl) ctrl.abort(); if (editor) { editor.destroy(true); AV.LS.del("deckOpen"); } };
    }
  };

  /* prévias dos cartões de animação (ao passar o mouse ou focar) */
  function demoApply(node, S) {
    const st = node.style; if (S.a <= 0.001) { st.opacity = "0"; return; }
    st.opacity = S.a < 1 ? String(S.a) : ""; const tr = [];
    if (S.x || S.y) tr.push("translate(" + (S.x * 0.12).toFixed(1) + "px," + (S.y * 0.12).toFixed(1) + "px)"); if (S.r) tr.push("rotate(" + S.r.toFixed(1) + "deg)");
    if (S.s !== 1 || S.sx !== 1) tr.push("scale(" + Math.max(0.001, S.s * S.sx).toFixed(3) + "," + Math.max(0.001, S.s).toFixed(3) + ")");
    st.transform = tr.join(" "); st.filter = S.blur > 0.2 ? "blur(" + (S.blur * 0.15).toFixed(1) + "px)" : S.glow > 0.5 ? "drop-shadow(0 0 " + (S.glow * 0.25).toFixed(1) + "px currentColor)" : "";
    if (S.clip) { const q = ((1 - S.clip.f) * 100).toFixed(1) + "%"; st.clipPath = { right: "inset(0 0 0 " + q + ")", top: "inset(0 0 " + q + " 0)", bottom: "inset(" + q + " 0 0 0)" }[S.clip.from] || "inset(0 " + q + " 0 0)"; } else st.clipPath = "";
    const ls = node.querySelectorAll(".sl-demo-l"), n = ls.length;
    ls.forEach((l, i) => { l.style.transform = S.chars < 1 ? "scaleX(" + clamp(S.chars * n - i, 0, 1).toFixed(3) + ")" : ""; l.style.opacity = S.lines < 1 ? String(clamp(S.lines * n - i, 0, 1)) : ""; });
  }
  function playDemo(parts) {
    const k = reduceMotion() ? 0.5 : 1, total = Math.max(...parts.map((p) => (p.delay + p.dur) * k)) + 0.5, t0 = performance.now();
    const f = () => {
      const t = (performance.now() - t0) / 1000;
      parts.forEach((p) => { const q = (t - p.delay * k) / (p.dur * k); demoApply(p.node, q <= 0 ? HIDDEN : q >= 1 ? (p.loop && !reduceMotion() ? loopState(ST0(), p.loop, t) : ST0()) : inState(p.style, q, p.dir)); });
      if (t < total + (parts.some((p) => p.loop) ? 1.5 : 0)) requestAnimationFrame(f); else parts.forEach((p) => demoApply(p.node, ST0()));
    };
    f();
  }
  const demoLines = (n) => Array.from({ length: n }, () => h("span", { class: "sl-demo-l" }));

  /* ================= editor ================= */
  function Editor(deck, host, onExit, openOther) {
    let cur = 0, sel = [], hist = [], fut = [], base = JSON.stringify(deck), clip = null, editingId = null, scale = 0.5, tab = "modelos", asNew = false, presenting = null;
    const slide = () => deck.slides[cur];
    const th = () => theme(deck.theme);
    const find = (id) => slide().els.find((e) => e.id === id);
    const selected = () => sel.map(find).filter(Boolean);
    const nodeOf = (id) => stageSlide.querySelector('[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');

    /* ---------- estrutura ---------- */
    let zoom = "fit", gridMode = false, notesOpen = false, panelOpen = true;
    const status = h("span", { class: "sl-status", "aria-live": "polite" }, h("span", { class: "sl-dot" }), h("span", { class: "sl-stxt" }, "Salvo"));
    const setStatus = (t, cls) => { status.lastChild.textContent = AV.t(t); status.className = "sl-status " + (cls || ""); };
    const titleIn = h("input", { class: "sl-title", value: deck.title, "aria-label": "Título da apresentação", "data-notr": "", oninput: () => { deck.title = titleIn.value.slice(0, 200) || "Apresentação"; commitSoon(); } });
    const undoB = h("button", { class: "btn sm icon ghost", "aria-label": "Desfazer (Ctrl+Z)", "data-tip": "Desfazer · Ctrl+Z", onclick: () => undo() }, ico(IC.undo));
    const redoB = h("button", { class: "btn sm icon ghost", "aria-label": "Refazer (Ctrl+Y)", "data-tip": "Refazer · Ctrl+Y", onclick: () => redo() }, ico(IC.redo));
    const top = h("header", { class: "sl-top" },
      h("button", { class: "btn sm icon ghost", "aria-label": "Voltar para a galeria", "data-tip": "Voltar à galeria", onclick: () => destroy() }, AV.icon("back")),
      h("span", { class: "sl-brand", "aria-hidden": "true" }, AV.appIcon("slides", "violet")),
      h("div", { class: "sl-file" }, titleIn, status),
      h("span", { class: "spacer" }), undoB, redoB, h("span", { class: "sl-vsep" }),
      h("button", { class: "btn sm ghost", "aria-label": "Atalhos do teclado (?)", "data-tip": "Atalhos · ?", onclick: () => shortcuts() }, h("b", { class: "sl-kbd" }, "?")),
      h("button", { class: "btn sm ghost", title: "Pré-visualizar as animações deste slide", "aria-label": "Pré-visualizar animações", onclick: () => previewAnims() }, ico(IC.anim), h("span", { class: "sl-hide-sm" }, "Prévia")),
      h("button", { class: "btn sm", onclick: () => { endEdit(); stopPreview(); presenting = present(deck, cur, host); } }, AV.icon("play"), h("span", { class: "sl-hide-sm" }, "Apresentar")),
      h("button", { class: "btn sm pri sl-share", onclick: () => exportDialog() }, AV.icon("share"), h("span", { class: "sl-hide-sm" }, "Compartilhar e exportar")));
    const TABS = [["ia", "IA", ico(IC.ia), "Criar e melhorar slides com IA"], ["modelos", "Modelos", ico(IC.tpl), "Layouts, estilos e modelos prontos"], ["elementos", "Elementos", ico(IC.shapes), "Formas, figuras e adesivos"], ["texto", "Texto", ico(IC.text), "Títulos, textos e fontes"], ["imagens", "Imagens", ico(IC.img), "Envie ou busque imagens"], ["fundo", "Fundo", ico(IC.palette), "Cores, degradês e padrões"], ["dados", "Gráficos", ico(IC.chart), "Tabelas e gráficos"], ["animar", "Animar", ico(IC.anim), "Animações e transições"], ["meus", "Meus slides", ico(IC.stack), "Slides e apresentações"]];
    const tabBar = h("nav", { class: "sl-tabs", role: "tablist", "aria-label": "Ferramentas", "aria-orientation": "vertical" });
    const panelTitle = h("h2", { class: "sl-ptitle", id: "sl-ptitle" });
    const panelBody = h("div", { class: "sl-pbody" });
    const panel = h("div", { class: "sl-panel", role: "tabpanel", id: "sl-panel", tabindex: "-1", "aria-labelledby": "sl-ptitle" },
      h("div", { class: "sl-phead" }, panelTitle, h("button", { class: "btn sm icon ghost", "aria-label": "Recolher painel", "data-tip": "Recolher painel", onclick: () => togglePanel(false) }, ico(IC.collapse))), panelBody);
    const tools = h("div", { class: "sl-tools", role: "toolbar", "aria-label": "Propriedades do elemento" });
    const stageSlide = h("div", { class: "sl-slide sl-live", "data-notr": "" });
    const selLayer = h("div", { class: "sl-selayer" });
    const guideV = h("div", { class: "sl-guide v", hidden: true }), guideH = h("div", { class: "sl-guide h", hidden: true });
    const gapA = h("div", { class: "sl-gap", hidden: true }), gapB = h("div", { class: "sl-gap", hidden: true });
    const stage = h("div", { class: "sl-stage" }, stageSlide);
    const floatMenu = h("div", { class: "sl-float", role: "toolbar", "aria-label": "Ações rápidas", hidden: true });
    const viewport = h("div", { class: "sl-viewport", role: "region", "aria-label": "Palco do slide: clique para selecionar, arraste para mover ou para selecionar vários, clique duas vezes para editar o texto. Solte imagens aqui." }, stage, floatMenu);
    const gridView = h("div", { class: "sl-gridview", hidden: true, role: "region", "aria-label": "Todos os slides" });
    const notes = h("textarea", { class: "in sl-notes", rows: 3, placeholder: "Notas do apresentador (aparecem só para você ao apresentar)", "aria-label": "Notas do apresentador", "data-notr": "", oninput: () => { slide().notes = notes.value.slice(0, 6000); commitSoon(); } });
    const trans = h("select", { class: "in sl-trans", "aria-label": "Transição do slide", onchange: () => { slide().transition = trans.value; commit(); if (tab === "animar") drawPanel(); } }, TRANSITIONS.map(([v, l]) => h("option", { value: v }, l)));
    const tdurSel = h("select", { class: "in sl-trans", "aria-label": "Duração da transição", onchange: () => { slide().tdur = +tdurSel.value; commit(); } }, [[0.4, "Rápida"], [0.7, "Normal"], [1.2, "Lenta"]].map(([v, l]) => h("option", { value: v }, l)));
    const under = h("div", { class: "sl-under", hidden: true }, notes, h("div", { class: "sl-tl" }, h("span", null, "Transição"), trans, tdurSel,
      h("button", { class: "btn sm ghost", onclick: () => { deck.slides.forEach((s) => { s.transition = slide().transition; s.tdur = slide().tdur; }); commit(); AV.toast("Transição aplicada a todos os slides."); } }, "Aplicar a todos")));
    const strip = h("div", { class: "sl-strip", role: "list", "aria-label": "Slides" });
    const counter = h("span", { class: "sl-counter", "aria-live": "polite" });
    const zoomLbl = h("button", { class: "btn sm ghost sl-zoomv", "aria-label": "Ajustar o slide à tela", "data-tip": "Ajustar à tela · Ctrl+0", onclick: () => setZoom("fit") }, "100%");
    const notesB = h("button", { class: "btn sm ghost", "aria-pressed": "false", "aria-label": "Notas do apresentador e transição", onclick: () => toggleNotes() }, ico(IC.notes), h("span", { class: "sl-hide-sm" }, "Notas"));
    const gridB = h("button", { class: "btn sm ghost icon", "aria-pressed": "false", "aria-label": "Ver todos os slides em grade", "data-tip": "Grade de slides", onclick: () => toggleGrid() }, ico(IC.grid));
    const bottom = h("div", { class: "sl-bottom" }, notesB, strip, h("div", { class: "sl-bright" }, gridB, counter,
      h("div", { class: "sl-zoom", role: "group", "aria-label": "Zoom" },
        h("button", { class: "btn sm icon ghost", "aria-label": "Diminuir zoom", "data-tip": "Diminuir zoom · Ctrl −", onclick: () => stepZoom(-1) }, ico("M5 12h14")), zoomLbl,
        h("button", { class: "btn sm icon ghost", "aria-label": "Aumentar zoom", "data-tip": "Aumentar zoom · Ctrl +", onclick: () => stepZoom(1) }, ico("M12 5v14M5 12h14")))));
    const narrow = h("div", { class: "sl-narrow", role: "note" }, h("span", null, "O estúdio funciona melhor em telas maiores (computador ou tablet deitado). Você pode continuar editando aqui."), h("button", { class: "btn sm ghost icon", "aria-label": "Fechar aviso", onclick: () => narrow.remove() }, AV.icon("x")));
    const body = h("div", { class: "sl-body" }, tabBar, panel, h("section", { class: "sl-center", "aria-label": "Edição" }, tools, viewport, gridView, under, bottom));
    const root = h("div", { class: "sl-ed", role: "region", "aria-label": "Estúdio de slides" }, top, narrow, body);
    host.appendChild(root);
    document.documentElement.classList.add("sl-lock");

    TABS.forEach(([id, label, ic, tip]) => tabBar.appendChild(h("button", { role: "tab", id: "sl-tab-" + id, "aria-controls": "sl-panel", "aria-selected": String(id === tab), tabindex: id === tab ? "0" : "-1", class: "sl-tab", "data-tip": tip,
      onclick: () => { if (id === tab && panelOpen) togglePanel(false); else setTab(id); },
      onkeydown: (e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const i = TABS.findIndex((t) => t[0] === tab), n = TABS[(i + (e.key === "ArrowDown" ? 1 : TABS.length - 1)) % TABS.length][0]; setTab(n); document.getElementById("sl-tab-" + n).focus(); } } },
      h("span", { class: "sl-tabi" }, ic), h("span", { class: "sl-tabl" }, label))));
    function setTab(id) {
      tab = id; togglePanel(true, true);
      tabBar.querySelectorAll("[role=tab]").forEach((b) => { const on = b.id === "sl-tab-" + id; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
      const T0 = TABS.find((t) => t[0] === id) || [, "", , ""]; panelTitle.textContent = T0[1]; panelTitle.title = T0[3]; drawPanel();
    }
    function togglePanel(on, quiet) { panelOpen = on; body.classList.toggle("nopanel", !on); if (!on) tabBar.querySelectorAll("[role=tab]").forEach((b) => b.setAttribute("aria-selected", "false")); if (!quiet) requestAnimationFrame(fit); else requestAnimationFrame(fit); }
    function toggleNotes() { notesOpen = !notesOpen; under.hidden = !notesOpen; notesB.setAttribute("aria-pressed", String(notesOpen)); requestAnimationFrame(fit); if (notesOpen) notes.focus(); }
    function toggleGrid(on) { gridMode = on == null ? !gridMode : on; gridView.hidden = !gridMode; viewport.hidden = gridMode; tools.hidden = gridMode; gridB.setAttribute("aria-pressed", String(gridMode)); if (gridMode) { stopPreview(); drawGrid(); } else requestAnimationFrame(fit); }

    /* ---------- escala do palco e zoom ---------- */
    const ZOOMS = [25, 50, 75, 100, 125, 150, 200];
    function fit() {
      const r = viewport.getBoundingClientRect(); if (!r.width || viewport.hidden) return;
      const fitS = Math.max(0.1, Math.min((r.width - 48) / W, (r.height - 48) / H));
      scale = zoom === "fit" ? fitS : zoom / 100;
      viewport.classList.toggle("zoomed", zoom !== "fit" && scale > fitS);
      stage.style.width = W * scale + "px"; stage.style.height = H * scale + "px";
      stageSlide.style.transform = "scale(" + scale + ")"; stageSlide.style.setProperty("--k", String(1 / scale));
      zoomLbl.textContent = Math.round(scale * 100) + "%"; zoomLbl.setAttribute("aria-label", "Zoom " + Math.round(scale * 100) + "%: ajustar à tela");
      placeFloat();
    }
    function setZoom(z) { zoom = z === "fit" ? "fit" : clamp(Math.round(z), 25, 200); fit(); }
    function stepZoom(d) { const curP = Math.round(scale * 100), next = d > 0 ? ZOOMS.find((z) => z > curP + 1) || 200 : [...ZOOMS].reverse().find((z) => z < curP - 1) || 25; setZoom(next); }
    const ro = "ResizeObserver" in window ? new ResizeObserver(() => fit()) : null; ro && ro.observe(viewport);
    window.addEventListener("resize", fit);
    viewport.addEventListener("wheel", (ev) => { if (!(ev.ctrlKey || ev.metaKey)) return; ev.preventDefault(); stepZoom(ev.deltaY < 0 ? 1 : -1); }, { passive: false });

    /* ---------- histórico e salvamento ---------- */
    const saveSoon = AV.debounce(() => { const ok = DeckStore.save(deck); setStatus(ok ? "Salvo" : "Não salvo", ok ? "" : "bad"); }, 500);
    const dirty = new Set();
    function commit() {
      const j = JSON.stringify(deck); if (j === base) return;
      hist.push(base); if (hist.length > 40) hist.shift(); base = j; fut = [];
      if (slide()) dirty.add(slide().id);
      setStatus("Salvando…", "busy"); saveSoon(); thumbsSoon(); updUndo();
    }
    const commitSoon = AV.debounce(commit, 350);
    function restore(j) { deck = cleanDeck(JSON.parse(j)); base = j; thumbCache.clear(); cur = clamp(cur, 0, deck.slides.length - 1); sel = sel.filter((id) => find(id)); titleIn.value = deck.title; drawAll(); saveSoon(); updUndo(); }
    function undo() { endEdit(); commitSoon.cancel(); commit(); if (!hist.length) return; fut.push(base); restore(hist.pop()); }
    function redo() { endEdit(); if (!fut.length) return; hist.push(base); restore(fut.pop()); }
    function updUndo() { undoB.disabled = !hist.length; redoB.disabled = !fut.length; }

    /* ---------- desenho ---------- */
    function drawAll() { drawStage(); drawThumbs(); drawTools(); drawPanel(); syncSlideFields(); if (gridMode) drawGrid(); }
    function syncSlideFields() { notes.value = slide().notes || ""; trans.value = slide().transition || "none"; const td = slide().tdur || 0.7; tdurSel.value = String([0.4, 0.7, 1.2].reduce((a, b) => (Math.abs(b - td) < Math.abs(a - td) ? b : a))); counter.textContent = AV.t("Página") + " " + (cur + 1) + " / " + deck.slides.length; }
    function drawStage() {
      /* fecha a edição de texto antes de redesenhar: tirar o elemento focado do palco dispara o blur no meio da troca */
      if (editingId) endEdit();
      const s = slide(); clearBox(stageSlide); applyBg(stageSlide, s.bg);
      s.els.forEach((e) => { const n = renderEl(e); if (e.locked) n.classList.add("locked"); stageSlide.appendChild(n); });
      stageSlide.append(guideV, guideH, gapA, gapB, selLayer); drawSel();
    }
    function rerender(e) { const old = nodeOf(e.id); if (!old) return; const n = renderEl(e); if (e.locked) n.classList.add("locked"); old.replaceWith(n); }
    function drawSel() {
      clearBox(selLayer);
      const els = selected();
      els.forEach((e) => {
        const b = h("div", { class: "sl-sel" + (e.locked ? " lk" : "") + (editingId === e.id ? " ed" : "") + (e.group ? " grp" : "") }); place(b, e, true);
        if (els.length === 1 && !e.locked && editingId !== e.id) {
          const hs = e.type === "shape" && e.shape === "line" ? ["e", "w"] : ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
          hs.forEach((k) => b.appendChild(h("div", { class: "sl-hd sl-hd-" + k, "data-hd": k })));
          b.appendChild(h("div", { class: "sl-rot", "data-hd": "rot", title: "Girar" }));
        }
        selLayer.appendChild(b);
      });
      if (els.length > 1) { const bb = bbox(els), g = h("div", { class: "sl-sel grpbox" }); place(g, Object.assign({ rot: 0 }, bb), true); selLayer.appendChild(g); }
      placeFloat();
    }
    /* menu flutuante junto da seleção */
    function placeFloat() {
      const els = selected();
      if (!els.length || editingId || dragging || gridMode) { floatMenu.hidden = true; return; }
      const bb = bbox(els), vr = viewport.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const x = sr.left - vr.left + viewport.scrollLeft + (bb.x + bb.w / 2) * scale, y = sr.top - vr.top + viewport.scrollTop + bb.y * scale;
      if (floatMenu.dataset.key !== sel.join(",") + (els[0].locked ? "L" : "")) {
        floatMenu.dataset.key = sel.join(",") + (els[0].locked ? "L" : "");
        clearBox(floatMenu);
        floatMenu.append(
          h("button", { class: "btn sm icon ghost", "aria-label": "Duplicar (Ctrl+D)", "data-tip": "Duplicar", onclick: () => dupSel() }, AV.icon("copy")),
          h("button", { class: "btn sm icon ghost", "aria-label": els[0].locked ? "Desbloquear" : "Bloquear", "data-tip": els[0].locked ? "Desbloquear" : "Bloquear", onclick: () => { const v = !els[0].locked; selected().forEach((x) => (x.locked = v)); commit(); drawStage(); drawTools(); } }, ico(els[0].locked ? IC.lock : IC.unlock)),
          h("button", { class: "btn sm icon ghost", "aria-label": "Excluir (Delete)", "data-tip": "Excluir", onclick: () => removeSel() }, AV.icon("trash")),
          h("button", { class: "btn sm icon ghost", "aria-label": "Mais opções", "data-tip": "Posição e camadas", onclick: () => { const p = tools.querySelector(".sl-pop.r"); if (p) { p.open = true; p.querySelector("summary").focus(); } } }, ico(IC.more)));
      }
      floatMenu.hidden = false;
      floatMenu.style.left = Math.round(x) + "px"; floatMenu.style.top = Math.round(Math.max(8, y - 54)) + "px";
    }
    /* ---------- faixa de páginas (miniaturas preguiçosas) e grade ---------- */
    let thumbT = null, dragFrom = null, dragging = false;
    const thumbCache = new Map();
    const thumbIO = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { thumbIO.unobserve(en.target); fillThumb(en.target); } }), { rootMargin: "200px" }) : null;
    function fillThumb(box) {
      const s = deck.slides.find((x) => x.id === box.dataset.sid); if (!s) return;
      const w = +box.dataset.w; let m = thumbCache.get(s.id + ":" + w);
      if (!m || dirty.has(s.id) || m.__slide !== s) { m = mini(s, w); m.__slide = s; thumbCache.set(s.id + ":" + w, m); }
      clearBox(box); box.appendChild(m.isConnected ? m.cloneNode(true) : m);
    }
    function lazyThumb(s, w) {
      const box = h("div", { class: "sl-lazy", "data-sid": s.id, "data-w": w, style: { width: w + "px", height: (w * 9) / 16 + "px", background: bgBase(s.bg) } });
      if (thumbIO) thumbIO.observe(box); else fillThumb(box);
      return box;
    }
    function thumbsSoon() { clearTimeout(thumbT); thumbT = setTimeout(() => { drawThumbs(); if (gridMode) drawGrid(); }, 300); }
    function dndProps(i, item) {
      return { draggable: "true",
        ondragstart: (e) => { dragFrom = i; e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", String(i)); } catch (x) {} },
        ondragover: (e) => { if (dragFrom != null) { e.preventDefault(); item().classList.add("drop"); } },
        ondragleave: () => item().classList.remove("drop"),
        ondrop: (e) => { e.preventDefault(); item().classList.remove("drop"); if (dragFrom != null && dragFrom !== i) moveSlide(dragFrom, i); dragFrom = null; },
        ondragend: () => { dragFrom = null; } };
    }
    function drawThumbs() {
      const keepScroll = strip.scrollLeft; clearBox(strip);
      deck.slides.forEach((s, i) => {
        let item = null;
        item = h("div", Object.assign({ class: "sl-th" + (i === cur ? " on" : "") }, dndProps(i, () => item)),
          h("button", { class: "sl-thb", "aria-label": "Slide " + (i + 1) + (i === cur ? " (atual)" : "") + (hasAnim(s) ? ", com animações" : ""), "aria-current": i === cur ? "true" : "false", onclick: () => goSlide(i) },
            lazyThumb(s, 128), hasAnim(s) ? h("span", { class: "sl-thanim", title: "Com animações" }, ico(IC.anim)) : null),
          h("span", { class: "sl-thn", "aria-hidden": "true" }, String(i + 1)),
          h("div", { class: "sl-tha" },
            h("button", { class: "btn sm icon ghost", "aria-label": "Mover slide " + (i + 1) + " para a esquerda", disabled: i === 0, onclick: () => moveSlide(i, i - 1) }, ico("M15 6l-6 6 6 6")),
            h("button", { class: "btn sm icon ghost", "aria-label": "Duplicar slide " + (i + 1), onclick: () => dupSlide(i) }, AV.icon("copy")),
            h("button", { class: "btn sm icon ghost", "aria-label": "Excluir slide " + (i + 1), disabled: deck.slides.length < 2, onclick: () => delSlide(i) }, AV.icon("trash")),
            h("button", { class: "btn sm icon ghost", "aria-label": "Mover slide " + (i + 1) + " para a direita", disabled: i === deck.slides.length - 1, onclick: () => moveSlide(i, i + 1) }, ico("M9 6l6 6-6 6"))));
        strip.appendChild(h("div", { class: "sl-thw", role: "listitem" }, item, h("button", { class: "sl-ins", "aria-label": "Inserir slide depois do " + (i + 1), "data-tip": "Inserir slide", onclick: () => { cur = i; addSlide(); } }, ico("M12 5v14M5 12h14"))));
      });
      dirty.clear();
      strip.scrollLeft = keepScroll;
      const on = strip.querySelector(".sl-th.on"); if (on && on.scrollIntoView) { const r = on.getBoundingClientRect(), sr = strip.getBoundingClientRect(); if (r.left < sr.left || r.right > sr.right) strip.scrollLeft += r.left - sr.left - sr.width / 2 + r.width / 2; }
      syncSlideFields();
    }
    function drawGrid() {
      clearBox(gridView);
      gridView.append(h("div", { class: "sl-gridhead" }, h("h2", null, "Todos os slides"), h("span", { class: "small muted" }, deck.slides.length + " slides · arraste para reordenar"), h("span", { class: "spacer" }), h("button", { class: "btn sm", onclick: () => toggleGrid(false) }, AV.icon("x"), "Fechar grade")));
      const g = h("div", { class: "sl-gridlist", role: "list" });
      deck.slides.forEach((s, i) => { let it = null; it = h("div", Object.assign({ class: "sl-gcard" + (i === cur ? " on" : ""), role: "listitem" }, dndProps(i, () => it)), h("button", { class: "sl-thb", "aria-label": "Abrir slide " + (i + 1), onclick: () => { toggleGrid(false); goSlide(i); } }, lazyThumb(s, 240)), h("span", { class: "small" }, (i + 1) + " · " + ((LAYOUTS.find((l) => l[0] === s.layout) || [, "Slide"])[1]))); g.appendChild(it); });
      g.appendChild(h("button", { class: "sl-gadd", "aria-label": "Adicionar slide no fim", onclick: () => { cur = deck.slides.length - 1; addSlide(); } }, ico("M12 5v14M5 12h14"), "Adicionar slide"));
      gridView.appendChild(g);
    }
    function goSlide(i) { endEdit(); stopPreview(); cur = clamp(i, 0, deck.slides.length - 1); sel = []; drawStage(); strip.querySelectorAll(".sl-th").forEach((t, k) => { t.classList.toggle("on", k === cur); const b = t.querySelector(".sl-thb"); b.setAttribute("aria-current", String(k === cur)); }); drawTools(); syncSlideFields(); if (tab === "fundo" || tab === "animar" || tab === "meus") drawPanel(); }
    function addSlide(s) { endEdit(); deck.slides.splice(cur + 1, 0, s || blankSlide(deck.theme)); cur++; sel = []; commit(); drawAll(); }
    function dupSlide(i) { const c = AV.clone(deck.slides[i]); c.id = AV.uid(); c.els.forEach((e) => (e.id = AV.uid())); deck.slides.splice(i + 1, 0, c); cur = i + 1; sel = []; commit(); drawAll(); }
    function delSlide(i) { if (deck.slides.length < 2) return; deck.slides.splice(i, 1); cur = clamp(cur > i ? cur - 1 : cur, 0, deck.slides.length - 1); sel = []; commit(); drawAll(); AV.toast("Slide excluído. Ctrl+Z desfaz."); }
    function moveSlide(a, b) { if (b < 0 || b >= deck.slides.length) return; const [s] = deck.slides.splice(a, 1); deck.slides.splice(b, 0, s); cur = b; commit(); drawAll(); }

    /* ---------- interação no palco ---------- */
    function pt(ev) { const r = stageSlide.getBoundingClientRect(); return { x: (ev.clientX - r.left) / scale, y: (ev.clientY - r.top) / scale }; }
    function drag(onMove, onUp) {
      dragging = true; floatMenu.hidden = true;
      const mv = (e) => onMove(pt(e), e);
      const up = (e) => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); dragging = false; onUp && onUp(e); placeFloat(); };
      window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    }
    function bbox(els) { const x0 = Math.min(...els.map((e) => e.x)), y0 = Math.min(...els.map((e) => e.y)), x1 = Math.max(...els.map((e) => e.x + e.w)), y1 = Math.max(...els.map((e) => e.y + e.h)); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; }
    function guides(v, hz) { guideV.hidden = v == null || v === false; guideH.hidden = hz == null || hz === false; if (typeof v === "number") guideV.style.left = v + "px"; if (typeof hz === "number") guideH.style.top = hz + "px"; }
    const withGroup = (ids) => { const s = slide(), gs = new Set(s.els.filter((e) => ids.includes(e.id) && e.group).map((e) => e.group)); return gs.size ? [...new Set(ids.concat(s.els.filter((e) => gs.has(e.group)).map((e) => e.id)))] : ids; };
    viewport.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0) return;
      tools.querySelectorAll("details[open]").forEach((o) => { o.open = false; });
      if (ev.target.closest(".sl-float")) return;
      if (editingId && ev.target.closest(".sl-txt[contenteditable]")) return;
      const hd = ev.target.closest("[data-hd]");
      if (hd) { ev.preventDefault(); startHandle(ev, hd.dataset.hd); return; }
      const node = ev.target.closest(".sl-el");
      if (editingId && (!node || node.dataset.id !== editingId)) endEdit();
      if (!node || !stageSlide.contains(node)) { ev.preventDefault(); startMarquee(ev); return; }
      ev.preventDefault();
      const id = node.dataset.id, wasSel = sel.includes(id), grp = withGroup([id]);
      if (ev.shiftKey) sel = wasSel ? sel.filter((x) => !grp.includes(x)) : [...new Set(sel.concat(grp))];
      else if (!wasSel) sel = grp;
      drawSel(); drawTools();
      if (sel.includes(id)) startMove(ev, id, wasSel);
    });
    function startMarquee(ev) {
      const p0 = pt(ev), base0 = ev.shiftKey ? sel.slice() : [];
      const box = h("div", { class: "sl-marquee" }); let moved = false;
      drag((p) => {
        if (!moved && Math.hypot(p.x - p0.x, p.y - p0.y) * scale < 4) return;
        if (!moved) { moved = true; selLayer.appendChild(box); }
        const r = { x: Math.min(p.x, p0.x), y: Math.min(p.y, p0.y), w: Math.abs(p.x - p0.x), h: Math.abs(p.y - p0.y) };
        Object.assign(box.style, { left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px" });
        const hit = slide().els.filter((e) => e.x < r.x + r.w && e.x + e.w > r.x && e.y < r.y + r.h && e.y + e.h > r.y && !(e.role === "deco" && e.w >= W && e.h >= H)).map((e) => e.id);
        sel = withGroup([...new Set(base0.concat(hit))]); drawSel(); selLayer.appendChild(box);
      }, () => { box.remove(); if (!moved && !ev.shiftKey) sel = []; drawSel(); drawTools(); });
    }
    viewport.addEventListener("dblclick", (ev) => {
      const node = ev.target.closest(".sl-el"); if (!node) return;
      const e = find(node.dataset.id); if (!e || e.locked) return;
      if (e.type === "text") startEdit(e.id);
      else if (e.type === "image") replaceImage(e);
      else if (e.type === "table") tableDialog(e);
      else if (e.type === "chart") chartDialog(e);
    });
    /* soltar imagens do computador direto no palco */
    viewport.addEventListener("dragover", (ev) => { if (ev.dataTransfer && [...ev.dataTransfer.types].includes("Files")) { ev.preventDefault(); viewport.classList.add("dropping"); } });
    viewport.addEventListener("dragleave", () => viewport.classList.remove("dropping"));
    viewport.addEventListener("drop", (ev) => {
      viewport.classList.remove("dropping");
      const files = [...((ev.dataTransfer && ev.dataTransfer.files) || [])].filter((f) => /^image\//.test(f.type)); if (!files.length) return;
      ev.preventDefault(); const p = pt(ev);
      files.slice(0, 6).forEach((f, i) => readImage(f).then((im) => insertImage(Object.assign(im, { alt: f.name.replace(/\.[a-z0-9]+$/i, "") }), null, { x: p.x + i * 30, y: p.y + i * 30 })).catch((x) => AV.toast(x.message)));
    });
    /* guias inteligentes: bordas e centros de outros elementos, do slide, e espaçamento igual */
    function snapTargets(ids) {
      const xs = [0, W / 2, W], ys = [0, H / 2, H], rects = [];
      slide().els.forEach((e) => { if (ids.includes(e.id) || (e.role === "deco" && e.w >= W - 40)) return; xs.push(e.x, e.x + e.w / 2, e.x + e.w); ys.push(e.y, e.y + e.h / 2, e.y + e.h); rects.push(e); });
      return { xs, ys, rects };
    }
    function snapAxis(vals, targets, T) { let best = null; vals.forEach((v, i) => targets.forEach((t) => { const d = t - v; if (Math.abs(d) < T && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, t, i }; })); return best; }
    function startMove(ev, id, wasSel) {
      const p0 = pt(ev), items = selected().filter((e) => !e.locked).map((e) => ({ e, x: e.x, y: e.y }));
      if (!items.length) return;
      const bb = bbox(items.map((i) => i.e)), tg = snapTargets(items.map((i) => i.e.id)); let moved = false;
      drag((p, me) => {
        let dx = p.x - p0.x, dy = p.y - p0.y;
        if (!moved && Math.hypot(dx, dy) * scale < 3) return; moved = true;
        if (me.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
        const Tn = 6 / Math.max(scale, 0.3);
        const sx = me.altKey ? null : snapAxis([bb.x + dx, bb.x + bb.w / 2 + dx, bb.x + bb.w + dx], tg.xs, Tn);
        const sy = me.altKey ? null : snapAxis([bb.y + dy, bb.y + bb.h / 2 + dy, bb.y + bb.h + dy], tg.ys, Tn);
        if (sx) dx += sx.d; if (sy) dy += sy.d;
        /* espaçamento igual entre vizinhos na horizontal */
        let gap = null;
        if (!sx && !me.altKey) {
          const nx = bb.x + dx, ny = bb.y + dy, ov = (e) => e.y < ny + bb.h && e.y + e.h > ny;
          const L = tg.rects.filter((e) => ov(e) && e.x + e.w <= nx + 1).sort((a, b) => b.x + b.w - (a.x + a.w))[0], R = tg.rects.filter((e) => ov(e) && e.x >= nx + bb.w - 1).sort((a, b) => a.x - b.x)[0];
          if (L && R) { const gl = nx - (L.x + L.w), gr = R.x - (nx + bb.w); if (Math.abs(gl - gr) < Tn * 1.5) { const g2 = (R.x - (L.x + L.w) - bb.w) / 2; dx = L.x + L.w + g2 - bb.x; gap = { y: ny + bb.h / 2, a: [L.x + L.w, L.x + L.w + g2], b: [L.x + L.w + g2 + bb.w, R.x] }; } }
        }
        items.forEach((i) => { i.e.x = Math.round(i.x + dx); i.e.y = Math.round(i.y + dy); const n = nodeOf(i.e.id); n && place(n, i.e); });
        guides(sx ? sx.t : null, sy ? sy.t : null);
        [gapA, gapB].forEach((g, k) => { if (!gap) { g.hidden = true; return; } const seg = k ? gap.b : gap.a; g.hidden = false; Object.assign(g.style, { left: seg[0] + "px", width: Math.max(0, seg[1] - seg[0]) + "px", top: gap.y + "px" }); });
        drawSel();
      }, () => {
        guides(null, null); gapA.hidden = gapB.hidden = true;
        if (moved) { commit(); drawTools(); }
        else if (!ev.shiftKey && sel.length > 1 && wasSel) { sel = withGroup([id]); drawSel(); drawTools(); }
      });
    }
    function startHandle(ev, k) {
      const e = selected()[0]; if (!e || e.locked) return;
      const p0 = pt(ev), s0 = { x: e.x, y: e.y, w: e.w, h: e.h, size: e.size, rot: e.rot }, cx0 = e.x + e.w / 2, cy0 = e.y + e.h / 2;
      if (k === "rot") {
        drag((p, me) => {
          let a = Math.atan2(p.y - cy0, p.x - cx0) * 180 / Math.PI + 90;
          if (me.shiftKey) a = Math.round(a / 15) * 15; else { const sn = Math.round(a / 45) * 45; if (Math.abs(a - sn) < 4) a = sn; }
          a = ((a + 540) % 360) - 180; e.rot = Math.round(a * 10) / 10; const n = nodeOf(e.id); n && place(n, e); drawSel();
        }, () => { commit(); drawTools(); });
        return;
      }
      const sx = k.includes("e") ? 1 : k.includes("w") ? -1 : 0, sy = k.includes("s") ? 1 : k.includes("n") ? -1 : 0;
      const corner = sx && sy, keepDefault = (corner && e.type !== "shape") || e.type === "sticker";
      const th0 = s0.rot * Math.PI / 180, cs = Math.cos(th0), sn = Math.sin(th0);
      drag((p, me) => {
        const dx = p.x - p0.x, dy = p.y - p0.y, lx = dx * cs + dy * sn, ly = -dx * sn + dy * cs;
        let nw = Math.max(12, s0.w + sx * lx), nh = Math.max(e.type === "shape" && e.shape === "line" ? s0.h : 12, s0.h + sy * ly);
        if (!sy) nh = s0.h; if (!sx) nw = s0.w;
        /* Shift trava (ou destrava) a proporção */
        const keep = me.shiftKey ? !keepDefault || !corner ? true : false : keepDefault;
        if (keep && corner) { const r = Math.max(nw / s0.w, nh / s0.h); nw = Math.max(12, s0.w * r); nh = Math.max(12, s0.h * r); }
        else if (keep && e.type !== "text") { const r = sx ? nw / s0.w : nh / s0.h; nw = Math.max(12, s0.w * r); nh = Math.max(12, s0.h * r); }
        const ox = sx ? sx * (nw - s0.w) / 2 : 0, oy = sy ? sy * (nh - s0.h) / 2 : 0;
        const gx = ox * cs - oy * sn, gy = ox * sn + oy * cs, ncx = cx0 + gx, ncy = cy0 + gy;
        e.w = Math.round(nw); e.h = Math.round(nh); e.x = Math.round(ncx - nw / 2); e.y = Math.round(ncy - nh / 2);
        if (e.type === "text" && corner && keep) e.size = clamp(Math.round(s0.size * nw / s0.w * 10) / 10, 6, 400);
        rerender(e); drawSel();
      }, () => { if (e.type === "text") { if (sy && !sx) fitFont(e); else fitText(e); } commit(); drawSel(); drawTools(); });
    }
    function measureText(e) { const n = nodeOf(e.id), t = n && n.querySelector(".sl-txt"); if (!t) return 0; t.style.minHeight = "0"; const v = Math.ceil(t.offsetHeight); t.style.minHeight = ""; return v; }
    function fitText(e) { const need = measureText(e); if (need > e.h) { e.h = need; const n = nodeOf(e.id); n && place(n, e); } }
    /* texto se ajusta à altura da caixa: diminui ou aumenta a fonte */
    function fitFont(e) {
      let lo = 6, hi = Math.min(400, e.size * 3), best = e.size;
      for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; e.size = mid; rerender(e); if (measureText(e) <= e.h) { best = mid; lo = mid; } else hi = mid; }
      e.size = Math.round(best * 10) / 10; rerender(e);
    }
    function startEdit(id) {
      const e = find(id); if (!e || e.type !== "text" || e.locked) return;
      if (editingId) endEdit();
      editingId = id; sel = [id]; drawSel(); drawTools();
      const n = nodeOf(id), t = n && n.querySelector(".sl-txt"); if (!t) { editingId = null; return; }
      t.setAttribute("contenteditable", "plaintext-only"); if (t.contentEditable !== "plaintext-only") t.setAttribute("contenteditable", "true");
      t.setAttribute("role", "textbox"); t.setAttribute("aria-multiline", "true"); t.setAttribute("aria-label", "Texto do elemento");
      t.addEventListener("input", () => { fitText(e); drawSel(); });
      t.addEventListener("paste", (pe) => { pe.preventDefault(); const tx = (pe.clipboardData && pe.clipboardData.getData("text/plain")) || ""; document.execCommand("insertText", false, tx); });
      t.addEventListener("blur", () => endEdit(), { once: true });
      t.focus(); const r = document.createRange(); r.selectNodeContents(t); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    }
    function endEdit() {
      if (!editingId) return;
      const id = editingId; editingId = null;
      const e = find(id), n = nodeOf(id), t = n && n.querySelector(".sl-txt");
      if (e && t) { e.text = str(t.innerText.replace(/\n$/, ""), 4000); t.removeAttribute("contenteditable"); fitText(e); }
      commit(); if (e) rerender(e); drawSel(); drawTools();
    }

    /* ---------- operações com elementos ---------- */
    function addEl(e, role) {
      endEdit();
      const s = slide(), off = (s.els.length % 6) * 18;
      if (e.x === BASE.x && e.y === BASE.y) { e.x = Math.round((W - e.w) / 2 + off); e.y = Math.round((H - e.h) / 2 + off); }
      if (role) e.role = role;
      s.els.push(e); sel = [e.id]; commit(); drawStage(); drawTools();
      if (e.type === "text") requestAnimationFrame(() => { fitText(e); drawSel(); });
      return e;
    }
    const fresh = (e, dx) => { const c = Object.assign(AV.clone(e), { id: AV.uid(), x: e.x + dx, y: e.y + dx, locked: false }); delete c.role; return c; };
    function regroup(arr) { const map = {}; arr.forEach((e) => { if (e.group) e.group = map[e.group] || (map[e.group] = AV.uid()); }); return arr; }
    function removeSel() { if (!sel.length) return; const s = slide(); s.els = s.els.filter((e) => !sel.includes(e.id) || e.locked); sel = sel.filter((id) => find(id)); commit(); drawStage(); drawTools(); }
    function dupSel() { const s = slide(), add = regroup(selected().map((e) => fresh(e, 24))); if (!add.length) return; s.els.push(...add); sel = add.map((e) => e.id); commit(); drawStage(); drawTools(); }
    function copySel() { if (sel.length) { clip = AV.clone(selected()); AV.toast(clip.length > 1 ? clip.length + " elementos copiados." : "Elemento copiado."); } }
    function pasteClip() { if (!clip) return false; const s = slide(), add = regroup(clip.map((e) => fresh(e, 20))); clip = AV.clone(add); s.els.push(...add); sel = add.map((e) => e.id); commit(); drawStage(); drawTools(); return true; }
    function groupSel(on) {
      const els = selected(); if (on && els.length < 2) return;
      const g = AV.uid(); els.forEach((e) => { if (on) e.group = g; else delete e.group; });
      commit(); drawSel(); drawTools(); AV.toast(on ? "Elementos agrupados." : "Grupo desfeito.");
    }
    function nudge(dx, dy) { const els = selected().filter((e) => !e.locked); if (!els.length) return; els.forEach((e) => { e.x += dx; e.y += dy; const n = nodeOf(e.id); n && place(n, e); }); drawSel(); commitSoon(); }
    function align(how) {
      const els = selected().filter((e) => !e.locked), multi = els.length > 1 && !els.every((e) => e.group && e.group === els[0].group), bb = multi ? bbox(els) : { x: 0, y: 0, w: W, h: H };
      els.forEach((e) => {
        if (how === "l") e.x = bb.x; else if (how === "c") e.x = Math.round(bb.x + (bb.w - e.w) / 2); else if (how === "r") e.x = bb.x + bb.w - e.w;
        else if (how === "t") e.y = bb.y; else if (how === "m") e.y = Math.round(bb.y + (bb.h - e.h) / 2); else if (how === "b") e.y = bb.y + bb.h - e.h;
      });
      if (!multi && els.length > 1) { const g = bbox(els), ddx = how === "l" ? -g.x : how === "c" ? Math.round((W - g.w) / 2) - g.x : how === "r" ? W - g.w - g.x : 0, ddy = how === "t" ? -g.y : how === "m" ? Math.round((H - g.h) / 2) - g.y : how === "b" ? H - g.h - g.y : 0; els.forEach((e) => { e.x = e.x + ddx; e.y = e.y + ddy; }); }
      commit(); drawStage();
    }
    function distribute(axis) {
      const els = selected().filter((e) => !e.locked); if (els.length < 3) { AV.toast("Selecione 3 ou mais elementos para distribuir."); return; }
      const k = axis === "h" ? "x" : "y", d = axis === "h" ? "w" : "h", s = els.slice().sort((a, b) => a[k] - b[k]);
      const total = s.reduce((a, e) => a + e[d], 0), span = s[s.length - 1][k] + s[s.length - 1][d] - s[0][k], gap = (span - total) / (s.length - 1);
      let acc = s[0][k]; s.forEach((e) => { e[k] = Math.round(acc); acc += e[d] + gap; });
      commit(); drawStage();
    }
    function layer(how) {
      const s = slide(), ids = new Set(sel); if (!ids.size) return;
      const moving = s.els.filter((e) => ids.has(e.id)), rest = s.els.filter((e) => !ids.has(e.id));
      if (how === "front") s.els = rest.concat(moving); else if (how === "back") s.els = moving.concat(rest);
      else { const arr = s.els.slice(), order = how === "up" ? [...arr.keys()].reverse() : [...arr.keys()]; order.forEach((i) => { if (!ids.has(arr[i].id)) return; const j = how === "up" ? i + 1 : i - 1; if (j < 0 || j >= arr.length || ids.has(arr[j].id)) return; [arr[i], arr[j]] = [arr[j], arr[i]]; }); s.els = arr; }
      commit(); drawStage();
    }
    function tog(fn) { return () => { upd(fn); drawTools(); }; }
    function upd(fn, live) { selected().forEach((e) => { fn(e); rerender(e); }); drawSel(); if (live) commitSoon(); else commit(); }

    /* ---------- teclado, colar e atalhos ---------- */
    const SHORTCUTS = [["Ctrl + Z / Ctrl + Y", "Desfazer / refazer"], ["Ctrl + C / Ctrl + V", "Copiar / colar elementos"], ["Ctrl + D", "Duplicar"], ["Delete", "Excluir seleção"], ["Ctrl + A", "Selecionar tudo"], ["Ctrl + G / Ctrl + Shift + G", "Agrupar / desagrupar"], ["Setas (Shift = 10 px)", "Mover a seleção"], ["Shift + arrastar", "Mover reto ou travar a proporção"], ["Alt + arrastar", "Mover sem guias"], ["Enter / duplo clique", "Editar o texto"], ["Esc", "Sair da edição / limpar seleção"], ["Ctrl + roda do mouse, Ctrl + / Ctrl −", "Zoom"], ["Ctrl + 0", "Ajustar à tela"], ["Page Up / Page Down", "Slide anterior / próximo"], ["?", "Mostrar estes atalhos"]];
    function shortcuts() { AV.dialog("Atalhos do teclado", h("dl", { class: "sl-keys" }, SHORTCUTS.map(([k, d]) => [h("dt", null, h("kbd", null, k)), h("dd", null, d)]))); }
    const onKey = (ev) => {
      if (!root.isConnected || (presenting && document.querySelector(".sl-present")) || document.querySelector(".ovl")) return;
      const t = ev.target, typing = t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName), mod = ev.ctrlKey || ev.metaKey, k = ev.key;
      if (typing) { if (k === "Escape" && editingId) { ev.preventDefault(); t.blur(); } return; }
      if (t.closest && t.closest("[role=tablist],[role=list],.sl-pop") && k.startsWith("Arrow")) return;
      if (k === "?" && !mod) { ev.preventDefault(); shortcuts(); return; }
      if (mod && (k === "=" || k === "+")) { ev.preventDefault(); stepZoom(1); return; }
      if (mod && k === "-") { ev.preventDefault(); stepZoom(-1); return; }
      if (mod && k === "0") { ev.preventDefault(); setZoom("fit"); return; }
      if (k === "PageDown" || k === "PageUp") { ev.preventDefault(); goSlide(cur + (k === "PageDown" ? 1 : -1)); return; }
      if (mod && k.toLowerCase() === "z") { ev.preventDefault(); ev.shiftKey ? redo() : undo(); return; }
      if (mod && k.toLowerCase() === "y") { ev.preventDefault(); redo(); return; }
      if (mod && k.toLowerCase() === "g") { ev.preventDefault(); groupSel(!ev.shiftKey); return; }
      if (mod && k.toLowerCase() === "d") { ev.preventDefault(); dupSel(); return; }
      if (mod && k.toLowerCase() === "c") { if (sel.length) { ev.preventDefault(); copySel(); } return; }
      if (mod && k.toLowerCase() === "v") { if (clip) { ev.preventDefault(); pasteClip(); } return; }
      if (mod && k.toLowerCase() === "a") { ev.preventDefault(); sel = slide().els.map((e) => e.id); drawSel(); drawTools(); return; }
      if (k === "Delete" || k === "Backspace") { if (sel.length) { ev.preventDefault(); removeSel(); } return; }
      if (k.startsWith("Arrow") && sel.length) { ev.preventDefault(); const d = ev.shiftKey ? 10 : 1; nudge(k === "ArrowLeft" ? -d : k === "ArrowRight" ? d : 0, k === "ArrowUp" ? -d : k === "ArrowDown" ? d : 0); return; }
      if (k === "Escape" && sel.length) { sel = []; drawSel(); drawTools(); return; }
      if (k === "Escape" && gridMode) { toggleGrid(false); return; }
      if (k === "Enter" && sel.length === 1) { const e = selected()[0]; if (e.type === "text") { ev.preventDefault(); startEdit(e.id); } }
    };
    const onPaste = (ev) => {
      if (!root.isConnected || document.querySelector(".ovl") || gridMode) return;
      const t = ev.target; if (t.isContentEditable || /^(INPUT|TEXTAREA)$/.test(t.tagName)) return;
      const f = [...((ev.clipboardData && ev.clipboardData.files) || [])].find((x) => /^image\//.test(x.type));
      if (f) { ev.preventDefault(); insertFile(f); return; }
      const tx = ev.clipboardData && ev.clipboardData.getData("text/plain");
      if (tx && tx.trim()) { ev.preventDefault(); const th0 = th(), long = tx.length > 80; addEl(mk("text", { text: str(tx.trim(), 4000), font: th0.fontB, color: th0.ink, size: long ? 24 : 36, lh: 1.4, w: long ? 900 : 700, h: 60 })); }
    };
    document.addEventListener("keydown", onKey); document.addEventListener("paste", onPaste);

    /* ---------- barra de propriedades ---------- */
    const tbBtn = (label, content, fn, pressed) => h("button", { class: "btn sm" + (content instanceof Node && !(typeof content === "string") ? " icon" : ""), type: "button", "aria-label": label, title: label, "aria-pressed": pressed == null ? null : String(!!pressed), onclick: fn }, content);
    const tbColor = (label, val, fn) => h("label", { class: "sl-color", title: label }, h("input", { type: "color", value: isHex(val) ? val.toLowerCase() : "#000000", "aria-label": label, oninput: (e) => fn(e.target.value, true), onchange: (e) => fn(e.target.value, false) }));
    const tbStep = (label, val, min, max, fn) => { const inp = h("input", { class: "in sl-num", type: "number", min, max, step: 1, value: Math.round(val * 10) / 10, "aria-label": label, onchange: () => { const v = clamp(+inp.value || min, min, max); inp.value = v; fn(v); } }); const st = (d) => { const v = clamp(Math.round((+inp.value || val) + d), min, max); inp.value = v; fn(v); }; return h("div", { class: "sl-step", role: "group", "aria-label": label }, h("button", { class: "btn sm icon ghost", type: "button", "aria-label": "Diminuir " + label.toLowerCase(), onclick: () => st(-(val > 40 ? 4 : 2)) }, ico("M5 12h14")), inp, h("button", { class: "btn sm icon ghost", type: "button", "aria-label": "Aumentar " + label.toLowerCase(), onclick: () => st(val > 40 ? 4 : 2) }, ico("M12 5v14M5 12h14"))); };
    const tbNum = (label, val, min, max, step, fn, cls) => h("input", { class: "in sl-num " + (cls || ""), type: "number", min, max, step, value: val, "aria-label": label, title: label, onchange: (e) => { const v = clamp(+e.target.value || min, min, max); e.target.value = v; fn(v); } });
    const tbRange = (label, val, min, max, step, fn) => h("label", { class: "sl-rng", title: label }, h("span", null, label), h("input", { type: "range", min, max, step, value: val, "aria-label": label, oninput: (e) => fn(+e.target.value, true), onchange: (e) => fn(+e.target.value, false) }));
    const put = (...xs) => xs.forEach((x) => { if (x) tools.appendChild(x); });
    const pop = (label, icon, ...kids) => h("details", { class: "sl-pop" }, h("summary", { class: "btn sm", title: label, "aria-label": label }, icon, h("span", { class: "sl-lbl" }, label)), h("div", { class: "sl-popm" }, ...kids.filter(Boolean)));
    function drawTools() {
      clearBox(tools);
      const els = selected();
      if (!els.length) {
        if (tab === "animar" && animKey !== cur + ":") drawPanel();
        const s = slide();
        put(h("span", { class: "sl-ctx" }, "Slide " + (cur + 1)),
          h("button", { class: "btn sm", onclick: () => setTab("modelos") }, ico(IC.tpl), "Layout"),
          h("label", { class: "sl-color sl-colorlbl", title: "Cor de fundo" }, h("input", { type: "color", value: s.bg.type === "solid" ? s.bg.color.toLowerCase() : "#ffffff", "aria-label": "Cor de fundo do slide", onchange: (ev) => { slide().bg = cleanBg({ type: "solid", color: ev.target.value }); commit(); drawStage(); } }), h("span", null, "Fundo")),
          h("button", { class: "btn sm", onclick: () => setTab("animar") }, ico(IC.anim), "Animar slide"),
          h("button", { class: "btn sm", onclick: () => setTab("ia") }, ico(IC.ia), "Melhorar com IA"),
          h("span", { class: "spacer" }),
          h("span", { class: "small muted sl-hint" }, "Clique para selecionar · arraste no vazio para selecionar vários · ? mostra os atalhos"));
        return;
      }
      const e = els[0], all = (t) => els.every((x) => x.type === t);
      const flipPop = () => pop("Virar", ico(IC.flip), h("div", { class: "sl-col" }, h("button", { class: "btn sm ghost", "aria-pressed": String(!!e.flipX), onclick: tog((x) => { x.flipX = !e.flipX; }) }, "Virar na horizontal"), h("button", { class: "btn sm ghost", "aria-pressed": String(!!e.flipY), onclick: tog((x) => { x.flipY = !e.flipY; }) }, "Virar na vertical")));
      if (all("text")) {
        const fontSel = h("select", { class: "in sl-font", "aria-label": "Fonte", onchange: () => upd((x) => { x.font = fontSel.value; }) }, DATA().FONTS.map((f) => h("option", { value: f, selected: f === e.font, style: { fontFamily: fontCss(f) } }, f)));
        fontSel.style.fontFamily = fontCss(e.font);
        const isList = e.text.split("\n").filter((l) => l.trim()).every((l) => /^\s*•\s/.test(l));
        put(fontSel, tbStep("Tamanho da fonte", e.size, 6, 400, (v) => upd((x) => { x.size = v; fitText(x); })),
          tbColor("Cor do texto", e.color, (v, live) => upd((x) => { x.color = v; }, live)),
          tbBtn("Negrito", h("b", null, "B"), tog((x) => { x.bold = !e.bold; }), e.bold),
          tbBtn("Itálico", h("i", null, "I"), tog((x) => { x.italic = !e.italic; }), e.italic),
          tbBtn("Sublinhado", h("u", null, "U"), tog((x) => { x.underline = !e.underline; }), e.underline),
          (() => { const A = [["left", "à esquerda", IC.tl], ["center", "centralizado", IC.tc], ["right", "à direita", IC.tr], ["justify", "justificado", IC.tj]], i = Math.max(0, A.findIndex((a) => a[0] === e.align)), nx = A[(i + 1) % 4]; return tbBtn("Alinhamento do texto: " + A[i][1] + " (clique para " + nx[1] + ")", ico(A[i][2]), tog((x) => { x.align = nx[0]; })); })(),
          tbBtn(isList ? "Tirar marcadores de lista" : "Lista com marcadores", ico(IC.list), tog((x) => { x.text = x.text.split("\n").map((l) => (!l.trim() ? l : isList ? l.replace(/^\s*•\s?/, "") : "• " + l.replace(/^\s*[•\-*]\s*/, ""))).join("\n"); }), isList),
          pop("Espaçamento", ico("M4 6h16M4 12h16M4 18h16M20 3v18"), tbRange("Entrelinhas", e.lh, 0.8, 2.6, 0.05, (v, live) => upd((x) => { x.lh = v; }, live)), tbRange("Entre letras", e.ls, -4, 20, 0.5, (v, live) => upd((x) => { x.ls = v; }, live))),
          pop("Efeitos", ico(IC.fx),
            h("label", { class: "check sl-chk" }, h("input", { type: "checkbox", checked: !!e.shadow, onchange: (ev) => upd((x) => { x.shadow = ev.target.checked; }) }), "Sombra suave"),
            h("label", { class: "check sl-chk" }, h("input", { type: "checkbox", checked: !!e.fill, onchange: (ev) => { upd((x) => { x.fill = ev.target.checked ? (x.fill || "#FFF3C4") : ""; x.pad = ev.target.checked ? (x.pad || 16) : 0; }); drawTools(); } }), "Fundo colorido atrás do texto"),
            e.fill ? h("div", { class: "row" }, h("span", { class: "small" }, "Cor da caixa"), tbColor("Cor da caixa", e.fill, (v, live) => upd((x) => { x.fill = v; }, live))) : null,
            e.fill ? tbRange("Cantos", e.radius, 0, 60, 1, (v, live) => upd((x) => { x.radius = v; }, live)) : null,
            e.fill ? tbRange("Margem", e.pad, 0, 60, 1, (v, live) => upd((x) => { x.pad = v; }, live)) : null),
          tbBtn("Editar texto (duplo clique ou Enter)", AV.icon("pen"), () => startEdit(e.id)));
      } else if (all("shape")) {
        const line = e.shape === "line";
        if (!line) put(h("label", { class: "check sl-chk" }, h("input", { type: "checkbox", checked: !!e.fill, onchange: (ev) => upd((x) => { x.fill = ev.target.checked ? th().accent : ""; if (!ev.target.checked && !x.sw) { x.sw = 4; x.stroke = x.stroke || "#1F2A26"; } drawTools(); }) }), "Preencher"), e.fill ? tbColor("Cor de preenchimento", e.fill, (v, live) => upd((x) => { x.fill = v; }, live)) : null);
        put(pop(line ? "Linha" : "Borda", ico("M4 4h16v16H4z"),
          h("div", { class: "row" }, h("span", { class: "small" }, "Cor"), tbColor(line ? "Cor da linha" : "Cor da borda", e.stroke || "#1F2A26", (v, live) => upd((x) => { x.stroke = v; if (!x.sw) x.sw = line ? 6 : 3; }, live))),
          tbRange("Espessura", e.sw, 0, 40, 1, (v, live) => upd((x) => { x.sw = v; if (v && !x.stroke) x.stroke = "#1F2A26"; }, live)),
          ["rect", "round"].includes(e.shape) ? tbRange("Cantos", e.radius, 0, 200, 1, (v, live) => upd((x) => { x.radius = v; }, live)) : null), line ? null : flipPop());
      } else if (all("figure")) {
        put(tbColor("Cor principal da figura", e.fill || (figById(e.fig) || {}).c || "#000000", (v, live) => upd((x) => { x.fill = v; }, live)), h("button", { class: "btn sm ghost", onclick: () => upd((x) => { x.fill = ""; }) }, "Cores originais"), flipPop());
      } else if (all("sticker")) {
        put(h("span", { class: "sl-ctx" }, "Adesivo"), flipPop());
      } else if (all("image") && els.length === 1) {
        const FP = [["Original", { fb: 100, fc: 100, fs: 100, fbl: 0, fg: 0, fsp: 0 }], ["P&B", { fb: 100, fc: 110, fs: 100, fbl: 0, fg: 100, fsp: 0 }], ["Sépia", { fb: 100, fc: 100, fs: 100, fbl: 0, fg: 0, fsp: 80 }], ["Vívido", { fb: 104, fc: 115, fs: 150, fbl: 0, fg: 0, fsp: 0 }], ["Suave", { fb: 108, fc: 90, fs: 85, fbl: 0, fg: 0, fsp: 0 }], ["Contraste", { fb: 95, fc: 135, fs: 110, fbl: 0, fg: 0, fsp: 0 }]];
        const fr = (label, key, min, max) => tbRange(label, e[key], min, max, 1, (v, live) => upd((x) => { x[key] = v; }, live));
        put(h("button", { class: "btn sm", disabled: !e.src, onclick: () => cropDialog(e) }, ico(IC.crop), "Recortar"),
          h("button", { class: "btn sm", onclick: () => replaceImage(e) }, AV.icon("image"), e.src ? "Trocar" : "Escolher imagem"),
          e.src ? pop("Filtros", ico(IC.filter), h("div", { class: "sl-fpre" }, FP.map(([n, v]) => h("button", { class: "btn sm ghost", onclick: tog((x) => Object.assign(x, v)) }, n))),
            fr("Brilho", "fb", 0, 200), fr("Contraste", "fc", 0, 200), fr("Saturação", "fs", 0, 300), fr("Desfoque", "fbl", 0, 20), fr("Preto e branco", "fg", 0, 100), fr("Sépia", "fsp", 0, 100)) : null,
          pop("Borda e cantos", ico("M4 4h16v16H4z"), tbRange("Cantos", e.radius, 0, 300, 1, (v, live) => upd((x) => { x.radius = v; }, live)),
            h("div", { class: "row" }, h("span", { class: "small" }, "Cor"), tbColor("Cor da borda", e.stroke || "#FFFFFF", (v, live) => upd((x) => { x.stroke = v; if (!x.sw) x.sw = 6; }, live))),
            tbRange("Borda", e.sw, 0, 30, 1, (v, live) => upd((x) => { x.sw = v; if (v && !x.stroke) x.stroke = "#FFFFFF"; }, live))),
          flipPop(),
          h("input", { class: "in sl-alt", value: e.alt, placeholder: "Descrição da imagem", "aria-label": "Descrição da imagem (texto alternativo)", "data-notr": "", onchange: (ev) => upd((x) => { x.alt = str(ev.target.value, 200); }) }));
      } else if (all("table") && els.length === 1) {
        put(h("button", { class: "btn sm", onclick: () => tableDialog(e) }, ico(IC.table), "Editar tabela"), tbStep("Tamanho do texto", e.size, 8, 60, (v) => upd((x) => { x.size = v; })),
          tbColor("Cor do cabeçalho", e.head, (v, live) => upd((x) => { x.head = v; x.headInk = inkOn(v); }, live)), tbColor("Cor das células", e.fill || "#FFFFFF", (v, live) => upd((x) => { x.fill = v; }, live)), tbColor("Cor do texto", e.color, (v, live) => upd((x) => { x.color = v; }, live)));
      } else if (all("chart") && els.length === 1) {
        put(h("button", { class: "btn sm", onclick: () => chartDialog(e) }, ico(IC.chart), "Editar dados"),
          h("select", { class: "in sl-font", "aria-label": "Tipo de gráfico", onchange: (ev) => upd((x) => { x.chart = ev.target.value; }) }, h("option", { value: "bar", selected: e.chart === "bar" }, "Barras"), h("option", { value: "pie", selected: e.chart === "pie" }, "Pizza")),
          tbStep("Tamanho do texto", e.size, 8, 48, (v) => upd((x) => { x.size = v; })), tbColor("Cor do texto", e.color, (v, live) => upd((x) => { x.color = v; }, live)));
      } else put(h("span", { class: "sl-ctx" }, els.length + " selecionados"));
      const multi = els.length > 1, grouped = els.some((x) => x.group);
      const pos = h("details", { class: "sl-pop r" }, h("summary", { class: "btn sm", title: "Posição", "aria-label": "Posição" }, ico(IC.layers), h("span", { class: "sl-lbl" }, "Posição")),
        h("div", { class: "sl-popm" },
          h("p", { class: "small muted" }, multi ? "Alinhar entre si" : "Alinhar no slide"),
          h("div", { class: "row" }, [["l", "Alinhar à esquerda", IC.al], ["c", "Centralizar na horizontal", IC.ac], ["r", "Alinhar à direita", IC.ar], ["t", "Alinhar ao topo", IC.at], ["m", "Centralizar na vertical", IC.am], ["b", "Alinhar à base", IC.ab]].map(([v, l, d]) => tbBtn(l, ico(d), () => align(v)))),
          multi ? h("div", { class: "row" }, h("button", { class: "btn sm ghost", onclick: () => distribute("h") }, "Distribuir na horizontal"), h("button", { class: "btn sm ghost", onclick: () => distribute("v") }, "Distribuir na vertical")) : null,
          h("p", { class: "small muted" }, "Camadas"),
          h("div", { class: "sl-col" }, [["front", "Trazer para a frente"], ["up", "Avançar uma camada"], ["down", "Recuar uma camada"], ["back", "Enviar para trás"]].map(([v, l]) => h("button", { class: "btn sm ghost", onclick: () => layer(v) }, l)))));
      put(h("span", { class: "sl-sep" }),
        pop("Transparência", ico("M12 3a9 9 0 1 0 0 18zM12 3a9 9 0 0 1 0 18"), tbRange("Opacidade", e.opacity, 0.05, 1, 0.05, (v, live) => upd((x) => { x.opacity = v; }, live))),
        e.type !== "text" ? tbBtn("Sombra", ico(IC.shadow), tog((x) => { x.shadow = !e.shadow; }), e.shadow) : null,
        h("button", { class: "btn sm" + (e.anim ? " sl-on" : ""), type: "button", "aria-pressed": String(!!e.anim), title: "Animar", onclick: () => setTab("animar") }, ico(IC.anim), h("span", { class: "sl-lbl" }, "Animar")),
        tbBtn(e.link ? "Editar link" : "Adicionar link", AV.icon("link"), () => linkDialog(), !!e.link),
        pos,
        multi || grouped ? tbBtn(grouped && !(multi && !els.every((x) => x.group && x.group === e.group)) ? "Desagrupar (Ctrl+Shift+G)" : "Agrupar (Ctrl+G)", ico(IC.group), () => groupSel(!(grouped && els.every((x) => x.group && x.group === e.group))), grouped) : null,
        tbBtn(e.locked ? "Desbloquear" : "Bloquear", ico(e.locked ? IC.lock : IC.unlock), () => { const v = !e.locked; selected().forEach((x) => (x.locked = v)); commit(); drawStage(); drawTools(); }, e.locked),
        tbBtn("Duplicar (Ctrl+D)", AV.icon("copy"), () => dupSel()),
        tbBtn("Excluir (Delete)", AV.icon("trash"), () => removeSel()));
      if (tab === "animar" && animKey !== cur + ":" + sel.join(",")) drawPanel();
      tools.querySelectorAll("details").forEach((d) => d.addEventListener("toggle", () => { if (d.open) tools.querySelectorAll("details[open]").forEach((o) => { if (o !== d) o.open = false; }); }));
    }

    /* ---------- painel lateral ---------- */
    const secOpen = {};
    const sec = (title, ...kids) => { const d = h("details", { class: "sl-psec", open: secOpen[title] !== false, ontoggle: () => { secOpen[title] = d.open; } }, h("summary", null, h("h3", null, title), ico("M6 9l6 6 6-6")), h("div", { class: "sl-psecb" }, ...kids.filter(Boolean))); return d; };
    function drawPanel() {
      const keep = panelBody.dataset.tab === tab ? panelBody.scrollTop : 0; panelBody.dataset.tab = tab;
      clearBox(panelBody);
      const fn = { ia: pIA, modelos: pModelos, elementos: pElementos, texto: pTexto, imagens: pImagens, fundo: pFundo, dados: pDados, animar: pAnimar, meus: pMeus }[tab];
      fn && fn(); panelBody.scrollTop = keep;
    }
    const SAMPLE = { title: "Título", subtitle: "Subtítulo", text: "Texto do slide com uma explicação curta.", bullets: ["Primeiro", "Segundo", "Terceiro"], left: { title: "A", bullets: ["um", "dois"] }, right: { title: "B", bullets: ["um", "dois"] }, quote: "Uma frase marcante.", author: "Autor", items: [{ t: "1", d: "início", e: "💡" }, { t: "2", d: "meio", e: "📚" }, { t: "3", d: "fim", e: "🌱" }], options: ["A", "B", "C", "D"] };
    function applyLayout(layout) {
      endEdit();
      if (asNew) { addSlide(build(layout, {}, th())); return; }
      const s = slide(), c = extract(s), keep = s.els.filter((e) => !e.role), n = build(layout, c, th(), s.notes);
      n.id = s.id; n.transition = s.transition; n.els.push(...keep); deck.slides[cur] = n; sel = []; commit(); drawStage(); drawTools();
    }
    function pModelos() {
      const q = h("input", { class: "in sl-search", type: "search", placeholder: "Buscar modelos e layouts", "aria-label": "Buscar modelos e layouts" });
      const tplBox = h("div", { class: "sl-tgrid2" });
      const fillT = () => { clearBox(tplBox); const k = q.value.trim().toLowerCase(); (AV.SLIDE_MODELOS || []).filter((t) => !k || (t.title + " " + t.cat + " " + t.desc).toLowerCase().includes(k)).forEach((t) => tplBox.appendChild(h("button", { class: "sl-tcard", "aria-label": "Adicionar os slides do modelo " + t.title, onclick: () => { const d = fromTemplate(t); deck.slides.push(...d.slides); cur = deck.slides.length - d.slides.length; sel = []; commit(); drawAll(); AV.toast(d.slides.length + " slides adicionados."); } }, lazy(148, () => mini(tplCover(t), 148), bgBase(theme(t.theme).cover)), h("span", null, t.title)))); if (!tplBox.childNodes.length) tplBox.appendChild(h("p", { class: "small muted" }, "Nenhum modelo encontrado.")); };
      q.addEventListener("input", AV.debounce(fillT, 150));
      panelBody.append(q, sec("Layouts do slide",
        h("label", { class: "check sl-chk" }, h("input", { type: "checkbox", checked: asNew, onchange: (e) => { asNew = e.target.checked; } }), "Adicionar como novo slide"),
        h("div", { class: "sl-lgrid" }, LAYOUTS.map(([id, label]) => h("button", { class: "sl-lay", "aria-label": "Layout: " + label, onclick: () => applyLayout(id) }, lazy(140, () => mini(build(id, SAMPLE, th()), 140), bgBase(th().bg)), h("span", null, label))))),
        sec("Estilo visual da apresentação",
          h("p", { class: "small muted" }, "Troca cores, fontes e enfeites de todos os slides. Textos e imagens são mantidos."),
          h("div", { class: "sl-themes" }, Object.keys(DATA().THEMES).map((k) => { const t = DATA().THEMES[k]; return h("button", { class: "sl-theme" + (deck.theme === k ? " on" : ""), "aria-pressed": String(deck.theme === k), "aria-label": "Estilo " + t.name, onclick: () => applyTheme(k) }, lazy(140, () => mini(build("cover", { title: t.name, subtitle: "Estilo visual" }, t), 140), bgBase(t.cover)), h("span", null, t.name)); }))),
        sec("Modelos prontos", h("p", { class: "small muted" }, "Clique para adicionar ao fim desta apresentação todos os slides do modelo."), tplBox));
      fillT();
    }
    function pIA() {
      const st = h("div", { class: "small muted", "aria-live": "polite" });
      const topic = h("input", { class: "in", id: "sl-ia-topic", placeholder: "Ex.: as fases da Lua", "aria-label": "Tema dos novos slides" });
      const n = h("select", { class: "in", "aria-label": "Quantos slides" }, [2, 3, 4, 5, 6].map((k) => h("option", { value: k, selected: k === 3 }, k + " slides")));
      const goB = h("button", { class: "btn pri", onclick: async () => {
        const t = topic.value.trim(); if (!t) { topic.focus(); return; }
        const ac = new AbortController(); AV.busy(goB, true, "Criando…");
        try {
          const made = await aiDeck({ topic: t, level: deck.level, subject: deck.subject, codes: deck.bncc, count: +n.value + 2, theme: deck.theme, lang: deck.lang, images: typeof AV.findImages === "function", extra: "Estes slides serão inseridos no meio de uma apresentação já existente chamada \"" + deck.title + "\"." }, ac.signal, (m) => { st.textContent = AV.t(m); });
          const add = made.slides.slice(1, -1).slice(0, +n.value); deck.slides.splice(cur + 1, 0, ...add); cur += 1; sel = []; commit(); drawAll(); AV.toast(add.length + " slides criados com IA. Revise antes de apresentar.");
        } catch (e) { AV.toast(AV.AI.explain(e), 6000); }
        AV.busy(goB, false); st.textContent = "";
      } }, AV.icon("sparkle"), "Criar slides");
      const tone = h("select", { class: "in", "aria-label": "Tom do texto" }, ["mais simples para crianças", "mais divertido", "mais formal", "mais acolhedor"].map((x) => h("option", null, x)));
      const lang = h("select", { class: "in", "aria-label": "Idioma da tradução", "data-notr": "" }, [["en", "English"], ["es", "Español"], ["pt", "Português"]].map(([v, l]) => h("option", { value: v }, l)));
      const quick = (label, req, o) => h("button", { class: "sl-aibtn", onclick: () => quickImprove(typeof req === "function" ? req() : req, Object.assign({ status: st }, o)) }, AV.icon("sparkle"), h("span", null, label));
      panelBody.append(
        sec("Melhorar este slide", h("p", { class: "small muted" }, "Selecione caixas de texto para mexer só nelas, ou deixe sem seleção para o slide todo."),
          h("div", { class: "sl-aigrid" },
            quick("Resumir", "Resuma cada texto ao essencial: frases curtas, listas com no máximo 4 itens. Slide não é apostila."),
            quick("Tornar mais visual", "Transforme parágrafos em tópicos curtos e escaneáveis, com uma palavra-chave no início de cada item e um emoji pertinente quando ajudar."),
            quick("Corrigir o português", "Corrija ortografia, acentuação, pontuação e concordância sem mudar o sentido."),
            quick("Gerar notas do apresentador", "Escreva notas do apresentador ricas (3 a 5 frases) com explicação, exemplo do dia a dia e uma pergunta para a turma. Não altere os textos.", { notesOnly: true })),
          h("div", { class: "row sl-airow" }, tone, quick("Mudar o tom", () => "Reescreva os textos com um tom " + tone.value + ".")),
          h("div", { class: "row sl-airow" }, lang, quick("Traduzir", () => "Traduza os textos para " + AV.contentLangName(lang.value) + ", mantendo o formato.")),
          h("button", { class: "btn sm", onclick: () => improve() }, "Pedido livre…"), st),
        sec("Criar slides com IA", h("p", { class: "small muted" }, "A IA escreve slides enxutos com layouts variados e os insere depois do slide atual" + (typeof AV.findImages === "function" ? ", com imagens creditadas." : ".")),
          h("label", { class: "f" }, "Tema", topic), h("div", { class: "row" }, n, goB)),
        sec("Apresentação nova com IA", h("p", { class: "small muted" }, "Para criar uma apresentação inteira alinhada à BNCC, use o formulário da galeria."),
          h("button", { class: "btn sm", onclick: () => { destroy(); setTimeout(() => { const f = document.getElementById("sl-topic"); f && f.focus(); }, 50); } }, "Abrir o formulário completo")));
    }
    function pMeus() {
      const g = h("div", { class: "sl-mgrid" });
      deck.slides.forEach((s, i) => g.appendChild(h("button", { class: "sl-mcard" + (i === cur ? " on" : ""), "aria-label": "Ir para o slide " + (i + 1), "aria-current": String(i === cur), onclick: () => goSlide(i) }, lazy(140, () => mini(s, 140), bgBase(s.bg)), h("span", null, (i + 1) + ". " + ((s.els.find((e) => e.role === "title") || {}).text || (LAYOUTS.find((l) => l[0] === s.layout) || [, "Slide"])[1]).slice(0, 40)))));
      const others = DeckStore.list().filter((d) => d.id !== deck.id).slice(0, 12);
      panelBody.append(
        sec("Slides desta apresentação", h("div", { class: "row" }, h("button", { class: "btn sm", onclick: () => toggleGrid(true) }, ico(IC.grid), "Ver em grade"), h("button", { class: "btn sm", onclick: () => addSlide() }, AV.icon("plus"), "Novo slide")), g),
        sec("Minhas apresentações", others.length ? h("div", { class: "sl-col" }, others.map((d) => h("button", { class: "sl-deckrow", onclick: () => openOther && openOther(d.id) }, h("b", { "data-notr": "" }, d.title), h("span", { class: "small muted" }, (d.slides || []).length + " slides · " + AV.fmtDate(d.updated))))) : h("p", { class: "small muted" }, "Suas outras apresentações aparecem aqui.")));
    }
    async function applyTheme(k) {
      if (k === deck.theme) return;
      if (!(await AV.confirm("Trocar o estilo visual?", "As cores, fontes e enfeites de todos os slides mudam para o estilo " + DATA().THEMES[k].name + ". Ajustes manuais de posição nos textos do layout podem ser refeitos. Dá para desfazer com Ctrl+Z.", "Trocar estilo"))) return;
      deck.theme = k; const t = theme(k);
      deck.slides = deck.slides.map((s) => { if (!s.layout) { s.bg = AV.clone(t.bg); return s; } const n = build(s.layout, extract(s), t, s.notes); n.id = s.id; n.transition = s.transition; n.els.push(...s.els.filter((e) => !e.role)); return n; });
      sel = []; commit(); drawAll();
    }
    function pElementos() {
      const q = h("input", { class: "in", type: "search", placeholder: "Buscar formas, figuras ou adesivos", "aria-label": "Buscar elementos" });
      const box = h("div");
      const draw = () => {
        const s = q.value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""), m = (t) => !s || t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(s);
        clearBox(box);
        const shapes = SHAPES.filter((x) => m(x[1] + " forma"));
        if (shapes.length) box.append(sec("Formas", h("div", { class: "sl-egrid" }, shapes.map(([id, label]) => {
          const pv = svg("svg", { viewBox: "-4 -4 108 88", width: "100%", height: "100%", "aria-hidden": "true" }); pv.appendChild(svg("path", { d: shapePath(id, 100, 80, id === "round" ? 18 : 0), fill: id === "line" ? "none" : "currentColor", stroke: id === "line" ? "currentColor" : "none", "stroke-width": 8, "stroke-linecap": "round" }));
          return h("button", { class: "sl-eb", "aria-label": "Adicionar " + label, title: label, onclick: () => addEl(mk("shape", id === "line" ? { shape: "line", w: 400, h: 24, fill: "", stroke: th().ink, sw: 6 } : { shape: id, w: 260, h: id === "arrow" || id === "bubble" || id === "parallelogram" ? 180 : 260, fill: th().accent })) }, pv);
        }))));
        const figs = DATA().FIGURES.filter((f) => m(f.name + " figura ilustracao"));
        if (figs.length) box.append(sec("Figuras e ilustrações", h("div", { class: "sl-egrid" }, figs.map((f) => h("button", { class: "sl-eb", "aria-label": "Adicionar figura " + f.name, title: f.name, onclick: () => addEl(mk("figure", { fig: f.id, w: 240, h: 240 })) }, figureSvg(f.id))))));
        DATA().STICKERS.filter((c) => m(c[0] + " adesivo emoji")).forEach(([cat, list]) => box.append(sec("Adesivos · " + cat, h("div", { class: "sl-sgrid", "data-notr": "" }, list.map((em) => h("button", { class: "sl-st", "aria-label": AV.t("Adicionar adesivo") + " " + em, onclick: () => addEl(mk("sticker", { emoji: em, w: 160, h: 160 })) }, em))))));
        if (!box.childNodes.length) box.append(h("p", { class: "muted small" }, "Nada encontrado."));
      };
      q.addEventListener("input", AV.debounce(draw, 150)); draw();
      panelBody.append(q, box);
    }
    function pTexto() {
      const t = th();
      const add = (o, role) => addEl(mk("text", Object.assign({ font: t.fontB, color: t.ink, w: 700, h: 60 }, o)), role);
      panelBody.append(sec("Adicionar texto",
        h("button", { class: "sl-tadd", style: { fontSize: "1.5rem", fontWeight: 800 }, onclick: () => add({ text: "Adicione um título", font: t.fontT, size: 64, bold: true, w: 900, h: 80 }) }, "Adicionar título"),
        h("button", { class: "sl-tadd", style: { fontSize: "1.15rem", fontWeight: 700 }, onclick: () => add({ text: "Adicione um subtítulo", font: t.fontT, size: 40, bold: true, w: 800, h: 56 }) }, "Adicionar subtítulo"),
        h("button", { class: "sl-tadd", onclick: () => add({ text: "Adicione um texto aqui. Clique duas vezes para editar.", size: 28, lh: 1.4, w: 700, h: 90 }) }, "Adicionar corpo de texto"),
        h("button", { class: "sl-tadd", style: { fontStyle: "italic" }, onclick: () => add({ text: "“Uma frase marcante.”", font: "Georgia", size: 40, italic: true, align: "center", w: 800, h: 60 }) }, "Citação"),
        h("button", { class: "sl-tadd", onclick: () => add({ text: "• Primeiro item\n• Segundo item\n• Terceiro item", size: 28, lh: 1.5, w: 600, h: 130 }) }, "Lista com marcadores"),
        h("button", { class: "sl-tadd", style: { fontSize: ".85rem" }, onclick: () => add({ text: "Fonte: autor, obra, ano.", size: 16, color: t.muted, w: 600, h: 24 }) }, "Legenda / fonte"),
        h("button", { class: "sl-tadd", onclick: () => add({ text: "Destaque", size: 30, bold: true, fill: t.accent, color: inkOn(t.accent), pad: 18, radius: 16, align: "center", w: 360, h: 80 }) }, "Texto em caixa colorida")),
        sec("Combinações de fontes", h("div", { class: "sl-col" }, DATA().FONT_PAIRS.map((p) => h("div", { class: "sl-pair" },
          h("button", { class: "sl-pairb", "aria-label": "Inserir combinação " + p.name, onclick: () => { const a = mk("text", { text: "Título " + p.name, font: p.t, size: 60, bold: true, color: t.ink, w: 900, h: 76, x: 190, y: 250 }), b = mk("text", { text: "Texto de apoio com a fonte " + p.b + ".", font: p.b, size: 28, color: t.muted, w: 900, h: 40, x: 190, y: 340 }); slide().els.push(a, b); sel = [a.id, b.id]; commit(); drawStage(); drawTools(); } },
            h("b", { style: { fontFamily: fontCss(p.t) } }, p.name), h("span", { style: { fontFamily: fontCss(p.b) } }, p.t + " + " + p.b)),
          h("button", { class: "btn sm ghost", "aria-label": "Usar a combinação " + p.name + " em todos os slides", title: "Usar em todos os slides", onclick: () => { deck.slides.forEach((s) => s.els.forEach((e) => { if (e.type !== "text" || e.role === "qmark") return; e.font = ["title", "h1", "h2", "t0", "t1", "t2", "t3", "t4", "t5", "quote", "vst"].includes(e.role) || e.size >= 40 ? p.t : p.b; })); commit(); drawAll(); AV.toast("Fontes aplicadas em todos os slides."); } }, "Em todos"))))));
    }
    async function insertImage(img, credit, at) {
      const sz = img.iw ? img : Object.assign({}, img, await imgSize(img.src));
      const maxW = 640, maxH = 460, r = Math.min(maxW / (sz.iw || maxW), maxH / (sz.ih || maxH), 1.5), w = Math.round((sz.iw || maxW) * r), hh = Math.round((sz.ih || maxH) * r);
      const s = slide(), ph = selected().find((e) => e.type === "image" && !e.src) || s.els.find((e) => e.type === "image" && !e.src && e.role === "img");
      let e;
      if (ph && !at) { Object.assign(ph, { src: img.src, iw: sz.iw, ih: sz.ih, zoom: 1, cx: 0.5, cy: 0.5, alt: img.alt || ph.alt }); e = ph; commit(); drawStage(); sel = [e.id]; drawSel(); drawTools(); }
      else e = addEl(mk("image", Object.assign({ src: img.src, iw: sz.iw, ih: sz.ih, w, h: hh, alt: img.alt || "" }, at ? { x: Math.round(clamp(at.x - w / 2, -w / 2, W - w / 2)), y: Math.round(clamp(at.y - hh / 2, -hh / 2, H - hh / 2)) } : {})));
      if (credit) {
        const slot = ph && ph.role === "img" ? s.els.find((x) => x.role === "credit" && !x.text.trim()) : null;
        if (slot) slot.text = credit;
        else s.els.push(mk("text", { text: credit, font: th().fontB, size: 14, color: th().muted, x: e.x, y: Math.min(H - 30, e.y + e.h + 6), w: Math.max(260, e.w), h: 22 }));
        commit(); drawStage(); drawSel();
      }
      return e;
    }
    function insertFile(f) { readImage(f).then((im) => insertImage(Object.assign(im, { alt: f.name.replace(/\.[a-z0-9]+$/i, "") }))).catch((e) => AV.toast(e.message || "Não foi possível usar a imagem.")); }
    function replaceImage(e) { pickFile((f) => readImage(f).then((im) => { Object.assign(e, { src: im.src, iw: im.iw, ih: im.ih, zoom: 1, cx: 0.5, cy: 0.5 }); if (!e.alt) e.alt = f.name.replace(/\.[a-z0-9]+$/i, ""); commit(); drawStage(); sel = [e.id]; drawSel(); drawTools(); }).catch((x) => AV.toast(x.message))); }
    function pImagens() {
      panelBody.append(sec("Enviar do computador", h("button", { class: "btn pri", onclick: () => pickFile(insertFile) }, AV.icon("upload"), "Enviar imagem"),
        h("p", { class: "small muted" }, "PNG, JPG, GIF ou WEBP. Imagens grandes são reduzidas automaticamente (até cerca de 2 MB). Também dá para colar (Ctrl+V) uma imagem copiada.")));
      if (typeof AV.findImages === "function") {
        const q = h("input", { class: "in", type: "search", placeholder: "Ex.: vulcão, célula animal, mapa do Brasil", "aria-label": "Buscar imagens com fonte" });
        const out = h("div", { class: "sl-igrid" }), st = h("p", { class: "small muted", "aria-live": "polite" });
        let ac = null;
        const go = async () => {
          const term = q.value.trim(); if (!term) { q.focus(); return; }
          if (ac) ac.abort(); ac = new AbortController(); clearBox(out); st.textContent = AV.t("Buscando imagens com licença livre…");
          try {
            const res = (await AV.findImages(term, 8, ac.signal)) || [];
            st.textContent = res.length ? AV.t("Clique em uma imagem para inserir com o crédito.") : AV.t("Nenhuma imagem encontrada. Tente outras palavras (em inglês costuma dar mais resultados).");
            res.filter((r) => okSrc(r.data)).forEach((r) => out.appendChild(h("figure", { class: "sl-ires" },
              h("button", { "aria-label": "Inserir imagem: " + (r.caption || term), onclick: () => insertImage({ src: r.data, alt: str(r.caption || term, 200) }, ["Imagem: " + str(r.credit || "autor desconhecido", 120), str(r.license, 60), "Wikimedia Commons"].filter(Boolean).join(" · ")) }, h("img", { src: r.data, alt: "" })),
              h("figcaption", { class: "small" }, h("span", { "data-notr": "" }, str(r.credit || "", 80)), " · ", h("b", null, str(r.license || "", 40)), r.source && /^https?:/i.test(r.source) ? h("a", { href: AV.safeUrl(r.source), target: "_blank", rel: "noopener noreferrer" }, " fonte") : null))));
          } catch (e) { if (!(e && e.name === "AbortError")) st.textContent = AV.t("A busca de imagens não respondeu. Verifique a internet."); }
        };
        q.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
        panelBody.append(sec("Imagens com fonte (Wikimedia Commons)", h("div", { class: "row" }, q, h("button", { class: "btn sm", onclick: go }, AV.icon("search"), "Buscar")), st, out,
          h("p", { class: "small muted" }, "Só imagens com licença livre. O crédito entra como legenda no slide; mantenha-o ao compartilhar.")));
      } else panelBody.append(sec("Imagens com fonte", h("p", { class: "small muted" }, "A busca de imagens não está disponível nesta versão. Envie imagens do computador.")));
      const used = [...new Set(deck.slides.flatMap((s) => s.els.filter((e) => e.type === "image" && e.src).map((e) => e.src)))].slice(0, 12);
      if (used.length) panelBody.append(sec("Já usadas nesta apresentação", h("div", { class: "sl-igrid" }, used.map((src) => h("button", { class: "sl-ires", "aria-label": "Inserir imagem já usada", onclick: () => insertImage({ src }) }, h("img", { src, alt: "" }))))));
    }
    function setBg(b, all) { const bg = cleanBg(b); if (all) deck.slides.forEach((s) => (s.bg = AV.clone(bg))); else slide().bg = bg; commit(); drawStage(); drawPanel(); }
    function pFundo() {
      const b = slide().bg;
      const sw = (label, style, fn, on) => { const x = h("button", { class: "sl-sw" + (on ? " on" : ""), "aria-label": label, title: label, "aria-pressed": String(!!on), onclick: fn }); Object.assign(x.style, style); return x; };
      panelBody.append(
        sec("Cores", h("div", { class: "sl-swgrid" }, DATA().BG_SOLIDS.map((c) => sw("Fundo " + c, { background: c }, () => setBg({ type: "solid", color: c }), b.type === "solid" && b.color.toLowerCase() === c.toLowerCase())),
          h("label", { class: "sl-sw sl-swc", title: "Outra cor" }, h("input", { type: "color", value: b.type === "solid" ? b.color.toLowerCase() : "#ffffff", "aria-label": "Escolher outra cor de fundo", onchange: (e) => setBg({ type: "solid", color: e.target.value }) })))),
        sec("Degradês", h("div", { class: "sl-swgrid" }, DATA().BG_GRADS.map((g) => sw("Degradê " + g[0] + " " + g[1], { backgroundImage: "linear-gradient(" + g[2] + "deg," + g[0] + "," + g[1] + ")" }, () => setBg({ type: "grad", c1: g[0], c2: g[1], angle: g[2] }), b.type === "grad" && b.c1 === g[0] && b.c2 === g[1]))),
          b.type === "grad" ? h("div", { class: "row" }, tbColor("Cor inicial", b.c1, (v, live) => { if (!live) setBg(Object.assign({}, b, { c1: v })); }), tbColor("Cor final", b.c2, (v, live) => { if (!live) setBg(Object.assign({}, b, { c2: v })); }),
            h("label", { class: "sl-rng" }, h("span", null, "Ângulo"), h("input", { type: "range", min: 0, max: 360, step: 15, value: b.angle, "aria-label": "Ângulo do degradê", onchange: (e) => setBg(Object.assign({}, b, { angle: +e.target.value })) }))) : null),
        sec("Padrões", h("div", { class: "sl-swgrid" }, DATA().PATTERNS.map(([p, label]) => { const pb = { type: "pattern", pattern: p, color: b.type === "pattern" ? b.color : b.type === "solid" ? b.color : "#FFFFFF", c2: b.type === "pattern" ? b.c2 : "#D3DCE6" }; return sw("Padrão " + label, { backgroundColor: pb.color, backgroundImage: 'url("' + patternUrl(pb) + '")' }, () => setBg(pb), b.type === "pattern" && b.pattern === p); })),
          b.type === "pattern" ? h("div", { class: "row" }, h("span", { class: "small" }, "Base"), tbColor("Cor de base do padrão", b.color, (v, live) => { if (!live) setBg(Object.assign({}, b, { color: v })); }), h("span", { class: "small" }, "Desenho"), tbColor("Cor do desenho do padrão", b.c2, (v, live) => { if (!live) setBg(Object.assign({}, b, { c2: v })); })) : null),
        sec("Imagem de fundo", h("button", { class: "btn sm", onclick: () => pickFile((f) => readImage(f).then((im) => setBg({ type: "image", src: im.src, dim: 0.25 })).catch((e) => AV.toast(e.message))) }, AV.icon("upload"), "Enviar imagem de fundo"),
          b.type === "image" ? tbRange("Escurecer", b.dim, 0, 0.85, 0.05, (v, live) => { b.dim = v; applyBg(stageSlide, b); if (!live) { commit(); } }) : null),
        sec("Aplicar", h("div", { class: "sl-col" }, h("button", { class: "btn sm", onclick: () => setBg(slide().bg, true) }, "Usar este fundo em todos os slides"),
          h("button", { class: "btn sm ghost", onclick: () => setBg(COVERISH.includes(slide().layout) ? th().cover : th().bg) }, "Voltar ao fundo do estilo"))));
    }
    function pDados() {
      const rs = h("select", { class: "in", "aria-label": "Linhas" }, [2, 3, 4, 5, 6, 8, 10].map((n) => h("option", { value: n, selected: n === 4 }, n + " linhas")));
      const cs = h("select", { class: "in", "aria-label": "Colunas" }, [2, 3, 4, 5, 6].map((n) => h("option", { value: n, selected: n === 3 }, n + " colunas")));
      panelBody.append(sec("Tabela", h("div", { class: "row" }, rs, cs),
        h("button", { class: "btn sm pri", onclick: () => { const r = +rs.value, c = +cs.value, rows = Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => (i ? "" : "Coluna " + (j + 1)))); const t = th(); const e = addEl(mk("table", { rows, w: Math.min(1100, c * 240), h: r * 64, head: t.accent, headInk: inkOn(t.accent), color: t.ink, fill: t.card, font: t.fontB })); tableDialog(e); } }, AV.icon("plus"), "Inserir tabela"),
        h("p", { class: "small muted" }, "Dê dois cliques na tabela para editar as células.")),
        sec("Gráficos simples", h("div", { class: "sl-col" },
          h("button", { class: "btn sm", onclick: () => { const t = th(); const e = addEl(mk("chart", { chart: "bar", w: 760, h: 440, color: t.ink, font: t.fontB, colors: [t.accent, t.accent2].concat(DEF.chart.colors) })); chartDialog(e); } }, ico(IC.chart), "Gráfico de barras"),
          h("button", { class: "btn sm", onclick: () => { const t = th(); const e = addEl(mk("chart", { chart: "pie", w: 720, h: 420, color: t.ink, font: t.fontB, colors: [t.accent, t.accent2].concat(DEF.chart.colors) })); chartDialog(e); } }, ico(IC.chart), "Gráfico de pizza")),
          h("p", { class: "small muted" }, "Digite rótulos e valores; o gráfico é desenhado na hora e vira gráfico editável no PowerPoint.")));
    }

    /* ---------- animações no editor ---------- */
    let animKey = "", lastPreset = "", pv = null;
    const elName = (e) => (e.type === "text" ? "“" + e.text.replace(/\s+/g, " ").slice(0, 26) + (e.text.length > 26 ? "…" : "") + "”" : { shape: "Forma", sticker: "Adesivo " + e.emoji, figure: "Figura " + ((figById(e.fig) || {}).name || ""), image: "Imagem", table: "Tabela", chart: "Gráfico" }[e.type] || e.type);
    function defaultDur(e, style) { if (style === "lines") return clamp(0.45 * e.text.split("\n").length, 0.8, 3); if (style === "type") return clamp(Array.from(e.text).length * 0.04, 0.5, 4); return 0.8; }
    function setAnim(patch, els) {
      (els || selected()).forEach((e) => {
        const base = e.anim || { in: "", dur: 0.8, delay: 0, dir: "left", start: "enter", out: "", loop: "" };
        if (patch.in && patch.in !== base.in && patch.dur == null) patch = Object.assign({}, patch, { dur: defaultDur(e, patch.in) });
        const a = cleanAnim(Object.assign({}, base, patch), e.type);
        if (a) e.anim = a; else delete e.anim;
      });
      commit(); drawPanel(); drawTools(); thumbsSoon();
    }
    function stopPreview() { if (pv) { pv.pl.destroy(); clearInterval(pv.timer); pv.node.remove(); pv = null; } }
    function previewAnims() {
      endEdit(); stopPreview();
      const s = slide(); if (!hasAnim(s)) { AV.toast("Este slide não tem animações. Use a aba Animar ou a Animação mágica."); return; }
      const node = renderSlide(s); node.classList.add("sl-pv"); node.style.transform = "scale(" + scale + ")"; node.title = "Clique para parar a prévia";
      stage.appendChild(node);
      const pl = SlidePlayer(node, s, { reduced: reduceMotion() }); pl.start();
      let endHold = null;
      const timer = setInterval(() => { if (!pv) return; const t = pl.now(); if (t > pl.endsAt() + 0.6) { if (!pl.next()) { if (endHold == null) endHold = t; else if (t - endHold > 1.2) stopPreview(); } } }, 100);
      pv = { node, pl, timer };
      node.addEventListener("pointerdown", (ev) => { ev.stopPropagation(); stopPreview(); });
    }
    function styleCard(style, label, e, a) {
      const box = h("div", { class: "sl-demo-b" }, demoLines(3)), on = (a ? a.in : "") === style;
      const b = h("button", { class: "sl-acard" + (on ? " on" : ""), "aria-pressed": String(on), "aria-label": style ? "Entrada: " + label : "Sem animação de entrada", onclick: () => (style ? setAnim({ in: style }) : setAnim({ in: "" })) }, h("div", { class: "sl-demo" }, box), h("span", null, label));
      const run = () => { if (style) playDemo([{ node: box, style, dir: (a && a.dir) || (style === "reveal" ? "left" : "left"), delay: 0.1, dur: Math.min(1.2, a && a.in === style ? a.dur : 0.9) }]); };
      b.addEventListener("pointerenter", run); b.addEventListener("focus", run);
      return b;
    }
    function presetCard(P) {
      const parts = [h("div", { class: "sl-demo-t" }), h("div", { class: "sl-demo-b sl-demo-sm" }, demoLines(2)), h("div", { class: "sl-demo-c" })];
      const b = h("button", { class: "sl-acard" + (lastPreset === P[0] ? " on" : ""), "aria-pressed": String(lastPreset === P[0]), "aria-label": "Animar o slide: " + P[1], onclick: () => { applyPreset(slide(), P[0]); lastPreset = P[0]; commit(); drawPanel(); drawTools(); thumbsSoon(); previewAnims(); } }, h("div", { class: "sl-demo sl-demo-page" }, parts), h("span", null, P[1]));
      const run = () => {
        const fake = [{ type: "text", role: "title", text: "Título" }, { type: "text", text: "linha\nlinha" }, { type: "sticker" }]; let acc = 0;
        playDemo(fake.map((fe, i) => { const a = P[3](fe, i), d = acc; acc += P[2] < 0 ? a.dur : P[2] * 2.2; return { node: parts[i], style: a.in, dir: a.dir, delay: 0.1 + d, dur: a.dur, loop: a.loop }; }));
      };
      b.addEventListener("pointerenter", run); b.addEventListener("focus", run);
      return b;
    }
    function moveOrder(i, j) { const ids = animOrder(slide()); if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; slide().order = ids; commit(); drawPanel(); }
    function pAnimar() {
      const s = slide(), els = selected(); animKey = cur + ":" + sel.join(",");
      panelBody.append(sec("Animação mágica", h("p", { class: "small muted" }, "Escolhe sozinha animações para todos os slides: o título entra primeiro, depois o texto linha por linha, imagens com zoom suave e adesivos com pop. Dá para desfazer com Ctrl+Z."),
        h("button", { class: "btn pri", id: "sl-magic", onclick: () => { magic(deck); sel = []; commit(); drawAll(); AV.toast("Animação mágica aplicada em " + deck.slides.length + " slides. Use a Prévia ou Apresentar para ver."); } }, ico(IC.magic), "Animar tudo automaticamente")));
      panelBody.append(sec("Animar o slide inteiro", h("p", { class: "small muted" }, "Anima todos os elementos deste slide em sequência. Passe o mouse para ver."),
        h("div", { class: "sl-agrid" }, PAGE_PRESETS.map(presetCard)),
        h("div", { class: "row" }, h("button", { class: "btn sm", disabled: !lastPreset, onclick: () => { deck.slides.forEach((x) => applyPreset(x, lastPreset)); commit(); drawAll(); AV.toast("Estilo aplicado a todos os slides."); } }, "Aplicar a todos os slides"),
          h("button", { class: "btn sm ghost danger", disabled: !hasAnim(s), onclick: () => { s.els.forEach((e) => delete e.anim); s.order = []; commit(); drawAll(); } }, "Tirar animações do slide"))));
      if (els.length) {
        const e = els[0], a = e.anim || null, isText = els.every((x) => x.type === "text");
        const cards = [["", "Nenhuma"]].concat(ANIM_IN.filter(([id]) => isText || !TEXT_ONLY.includes(id)));
        const opts = [];
        if (a && a.in) {
          const sp = SPEEDS.find((x) => Math.abs(x[0] - a.dur) < 0.01);
          opts.push(h("div", { class: "form sl-aform" },
            h("label", { class: "f" }, "Velocidade", h("select", { class: "in", id: "sl-an-speed", onchange: (ev) => { if (ev.target.value) setAnim({ dur: +ev.target.value }); } }, SPEEDS.map(([v, l]) => h("option", { value: v, selected: sp && sp[0] === v }, l)), h("option", { value: "", selected: !sp }, "Personalizada"))),
            h("label", { class: "f" }, "Duração (s)", h("input", { class: "in", id: "sl-an-dur", type: "number", min: 0.2, max: 8, step: 0.1, value: a.dur, onchange: (ev) => setAnim({ dur: +ev.target.value }) })),
            h("label", { class: "f" }, "Atraso (s)", h("input", { class: "in", id: "sl-an-delay", type: "number", min: 0, max: 30, step: 0.1, value: a.delay, onchange: (ev) => setAnim({ delay: +ev.target.value }) })),
            h("label", { class: "f" }, "Quando começa", h("select", { class: "in", id: "sl-an-start", onchange: (ev) => setAnim({ start: ev.target.value }) }, h("option", { value: "enter", selected: a.start === "enter" }, "Ao entrar no slide"), h("option", { value: "click", selected: a.start === "click" }, "No clique"))),
            DIR_STYLES.includes(a.in) ? h("label", { class: "f" }, "Direção", h("select", { class: "in", onchange: (ev) => setAnim({ dir: ev.target.value }) }, DIRS.map(([v, l]) => h("option", { value: v, selected: a.dir === v }, l)))) : null));
        }
        opts.push(h("div", { class: "form sl-aform" },
          h("label", { class: "f" }, "Saída ao trocar de slide", h("select", { class: "in", onchange: (ev) => setAnim({ out: ev.target.value }) }, ANIM_OUT.map(([v, l]) => h("option", { value: v, selected: (a ? a.out : "") === v }, l)))),
          !isText ? h("label", { class: "f" }, "Ênfase contínua (em loop)", h("select", { class: "in", id: "sl-an-loop", onchange: (ev) => setAnim({ loop: ev.target.value }) }, ANIM_LOOP.map(([v, l]) => h("option", { value: v, selected: (a ? a.loop : "") === v }, l)))) : null));
        panelBody.append(sec(els.length > 1 ? "Entrada dos " + els.length + " elementos" : "Entrada do elemento", h("div", { class: "sl-agrid" }, cards.map(([id, l]) => styleCard(id, l, e, a))), ...opts,
          h("div", { class: "row" },
            h("button", { class: "btn sm", disabled: !hasAnim(s), onclick: () => previewAnims() }, ico(IC.anim), "Pré-visualizar"),
            h("button", { class: "btn sm ghost danger", disabled: !a, onclick: () => setAnim({ in: "", out: "", loop: "" }) }, "Remover animação"),
            h("button", { class: "btn sm", disabled: !(a && a.in), onclick: () => { const tg = animTargets(s); tg.forEach((x, i) => { x.anim = cleanAnim(Object.assign({}, a, { delay: Math.round((a.delay + i * 0.15) * 100) / 100, loop: x.type === "text" ? "" : a.loop }), x.type); }); s.order = tg.filter((x) => x.anim && x.anim.in).map((x) => x.id); commit(); drawAll(); AV.toast("Animação aplicada a " + tg.length + " elementos."); } }, "Aplicar a todos os elementos do slide"))));
      } else panelBody.append(sec("Elemento", h("p", { class: "small muted" }, "Selecione um elemento no slide para escolher a entrada, a saída e a ênfase contínua.")));
      const sch = schedule(s);
      panelBody.append(sec("Ordem das animações", sch.ids.length ? h("ol", { class: "sl-order" }, sch.ids.map((id, i) => {
        const e = s.els.find((x) => x.id === id), it = sch.items[id], lab = ANIM_IN.find((x) => x[0] === e.anim.in);
        return h("li", { class: sel.includes(id) ? "on" : "" },
          h("button", { class: "sl-ordb", onclick: () => { sel = [id]; drawSel(); drawTools(); drawPanel(); } }, h("span", { class: "chip" }, it.step ? "Clique " + it.step : "Ao entrar"), h("span", { "data-notr": "" }, elName(e)), h("small", null, (lab ? lab[1] : "") + " · " + e.anim.dur + " s")),
          h("button", { class: "btn sm icon ghost", "aria-label": "Animar antes", disabled: i === 0, onclick: () => moveOrder(i, i - 1) }, AV.icon("up")),
          h("button", { class: "btn sm icon ghost", "aria-label": "Animar depois", disabled: i === sch.ids.length - 1, onclick: () => moveOrder(i, i + 1) }, AV.icon("down")));
      })) : h("p", { class: "small muted" }, "Nenhum elemento animado neste slide."), sch.count > 1 ? h("p", { class: "small muted" }, "Ao apresentar, cada clique (ou seta) mostra o próximo passo antes de trocar de slide.") : null));
      const tsel = h("select", { class: "in", id: "sl-an-trans", onchange: () => { s.transition = tsel.value; commit(); syncSlideFields(); drawPanel(); } }, TRANSITIONS.map(([v, l]) => h("option", { value: v, selected: s.transition === v }, l)));
      const transCard = ([id, label]) => {
        const A = h("div", { class: "sl-tA" }), B = h("div", { class: "sl-tB" }), stage = h("div", { class: "sl-tstage" }, A, B), on = (s.transition || "none") === id;
        const b = h("button", { class: "sl-acard sl-tcard" + (on ? " on" : ""), "aria-pressed": String(on), "aria-label": "Transição: " + label, onclick: () => { s.transition = id; commit(); syncSlideFields(); drawPanel(); } }, stage, h("span", null, label));
        let busy = false;
        const run = () => { if (busy || id === "none") return; busy = true; applySlot(A, transFrame("none", 0, 1).O, 1); applySlot(B, { x: 0, y: 0, s: 1, ry: 0, r: 0, a: 1, clip: 0, shape: null, blur: 0, hide: true }, 1); stage.appendChild(B); setTimeout(() => runTransition(A, B, id, 0.9, 1, () => setTimeout(() => { busy = false; stage.appendChild(B); applySlot(B, transFrame("none", 1, 1).N, 1); }, 300)), 60); };
        b.addEventListener("pointerenter", run); b.addEventListener("focus", run);
        return b;
      };
      panelBody.append(sec("Transição para este slide", h("p", { class: "small muted" }, TRANSITIONS.length - 1 + " efeitos. Passe o mouse para ver."), h("div", { class: "sl-agrid sl-tgal" }, TRANSITIONS.map(transCard)), h("div", { class: "form sl-aform" }, h("label", { class: "f" }, "Efeito", tsel),
        h("label", { class: "f" }, "Duração (s)", h("input", { class: "in", type: "number", min: 0.2, max: 3, step: 0.1, value: s.tdur || 0.7, onchange: (ev) => { s.tdur = clamp(+ev.target.value || 0.7, 0.2, 3); commit(); syncSlideFields(); } }))),
        h("button", { class: "btn sm", onclick: () => { deck.slides.forEach((x) => { x.transition = s.transition; x.tdur = s.tdur; }); commit(); AV.toast("Transição aplicada a todos os slides."); } }, "Aplicar a todos os slides")));
    }

    /* ---------- diálogos ---------- */
    function linkDialog() {
      const e = selected()[0]; if (!e) return;
      const inp = h("input", { class: "in", type: "url", value: e.link, placeholder: "https://…", "aria-label": "Endereço do link" });
      const d = AV.dialog("Link do elemento", h("div", { style: { display: "grid", gap: "12px" } }, h("p", { class: "muted small" }, "O link funciona ao apresentar, no PDF e no PowerPoint."), inp,
        h("div", { class: "row end" }, e.link ? h("button", { class: "btn ghost danger", onclick: () => { upd((x) => { x.link = ""; }); d.close(); drawTools(); } }, "Remover link") : null,
          h("button", { class: "btn pri", onclick: () => { const u = AV.safeUrl(inp.value); if (!u || !/^https?:/i.test(u)) { AV.toast("Digite um endereço começando com https://"); return; } upd((x) => { x.link = u; }); d.close(); drawTools(); } }, "Salvar link"))));
    }
    function cropDialog(e) {
      const snap = { zoom: e.zoom, cx: e.cx, cy: e.cy };
      const pv = h("div", { class: "sl-croppv" });
      const draw = () => { clearBox(pv); const k = Math.min(420 / e.w, 280 / e.h); const box = h("div", { style: { width: e.w * k + "px", height: e.h * k + "px", position: "relative", overflow: "hidden", borderRadius: e.radius * k + "px" } }); const g = imgGeom(e); box.appendChild(h("img", { src: e.src, alt: "", style: { position: "absolute", width: g.dw * k + "px", height: g.dh * k + "px", left: g.left * k + "px", top: g.top * k + "px", maxWidth: "none" } })); pv.appendChild(box); rerender(e); drawSel(); };
      const rng = (label, key, min, max, step) => h("label", { class: "f" }, label, h("input", { type: "range", min, max, step, value: e[key], oninput: (ev) => { e[key] = +ev.target.value; draw(); } }));
      const d = AV.dialog("Enquadrar imagem", h("div", { style: { display: "grid", gap: "12px" } }, pv, rng("Zoom", "zoom", 1, 4, 0.05), rng("Posição horizontal", "cx", 0, 1, 0.01), rng("Posição vertical", "cy", 0, 1, 0.01),
        h("div", { class: "row end" }, h("button", { class: "btn", onclick: () => { Object.assign(e, snap); rerender(e); drawSel(); d.close(); } }, "Cancelar"), h("button", { class: "btn ghost", onclick: () => { Object.assign(e, { zoom: 1, cx: 0.5, cy: 0.5 }); draw(); } }, "Redefinir"), h("button", { class: "btn pri", onclick: () => { commit(); d.close(); } }, "Aplicar"))));
      draw();
    }
    function tableDialog(e) {
      let rows = AV.clone(e.rows);
      const grid = h("div", { class: "sl-tgrid" });
      const draw = () => {
        clearBox(grid); grid.style.gridTemplateColumns = "repeat(" + rows[0].length + ",minmax(90px,1fr))";
        rows.forEach((r, i) => r.forEach((c, j) => grid.appendChild(h("input", { class: "in" + (i ? "" : " th"), value: c, "aria-label": (i ? "Linha " + (i + 1) : "Cabeçalho") + ", coluna " + (j + 1), "data-notr": "", oninput: (ev) => { rows[i][j] = ev.target.value.slice(0, 300); } }))));
      };
      const d = AV.dialog("Editar tabela", h("div", { style: { display: "grid", gap: "12px" } },
        h("p", { class: "small muted" }, "A primeira linha é o cabeçalho."), grid,
        h("div", { class: "row" }, h("button", { class: "btn sm", disabled: false, onclick: () => { if (rows.length < 14) { rows.push(Array(rows[0].length).fill("")); draw(); } } }, AV.icon("plus"), "Linha"),
          h("button", { class: "btn sm", onclick: () => { if (rows.length > 1) { rows.pop(); draw(); } } }, "− Linha"),
          h("button", { class: "btn sm", onclick: () => { if (rows[0].length < 8) { rows = rows.map((r, i) => r.concat(i ? "" : "Coluna " + (r.length + 1))); draw(); } } }, AV.icon("plus"), "Coluna"),
          h("button", { class: "btn sm", onclick: () => { if (rows[0].length > 1) { rows = rows.map((r) => r.slice(0, -1)); draw(); } } }, "− Coluna")),
        h("div", { class: "row end" }, h("button", { class: "btn", onclick: () => d.close() }, "Cancelar"), h("button", { class: "btn pri", onclick: () => { const oldRows = e.rows.length; e.rows = rows; if (rows.length !== oldRows) e.h = Math.max(60, Math.round(e.h / oldRows * rows.length)); commit(); rerender(e); drawSel(); d.close(); } }, "Aplicar"))), { large: true });
      draw();
    }
    function chartDialog(e) {
      let data = AV.clone(e.data), type = e.chart;
      const list = h("div", { class: "sl-cdata" });
      const draw = () => {
        clearBox(list);
        data.forEach((dt, i) => list.appendChild(h("div", { class: "row" },
          h("input", { class: "in", value: dt.label, "aria-label": "Rótulo " + (i + 1), "data-notr": "", oninput: (ev) => { dt.label = ev.target.value.slice(0, 40); } }),
          h("input", { class: "in sl-num", type: "number", min: 0, step: "any", value: dt.value, "aria-label": "Valor " + (i + 1), oninput: (ev) => { dt.value = Math.max(0, +ev.target.value || 0); } }),
          h("button", { class: "btn sm icon ghost danger", "aria-label": "Remover linha " + (i + 1), disabled: data.length < 2, onclick: () => { data.splice(i, 1); draw(); } }, AV.icon("trash")))));
      };
      const typeSel = h("select", { class: "in", "aria-label": "Tipo de gráfico", onchange: (ev) => { type = ev.target.value; } }, h("option", { value: "bar", selected: type === "bar" }, "Barras"), h("option", { value: "pie", selected: type === "pie" }, "Pizza"));
      const d = AV.dialog("Dados do gráfico", h("div", { style: { display: "grid", gap: "12px" } }, h("label", { class: "f" }, "Tipo", typeSel), list,
        h("button", { class: "btn sm", onclick: () => { if (data.length < 12) { data.push({ label: "Item " + (data.length + 1), value: 1 }); draw(); } } }, AV.icon("plus"), "Adicionar linha"),
        h("div", { class: "row end" }, h("button", { class: "btn", onclick: () => d.close() }, "Cancelar"), h("button", { class: "btn pri", onclick: () => { e.data = data; e.chart = type; commit(); rerender(e); drawSel(); drawTools(); d.close(); } }, "Aplicar"))));
      draw();
    }
    function exportDialog() {
      endEdit();
      const IMPORT = { canva: "No Canva: Criar um design > Importar arquivo > escolha o .pptx baixado.", google: "No Google Slides: Arquivo > Importar slides > Fazer upload > escolha o .pptx baixado.", keynote: "No Keynote: Arquivo > Abrir > escolha o .pptx baixado." };
      const run = async (btn, kind) => {
        const label = btn.querySelector("b"), old = label ? label.textContent : "";
        const prog = (verb) => (f) => { if (label) label.textContent = AV.t(verb) + " " + Math.round(f * 100) + "%" + (/Gravando/.test(verb) ? " · " + AV.t("mantenha esta aba aberta") : ""); };
        btn.disabled = true; btn.setAttribute("aria-busy", "true"); if (label) label.textContent = AV.t("Gerando…");
        try {
          const name = AV.slug(deck.title) || "apresentacao";
          if (["pptx", "canva", "google", "keynote"].includes(kind)) { await AV.saveFile(name + ".pptx", await toPPTX(deck)); if (IMPORT[kind]) AV.toast(IMPORT[kind], 9000); }
          else if (kind === "pdf") await AV.saveFile(name + ".pdf", await toPDF(deck, prog("Gerando")));
          else if (kind === "pdfnotes") await AV.saveFile(name + "-com-notas.pdf", await toPDFHandout(deck, "notes", prog("Gerando")));
          else if (/^hand\d$/.test(kind)) await AV.saveFile(name + "-folheto-" + kind.slice(4) + "-por-pagina.pdf", await toPDFHandout(deck, +kind.slice(4), prog("Gerando")));
          else if (kind === "png") await AV.saveFile(name + "-slide-" + (cur + 1) + ".png", await slideBlob(slide(), "image/png"));
          else if (kind === "jpg") await AV.saveFile(name + "-slide-" + (cur + 1) + ".jpg", await slideBlob(slide(), "image/jpeg"));
          else if (kind === "pngzip") await AV.saveFile(name + "-slides-png.zip", await toImagesZip(deck, "image/png", prog("Gerando")));
          else if (kind === "jpgzip") await AV.saveFile(name + "-slides-jpg.zip", await toImagesZip(deck, "image/jpeg", prog("Gerando")));
          else if (kind === "html") await AV.saveFile(name + ".html", await toHTML(deck, prog("Gerando")));
          else if (kind === "txt") await AV.saveFile(name + "-roteiro.txt", toOutline(deck));
          else if (kind === "doc") { d.close(); AV.createAndOpen("projeto", deck.title, [{ type: "heading", text: deck.title, level: 1 }].concat(...deck.slides.map((sl, i) => { const t = slideTexts(sl); return [{ type: "heading", text: (i + 1) + ". " + (t[0] || "Slide " + (i + 1)).split("\n")[0], level: 2 }].concat(t.slice(1).map((x) => ({ type: "paragraph", text: x })), sl.notes ? [{ type: "callout", style: "dica", text: sl.notes }] : []); }))); return; }
          else {
            ac = new AbortController(); const mp4 = kind === "mp4", one = kind === "webm1";
            const blob = await toWebM(deck, one ? [cur] : deck.slides.map((_, i) => i), prog("Gravando"), ac.signal, mp4 ? "mp4" : "webm"); ac = null;
            await AV.saveFile(name + (one ? "-slide-" + (cur + 1) : "") + (mp4 ? ".mp4" : ".webm"), blob);
          }
          d.close();
        } catch (e) { if (!(e && e.name === "AbortError")) AV.toast((e && e.message) || "Não foi possível exportar."); }
        if (btn.isConnected) { btn.disabled = false; btn.removeAttribute("aria-busy"); if (label) label.textContent = old; }
      };
      let ac = null;
      const animated = deck.slides.some((s) => hasAnim(s) || (s.transition && s.transition !== "none"));
      const item = (kind, ext, color, title, desc) => h("button", { "data-export": kind, onclick: (ev) => run(ev.currentTarget, kind) }, AV.fileBadge(ext, color), h("b", null, title), h("span", null, desc));
      const canRec = typeof MediaRecorder !== "undefined" && !!document.createElement("canvas").captureStream;
      let canMp4 = false; try { canMp4 = canRec && !!MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported("video/mp4"); } catch (e) {}
      const group = (t, ...items) => h("section", { class: "sl-exg" }, h("h3", null, t), h("div", { class: "menu" }, items.filter(Boolean)));
      const n = deck.slides.length;
      const share = AV.Share && AV.Share.available() ? h("button", { class: "btn pri", style: { width: "100%" }, onclick: () => { d.close(); AV.Share.dialog({ kind: "deck", id: deck.id, title: deck.title, data: deck }); } }, AV.icon("link"), AV.t("Compartilhar por link (sem baixar arquivo)")) : null;
      const d = AV.dialog("Compartilhar e exportar", h("div", { class: "sl-export", style: { display: "grid", gap: "14px" } },
        share,
        animated ? h("p", { class: "note info sl-anote", role: "note" }, "Animações e transições vão no vídeo (WebM/MP4), na apresentação HTML e no PowerPoint só como posição final. Para levar o movimento, exporte em vídeo.") : null,
        group("Editáveis",
          item("pptx", "pptx", "#C2410C", "PowerPoint (.pptx)", "Textos, formas, tabelas e gráficos editáveis, com notas"),
          item("canva", "pptx", "#00A3B4", "Para o Canva", "Baixa o .pptx pronto para importar no Canva"),
          item("google", "pptx", "#F4B400", "Para o Google Slides", "Baixa o .pptx pronto para importar no Google Slides"),
          item("keynote", "pptx", "#2563EB", "Para o Keynote (Mac/iPad)", "Baixa o .pptx que abre no Keynote"),
          item("doc", "doc", "#1D4ED8", "Documento no editor", "Transforma os slides em um documento editável (exporta Word/PDF)")),
        group("PDF",
          item("pdf", "pdf", "#B91C1C", "PDF (um slide por página)", "Pronto para enviar, projetar ou imprimir"),
          item("pdfnotes", "pdf", "#991B1B", "PDF com notas do apresentador", "A4: slide em cima e suas notas embaixo"),
          item("hand2", "pdf", "#7F1D1D", "Folheto: 2 por página", "Para entregar aos alunos"),
          item("hand3", "pdf", "#7F1D1D", "Folheto: 3 por página com linhas", "Espaço para anotações ao lado de cada slide"),
          item("hand6", "pdf", "#7F1D1D", "Folheto: 6 por página", "Economiza papel na impressão")),
        group("Imagens",
          item("png", "png", "#0B6E5F", "PNG do slide atual", "Slide " + (cur + 1) + " em 1920 × 1080"),
          item("jpg", "jpg", "#0F766E", "JPG do slide atual", "Arquivo menor, ideal para WhatsApp e redes"),
          item("pngzip", "zip", "#065F46", "Todos os slides em PNG (.zip)", n + " imagens em alta resolução"),
          item("jpgzip", "zip", "#065F46", "Todos os slides em JPG (.zip)", n + " imagens leves")),
        group("Vídeo e apresentação",
          canRec ? item("webm1", "webm", "#7C3AED", "Vídeo do slide atual (WebM)", "Com animações; gravado em tempo real") : null,
          canRec ? item("webm", "webm", "#6D28D9", "Vídeo da apresentação (WebM)", "Todos os slides com animações e transições") : null,
          canMp4 ? item("mp4", "mp4", "#5B21B6", "Vídeo da apresentação (MP4)", "Formato aceito em todo lugar (celular, YouTube, WhatsApp)") : null,
          item("html", "html", "#EA580C", "Apresentação em HTML", "Um arquivo que abre em qualquer navegador, com setas, tela cheia e notas")),
        group("Texto",
          item("txt", "txt", "#475569", "Roteiro em texto (.txt)", "Todos os textos e notas, slide a slide"))), { onClose: () => ac && ac.abort() });
    }
    function improveTargets() { const s = slide(), pick = selected().filter((e) => e.type === "text"); return { pick, targets: pick.length ? pick : s.els.filter((e) => e.type === "text" && e.text.trim() && !["credit", "qmark", "vst", "kicker"].includes(e.role) && !/^l\d$/.test(e.role || "")) }; }
    async function runImprove(ask, o) {
      o = o || {}; endEdit();
      const s = slide(), { targets } = improveTargets();
      if (!targets.length && !o.notesOnly) throw Object.assign(new Error("Este slide não tem textos para melhorar."), { code: "empty" });
      const lang = deck.lang || "pt";
      const prompt = "Você está editando um slide de uma apresentação escolar chamada \"" + deck.title + "\"" + (deck.level ? " para " + deck.level : "") + ".\nPedido do professor: " + ask +
        (o.notesOnly ? "\nNÃO altere os textos do slide: devolva-os iguais." : "\nReescreva os textos abaixo atendendo ao pedido. Slide não é apostila: textos enxutos. Mantenha a MESMA quantidade de textos e a função de cada um (títulos curtos continuam curtos; listas continuam com uma linha por item começando com \"• \"). Conteúdo correto e adequado à faixa etária.") +
        "\nTextos atuais (JSON): " + JSON.stringify(targets.map((e) => e.text)) + (s.notes ? "\nNotas atuais do apresentador: " + s.notes.slice(0, 1500) : "") +
        "\nFormato JSON: {\"texts\":[mesma quantidade de strings, na mesma ordem],\"notes\":\"notas do apresentador atualizadas (2 a 5 frases)\"}";
      const lv = o.live; lv && lv.stage("write");
      const out = await AV.AI.json(prompt, { tier: "complex", lang, signal: o.signal, onText: lv ? (u) => lv.text(u && u.text != null ? u.text : u) : undefined });
      lv && lv.stage("apply");
      const texts = Array.isArray(out && out.texts) ? out.texts : [];
      if (!o.notesOnly) { if (!texts.length) throw Object.assign(new Error("A IA não devolveu os textos. Tente de novo."), { code: "empty" }); targets.forEach((e, i) => { if (texts[i] != null && String(texts[i]).trim()) e.text = str(texts[i], 4000); }); }
      if ((o.notes !== false || o.notesOnly) && out && out.notes) s.notes = str(out.notes, 6000);
      commit(); drawStage(); targets.forEach(fitText); commit(); syncSlideFields(); if (o.notesOnly && !notesOpen) toggleNotes();
    }
    async function quickImprove(ask, o) {
      const lp = typeof AV.liveProgress === "function" ? AV.liveProgress([["read", "Lendo o slide"], ["write", o.notesOnly ? "Escrevendo as notas" : "Reescrevendo os textos"], ["apply", "Aplicando no slide"]], { title: "Melhorando o slide" }) : null;
      if (o.status) { clearBox(o.status); if (lp) { o.status.appendChild(lp.el); lp.stage("read"); } else o.status.textContent = AV.t("A IA está trabalhando no slide…"); }
      try { await runImprove(ask, Object.assign({}, o, { live: lp })); lp && lp.done && lp.done("Pronto!"); AV.toast(o.notesOnly ? "Notas do apresentador criadas." : "Slide atualizado. Ctrl+Z desfaz."); }
      catch (e) { lp && lp.fail && lp.fail(AV.AI.explain(e)); AV.toast(AV.AI.explain(e), 6000); }
      if (o.status) setTimeout(() => { if (o.status.isConnected) clearBox(o.status); }, 1500);
    }
    function improve(preset) {
      endEdit();
      const { pick, targets } = improveTargets();
      if (!targets.length) { AV.toast("Este slide não tem textos para melhorar."); return; }
      const req = h("textarea", { class: "in", rows: 3, placeholder: "Ex.: deixe mais simples para o 3º ano; acrescente um exemplo do dia a dia; resuma em tópicos" }, preset || "");
      const chips = ["Resumir", "Tornar mais visual", "Deixar mais simples", "Corrigir português", "Tornar mais divertido", "Traduzir para inglês"];
      const goB = h("button", { class: "btn pri", onclick: () => run() }, AV.icon("sparkle"), "Reescrever");
      const liveSlot = h("div", { "aria-live": "polite" });
      let ac = null;
      const d = AV.dialog("Melhorar este slide com IA", h("div", { style: { display: "grid", gap: "12px" } },
        h("p", { class: "muted small" }, pick.length ? "Vou reescrever os " + targets.length + " textos selecionados." : "Vou reescrever os " + targets.length + " textos deste slide. Selecione caixas de texto antes para mexer só nelas."),
        h("div", { class: "chips" }, chips.map((c) => h("button", { type: "button", class: "chip", onclick: () => { req.value = c; } }, c))),
        h("label", { class: "f" }, "O que você quer mudar?", req),
        h("label", { class: "check" }, h("input", { type: "checkbox", id: "sl-imp-notes", checked: true }), "Atualizar também as notas do apresentador"),
        liveSlot,
        h("div", { class: "row end" }, h("button", { class: "btn", onclick: () => d.close() }, "Cancelar"), goB)), { onClose: () => ac && ac.abort() });
      async function run() {
        ac = new AbortController(); AV.busy(goB, true, "Reescrevendo…");
        const upN = document.getElementById("sl-imp-notes");
        const lp = typeof AV.liveProgress === "function" ? AV.liveProgress([["read", "Lendo o slide"], ["write", "Reescrevendo os textos"], ["apply", "Aplicando no slide"]], { title: "Melhorando o slide" }) : null;
        if (lp) { liveSlot.replaceChildren(lp.el); lp.stage("read"); }
        try { await runImprove(req.value.trim() || "Melhore a clareza e a qualidade do texto, mantendo o sentido.", { signal: ac.signal, notes: !!(upN && upN.checked), live: lp }); d.close(); AV.toast("Slide reescrito. Ctrl+Z desfaz."); }
        catch (e) { if (!(ac && ac.signal.aborted)) AV.toast(AV.AI.explain(e), 6000); }
        AV.busy(goB, false);
      }
    }

    /* ---------- ciclo de vida ---------- */
    let destroyed = false;
    function destroy(silent) {
      if (destroyed) return; destroyed = true;
      endEdit(); commitSoon.cancel(); commit(); saveSoon.cancel(); DeckStore.save(deck);
      document.removeEventListener("keydown", onKey); document.removeEventListener("paste", onPaste);
      window.removeEventListener("resize", fit); ro && ro.disconnect(); thumbIO && thumbIO.disconnect(); clearTimeout(thumbT);
      if (presenting) presenting.close(); stopPreview();
      document.documentElement.classList.remove("sl-lock");
      root.remove();
      if (!silent) onExit && onExit();
    }
    setTab(tab); drawAll(); updUndo(); fit(); requestAnimationFrame(fit);
    return { destroy, get deck() { return deck; } };
  }
})(globalThis.AV = globalThis.AV || {});
