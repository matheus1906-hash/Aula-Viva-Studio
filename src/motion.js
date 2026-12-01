(function (AV) {
  "use strict";
  /* Movimento e micro-interações.
     Tudo aqui é decoração: o conteúdo já nasce visível e só fica invisível (para entrar com animação)
     depois que este script marca o elemento. Sem IntersectionObserver, sem Web Animations, com
     "reduzir movimento" ou com as animações desligadas nos Ajustes, nada é escondido.
     Animamos só opacity, transform, translate e scale. */
  if (typeof document === "undefined" || typeof window === "undefined") return;
  const rm = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  const reduced = () => !!rm.matches;
  const canAnimate = typeof Element !== "undefined" && typeof Element.prototype.animate === "function";
  const hasIO = typeof IntersectionObserver === "function";
  const EASE = "cubic-bezier(.2,.7,.2,1)";
  const html = document.documentElement;
  html.classList.add("mo-js");

  /* ---------- preferências (AV.LS: "motionOff" e "scrollSpeed") ---------- */
  const SPEEDS = { normal: "Normal", suave: "Suave", lenta: "Lenta" };
  const lsGet = (k, d) => { try { return AV.LS ? AV.LS.get(k, d) : d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { if (AV.LS) AV.LS.set(k, v); } catch (e) { /* sem armazenamento */ } };
  const prefs = { off: false, speed: "suave" };
  function syncPrefs() {
    prefs.off = lsGet("motionOff", false) === true;
    const s = lsGet("scrollSpeed", "suave");
    prefs.speed = SPEEDS[s] ? s : "suave";
    html.classList.toggle("mo-off", prefs.off);
  }
  syncPrefs();
  /* sem animação: preferência do sistema ou desligada pelo professor */
  const still = () => reduced() || prefs.off;

  /* áreas com animação própria ou controladas por outros módulos: não mexemos dentro delas */
  const EXCL = ".ed,.sl-gal,.sl-ed,.anim-studio,.live,.rd,.paper,.mthumb,.dlg,.ovl,.hero,[data-noreveal]";
  /* o que entra em cascata ao aparecer na tela, com a variação de cada tipo */
  const SEL = ".pagehead,.sec-t,.head,.stat,.tile,.card,.item,.bk,.book,.promo,.planner-card,.note,.news>a,.news>button,.wrap>h2,.wrap>img";
  const variant = (el) => el.matches(".pagehead,.sec-t,.head,.wrap>h2") ? "title"
    : el.matches(".bk,.book,.stat,.wrap>img") ? "zoom"
    : el.matches(".planner-card,.promo,.note") ? "fade" : "up";
  /* telas-estúdio: entrada só com fade, sem deslocar (arrastes e medições acontecem logo ao abrir) */
  const FADE_ONLY = { editor: 1, slides: 1, animacao: 1 };
  const viewName = () => (location.hash || "#inicio").slice(1).split("?")[0] || "inicio";

  /* ---------- revelar ao rolar ---------- */
  const seen = new WeakSet();
  let io = null;
  const finish = (el) => { el.removeAttribute("data-reveal"); el.classList.remove("mo-in"); el.style.removeProperty("--mo-d"); };
  if (hasIO && canAnimate) {
    io = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting);
      if (!vis.length) return;
      /* ordem de leitura: de cima para baixo, da esquerda para a direita (retângulos já vêm na entrada) */
      vis.sort((a, b) => (a.boundingClientRect.top - b.boundingClientRect.top) || (a.boundingClientRect.left - b.boundingClientRect.left));
      vis.forEach((e, i) => {
        const el = e.target;
        io.unobserve(el);
        if (still()) { finish(el); return; }
        el.style.setProperty("--mo-d", Math.min(i * 30, 150) + "ms");
        el.addEventListener("animationend", function done(ev) { if (ev.target !== el) return; el.removeEventListener("animationend", done); finish(el); });
        el.classList.add("mo-in");
        /* rede de segurança: se a animação não rodar (aba em segundo plano, CSS ausente), mostra mesmo assim */
        setTimeout(() => { if (el.hasAttribute("data-reveal")) finish(el); }, 1200);
      });
    }, { rootMargin: "0px 0px -4% 0px", threshold: 0.01 });
  }
  function mark(node) {
    if (!io || still() || !node || node.nodeType !== 1 || !node.isConnected) return;
    if (node.closest(EXCL)) return;
    const list = node.matches(SEL) ? [node] : [];
    node.querySelectorAll(SEL).forEach((c) => list.push(c));
    for (const el of list) {
      if (seen.has(el)) continue;
      seen.add(el);
      if (el.closest(EXCL)) continue;
      /* só o elemento de fora entra; um card dentro de outro acompanha o pai */
      if (el.parentElement && el.parentElement.closest("[data-reveal]")) continue;
      el.setAttribute("data-reveal", variant(el));
      io.observe(el);
    }
  }
  function revealAll() { document.querySelectorAll("[data-reveal]").forEach((el) => { if (io) io.unobserve(el); finish(el); }); }

  /* ---------- transição entre telas ---------- */
  function enterPage(main) {
    const v = viewName();
    main.setAttribute("data-mo-view", v);
    if (!canAnimate || prefs.off) return;
    const kids = [...main.children];
    if (!kids.length) return;
    /* com "reduzir movimento": só um fade curto */
    const frames = reduced() || FADE_ONLY[v]
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }];
    const duration = reduced() ? 120 : 240;
    kids.forEach((k) => { try { k.animate(frames, { duration, easing: EASE }); } catch (e) { /* sem animação */ } });
  }

  /* ---------- início: hero ---------- */
  const EXAMPLES = {
    pt: ["apostila sobre frações para o 5º ano…", "slides sobre o sistema solar…", "prova de ciências do 7º ano…", "plano de aula sobre o ciclo da água…", "lista de exercícios de porcentagem…", "vídeo animado sobre os dinossauros…"],
    en: ["a handout on fractions for 5th grade…", "slides about the solar system…", "a science test for 7th grade…", "a lesson plan on the water cycle…", "a worksheet on percentages…"],
    es: ["una guía sobre fracciones para 5º grado…", "diapositivas sobre el sistema solar…", "un examen de ciencias de 7º grado…", "un plan de clase sobre el ciclo del agua…", "una lista de ejercicios de porcentajes…"]
  };
  function typePlaceholder(q) {
    if (!q || q.__moTyping || still()) return;
    q.__moTyping = true;
    const list = EXAMPLES[AV.lang ? AV.lang() : "pt"] || EXAMPLES.pt;
    let orig = null, i = 0, pos = 0, phase = "type", timer = null, running = false;
    const restore = () => { if (orig != null && q.getAttribute("placeholder") !== orig) q.setAttribute("placeholder", orig); };
    const stop = () => { running = false; clearTimeout(timer); q.removeAttribute("data-mo-typing"); restore(); };
    const step = () => {
      if (!running) return;
      if (!q.isConnected || still()) { stop(); return; }
      /* o valor é do professor: com texto digitado ou campo em foco, o rodízio para */
      if (q.value || document.activeElement === q) { stop(); return; }
      if (document.hidden) { timer = setTimeout(step, 600); return; }
      const word = list[i % list.length];
      let wait = 42;
      if (phase === "type") { pos++; if (pos >= word.length) { phase = "hold"; wait = 1700; } }
      else if (phase === "hold") { phase = "erase"; wait = 30; }
      else { pos -= 2; wait = 18; if (pos <= 0) { pos = 0; phase = "type"; i++; wait = 320; } }
      q.setAttribute("placeholder", word.slice(0, pos) || "​");
      timer = setTimeout(step, wait);
    };
    const start = () => {
      if (running || still() || !q.isConnected || q.value || document.activeElement === q) return;
      if (orig == null) orig = q.getAttribute("placeholder") || "";
      running = true; phase = "type"; pos = 0;
      q.setAttribute("data-mo-typing", "on");
      timer = setTimeout(step, 60);
    };
    q.addEventListener("focus", stop);
    q.addEventListener("input", stop);
    q.addEventListener("blur", () => { clearTimeout(timer); if (!running) timer = setTimeout(start, 1500); });
    /* espera a tradução da tela terminar antes de guardar o placeholder original */
    timer = setTimeout(start, 900);
  }
  function countUp(b) {
    if (!b || b.__moCount) return;
    b.__moCount = true;
    const target = parseInt(b.textContent, 10);
    if (!(target > 1) || still()) return;
    const dur = Math.min(1100, 500 + target * 2), t0 = performance.now();
    let last = "0";
    b.style.minWidth = String(target).length + "ch"; /* reserva a largura: sem deslocar o layout */
    b.textContent = last;
    const tick = (now) => {
      /* se o app trocar o número no meio da contagem, o valor dele vale */
      if (b.textContent !== last || !b.isConnected) { b.style.minWidth = ""; return; }
      const k = still() ? 1 : Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      last = String(Math.round(target * e));
      b.textContent = last;
      if (k < 1) requestAnimationFrame(tick); else b.style.minWidth = "";
    };
    requestAnimationFrame(tick);
  }
  function setupHome(main) {
    const hero = main.querySelector(".hero");
    if (!hero) return;
    if (!hero.querySelector(".mo-orbs")) hero.insertBefore(AV.h("div", { class: "mo-orbs", "aria-hidden": "true" }, AV.h("i"), AV.h("i"), AV.h("i")), hero.firstChild);
    if (!still()) hero.classList.add("mo-hero-enter");
    typePlaceholder(hero.querySelector("#hero-q"));
    const stats = [...main.querySelectorAll(".stats .stat b")];
    if (!stats.length || still()) return;
    if (!hasIO) { stats.forEach(countUp); return; }
    const sio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { sio.unobserve(e.target); countUp(e.target); } }), { threshold: 0.4 });
    stats.forEach((b) => sio.observe(b));
  }

  /* ---------- indicador deslizante do menu lateral ---------- */
  let ind = null, indReady = false;
  function placeIndicator() {
    const nav = document.querySelector(".rail-nav");
    if (!nav) return;
    if (!ind) {
      ind = AV.h("span", { class: "mo-rail-ind", "aria-hidden": "true" });
      nav.insertBefore(ind, nav.firstChild);
      nav.classList.add("mo-ind-on");
      if (typeof ResizeObserver === "function") new ResizeObserver(() => requestAnimationFrame(placeIndicator)).observe(nav);
    }
    const cur = nav.querySelector('a[aria-current="page"] svg');
    const nr = nav.getBoundingClientRect();
    if (!cur || !nr.width) { ind.style.opacity = "0"; return; }
    const r = cur.getBoundingClientRect();
    ind.style.width = r.width + "px"; ind.style.height = r.height + "px";
    ind.style.transform = "translate(" + (r.left - nr.left) + "px," + (r.top - nr.top) + "px)";
    ind.style.opacity = "1";
    if (!indReady) { indReady = true; requestAnimationFrame(() => requestAnimationFrame(() => ind.classList.add("mo-glide"))); }
  }

  /* ---------- toasts com saída suave ---------- */
  if (typeof AV.toast === "function" && !AV.toast.__mo) {
    const baseToast = AV.toast;
    AV.toast = function (msg, ms) {
      const r = baseToast.apply(this, arguments);
      const box = document.querySelector(".toasts"), t = box && box.lastElementChild;
      if (t && !still()) setTimeout(() => t.classList.add("mo-out"), Math.max(0, (ms || 3200) - 240));
      return r;
    };
    AV.toast.__mo = true;
  }

  /* ---------- rolagem suave da roda do mouse ----------
     Só a roda clássica (passos de linha ou de 120): touchpad de precisão, toque, Ctrl+roda (zoom),
     Shift (horizontal), áreas roláveis internas, diálogos, editor e estúdio de slides ficam com o nativo. */
  const SCROLL = { suave: { dist: 0.85, ease: 0.12 }, lenta: { dist: 0.6, ease: 0.085 } };
  const NATIVE = "textarea,select,input,.dlg,.ovl,.reader-frame,.ed,.sl-gal,.sl-ed,.rd,.anim-studio,.live,.cmd-list,.msgs,[data-native-scroll]";
  const sc = { target: 0, cur: 0, raf: 0, last: -1 };
  const maxScroll = () => Math.max(0, (document.scrollingElement || html).scrollHeight - window.innerHeight);
  const stopScroll = () => { if (sc.raf) cancelAnimationFrame(sc.raf); sc.raf = 0; sc.last = -1; };
  function isClassicWheel(e) {
    if (e.deltaMode === 1 || e.deltaMode === 2) return true;          /* linhas ou páginas: roda clássica */
    if (e.deltaMode !== 0 || e.deltaX) return false;                   /* movimento lateral: touchpad */
    /* roda clássica: passos grandes (~100 px) e, quando o navegador informa, múltiplos de 120 */
    if (Math.abs(e.deltaY) < 50) return false;
    const legacy = e.wheelDeltaY;
    if (typeof legacy === "number" && legacy) return Math.abs(legacy) % 120 === 0;
    return true;
  }
  function innerScroller(t, dy) {
    for (let el = t; el && el !== document.body && el !== html; el = el.parentElement) {
      if (el.nodeType !== 1) continue;
      if (el.matches(NATIVE)) return true;
      if (el.scrollHeight > el.clientHeight + 1) {
        const oy = getComputedStyle(el).overflowY;
        if (oy === "auto" || oy === "scroll" || oy === "overlay") {
          /* área interna que ainda pode rolar nesse sentido: o navegador cuida dela */
          if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
        }
      }
    }
    return false;
  }
  function scrollFrame() {
    sc.raf = 0;
    const se = document.scrollingElement || html;
    /* se outra coisa rolou a página (barra, teclado, âncora), desiste e respeita */
    if (sc.last >= 0 && Math.abs(se.scrollTop - sc.last) > 3) { stopScroll(); return; }
    const cfg = SCROLL[prefs.speed];
    if (!cfg || still()) { stopScroll(); return; }
    const diff = sc.target - sc.cur;
    sc.cur = Math.abs(diff) < 0.6 ? sc.target : sc.cur + diff * cfg.ease;
    window.scrollTo({ top: sc.cur, behavior: "instant" });
    sc.last = se.scrollTop;
    if (sc.cur !== sc.target && Math.abs(sc.last - sc.cur) <= 3) sc.raf = requestAnimationFrame(scrollFrame);
    else sc.last = -1;
  }
  function onWheel(e) {
    try {
      const cfg = SCROLL[prefs.speed];
      if (!cfg || still() || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      if (!e.deltaY || !isClassicWheel(e)) return;
      if (document.querySelector(".ovl") || FADE_ONLY[viewName()] === 1 && viewName() !== "animacao") return;
      if (innerScroller(e.target, e.deltaY)) return;
      const max = maxScroll(); if (max <= 0) return;
      const se = document.scrollingElement || html;
      const px = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * window.innerHeight * 0.9 : e.deltaY;
      if (!sc.raf) { sc.cur = se.scrollTop; sc.target = sc.cur; }
      const next = Math.max(0, Math.min(max, sc.target + px * cfg.dist));
      if (next === sc.target && (next === 0 || next === max)) return;   /* já no fim: deixa o nativo (pull, etc.) */
      e.preventDefault();
      sc.target = next;
      if (!sc.raf) { sc.last = -1; sc.raf = requestAnimationFrame(scrollFrame); }
    } catch (err) { stopScroll(); /* qualquer erro: a rolagem nativa segue */ }
  }
  window.addEventListener("wheel", onWheel, { passive: false });
  ["keydown", "pointerdown", "touchstart"].forEach((t) => window.addEventListener(t, () => { if (sc.raf) stopScroll(); }, { passive: true, capture: true }));

  /* ---------- controle nos Ajustes ---------- */
  function applyPrefs() {
    syncPrefs();
    if (prefs.off || reduced()) { revealAll(); stopScroll(); document.querySelectorAll(".mo-hero-enter").forEach((x) => x.classList.remove("mo-hero-enter")); }
  }
  AV.motionPrefs = () => ({ off: prefs.off, speed: prefs.speed, reduced: reduced() });
  AV.setMotionPrefs = function (p) {
    if (p && "off" in p) lsSet("motionOff", !!p.off);
    if (p && p.speed && SPEEDS[p.speed]) lsSet("scrollSpeed", p.speed);
    applyPrefs();
  };
  AV.motionSettingsEl = function () {
    syncPrefs();
    const h = AV.h, uid = "mo" + Math.random().toString(36).slice(2, 7);
    const seg = h("div", { class: "seg mo-speed", role: "group", "aria-labelledby": uid + "-l" });
    const draw = () => seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.speed === prefs.speed ? "true" : "false"));
    Object.keys(SPEEDS).forEach((k) => seg.appendChild(h("button", { type: "button", "data-speed": k, onclick: () => { AV.setMotionPrefs({ speed: k }); draw(); } }, SPEEDS[k])));
    draw();
    const chk = h("input", { type: "checkbox", checked: !prefs.off, onchange: (e) => { AV.setMotionPrefs({ off: !e.target.checked }); } });
    const note = reduced() ? h("p", { class: "muted small" }, "Seu sistema pede menos movimento: as animações e a rolagem suave ficam desligadas.") : null;
    return h("div", { class: "mo-settings" },
      h("div", { class: "f" }, h("span", { id: uid + "-l" }, "Velocidade da rolagem"), seg,
        h("span", { class: "muted small" }, "Normal usa a rolagem do navegador. Suave e Lenta deixam a roda do mouse mais macia.")),
      h("label", { class: "check" }, chk, "Animações do site"),
      note);
  };

  /* ---------- ligação com o roteador (a navegação continua síncrona) ---------- */
  if (typeof AV.route === "function" && !AV.route.__mo) {
    const baseRoute = AV.route;
    AV.route = function () {
      stopScroll();
      const r = baseRoute.apply(this, arguments);
      try {
        syncPrefs();
        const main = document.getElementById("main");
        if (main) { enterPage(main); if (main.querySelector(".hero")) setupHome(main); }
        requestAnimationFrame(placeIndicator);
      } catch (e) { /* animação nunca pode quebrar a navegação */ }
      return r;
    };
    AV.route.__mo = true;
  }
  function watchMain() {
    const main = document.getElementById("main");
    if (!main || main.__moWatch || !io) return;
    main.__moWatch = true;
    new MutationObserver((muts) => {
      if (still()) return;
      for (const m of muts) {
        if (!m.addedNodes.length) continue;
        if (m.target !== main && m.target.nodeType === 1 && m.target.closest(EXCL)) continue;
        m.addedNodes.forEach(mark);
      }
    }).observe(main, { childList: true, subtree: true });
    mark(main);
  }
  if (rm.addEventListener) rm.addEventListener("change", applyPrefs);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchMain); else watchMain();
  AV.motion = { reduced, still, mark, placeIndicator, prefs: AV.motionPrefs };
})(globalThis.AV = globalThis.AV || {});
