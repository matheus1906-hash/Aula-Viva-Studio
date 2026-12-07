(function (AV) {
  "use strict";
  /* Estúdio de slides: dados (estilos visuais, modelos prontos, adesivos, figuras, fontes e fundos).
     Tudo original do AulaViva. Coordenadas lógicas do slide: 1280 × 720. */

  /* ---------- helpers de desenho (caminhos SVG num quadro 100 × 100) ---------- */
  const f = (n) => Math.round(n * 100) / 100;
  const C = (x, y, r) => "M" + f(x - r) + " " + y + "a" + r + " " + r + " 0 1 0 " + f(2 * r) + " 0a" + r + " " + r + " 0 1 0 " + f(-2 * r) + " 0Z";
  const R = (x, y, w, hh) => "M" + x + " " + y + "h" + w + "v" + hh + "h" + -w + "Z";
  const RR = (x, y, w, hh, r) => "M" + (x + r) + " " + y + "h" + (w - 2 * r) + "a" + r + " " + r + " 0 0 1 " + r + " " + r + "v" + (hh - 2 * r) + "a" + r + " " + r + " 0 0 1 " + -r + " " + r + "h" + -(w - 2 * r) + "a" + r + " " + r + " 0 0 1 " + -r + " " + -r + "v" + -(hh - 2 * r) + "a" + r + " " + r + " 0 0 1 " + r + " " + -r + "Z";
  const P = (...pts) => "M" + pts.map((p) => p[0] + " " + p[1]).join("L") + "Z";
  /* elipse girada (polígono); from/to em graus para arcos abertos */
  function RE(cx, cy, rx, ry, deg, from, to) {
    const a = (deg || 0) * Math.PI / 180, s = from == null ? 0 : from, e = to == null ? 360 : to, open = e - s < 360, pts = [];
    for (let t = s; t <= e + 0.01; t += 7.5) { const u = t * Math.PI / 180, x = rx * Math.cos(u), y = ry * Math.sin(u); pts.push(f(cx + x * Math.cos(a) - y * Math.sin(a)) + " " + f(cy + x * Math.sin(a) + y * Math.cos(a))); }
    return "M" + pts.join("L") + (open ? "" : "Z");
  }
  function STAR(cx, cy, ro, ri, n) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, a = -Math.PI / 2 + i * Math.PI / n; pts.push([f(cx + r * Math.cos(a)), f(cy + r * Math.sin(a))]); }
    return P(...pts);
  }
  function SUNRAYS() {
    let d = "";
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, b = 0.13; d += P([f(50 + 33 * Math.cos(a - b)), f(50 + 33 * Math.sin(a - b))], [f(50 + 47 * Math.cos(a)), f(50 + 47 * Math.sin(a))], [f(50 + 33 * Math.cos(a + b)), f(50 + 33 * Math.sin(a + b))]); }
    return d;
  }
  function CALCKEYS() {
    const out = [];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) out.push([RR(28 + i * 16, 40 + j * 13, 12, 9, 2), i === 2 ? "#FF8A3D" : "#ECEFF1"]);
    return out;
  }

  /* ---------- figuras / ilustrações originais: partes [caminho, preenchimento, contorno, espessura, opacidade]; "$1" = cor principal ---------- */
  const FIGURES = [
    { id: "lapis", name: "Lápis", c: "#F6C343", parts: [[RR(3, 42, 10, 16, 3), "#F28B95"], [R(10, 42, 8, 16), "#B8C2CC"], [R(18, 42, 56, 16), "$1"], [R(18, 42, 56, 5), "#000000", null, 0, 0.08], [P([74, 42], [94, 50], [74, 58]), "#F2D2A9"], [P([88, 47.7], [94, 50], [88, 52.3]), "#3B3B3B"]] },
    { id: "livro", name: "Livro aberto", c: "#2F6FED", parts: [["M50 28C38 20 20 18 6 22V80C20 76 38 78 50 86Z", "$1"], ["M50 28C62 20 80 18 94 22V80C80 76 62 78 50 86Z", "$1"], ["M50 30C40 24 24 22 12 25V76C24 73 40 75 50 82Z", "#FFFFFF"], ["M50 30C60 24 76 22 88 25V76C76 73 60 75 50 82Z", "#F1F4F9"], ["M18 36C28 34 38 36 44 39M18 46C28 44 38 46 44 49M18 56C28 54 38 56 44 59", "none", "#C3CEDC", 2], ["M56 39C62 36 72 34 82 36M56 49C62 46 72 44 82 46M56 59C62 56 72 54 82 56", "none", "#C3CEDC", 2]] },
    { id: "globo", name: "Globo terrestre", c: "#3B8ED0", parts: [["M18 44A32 32 0 0 0 82 44", "none", "#B08A5A", 4], ["M50 76V88", "none", "#7A5C3A", 5], [RR(32, 86, 36, 8, 4), "#7A5C3A"], [C(50, 44, 28), "$1"], ["M36 26C42 22 50 24 52 30C54 36 46 38 44 44C42 50 34 48 32 42C30 36 30 30 36 26Z", "#5DBB63"], ["M58 46C64 42 72 46 72 54C72 60 66 66 60 64C56 62 56 56 58 52Z", "#5DBB63"], ["M60 22C64 20 70 24 70 28C66 30 62 28 60 22Z", "#5DBB63"], ["M30 34A22 22 0 0 1 40 22", "none", "#FFFFFF", 3, 0.7]] },
    { id: "lampada", name: "Lâmpada (ideia)", c: "#FFD23F", parts: [["M50 4V12M20 16L26 22M80 16L74 22M8 44H16M84 44H92", "none", "#FFA000", 4], ["M50 18C34 18 24 30 24 44C24 54 30 60 36 66C38 68 39 71 39 74H61C61 71 62 68 64 66C70 60 76 54 76 44C76 30 66 18 50 18Z", "$1"], ["M42 72V58L46 54L50 58L54 54L58 58V72", "none", "#B87900", 2.5], [RR(38, 74, 24, 7, 2), "#9AA5B1"], [RR(40, 82, 20, 6, 2), "#7B8794"], [RR(44, 89, 12, 5, 2), "#616E7C"], ["M33 42C33 33 39 27 46 26", "none", "#FFFFFF", 3, 0.8]] },
    { id: "trofeu", name: "Troféu", c: "#F5B301", parts: [["M28 22H14C14 40 22 46 32 46", "none", "$1", 5], ["M72 22H86C86 40 78 46 68 46", "none", "$1", 5], ["M26 14H74V30C74 46 64 56 50 56C36 56 26 46 26 30Z", "$1"], [R(45, 56, 10, 14), "#D99A00"], [RR(32, 70, 36, 8, 2), "#D99A00"], [RR(26, 78, 48, 10, 3), "#8B5E34"], [STAR(50, 32, 10, 4.5, 5), "#FFF3C4"]] },
    { id: "planeta", name: "Planeta com anel", c: "#F08A4B", parts: [[RE(50, 50, 46, 12, -18), "none", "#F6C99A", 5], [C(50, 50, 26), "$1"], ["M27 42C40 46 60 46 74 40M25 54C40 58 62 58 75 52", "none", "#000000", 3, 0.15], [RE(50, 50, 46, 12, -18, 0, 180), "none", "#F6C99A", 5]] },
    { id: "atomo", name: "Átomo", c: "#3F6FE0", parts: [[RE(50, 50, 42, 15, 0), "none", "$1", 3.5], [RE(50, 50, 42, 15, 60), "none", "$1", 3.5], [RE(50, 50, 42, 15, -60), "none", "$1", 3.5], [C(50, 50, 8), "#FF6A3D"], [C(92, 50, 4), "$1"], [C(71, 86.4, 4), "$1"], [C(29, 86.4, 4), "$1"]] },
    { id: "gota", name: "Gota d'água", c: "#3BA3F0", parts: [["M50 8C50 8 22 46 22 64A28 28 0 0 0 78 64C78 46 50 8 50 8Z", "$1"], ["M36 64C36 56 40 50 44 44", "none", "#FFFFFF", 4, 0.7]] },
    { id: "folha", name: "Folha", c: "#4CAF50", parts: [["M14 86C14 40 40 14 88 12C88 60 62 86 14 86Z", "$1"], ["M14 86L70 30M36 64V46M50 50V34M50 50H66M36 64H54", "none", "#000000", 3, 0.25]] },
    { id: "maca", name: "Maçã", c: "#E53935", parts: [["M50 30C40 22 18 22 16 46C14 70 32 92 44 90C48 89 52 89 56 90C68 92 86 70 84 46C82 22 60 22 50 30Z", "$1"], ["M50 30C50 22 52 16 56 10", "none", "#6D4C41", 4], ["M54 20C60 10 72 8 78 12C74 20 64 24 54 20Z", "#43A047"], ["M28 46C28 38 32 34 38 32", "none", "#FFFFFF", 4, 0.6]] },
    { id: "estrela", name: "Estrela", c: "#FFC83D", parts: [[STAR(50, 53, 46, 20, 5), "$1"], [STAR(50, 53, 46, 20, 5), "none", "#000000", 2.5, 0.18]] },
    { id: "coracao", name: "Coração", c: "#EF476F", parts: [["M50 88C20 66 6 48 6 32C6 18 16 8 30 8C40 8 46 14 50 22C54 14 60 8 70 8C84 8 94 18 94 32C94 48 80 66 50 88Z", "$1"], ["M20 30C20 24 24 20 30 19", "none", "#FFFFFF", 4, 0.6]] },
    { id: "sol", name: "Sol sorridente", c: "#FFC107", parts: [[SUNRAYS(), "#FF9800"], [C(50, 50, 28), "$1"], [C(41, 45, 3), "#7A4A00"], [C(59, 45, 3), "#7A4A00"], ["M40 57C46 63 54 63 60 57", "none", "#7A4A00", 3]] },
    { id: "nuvem", name: "Nuvem", c: "#DDEBFA", parts: [[C(32, 58, 18), "$1"], [C(50, 46, 22), "$1"], [C(70, 56, 18), "$1"], [R(32, 56, 38, 20), "$1"], ["M22 78H80", "none", "#000000", 3, 0.12]] },
    { id: "arvore", name: "Árvore", c: "#43A047", parts: [[RR(44, 56, 12, 36, 3), "#8D6E63"], [C(50, 36, 26), "$1"], [C(32, 50, 18), "$1"], [C(68, 50, 18), "$1"], [C(40, 34, 3.5), "#E53935"], [C(62, 42, 3.5), "#E53935"], [C(48, 52, 3.5), "#E53935"]] },
    { id: "escola", name: "Escola", c: "#F4A259", parts: [[R(16, 40, 68, 50), "$1"], [P([10, 42], [50, 14], [90, 42]), "#C8553D"], [RR(42, 64, 16, 26, 2), "#7A4A2A"], [R(22, 50, 14, 12), "#FFFFFF"], [R(64, 50, 14, 12), "#FFFFFF"], [R(22, 70, 14, 12), "#FFFFFF"], [R(64, 70, 14, 12), "#FFFFFF"], [C(50, 32, 6), "#FFFFFF"], ["M50 14V2", "none", "#555555", 2], [P([50, 2], [62, 5], [50, 8]), "#2F6FED"]] },
    { id: "foguete", name: "Foguete", c: "#E9EEF5", parts: [["M42 72C42 84 50 96 50 96C50 96 58 84 58 72Z", "#FF9800"], ["M46 72C46 80 50 88 50 88C50 88 54 80 54 72Z", "#FFEB3B"], [P([34, 52], [20, 72], [34, 70]), "#E53935"], [P([66, 52], [80, 72], [66, 70]), "#E53935"], ["M50 6C64 18 68 40 66 66H34C32 40 36 18 50 6Z", "$1", "#8795A6", 2], [C(50, 36, 8), "#4FA3F7", "#2C5282", 3], [R(40, 66, 20, 6), "#616E7C"]] },
    { id: "lupa", name: "Lupa", c: "#37474F", parts: [["M60 60L88 88", "none", "$1", 12], [C(40, 40, 26), "#DCEEFF", "$1", 8], ["M28 32A14 14 0 0 1 40 22", "none", "#FFFFFF", 4]] },
    { id: "regua", name: "Régua", c: "#FFD54F", parts: [[RR(6, 34, 88, 32, 4), "$1", "#C99A00", 2], ["M14 34V46M22 34V41M30 34V46M38 34V41M46 34V46M54 34V41M62 34V46M70 34V41M78 34V46M86 34V41", "none", "#5D4037", 2]] },
    { id: "calculadora", name: "Calculadora", c: "#455A64", parts: [[RR(20, 6, 60, 88, 8), "$1"], [RR(28, 14, 44, 18, 3), "#C8E6C9"]].concat(CALCKEYS()) },
    { id: "paleta", name: "Paleta de pintura", c: "#F1D7B0", parts: [["M50 10C24 10 6 28 6 50C6 72 24 90 46 90C54 90 56 84 52 78C48 72 52 66 60 66H72C86 66 94 58 94 46C94 26 74 10 50 10Z", "$1", "#B08A5A", 2], [C(30, 36, 7), "#E53935"], [C(48, 24, 7), "#FFC107"], [C(68, 30, 7), "#43A047"], [C(78, 48, 7), "#1E88E5"], [C(24, 58, 7), "#FF7043"], [C(36, 74, 6), "#FFFFFF"]] },
    { id: "nota", name: "Notas musicais", c: "#2D3748", parts: [[RE(30, 76, 11, 8, -20), "$1"], [RE(74, 68, 11, 8, -20), "$1"], ["M40 74V18M84 66V10", "none", "$1", 5], [P([40, 18], [84, 10], [84, 22], [40, 30]), "$1"]] },
    { id: "relogio", name: "Relógio", c: "#FFF8E1", parts: [[C(50, 50, 42), "$1", "#455A64", 4], ["M50 12V20M50 80V88M12 50H20M80 50H88", "none", "#455A64", 4], ["M50 50V26M50 50L66 60", "none", "#263238", 5], [C(50, 50, 4), "#E53935"]] },
    { id: "capelo", name: "Capelo de formatura", c: "#263238", parts: [["M26 46V66C26 74 74 74 74 66V46L50 56Z", "$1"], [P([50, 20], [94, 38], [50, 56], [6, 38]), "$1"], [P([50, 20], [94, 38], [50, 56], [6, 38]), "#FFFFFF", null, 0, 0.12], ["M50 38L82 46V68", "none", "#FFC107", 3], [C(82, 70, 4), "#FFC107"]] },
    { id: "tubo", name: "Tubo de ensaio", c: "#43A047", parts: [["M38 8H62V78A12 12 0 0 1 38 78Z", "#EAF4FB", "#7B8794", 3], ["M40 48H60V78A10 10 0 0 1 40 78Z", "$1"], [C(46, 60, 3), "#FFFFFF"], [C(53, 68, 2.5), "#FFFFFF"], [RR(34, 5, 32, 6, 3), "#7B8794"]] },
    { id: "mochila", name: "Mochila", c: "#E53935", parts: [["M38 24V16A12 12 0 0 1 62 16V24", "none", "#7F1D1D", 5], [RR(18, 24, 64, 68, 16), "$1"], [RR(28, 56, 44, 26, 8), "#000000", null, 0, 0.15], ["M30 46H70", "none", "#FFFFFF", 3]] },
    { id: "computador", name: "Computador", c: "#37474F", parts: [[RR(8, 12, 84, 56, 6), "$1"], [R(14, 18, 72, 44), "#90CAF9"], [P([42, 68], [58, 68], [62, 82], [38, 82]), "#546E7A"], [RR(28, 82, 44, 6, 3), "#546E7A"]] },
    { id: "microscopio", name: "Microscópio", c: "#455A64", parts: [[RR(18, 84, 60, 8, 3), "$1"], ["M66 84C66 62 66 50 54 40", "none", "$1", 8], [P([36, 10], [48, 6], [60, 44], [48, 48]), "#607D8B"], [R(30, 62, 40, 5), "#546E7A"], [R(46, 46, 10, 10), "#263238"]] }
  ];

  /* ---------- adesivos (emojis educativos por categoria) ---------- */
  const seg = (s) => {
    try { return [...new Intl.Segmenter("pt", { granularity: "grapheme" }).segment(s)].map((x) => x.segment).filter((x) => x.trim()); }
    catch (e) { return Array.from(s).filter((x) => x.trim() && !/[‍️]/.test(x)); }
  };
  const STICKERS = [
    ["Escola", seg("📚📖✏️🖍️🖊️📝📏📐🎒🏫🧑‍🏫👩‍🏫👨‍🏫🧑‍🎓📓📒📕🗂️📎✂️🖇️🔖🧮💡🗒️📋🖥️")],
    ["Ciências", seg("🔬🧪🧫🧬⚗️🔭🧲⚛️🌡️🩺🦠🔋💧🌋🪐☄️🌍🚀🛰️⚡🔥❄️🧊🦴🫀🧠")],
    ["Natureza", seg("🌳🌲🌴🌵🌻🌷🌹🌼🍀🍁🍂🌱🌾🌿🍄🌈☀️🌤️⛅🌧️⛈️🌙⭐🌊🏔️🌸")],
    ["Animais", seg("🐶🐱🐭🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🐦🦉🐢🐍🐟🐬🐳🦋🐝🐞🐜🦕🦖🐘🦒🐊")],
    ["Matemática", seg("➕➖✖️➗🟰🔢💯📊📈📉🧮📐📏🔺🔷🟦🟢🔴⭕♾️💲🕐🎲🧩")],
    ["Emoções", seg("😀😃😄😊🙂😍🤩😎🤔😮😢😭😡😴🥳😇🤗😅🙌👏👍👎✌️🤝❤️💪")],
    ["Comemorações", seg("🎉🎊🎈🎂🎁🎄🎃🎆🎇🧁🍰🥇🏆🎖️👑🎀🪅🎵🎶🎤🥁🎸🎭🎨")],
    ["Esportes", seg("⚽🏀🏐🏈⚾🎾🏓🏸🥋🏊🚴🏃🤸⛹️🥅⛳🛹🏅🤾🏆")],
    ["Mapas e geografia", seg("🗺️🧭🌎🌍🌏🏞️🏝️🏜️🏙️🏘️⛰️🗻🏖️🚢✈️🚂🚌🚲📍🏛️🗼🏕️")],
    ["Alimentos", seg("🍎🍌🍇🍉🍓🍒🍍🥝🥕🌽🥦🍅🥑🍞🧀🥚🥛🍯🍪🥗")],
    ["Setas e marcadores", seg("⬆️⬇️⬅️➡️↗️↘️↙️↖️↔️↕️🔄🔁▶️◀️🔼🔽✅☑️✔️❌❗❓🌟✨🟠🟡🔵📌💬💭🔔")],
    ["Música e arte", seg("🎵🎶🎼🎹🎸🎺🎻🥁🎤🎧🎨🖌️🖼️🎭🩰📸🎬🎞️🪕🪘")],
    ["Tecnologia", seg("💻🖥️⌨️🖱️📱🤖🛰️📡🔌💾📀🧑‍💻🕹️🎮🔐🔑⚙️🛠️🔧🔩")],
    ["Saúde e corpo", seg("🦷👀👂👃👅🫁🫀🧠💪🦵🦶🩺💊🩹🧼🪥🛁🍽️🥤🏥")],
    ["Transportes", seg("🚗🚕🚌🚎🏎️🚓🚑🚒🚐🛻🚚🚜🛵🚲🛴🚂🚆✈️🚁⛵🚤🛳️🚀")],
    ["Clima e tempo", seg("☀️🌤️⛅🌥️☁️🌦️🌧️⛈️🌩️🌨️❄️☃️⛄🌬️💨🌪️🌫️🌈☔⚡🌡️🌙")],
    ["Bandeiras e mundo", seg("🇧🇷🇵🇹🇦🇴🇲🇿🇺🇸🇬🇧🇪🇸🇫🇷🇮🇹🇩🇪🇯🇵🇨🇳🇦🇷🇺🇾🇨🇱🇲🇽🇨🇦🌐🏳️")],
    ["Pessoas", seg("👶🧒👦👧🧑👱👨👩🧓👴👵🧑‍🏫🧑‍🔬🧑‍⚕️🧑‍🍳🧑‍🌾🧑‍🎨🧑‍🚀🧑‍🚒👮🧕🧑‍🦽")],
    ["Prêmios e destaques", seg("🏆🥇🥈🥉🏅🎖️⭐🌟✨💫🔥💯✔️👑💎🎯🚩🏁📣📢")]
  ];

  /* ---------- fontes ---------- */
  const FONTS = ["Figtree", "Bricolage Grotesque", "Georgia", "Arial", "Verdana", "Trebuchet MS", "Times New Roman", "Courier New", "Comic Sans MS", "Impact"];
  const FONT_PAIRS = [
    { name: "Moderna", t: "Bricolage Grotesque", b: "Figtree" }, { name: "Clássica", t: "Georgia", b: "Georgia" }, { name: "Escolar", t: "Trebuchet MS", b: "Verdana" },
    { name: "Manchete", t: "Impact", b: "Arial" }, { name: "Jornal", t: "Times New Roman", b: "Arial" }, { name: "Datilografada", t: "Courier New", b: "Courier New" },
    { name: "Divertida", t: "Comic Sans MS", b: "Trebuchet MS" }, { name: "Limpa", t: "Figtree", b: "Figtree" }
  ];

  /* ---------- fundos prontos ---------- */
  const BG_SOLIDS = ["#FFFFFF", "#F7F5EF", "#FFF7E0", "#FDF4F5", "#F2F7FC", "#F3F7EF", "#EEF0F3", "#E8D5B5", "#FFE9E1", "#DDF1EB", "#FDE68A", "#FCA5A5", "#93C5FD", "#86EFAC", "#0B6E5F", "#1F3B33", "#0D3B66", "#7A2E1F", "#2E282A", "#111827"];
  const BG_GRADS = [["#FFB020", "#FF6A3D", 135], ["#0D3B66", "#1F6FB2", 135], ["#2D5A27", "#6BAA4F", 135], ["#F9D5E5", "#FCE9C8", 135], ["#0B1026", "#26336B", 160], ["#E63946", "#F4A261", 120], ["#0B4F45", "#0F8C78", 135], ["#FFF7E0", "#FFE0C2", 180], ["#E0F2FE", "#FFFFFF", 180], ["#FDE68A", "#FCA5A5", 45], ["#111827", "#374151", 135], ["#F1F4F1", "#DDF1EB", 180]];
  const PATTERNS = [["dots", "Bolinhas"], ["grid", "Quadriculado"], ["lines", "Pautado (caderno)"], ["diag", "Listras diagonais"], ["check", "Xadrez"], ["waves", "Ondas"], ["stars", "Estrelinhas"], ["confetti", "Confete"]];

  /* ---------- estilos visuais (temas) ---------- */
  const THEMES = {
    caderno: { cv: "split", name: "Caderno", bg: { type: "pattern", pattern: "lines", color: "#FFFDF6", c2: "#D3E1EE" }, cover: { type: "solid", color: "#0B6E5F" }, ink: "#1F2A26", muted: "#4F5D57", accent: "#0B6E5F", accent2: "#E0592A", coverInk: "#FFFFFF", card: "#FFFFFF", fontT: "Bricolage Grotesque", fontB: "Figtree", deco: "band" },
    lousa: { cv: "center", name: "Lousa", bg: { type: "solid", color: "#1F3B33" }, cover: { type: "grad", c1: "#17302A", c2: "#2A5245", angle: 135 }, ink: "#F4F1E8", muted: "#C9D6CF", accent: "#F6D365", accent2: "#A8D8A0", coverInk: "#F4F1E8", card: "#2A4A40", fontT: "Bricolage Grotesque", fontB: "Figtree", deco: "chalk" },
    girassol: { cv: "left", name: "Girassol", bg: { type: "solid", color: "#FFF7E0" }, cover: { type: "grad", c1: "#FFB020", c2: "#FF8A50", angle: 135 }, ink: "#3A2A12", muted: "#6B5532", accent: "#A84B00", accent2: "#2B7A3D", coverInk: "#2B1A05", card: "#FFFFFF", fontT: "Bricolage Grotesque", fontB: "Figtree", deco: "circles" },
    oceano: { cv: "split", name: "Oceano", bg: { type: "solid", color: "#F2F7FC" }, cover: { type: "grad", c1: "#0D3B66", c2: "#1F6FB2", angle: 135 }, ink: "#0E2338", muted: "#3E5670", accent: "#1A5E9A", accent2: "#C2611A", coverInk: "#FFFFFF", card: "#FFFFFF", fontT: "Bricolage Grotesque", fontB: "Figtree", deco: "bubbles" },
    floresta: { cv: "split", name: "Floresta", bg: { type: "solid", color: "#F3F7EF" }, cover: { type: "grad", c1: "#234A1F", c2: "#4C8C3F", angle: 135 }, ink: "#1D2B18", muted: "#46573F", accent: "#2F6B26", accent2: "#A4561B", coverInk: "#FFFFFF", card: "#FFFFFF", fontT: "Georgia", fontB: "Figtree", deco: "corner" },
    minimal: { cv: "left", name: "Minimalista", bg: { type: "solid", color: "#FFFFFF" }, cover: { type: "solid", color: "#111827" }, ink: "#111827", muted: "#4B5563", accent: "#C2410C", accent2: "#374151", coverInk: "#FFFFFF", card: "#F3F4F6", fontT: "Figtree", fontB: "Figtree", deco: "line" },
    kraft: { cv: "center", name: "Papel kraft", bg: { type: "pattern", pattern: "dots", color: "#EAD8B8", c2: "#D9C29A" }, cover: { type: "solid", color: "#5E4426" }, ink: "#3B2A17", muted: "#5E4A33", accent: "#8C3B1E", accent2: "#2F5D50", coverInk: "#FFF6E6", card: "#F6EBD6", fontT: "Georgia", fontB: "Georgia", deco: "frame" },
    espaco: { cv: "center", name: "Espaço", bg: { type: "pattern", pattern: "stars", color: "#0E1430", c2: "#3A4680" }, cover: { type: "grad", c1: "#0B1026", c2: "#26336B", angle: 160 }, ink: "#EEF2FF", muted: "#C5CCEA", accent: "#FFC857", accent2: "#FF8A5B", coverInk: "#FFFFFF", card: "#1C2550", fontT: "Bricolage Grotesque", fontB: "Figtree", deco: "stars" },
    pastel: { cv: "split", name: "Pastel", bg: { type: "solid", color: "#FDF4F5" }, cover: { type: "grad", c1: "#F9D5E5", c2: "#FCE9C8", angle: 135 }, ink: "#3D2C3A", muted: "#644F60", accent: "#B0285F", accent2: "#2F7D6D", coverInk: "#3D2C3A", card: "#FFFFFF", fontT: "Bricolage Grotesque", fontB: "Figtree", deco: "blobs" },
    festa: { cv: "center", name: "Festa", bg: { type: "pattern", pattern: "confetti", color: "#FFFFFF", c2: "#F4C7C3" }, cover: { type: "grad", c1: "#B3242A", c2: "#D2691E", angle: 120 }, ink: "#1D1D1D", muted: "#4A4A4A", accent: "#B3242A", accent2: "#1D7874", coverInk: "#FFFFFF", card: "#FFF4F0", fontT: "Bricolage Grotesque", fontB: "Figtree", deco: "confetti" },
    retro: { cv: "split", name: "Retrô", bg: { type: "solid", color: "#F4EBD9" }, cover: { type: "solid", color: "#A8323F" }, ink: "#2E282A", muted: "#57494C", accent: "#A8323F", accent2: "#9A6A12", coverInk: "#FFF8EC", card: "#FFF8EC", fontT: "Trebuchet MS", fontB: "Trebuchet MS", deco: "stripes" },
    laboratorio: { cv: "split", name: "Laboratório", bg: { type: "pattern", pattern: "grid", color: "#F5FAFF", c2: "#DCE8F5" }, cover: { type: "grad", c1: "#12355B", c2: "#2E6F95", angle: 135 }, ink: "#12263A", muted: "#3D5266", accent: "#215A85", accent2: "#B95A0C", coverInk: "#FFFFFF", card: "#FFFFFF", fontT: "Figtree", fontB: "Figtree", deco: "hex" },
    giz: { cv: "center", name: "Giz de cera", bg: { type: "pattern", pattern: "dots", color: "#FFFBEA", c2: "#F6E7B4" }, cover: { type: "solid", color: "#1D4ED8" }, ink: "#1E293B", muted: "#475569", accent: "#1D4ED8", accent2: "#BE123C", coverInk: "#FFFFFF", card: "#FFFFFF", fontT: "Comic Sans MS", fontB: "Trebuchet MS", deco: "confetti" }
  };

  /* ---------- modelos prontos: [layout, conteúdo, notas do apresentador] ---------- */
  const T = (id, title, desc, cat, theme, slides) => ({ id, title, desc, cat, theme, slides });
  const TEMPLATES = [
    T("aula-ciclo-agua", "Aula expositiva: o ciclo da água", "Aula completa com etapas, linha do tempo do ciclo e frase para refletir.", "Aulas", "oceano", [
      ["cover", { title: "O ciclo da água", subtitle: "Ciências · 5º ano", sticker: "💧" }, "Comece perguntando: para onde vai a água da chuva?"],
      ["text", { title: "A água está sempre em movimento", text: "A água do planeta não some nem aparece do nada: ela muda de estado (líquido, sólido e gasoso) e de lugar, num caminho contínuo chamado ciclo da água. O Sol fornece a energia que movimenta esse ciclo." }, "Reforce que a quantidade total de água da Terra praticamente não muda."],
      ["timeline", { title: "As etapas do ciclo", items: [{ t: "Evaporação", d: "O calor do Sol transforma a água em vapor" }, { t: "Condensação", d: "O vapor esfria e forma as nuvens" }, { t: "Precipitação", d: "A água volta como chuva, neve ou granizo" }, { t: "Infiltração", d: "Parte da água penetra no solo" }, { t: "Escoamento", d: "Rios levam a água de volta ao mar" }] }, "Use um gesto para cada etapa e peça que a turma repita."],
      ["image", { title: "Transpiração das plantas", text: "As plantas também participam: elas liberam vapor de água pelas folhas. Esse processo se chama transpiração.", sticker: "🌿" }, "Experimento: saco plástico amarrado em um galho por algumas horas."],
      ["two", { title: "Por que o ciclo é importante?", left: { title: "Para a vida", bullets: ["Renova a água doce", "Mantém rios e lagos", "Irriga plantações"] }, right: { title: "Para o clima", bullets: ["Distribui o calor", "Forma as chuvas", "Regula a temperatura"] } }, "Relacione com a importância de preservar nascentes."],
      ["quote", { quote: "Nenhuma gota de água se perde: ela apenas muda de lugar.", author: "Ideia central da aula" }, "Peça que os alunos expliquem a frase com as próprias palavras."],
      ["closing", { title: "Obrigado!", subtitle: "Desafio: desenhe o ciclo da água no caderno", sticker: "🌧️" }, ""]
    ]),
    T("revisao-fracoes", "Revisão para a prova: frações", "Revisão rápida com conceitos, exemplos, quiz e dicas finais.", "Revisão", "caderno", [
      ["cover", { title: "Revisão: frações", subtitle: "Matemática · 4º ano", sticker: "🍕" }, "Avise que a revisão termina com perguntas rápidas."],
      ["list", { title: "O que cai na prova", bullets: ["Ler e escrever frações", "Numerador e denominador", "Frações equivalentes", "Comparar frações", "Fração de uma quantidade"] }, "Pergunte quais tópicos geram mais dúvida."],
      ["two", { title: "Lembrando os nomes", left: { title: "Numerador", bullets: ["Fica em cima", "Partes que tomamos"] }, right: { title: "Denominador", bullets: ["Fica embaixo", "Partes iguais do inteiro"] } }, "Exemplo: em 3/4, tomamos 3 de 4 partes iguais."],
      ["text", { title: "Frações equivalentes", text: "Representam a mesma parte do inteiro. Multiplique ou divida o numerador e o denominador pelo mesmo número:\n1/2 = 2/4 = 4/8" }, "Mostre com tiras de papel dobradas."],
      ["quiz", { title: "Qual fração é maior?", options: ["1/4", "1/2", "1/8", "1/10"], answer: 1 }, "Resposta: 1/2. Com o mesmo numerador, quanto menor o denominador, maior a parte."],
      ["quiz", { title: "Quanto é 1/3 de 12 balas?", options: ["3", "4", "6", "9"], answer: 1 }, "Resposta: 4. Dividimos 12 em 3 partes iguais."],
      ["list", { title: "Dicas para a prova", bullets: ["Leia a pergunta duas vezes", "Desenhe o inteiro dividido", "Confira se as partes são iguais", "Revise antes de entregar"] }, ""],
      ["closing", { title: "Boa prova!", subtitle: "Você está preparado(a)", sticker: "💪" }, ""]
    ]),
    T("projeto-horta", "Apresentação de projeto: horta na escola", "Problema, objetivos, etapas, antes e depois e equipe.", "Projetos", "girassol", [
      ["cover", { title: "Horta na escola", subtitle: "Projeto interdisciplinar · Ciências e Matemática", sticker: "🥕" }, ""],
      ["text", { title: "O problema", text: "Muitos alunos não conhecem a origem dos alimentos e consomem poucas frutas e verduras. O pátio tem um espaço sem uso que pode virar um lugar de aprendizagem." }, "Apresente dados da própria escola, se houver."],
      ["list", { title: "Objetivos", bullets: ["Cultivar hortaliças com a turma", "Estudar o ciclo de vida das plantas", "Medir e registrar o crescimento", "Incentivar a alimentação saudável"] }, ""],
      ["timeline", { title: "Etapas do projeto", items: [{ t: "Março", d: "Preparar o solo e a composteira" }, { t: "Abril", d: "Plantar sementes e mudas" }, { t: "Maio", d: "Regar, medir e registrar" }, { t: "Junho", d: "Colheita e feira de saberes" }] }, ""],
      ["compare", { title: "Antes e depois", left: { title: "Antes", bullets: ["Espaço vazio", "Lixo orgânico descartado", "Pouco contato com a terra"] }, right: { title: "Depois", bullets: ["Canteiros produtivos", "Adubo da composteira", "Aulas ao ar livre"] } }, ""],
      ["two", { title: "Quem participa", left: { title: "Turmas", bullets: ["3º, 4º e 5º anos", "Revezamento semanal"] }, right: { title: "Parceiros", bullets: ["Famílias voluntárias", "Equipe da cozinha"] } }, ""],
      ["closing", { title: "Vamos plantar juntos?", subtitle: "Obrigado pela atenção!", sticker: "🌱" }, ""]
    ]),
    T("feira-ciencias", "Feira de ciências: vulcão de bicarbonato", "Pergunta, hipótese, materiais, procedimento e conclusão.", "Projetos", "laboratorio", [
      ["cover", { title: "O vulcão de bicarbonato", subtitle: "Feira de ciências · Grupo 3", sticker: "🌋" }, ""],
      ["text", { title: "Pergunta investigativa", text: "O que acontece quando misturamos bicarbonato de sódio com vinagre? Por que aparece tanta espuma?" }, ""],
      ["text", { title: "Hipótese", text: "Acreditamos que a mistura produz um gás. O gás forma bolhas que empurram o líquido para fora, como a lava de um vulcão." }, ""],
      ["list", { title: "Materiais", bullets: ["Garrafa pequena e massinha", "2 colheres de bicarbonato", "1/2 copo de vinagre", "Detergente e corante alimentício", "Bandeja para conter a espuma"] }, "Lembre: experimento feito com supervisão de um adulto."],
      ["timeline", { title: "Procedimento", items: [{ t: "1", d: "Montar o vulcão com massinha" }, { t: "2", d: "Colocar bicarbonato e detergente" }, { t: "3", d: "Pingar corante" }, { t: "4", d: "Despejar o vinagre e observar" }] }, ""],
      ["two", { title: "Resultados e explicação", left: { title: "Observamos", bullets: ["Espuma subindo rápido", "Bolhas e chiado", "Reação durou cerca de 1 minuto"] }, right: { title: "Explicação", bullets: ["Ácido + base reagem", "Forma gás carbônico (CO₂)", "O gás cria a espuma"] } }, ""],
      ["closing", { title: "Conclusão", subtitle: "Nossa hipótese foi confirmada: a reação libera gás carbônico.", sticker: "🧪" }, ""]
    ]),
    T("reuniao-pais", "Reunião de pais e responsáveis", "Pauta, rotina, avaliação, datas e como acompanhar.", "Reuniões e família", "minimal", [
      ["cover", { title: "Reunião de pais e responsáveis", subtitle: "1º bimestre · Turma do 3º ano", sticker: "🤝" }, "Agradeça a presença de todos."],
      ["list", { title: "Pauta do encontro", bullets: ["Apresentação da professora", "Rotina e combinados da turma", "Como avaliamos", "Datas importantes", "Espaço para perguntas"] }, ""],
      ["two", { title: "Rotina e combinados", left: { title: "Rotina", bullets: ["Entrada às 7h30", "Lanche às 9h30", "Tarefa de casa 3x por semana"] }, right: { title: "Combinados", bullets: ["Agenda todos os dias", "Garrafinha de água", "Avisar faltas"] } }, ""],
      ["text", { title: "Como avaliamos", text: "A avaliação é contínua: observamos participação, atividades em sala, trabalhos em grupo e provas. Cada bimestre tem pelo menos três instrumentos diferentes." }, ""],
      ["timeline", { title: "Datas importantes", items: [{ t: "15/04", d: "Passeio ao museu" }, { t: "30/04", d: "Semana de provas" }, { t: "10/05", d: "Festa das famílias" }, { t: "28/06", d: "Entrega de boletins" }] }, "Atualize as datas antes de apresentar."],
      ["list", { title: "Como acompanhar em casa", bullets: ["Converse sobre o dia na escola", "Reserve um horário para a tarefa", "Leiam juntos 15 minutos por dia", "Fale com a escola sempre que precisar"] }, ""],
      ["closing", { title: "Obrigada pela parceria!", subtitle: "Família e escola juntas pelo aprendizado", sticker: "💛" }, ""]
    ]),
    T("boas-vindas", "Boas-vindas: primeiro dia de aula", "Apresentação da professora, da turma, combinados e o que vamos aprender.", "Reuniões e família", "festa", [
      ["cover", { title: "Bem-vindos!", subtitle: "Nosso primeiro dia juntos", sticker: "🎉" }, ""],
      ["image", { title: "Quem sou eu", text: "Sou a professora da turma. Gosto de ler, de plantas e de descobrir coisas novas com vocês!", sticker: "👩‍🏫" }, "Troque a imagem por uma foto sua."],
      ["text", { title: "Nossa turma", text: "Cada pessoa aqui é importante. Vamos aprender juntos, respeitar as diferenças e ajudar uns aos outros." }, "Dinâmica: cada aluno diz o nome e algo de que gosta."],
      ["list", { title: "Nossos combinados", bullets: ["Levantar a mão para falar", "Ouvir quem está falando", "Cuidar do material", "Pedir ajuda quando precisar"] }, ""],
      ["two", { title: "Este ano vamos…", left: { title: "Aprender", bullets: ["Ler e escrever mais", "Resolver desafios", "Fazer experimentos"] }, right: { title: "Viver", bullets: ["Passeios", "Projetos em grupo", "Muitas histórias"] } }, ""],
      ["closing", { title: "Vai ser um ótimo ano!", subtitle: "Que bom ter você aqui", sticker: "🌟" }, ""]
    ]),
    T("linha-tempo-brasil", "Linha do tempo: do Brasil Colônia à República", "Marcos históricos em ordem, com espaço para discussão.", "Linha do tempo", "kraft", [
      ["cover", { title: "Do Brasil Colônia à República", subtitle: "História · 7º e 8º anos", sticker: "🗺️" }, ""],
      ["timeline", { title: "Período colonial", items: [{ t: "1500", d: "Chegada da esquadra de Cabral" }, { t: "1534", d: "Capitanias hereditárias" }, { t: "1549", d: "Governo-geral e fundação de Salvador" }, { t: "1763", d: "Capital transferida para o Rio de Janeiro" }] }, "Lembre que os povos indígenas já viviam aqui havia milhares de anos."],
      ["timeline", { title: "Do Reino ao Império", items: [{ t: "1808", d: "Chegada da família real portuguesa" }, { t: "1815", d: "Reino Unido a Portugal e Algarves" }, { t: "1822", d: "Independência do Brasil" }, { t: "1824", d: "Primeira Constituição" }] }, ""],
      ["timeline", { title: "Fim do Império", items: [{ t: "1850", d: "Lei Eusébio de Queirós" }, { t: "1871", d: "Lei do Ventre Livre" }, { t: "1888", d: "Lei Áurea: abolição da escravidão" }, { t: "1889", d: "Proclamação da República" }] }, "Discuta por que a abolição não garantiu direitos à população negra."],
      ["quote", { quote: "Uma linha do tempo mostra a ordem dos fatos; a história explica por que eles aconteceram.", author: "Para refletir" }, ""],
      ["closing", { title: "Atividade", subtitle: "Escolha um marco e pesquise quem foram as pessoas envolvidas", sticker: "🔎" }, ""]
    ]),
    T("comparacao-animais", "Comparação: vertebrados e invertebrados", "Slides de comparação lado a lado, exemplos e pergunta final.", "Revisão", "pastel", [
      ["cover", { title: "Vertebrados e invertebrados", subtitle: "Ciências · 3º ano", sticker: "🦋" }, ""],
      ["compare", { title: "Qual é a diferença?", left: { title: "Vertebrados", bullets: ["Têm coluna vertebral", "Esqueleto interno", "Ex.: peixes, aves, mamíferos"] }, right: { title: "Invertebrados", bullets: ["Não têm coluna vertebral", "Muitos têm carapaça", "Ex.: insetos, minhocas, polvos"] } }, ""],
      ["two", { title: "Grupos de vertebrados", left: { title: "Vivem na água", bullets: ["Peixes", "Muitos anfíbios na fase jovem"] }, right: { title: "Vivem em terra", bullets: ["Répteis", "Aves", "Mamíferos"] } }, ""],
      ["text", { title: "Você sabia?", text: "A maioria dos animais do planeta é invertebrada! Só os insetos já somam mais de um milhão de espécies descritas." }, ""],
      ["quiz", { title: "A minhoca é…", options: ["Vertebrada", "Invertebrada"], answer: 1 }, "Resposta: invertebrada. Ela não tem coluna vertebral."],
      ["closing", { title: "Muito bem!", subtitle: "Agora classifique 5 animais que você conhece", sticker: "🐢" }, ""]
    ]),
    T("quiz-sistema-solar", "Quiz em slides: Sistema Solar", "Jogo de perguntas com alternativas para projetar na sala.", "Quiz e jogos", "espaco", [
      ["cover", { title: "Quiz do Sistema Solar", subtitle: "Prepare-se para responder!", sticker: "🪐" }, "Divida a turma em equipes e marque pontos no quadro."],
      ["quiz", { title: "Qual é o maior planeta do Sistema Solar?", options: ["Terra", "Júpiter", "Marte", "Vênus"], answer: 1 }, "Resposta: Júpiter."],
      ["quiz", { title: "Qual planeta fica mais perto do Sol?", options: ["Mercúrio", "Netuno", "Terra", "Saturno"], answer: 0 }, "Resposta: Mercúrio."],
      ["quiz", { title: "A Terra é o … planeta a partir do Sol.", options: ["1º", "2º", "3º", "4º"], answer: 2 }, "Resposta: 3º."],
      ["quiz", { title: "Qual planeta é famoso por seus anéis bem visíveis?", options: ["Marte", "Mercúrio", "Saturno", "Vênus"], answer: 2 }, "Resposta: Saturno (outros planetas gigantes também têm anéis, mais finos)."],
      ["text", { title: "Curiosidade", text: "Desde 2006, Plutão é classificado como planeta-anão. O Sistema Solar tem oito planetas." }, ""],
      ["closing", { title: "Fim do quiz!", subtitle: "Qual equipe fez mais pontos?", sticker: "🚀" }, ""]
    ]),
    T("rotina-turma", "Rotina da turma", "Linha do tempo do dia para a Educação Infantil e anos iniciais.", "Infantil", "giz", [
      ["cover", { title: "Nossa rotina", subtitle: "Turma das Joaninhas", sticker: "🐞" }, ""],
      ["timeline", { title: "Manhã", items: [{ t: "Chegada", d: "Bom dia e chamada" }, { t: "Roda", d: "Conversa e calendário" }, { t: "Atividade", d: "Mãos na massa" }, { t: "Lanche", d: "Lavar as mãos" }] }, ""],
      ["timeline", { title: "Depois do lanche", items: [{ t: "Parque", d: "Brincar ao ar livre" }, { t: "História", d: "Hora da leitura" }, { t: "Artes", d: "Desenho e pintura" }, { t: "Saída", d: "Até amanhã!" }] }, ""],
      ["list", { title: "Ajudantes do dia", bullets: ["🌱 Regar as plantas", "📚 Organizar os livros", "🍎 Ajudar no lanche", "🧹 Arrumar a sala"] }, "Troque os nomes a cada dia."],
      ["closing", { title: "Que dia gostoso!", subtitle: "Amanhã tem mais", sticker: "🌈" }, ""]
    ]),
    T("regras-convivencia", "Regras de convivência", "Combinados da turma, o que fazemos e o que evitamos.", "Reuniões e família", "retro", [
      ["cover", { title: "Regras de convivência", subtitle: "Combinados construídos pela turma", sticker: "🤝" }, ""],
      ["list", { title: "Nossos combinados", bullets: ["Respeitar colegas e funcionários", "Esperar a vez de falar", "Usar palavras gentis", "Cuidar dos espaços da escola", "Resolver conflitos conversando"] }, "Construa a lista com a turma antes de mostrar."],
      ["compare", { title: "Fazemos e evitamos", left: { title: "Fazemos", bullets: ["Ouvir com atenção", "Ajudar quem precisa", "Pedir desculpas"] }, right: { title: "Evitamos", bullets: ["Gritar", "Apelidos que machucam", "Estragar materiais"] } }, ""],
      ["quote", { quote: "Trate os outros como você gostaria de ser tratado.", author: "Regra de ouro" }, ""],
      ["closing", { title: "Combinado é combinado!", subtitle: "Assinatura da turma", sticker: "✍️" }, ""]
    ]),
    T("seminario-energia", "Seminário dos alunos: energias renováveis", "Roteiro de seminário com sumário, comparação, conclusão e referências.", "Apresentação de alunos", "lousa", [
      ["cover", { title: "Energias renováveis", subtitle: "Seminário · Ana, Bruno, Carla e Davi", sticker: "⚡" }, ""],
      ["list", { title: "Sumário", bullets: ["O que é energia renovável", "Principais fontes", "Renováveis × não renováveis", "Energia no Brasil", "Conclusão"] }, ""],
      ["text", { title: "O que é energia renovável?", text: "É a energia que vem de fontes naturais que se renovam em pouco tempo, como o Sol, o vento e a água dos rios." }, ""],
      ["two", { title: "Principais fontes", left: { title: "Sol e vento", bullets: ["Painéis solares", "Turbinas eólicas"] }, right: { title: "Água e biomassa", bullets: ["Usinas hidrelétricas", "Bagaço de cana"] } }, ""],
      ["compare", { title: "Renováveis × não renováveis", left: { title: "Renováveis", bullets: ["Repõem-se na natureza", "Menos poluentes"] }, right: { title: "Não renováveis", bullets: ["Petróleo, carvão, gás", "Esgotam-se"] } }, ""],
      ["text", { title: "Energia no Brasil", text: "A matriz elétrica brasileira é majoritariamente renovável, com destaque para as hidrelétricas e o crescimento das usinas eólicas e solares." }, "Confira os dados mais recentes da Empresa de Pesquisa Energética (EPE)."],
      ["text", { title: "Referências", text: "Empresa de Pesquisa Energética (EPE). Balanço Energético Nacional.\nLivro didático da turma, capítulo de Energia." }, ""],
      ["closing", { title: "Perguntas?", subtitle: "Obrigado pela atenção!", sticker: "🙋" }, ""]
    ]),
    T("dia-meio-ambiente", "Data comemorativa: Dia do Meio Ambiente", "5 de junho: por que a data existe e atitudes do dia a dia.", "Eventos e datas", "floresta", [
      ["cover", { title: "Dia Mundial do Meio Ambiente", subtitle: "5 de junho", sticker: "🌎" }, ""],
      ["text", { title: "Por que comemoramos?", text: "A data foi criada pela ONU para lembrar que todos dependemos da natureza e que cuidar dela é responsabilidade de cada pessoa, comunidade e governo." }, "A data foi definida em 1972, na Conferência de Estocolmo."],
      ["list", { title: "Atitudes que fazem diferença", bullets: ["Separar o lixo reciclável", "Fechar a torneira", "Apagar a luz ao sair", "Plantar e cuidar de árvores", "Evitar desperdício de comida"] }, ""],
      ["two", { title: "Na escola e em casa", left: { title: "Na escola", bullets: ["Coleta seletiva", "Horta e composteira"] }, right: { title: "Em casa", bullets: ["Banho mais curto", "Reaproveitar embalagens"] } }, ""],
      ["closing", { title: "Cuide do planeta!", subtitle: "Qual atitude você vai começar hoje?", sticker: "🌳" }, ""]
    ]),
    T("hora-historia", "Hora da história: a lebre e a tartaruga", "Contação da fábula em partes, moral e perguntas de compreensão.", "Infantil", "girassol", [
      ["cover", { title: "A lebre e a tartaruga", subtitle: "Fábula de Esopo · Hora da história", sticker: "🐢" }, "Mostre a capa e peça previsões: quem vai ganhar?"],
      ["image", { title: "O desafio", text: "A lebre vivia rindo da tartaruga por ser lenta. Um dia, a tartaruga a desafiou para uma corrida.", sticker: "🐇" }, ""],
      ["image", { title: "A soneca", text: "A lebre disparou na frente. Achando que tinha tempo de sobra, deitou embaixo de uma árvore e dormiu.", sticker: "😴" }, ""],
      ["image", { title: "A chegada", text: "Devagar e sem parar, a tartaruga passou pela lebre e cruzou a linha de chegada primeiro!", sticker: "🏁" }, ""],
      ["quote", { quote: "Devagar e sempre se chega longe.", author: "Moral da história" }, ""],
      ["list", { title: "Vamos conversar?", bullets: ["Por que a lebre perdeu?", "O que a tartaruga fez de diferente?", "Você já foi persistente como a tartaruga?"] }, "Perguntas de compreensão oral."],
      ["closing", { title: "Fim!", subtitle: "Desenhe a parte de que você mais gostou", sticker: "🎨" }, ""]
    ]),
    T("english-fruits", "English class: fruits", "Vocabulário de frutas em inglês com adesivos e mini quiz.", "Aulas", "festa", [
      ["cover", { title: "Fruits", subtitle: "English class · 6º ano", sticker: "🍓" }, ""],
      ["two", { title: "Let's learn!", left: { title: "Red and yellow", bullets: ["🍎 apple", "🍓 strawberry", "🍌 banana", "🍍 pineapple"] }, right: { title: "Green and purple", bullets: ["🍐 pear", "🥝 kiwi", "🍇 grapes", "🍉 watermelon"] } }, "Repeat each word with the class."],
      ["text", { title: "Useful phrases", text: "I like bananas.\nI don't like kiwis.\nWhat's your favorite fruit?\nMy favorite fruit is…" }, ""],
      ["quiz", { title: "🍇 What fruit is this?", options: ["Grapes", "Apple", "Pear", "Lemon"], answer: 0 }, "Answer: grapes."],
      ["quiz", { title: "🍌 What fruit is this?", options: ["Kiwi", "Banana", "Orange", "Melon"], answer: 1 }, "Answer: banana."],
      ["closing", { title: "Great job!", subtitle: "Tell a friend your favorite fruit", sticker: "👏" }, ""]
    ]),
    T("geometria-formas", "Geometria: figuras planas", "Formas, lados e vértices com exemplos do cotidiano.", "Aulas", "oceano", [
      ["cover", { title: "Figuras planas", subtitle: "Matemática · 2º ano", sticker: "🔺" }, ""],
      ["two", { title: "Conheça as figuras", left: { title: "Com lados retos", bullets: ["Triângulo: 3 lados", "Quadrado: 4 lados iguais", "Retângulo: 4 lados"] }, right: { title: "Sem lados retos", bullets: ["Círculo", "Contorno arredondado", "Sem vértices"] } }, ""],
      ["text", { title: "Lados e vértices", text: "Lados são as linhas que formam o contorno da figura. Vértices são os pontos onde dois lados se encontram." }, "Peça que contem lados e vértices de objetos da sala."],
      ["list", { title: "Onde encontramos?", bullets: ["⭕ Relógio e pizza", "🔺 Placa de trânsito e fatia de bolo", "⬜ Janela e azulejo", "▭ Porta e caderno"] }, ""],
      ["quiz", { title: "Quantos vértices tem um triângulo?", options: ["2", "3", "4", "Nenhum"], answer: 1 }, "Resposta: 3 vértices."],
      ["closing", { title: "Caça às formas!", subtitle: "Encontre 3 figuras planas na sua casa", sticker: "🔎" }, ""]
    ]),
    T("substantivos", "Língua Portuguesa: substantivos", "Conceito, classificação e exercício guiado.", "Aulas", "caderno", [
      ["cover", { title: "Substantivos", subtitle: "Língua Portuguesa · 4º ano", sticker: "📝" }, ""],
      ["text", { title: "O que é substantivo?", text: "É a palavra que dá nome a tudo o que existe ou imaginamos: pessoas, animais, lugares, objetos, sentimentos e ideias." }, ""],
      ["two", { title: "Próprios e comuns", left: { title: "Próprio", bullets: ["Nome específico", "Letra maiúscula", "Ex.: Ana, Recife, Brasil"] }, right: { title: "Comum", bullets: ["Nome geral", "Letra minúscula", "Ex.: menina, cidade, país"] } }, ""],
      ["list", { title: "Outros tipos", bullets: ["Coletivo: cardume, rebanho, biblioteca", "Concreto: mesa, cachorro, chuva", "Abstrato: alegria, saudade, coragem"] }, ""],
      ["quiz", { title: "Qual palavra é um substantivo coletivo?", options: ["Peixe", "Cardume", "Nadar", "Azul"], answer: 1 }, "Resposta: cardume (conjunto de peixes)."],
      ["closing", { title: "Desafio", subtitle: "Escreva 5 substantivos que você vê agora", sticker: "✏️" }, ""]
    ]),
    T("regioes-brasil", "Geografia: as regiões do Brasil", "As cinco regiões com características e atividade de mapa.", "Aulas", "retro", [
      ["cover", { title: "As regiões do Brasil", subtitle: "Geografia · 4º e 5º anos", sticker: "🧭" }, ""],
      ["list", { title: "As cinco regiões (IBGE)", bullets: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"] }, "A divisão regional atual é do IBGE (1970), com ajustes após a Constituição de 1988."],
      ["two", { title: "Norte e Nordeste", left: { title: "Norte", bullets: ["Maior região em área", "Floresta Amazônica", "Rios extensos"] }, right: { title: "Nordeste", bullets: ["Nove estados", "Litoral extenso", "Sertão e Caatinga"] } }, ""],
      ["two", { title: "Centro-Oeste, Sudeste e Sul", left: { title: "Centro-Oeste", bullets: ["Cerrado e Pantanal", "Brasília (DF)"] }, right: { title: "Sudeste e Sul", bullets: ["Sudeste: mais populosa", "Sul: clima mais frio no inverno"] } }, ""],
      ["quiz", { title: "Em qual região fica o Pantanal?", options: ["Sul", "Norte", "Centro-Oeste", "Sudeste"], answer: 2 }, "Resposta: Centro-Oeste (MT e MS)."],
      ["closing", { title: "Atividade", subtitle: "Pinte cada região do mapa com uma cor", sticker: "🗺️" }, ""]
    ]),
    T("infografico-agua", "Infográfico: a água no planeta", "Números grandes, cartões com ícones e dicas de economia.", "Infográficos", "oceano", [
      ["cover", { title: "A água no planeta", subtitle: "Infográfico · Ciências e Geografia", sticker: "🌍" }, ""],
      ["stats", { title: "Quanta água existe?", items: [{ t: "71%", d: "da superfície da Terra é coberta por água" }, { t: "97,5%", d: "da água do planeta é salgada" }, { t: "2,5%", d: "é água doce" }] }, "Os números variam um pouco conforme a fonte; use-os como ordem de grandeza."],
      ["cards", { title: "Onde está a água doce", items: [{ t: "Geleiras", d: "A maior parte da água doce está congelada", e: "🧊" }, { t: "Subsolo", d: "Aquíferos guardam água entre as rochas", e: "⛰️" }, { t: "Rios e lagos", d: "Só uma pequena parte fica na superfície", e: "🏞️" }] }, ""],
      ["list", { title: "Como economizar", bullets: ["Banhos de até 5 minutos", "Torneira fechada ao escovar os dentes", "Reaproveitar a água da chuva", "Avisar sobre vazamentos"], sticker: "💧" }, ""],
      ["closing", { title: "Cada gota conta!", subtitle: "Faça um cartaz com uma dessas dicas", sticker: "🚰" }, ""]
    ]),
    T("infografico-alimentacao", "Infográfico: alimentação saudável", "Grupos de alimentos em cartões, regra de ouro e comparação.", "Infográficos", "pastel", [
      ["cover", { title: "Alimentação saudável", subtitle: "Comida de verdade no prato", sticker: "🥗" }, ""],
      ["cards", { title: "O que não pode faltar", items: [{ t: "Frutas", d: "Vitaminas e fibras; prefira a fruta inteira", e: "🍎" }, { t: "Verduras e legumes", d: "Coloridos no prato todos os dias", e: "🥦" }, { t: "Feijão e grãos", d: "Arroz, feijão e milho dão energia", e: "🌽" }, { t: "Água", d: "Beba água ao longo do dia", e: "💧" }] }, ""],
      ["quote", { quote: "Prefira sempre alimentos in natura ou minimamente processados a alimentos ultraprocessados.", author: "Regra de ouro do Guia Alimentar para a População Brasileira" }, ""],
      ["compare", { title: "Comida de verdade × ultraprocessados", left: { title: "Comida de verdade", bullets: ["Frutas, legumes, ovos", "Arroz e feijão", "Feita em casa"] }, right: { title: "Ultraprocessados", bullets: ["Salgadinhos e refrigerantes", "Muito açúcar, sal e gordura", "Lista longa de ingredientes"] } }, ""],
      ["closing", { title: "Bom apetite!", subtitle: "Monte um prato colorido no caderno", sticker: "🍽️" }, ""]
    ]),
    T("mapa-seres-vivos", "Mapa mental: seres vivos", "Características dos seres vivos em mapa mental e grupos em cartões.", "Mapas mentais", "floresta", [
      ["cover", { title: "Seres vivos", subtitle: "Ciências · 2º e 3º anos", sticker: "🌱" }, ""],
      ["mindmap", { title: "Seres vivos", items: [{ t: "Nascem" }, { t: "Crescem" }, { t: "Reproduzem-se" }, { t: "Morrem" }, { t: "Precisam de energia" }, { t: "Reagem ao ambiente" }] }, "Peça exemplos de cada característica com animais e plantas."],
      ["cards", { title: "Grandes grupos", items: [{ t: "Animais", d: "Alimentam-se de outros seres vivos", e: "🐾" }, { t: "Plantas", d: "Produzem o próprio alimento", e: "🌳" }, { t: "Fungos", d: "Cogumelos e bolores", e: "🍄" }, { t: "Microrganismos", d: "Só vistos ao microscópio", e: "🔬" }] }, ""],
      ["quiz", { title: "Uma pedra é um ser vivo?", options: ["Sim", "Não"], answer: 1 }, "Resposta: não. A pedra não nasce, não cresce nem se reproduz."],
      ["closing", { title: "Muito bem!", subtitle: "Desenhe seu próprio mapa mental", sticker: "🧠" }, ""]
    ]),
    T("mapa-generos", "Mapa mental: gêneros textuais", "Para que servem os textos: narrar, relatar, argumentar, expor e instruir.", "Mapas mentais", "caderno", [
      ["cover", { title: "Gêneros textuais", subtitle: "Língua Portuguesa · 5º ano", sticker: "📚" }, ""],
      ["mindmap", { title: "Gêneros textuais", items: [{ t: "Narrar" }, { t: "Relatar" }, { t: "Argumentar" }, { t: "Expor" }, { t: "Instruir" }] }, "Cada ramo é uma intenção de quem escreve."],
      ["cards", { title: "Exemplos de cada intenção", items: [{ t: "Narrar", d: "conto, fábula, lenda", e: "📖" }, { t: "Relatar", d: "notícia, diário, relato", e: "📰" }, { t: "Argumentar", d: "artigo de opinião, carta", e: "💬" }, { t: "Instruir", d: "receita, manual, regras", e: "📝" }] }, ""],
      ["quiz", { title: "Uma receita de bolo serve para…", options: ["Narrar", "Instruir", "Argumentar", "Relatar"], answer: 1 }, "Resposta: instruir."],
      ["closing", { title: "Desafio", subtitle: "Traga um texto de casa e descubra o gênero", sticker: "🔎" }, ""]
    ]),
    T("capa-trabalho", "Capa de trabalho escolar", "Capa, integrantes, sumário, introdução e referências.", "Capas", "minimal", [
      ["cover", { title: "Título do trabalho", subtitle: "Nome da escola · Disciplina · Turma · Ano" }, "Troque os textos pelos dados do seu grupo."],
      ["list", { title: "Integrantes", bullets: ["Nome do integrante 1", "Nome do integrante 2", "Nome do integrante 3", "Professor(a): nome"] }, ""],
      ["list", { title: "Sumário", bullets: ["Introdução", "Desenvolvimento", "Conclusão", "Referências"] }, ""],
      ["text", { title: "Introdução", text: "Apresente o tema, explique por que ele é importante e diga o que o trabalho vai mostrar." }, ""],
      ["text", { title: "Referências", text: "SOBRENOME, Nome. Título do livro. Cidade: Editora, ano.\nNOME DO SITE. Título da página. Disponível em: endereço. Acesso em: data." }, "Modelo de referências no formato ABNT."]
    ]),
    T("apresentacao-grupo", "Apresentação do grupo: sistema digestório", "Integrantes, caminho do alimento, órgãos anexos e quiz.", "Apresentação de alunos", "laboratorio", [
      ["cover", { title: "O sistema digestório", subtitle: "Trabalho em grupo · Ciências · 8º ano", sticker: "🍎" }, ""],
      ["list", { title: "Quem apresenta", bullets: ["Ana: introdução", "Bruno: boca e esôfago", "Carla: estômago e intestinos", "Davi: conclusão e quiz"] }, ""],
      ["timeline", { title: "O caminho do alimento", items: [{ t: "Boca", d: "Mastigação e saliva" }, { t: "Esôfago", d: "Leva o alimento ao estômago" }, { t: "Estômago", d: "Suco gástrico digere proteínas" }, { t: "Int. delgado", d: "Absorção dos nutrientes" }, { t: "Int. grosso", d: "Absorção de água" }] }, ""],
      ["cards", { title: "Órgãos anexos", items: [{ t: "Fígado", d: "Produz a bile, que ajuda a digerir gorduras", e: "🟤" }, { t: "Pâncreas", d: "Produz o suco pancreático", e: "🧪" }, { t: "Glândulas salivares", d: "Produzem a saliva", e: "💧" }] }, ""],
      ["quiz", { title: "Onde a maior parte dos nutrientes é absorvida?", options: ["Boca", "Intestino delgado", "Esôfago", "Intestino grosso"], answer: 1 }, "Resposta: intestino delgado."],
      ["closing", { title: "Perguntas?", subtitle: "Obrigado pela atenção!", sticker: "🙋" }, ""]
    ]),
    T("conselho-classe", "Conselho de classe", "Pauta, turma em números, avanços, desafios e encaminhamentos.", "Reuniões e família", "oceano", [
      ["cover", { title: "Conselho de classe", subtitle: "2º bimestre · Turma 7º A", sticker: "📊" }, ""],
      ["list", { title: "Pauta", bullets: ["Visão geral da turma", "Avanços do bimestre", "Desafios", "Encaminhamentos"] }, ""],
      ["stats", { title: "A turma em números", items: [{ t: "32", d: "estudantes" }, { t: "92%", d: "de frequência média" }, { t: "5", d: "projetos concluídos" }] }, "Substitua pelos dados reais da turma."],
      ["two", { title: "Avanços e desafios", left: { title: "Avanços", bullets: ["Leitura mais fluente", "Participação nos projetos"] }, right: { title: "Desafios", bullets: ["Entrega das tarefas", "Frações e porcentagem"] } }, ""],
      ["list", { title: "Encaminhamentos", bullets: ["Plantão de dúvidas semanal", "Contato com as famílias", "Reavaliação no próximo mês"] }, ""],
      ["closing", { title: "Obrigado!", subtitle: "Próximo conselho: data a definir", sticker: "🤝" }, ""]
    ]),
    T("festa-junina", "Evento: festa junina da escola", "Programação em cartões, horários e combinados.", "Eventos e datas", "festa", [
      ["cover", { title: "Arraiá da escola", subtitle: "Sábado, a partir das 14h", sticker: "🎉" }, ""],
      ["cards", { title: "O que vai ter", items: [{ t: "Quadrilha", d: "Apresentação das turmas", e: "💃" }, { t: "Barracas", d: "Milho, pamonha e canjica", e: "🌽" }, { t: "Brincadeiras", d: "Pescaria, argola e correio elegante", e: "🎯" }] }, ""],
      ["timeline", { title: "Programação", items: [{ t: "14h", d: "Abertura" }, { t: "15h", d: "Quadrilha" }, { t: "16h", d: "Brincadeiras" }, { t: "18h", d: "Encerramento" }] }, "Atualize os horários antes de divulgar."],
      ["list", { title: "Combinados", bullets: ["Crianças sempre com um adulto", "Lixo no lixo", "Fogueira só cenográfica"] }, ""],
      ["closing", { title: "Esperamos vocês!", subtitle: "Traga a família", sticker: "🎊" }, ""]
    ]),
    T("dia-livro-infantil", "Data: Dia Nacional do Livro Infantil", "18 de abril: Monteiro Lobato, atividades de leitura e frase para refletir.", "Eventos e datas", "kraft", [
      ["cover", { title: "Dia Nacional do Livro Infantil", subtitle: "18 de abril", sticker: "📚" }, ""],
      ["text", { title: "Por que 18 de abril?", text: "A data homenageia Monteiro Lobato, escritor nascido em 18 de abril de 1882, autor do Sítio do Picapau Amarelo.", sticker: "📖" }, ""],
      ["cards", { title: "Vamos comemorar lendo", items: [{ t: "Roda de leitura", d: "Cada um lê um trecho favorito", e: "🗣️" }, { t: "Troca de livros", d: "Traga um livro e leve outro", e: "🔄" }, { t: "Reconto", d: "Conte a história do seu jeito", e: "🎭" }] }, ""],
      ["quote", { quote: "Um país se faz com homens e livros.", author: "Monteiro Lobato" }, ""],
      ["closing", { title: "Boa leitura!", subtitle: "Qual livro você vai indicar?", sticker: "⭐" }, ""]
    ]),
    T("linha-comunicacao", "Linha do tempo: meios de comunicação", "Da prensa ao smartphone, em duas linhas do tempo.", "Linha do tempo", "retro", [
      ["cover", { title: "Os meios de comunicação", subtitle: "História e tecnologia · 6º ano", sticker: "📡" }, ""],
      ["timeline", { title: "Do papel ao fio", items: [{ t: "c. 1450", d: "Prensa de tipos móveis de Gutenberg" }, { t: "1844", d: "Primeira linha de telégrafo de Morse" }, { t: "1876", d: "Patente do telefone" }, { t: "1896", d: "Primeiros sistemas de rádio" }] }, ""],
      ["timeline", { title: "Das ondas à rede", items: [{ t: "1927", d: "Primeira imagem de TV eletrônica" }, { t: "1950", d: "TV chega ao Brasil (TV Tupi)" }, { t: "1969", d: "ARPANET, origem da internet" }, { t: "2007", d: "Smartphones se popularizam" }] }, ""],
      ["two", { title: "Para pensar", left: { title: "Antes", bullets: ["Cartas levavam semanas", "Notícias pelo jornal"] }, right: { title: "Hoje", bullets: ["Mensagens em segundos", "Cuidado com notícias falsas"] } }, ""],
      ["closing", { title: "Pesquise!", subtitle: "Pergunte a um adulto como ele se comunicava na infância", sticker: "☎️" }, ""]
    ]),
    T("quiz-tabuada", "Quiz da tabuada", "Perguntas de multiplicação com alternativas para jogar em equipes.", "Quiz e jogos", "giz", [
      ["cover", { title: "Quiz da tabuada", subtitle: "Valendo pontos!", sticker: "🧮" }, "Divida a turma em equipes."],
      ["quiz", { title: "Quanto é 7 × 8?", options: ["54", "56", "48", "63"], answer: 1 }, "Resposta: 56."],
      ["quiz", { title: "Quanto é 6 × 9?", options: ["56", "45", "54", "63"], answer: 2 }, "Resposta: 54."],
      ["quiz", { title: "Quanto é 9 × 9?", options: ["81", "72", "99", "89"], answer: 0 }, "Resposta: 81."],
      ["quiz", { title: "Quanto é 8 × 5?", options: ["35", "45", "40", "48"], answer: 2 }, "Resposta: 40."],
      ["closing", { title: "Fim do quiz!", subtitle: "Qual equipe venceu?", sticker: "🏆" }, ""]
    ]),
    T("revisao-verbos", "Revisão: verbos", "Conceito, tipos em cartões, tempos verbais e quiz.", "Revisão", "pastel", [
      ["cover", { title: "Revisão: verbos", subtitle: "Língua Portuguesa · 4º ano", sticker: "✏️" }, ""],
      ["text", { title: "O que é verbo?", text: "Palavra que indica ação, estado ou fenômeno da natureza. O verbo muda conforme o tempo, a pessoa e o número." }, ""],
      ["cards", { title: "O verbo pode indicar", items: [{ t: "Ação", d: "correr, estudar, pintar", e: "🏃" }, { t: "Estado", d: "ser, estar, parecer", e: "😊" }, { t: "Fenômeno", d: "chover, ventar, nevar", e: "🌧️" }] }, ""],
      ["timeline", { title: "Tempos verbais", items: [{ t: "Passado", d: "Ontem eu estudei" }, { t: "Presente", d: "Hoje eu estudo" }, { t: "Futuro", d: "Amanhã eu estudarei" }] }, ""],
      ["quiz", { title: "Qual palavra é um verbo?", options: ["Mesa", "Bonito", "Correr", "Depressa"], answer: 2 }, "Resposta: correr."],
      ["closing", { title: "Boa prova!", subtitle: "Escreva 3 frases com verbos no futuro", sticker: "🌟" }, ""]
    ]),
    T("aula-fotossintese", "Aula: fotossíntese", "O que é, ingredientes, onde acontece e o que entra e sai.", "Aulas", "floresta", [
      ["cover", { title: "Fotossíntese", subtitle: "Ciências · 6º ano", sticker: "🌿" }, ""],
      ["text", { title: "O que é fotossíntese?", text: "É o processo em que as plantas produzem o próprio alimento (glicose) usando luz, água e gás carbônico, e liberam oxigênio.", sticker: "☀️" }, ""],
      ["cards", { title: "Os ingredientes", items: [{ t: "Luz", d: "Energia do Sol", e: "☀️" }, { t: "Água", d: "Absorvida pelas raízes", e: "💧" }, { t: "Gás carbônico", d: "Entra pelas folhas", e: "🌬️" }, { t: "Clorofila", d: "Pigmento verde que capta a luz", e: "🍃" }] }, ""],
      ["image", { title: "Onde acontece", text: "Nos cloroplastos, estruturas das células das folhas que contêm clorofila.", sticker: "🔬" }, ""],
      ["compare", { title: "O que entra e o que sai", left: { title: "Entra", bullets: ["Água", "Gás carbônico", "Luz"] }, right: { title: "Sai", bullets: ["Glicose (alimento)", "Oxigênio"] } }, ""],
      ["closing", { title: "Plantas são fábricas de vida!", subtitle: "Experimento: planta no escuro × planta na luz", sticker: "🌱" }, ""]
    ]),
    T("projeto-leitura", "Projeto de leitura: leitores em ação", "Objetivos, etapas, metas em números e encerramento com sarau.", "Projetos", "girassol", [
      ["cover", { title: "Leitores em ação", subtitle: "Projeto de leitura · 3º ao 5º ano", sticker: "📖" }, ""],
      ["list", { title: "Objetivos", bullets: ["Criar o hábito de ler todos os dias", "Ampliar o repertório de histórias", "Desenvolver a leitura em voz alta"] }, ""],
      ["timeline", { title: "Etapas", items: [{ t: "Semana 1", d: "Escolha dos livros" }, { t: "Semanas 2–6", d: "Leitura e diário de leitura" }, { t: "Semana 7", d: "Rodas de conversa" }, { t: "Semana 8", d: "Sarau literário" }] }, ""],
      ["stats", { title: "Nossas metas", items: [{ t: "10", d: "livros lidos pela turma no bimestre" }, { t: "15 min", d: "de leitura por dia" }, { t: "1", d: "sarau para as famílias" }] }, ""],
      ["closing", { title: "Vamos ler juntos?", subtitle: "Obrigado!", sticker: "📚" }, ""]
    ])
  ];

  /* animações de exemplo em alguns modelos: [estilo do slide inteiro ("magica" = regras automáticas), transição] */
  const ANIMADOS = { "aula-ciclo-agua": ["elegante", "dissolve"], "quiz-sistema-solar": ["popcascata", "zoom"], "boas-vindas": ["divertido", "cover"], "rotina-turma": ["popcascata", "push"], "infografico-agua": ["elegante", "fade"], "mapa-seres-vivos": ["popcascata", "zoom"], "festa-junina": ["divertido", "cover"], "quiz-tabuada": ["popcascata", "push"], "capa-trabalho": ["suave", "fade"], "infografico-alimentacao": ["cascata", "slide"], "hora-historia": ["magica", "fade"], "feira-ciencias": ["dinamico", "slide"], "seminario-energia": ["cinema", "curtain"], "regras-convivencia": ["carimbo", "flip"] };
  TEMPLATES.forEach((t) => { const a = ANIMADOS[t.id]; if (a) { t.anim = a[0]; t.trans = a[1]; } });

  AV.SLIDE_DATA = { FIGURES, STICKERS, FONTS, FONT_PAIRS, BG_SOLIDS, BG_GRADS, PATTERNS, THEMES };
  AV.SLIDE_MODELOS = TEMPLATES;
})(globalThis.AV = globalThis.AV || {});
