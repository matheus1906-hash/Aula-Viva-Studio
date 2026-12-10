(function (AV) {
  "use strict";
  /**
   * Ditado por voz em todo o site: qualquer campo de texto (busca, temas, pedidos à IA, chat,
   * editor, slides...) ganha um botão de microfone. Fala vira texto no ponto do cursor.
   * - Reconhecimento: Web Speech API do navegador (Chrome, Edge, Safari) ou, dentro do claude.ai, o ditado do app.
   * - Pontuação falada ("vírgula", "ponto final", "nova linha"...) e comandos ("enviar", "apagar", "parar").
   * - Atalho: Alt+Shift+D. Pode ser desligado em Configurações.
   * AV.Voz.parse é função pura (testável fora da página).
   */
  const LOCALE = { pt: "pt-BR", en: "en-US", es: "es-ES" };

  /* pontuação falada, por idioma (a mais longa primeiro) */
  const PUNCT = {
    pt: [["novo parágrafo", "\n\n"], ["nova linha", "\n"], ["próxima linha", "\n"], ["pular linha", "\n"], ["ponto de interrogação", "?"], ["ponto de exclamação", "!"], ["ponto e vírgula", ";"], ["ponto final", "."], ["reticências", "..."], ["dois pontos", ":"], ["vírgula", ","], ["abre parênteses", "("], ["fecha parênteses", ")"], ["abre aspas", "“"], ["fecha aspas", "”"], ["travessão", " — "], ["hífen", "-"]],
    en: [["new paragraph", "\n\n"], ["new line", "\n"], ["next line", "\n"], ["question mark", "?"], ["exclamation mark", "!"], ["exclamation point", "!"], ["semicolon", ";"], ["full stop", "."], ["period", "."], ["ellipsis", "..."], ["colon", ":"], ["comma", ","], ["open parenthesis", "("], ["close parenthesis", ")"], ["open quote", "“"], ["close quote", "”"], ["dash", " — "], ["hyphen", "-"]],
    es: [["nuevo párrafo", "\n\n"], ["nueva línea", "\n"], ["siguiente línea", "\n"], ["signo de interrogación", "?"], ["signo de exclamación", "!"], ["punto y coma", ";"], ["punto final", "."], ["puntos suspensivos", "..."], ["dos puntos", ":"], ["coma", ","], ["abre paréntesis", "("], ["cierra paréntesis", ")"], ["abre comillas", "“"], ["cierra comillas", "”"], ["guion", "-"]]
  };
  /* comandos: só quando a frase inteira é o comando */
  const CMDS = {
    pt: { enviar: /^(?:enviar|envie|pesquisar|pesquise|buscar|busque|procurar|procure|criar|crie|gerar|gere|ok enviar)$/, apagar: /^(?:apagar|apague|desfazer|desfaça|apagar isso|apagar a última frase)$/, limpar: /^(?:apagar tudo|limpar tudo|limpar o campo)$/, parar: /^(?:parar|pare|parar ditado|encerrar ditado|fim do ditado)$/ },
    en: { enviar: /^(?:send|submit|search|create|generate)$/, apagar: /^(?:delete that|undo|scratch that)$/, limpar: /^(?:clear all|clear everything)$/, parar: /^(?:stop|stop dictation|stop listening)$/ },
    es: { enviar: /^(?:enviar|envía|buscar|busca|crear|crea|generar)$/, apagar: /^(?:borrar|borra|deshacer|borrar eso)$/, limpar: /^(?:borrar todo|limpiar todo)$/, parar: /^(?:parar|para|detener dictado|fin del dictado)$/ }
  };
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[.,!?;:]+$/g, "").replace(/\s+/g, " ").trim();
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  /** transforma uma fala reconhecida em { cmd } ou { text } com a pontuação aplicada */
  function parse(spoken, lang) {
    lang = PUNCT[lang] ? lang : "pt";
    const n = norm(spoken);
    if (!n) return { text: "" };
    for (const [cmd, re] of Object.entries(CMDS[lang])) if (re.test(n)) return { cmd };
    let t = " " + String(spoken).trim() + " ";
    for (const [word, mark] of PUNCT[lang]) {
      const w = word.normalize("NFD").replace(/[̀-ͯ]/g, "");
      /* aceita com ou sem acento, em qualquer caixa */
      const re = new RegExp("\\s+(?:" + esc(word) + "|" + esc(w) + ")(?=[\\s.,!?;:\\u0000]|$)", "gi");
      t = t.replace(re, "\u0000" + mark + "\u0000");
    }
    t = t.replace(/\u0000([.,!?;:)”…]|\.\.\.)\u0000/g, "$1 ").replace(/\u0000([(“])\u0000/g, " $1").replace(/\u0000/g, "");
    t = t.replace(/[ \t]+([.,!?;:)”])/g, "$1").replace(/([(“])[ \t]+/g, "$1").replace(/[ \t]*\n[ \t]*/g, "\n").replace(/[ \t]{2,}/g, " ");
    /* maiúscula depois de ponto e de quebra de linha */
    t = t.replace(/([.!?]\s+|\n)([a-zà-ú])/g, (m, a, b) => a + b.toUpperCase());
    return { text: t.replace(/^[ \t]+|[ \t]+$/g, "") };
  }

  /** junta o trecho ditado ao texto que já está antes do cursor (espaço e maiúscula no lugar certo) */
  function join(before, piece) {
    if (!piece) return "";
    const b = String(before || "");
    const startSentence = !b.trim() || /[.!?\n]\s*$/.test(b);
    let p = piece;
    if (startSentence) p = p.replace(/^([^\p{L}]*)(\p{L})/u, (m, a, c) => a + c.toUpperCase());
    const needsSpace = b && !/[\s(“\n]$/.test(b) && !/^[.,!?;:)”\n]/.test(p);
    return (needsSpace ? " " : "") + p;
  }

  AV.Voz = { parse, join, LOCALE };
  if (typeof document === "undefined") return;

  /* ---------------- página ---------------- */
  const SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  const TYPES = /^(?:text|search|)$/i;
  const editable = (el) => !!el && el.nodeType === 1 && !el.closest("[data-novoz]") && !el.disabled && !el.readOnly &&
    ((el.tagName === "TEXTAREA") || (el.tagName === "INPUT" && TYPES.test(el.getAttribute("type") || "")) || el.isContentEditable);
  const enabled = () => !AV.LS || AV.LS.get("voz", { on: true }).on !== false;

  let target = null, listening = false, rec = null, cap = null, capBound = false, history = [], hideTimer = 0, lastFinal = "";
  const h = AV.h;
  const bubble = h ? h("div", { class: "voz-bolha", "aria-live": "polite", hidden: true }) : null;
  const fab = h ? h("button", { class: "voz-fab", type: "button", hidden: true, "data-novoz": "", "aria-pressed": "false", "aria-label": AV.t("Ditar por voz (Alt+Shift+D)"), title: AV.t("Ditar por voz (Alt+Shift+D)"),
    onpointerdown: (e) => e.preventDefault(), /* não tira o foco do campo */
    onclick: () => (listening ? stop() : start()) }, AV.icon("mic"), h("span", { class: "voz-onda", "aria-hidden": "true" })) : null;

  async function engine() {
    if (SR) return "web";
    if (!cap && AV.cap && AV.cap.dictation) cap = await AV.cap.dictation;
    return cap ? "app" : null;
  }
  AV.Voz.available = async () => !!(await engine());

  function place() {
    if (!fab || !target || !target.isConnected) return;
    /* fica no canto do campo quando há espaço; senão, no canto da tela */
    const r = target.getBoundingClientRect(), small = innerWidth < 600;
    if (!small && r.width > 160 && r.height > 0 && r.bottom > 0 && r.top < innerHeight) {
      const big = target.tagName === "TEXTAREA" || target.isContentEditable;
      const top = big ? Math.min(r.bottom - 42, innerHeight - 50) : r.top + (r.height - 34) / 2;
      fab.style.cssText = "position:fixed;left:" + Math.round(r.right - 40) + "px;top:" + Math.round(Math.max(6, top)) + "px";
      fab.classList.add("in-field");
    } else { fab.style.cssText = ""; fab.classList.remove("in-field"); }
    if (bubble && !bubble.hidden) { const fr = fab.getBoundingClientRect(); bubble.style.cssText = "left:" + Math.max(8, Math.min(innerWidth - 328, fr.right - 320)) + "px;top:" + Math.max(8, fr.top - 56) + "px"; }
  }
  function show(el) {
    if (!fab || !enabled()) return;
    target = el; clearTimeout(hideTimer);
    if (!fab.isConnected) document.body.append(fab, bubble);
    engine().then((e) => { if (!e || target !== el) return; fab.hidden = false; place(); });
  }
  function hideSoon() { clearTimeout(hideTimer); hideTimer = setTimeout(() => { if (!listening && !editable(document.activeElement)) { fab.hidden = true; target = null; } }, 180); }

  function insert(text) {
    const el = target; if (!el || !el.isConnected || !text) return;
    if (document.activeElement !== el) el.focus({ preventScroll: true });
    let before = "";
    if (el.isContentEditable) {
      const s = getSelection(); before = s.rangeCount ? (s.getRangeAt(0).startContainer.textContent || "").slice(0, s.getRangeAt(0).startOffset) : el.textContent;
    } else before = el.value.slice(0, el.selectionStart == null ? el.value.length : el.selectionStart);
    let piece = join(before, text);
    if (el.tagName === "INPUT") piece = piece.replace(/\n+/g, " ");
    /* insertText mantém o desfazer (Ctrl+Z) do navegador e avisa os campos que observam a digitação */
    let ok = false;
    try { ok = document.execCommand("insertText", false, piece); } catch (e) { ok = false; }
    if (!ok && !el.isContentEditable) {
      const a = el.selectionStart == null ? el.value.length : el.selectionStart, b = el.selectionEnd == null ? a : el.selectionEnd;
      el.setRangeText(piece, a, b, "end"); el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: piece }));
    }
    history.push(piece);
  }
  function undo() {
    const el = target, last = history.pop(); if (!el || !last) return;
    if (el.isContentEditable) { try { document.execCommand("undo"); } catch (e) {} return; }
    const end = el.selectionStart == null ? el.value.length : el.selectionStart;
    if (el.value.slice(end - last.length, end) === last) { el.setSelectionRange(end - last.length, end); if (!document.execCommand("delete")) { el.setRangeText("", end - last.length, end, "end"); el.dispatchEvent(new Event("input", { bubbles: true })); } }
  }
  function clearField() {
    const el = target; if (!el) return;
    if (el.isContentEditable) { el.focus(); document.execCommand("selectAll"); document.execCommand("delete"); return; }
    el.select(); if (!document.execCommand("delete")) { el.value = ""; el.dispatchEvent(new Event("input", { bubbles: true })); }
    history = [];
  }
  function submit() {
    const el = target; if (!el) return;
    /* o campo decide o que é "enviar": Enter no campo, ou o botão principal do formulário/diálogo */
    const ev = new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true });
    const handled = !el.dispatchEvent(ev);
    if (handled || el.tagName === "INPUT") { if (!handled && el.form) el.form.requestSubmit ? el.form.requestSubmit() : el.form.submit(); return; }
    const scope = el.closest(".composer,.dialog,dialog,form,.card");
    const btn = scope && scope.querySelector("button.pri:not([disabled])");
    if (btn) btn.click();
  }
  function handle(spoken) {
    const r = parse(spoken, AV.lang());
    if (r.cmd === "parar") return stop();
    if (r.cmd === "apagar") return undo();
    if (r.cmd === "limpar") return clearField();
    if (r.cmd === "enviar") { stop(); return setTimeout(submit, 60); }
    insert(r.text);
  }
  function interim(t) {
    if (!bubble) return;
    bubble.textContent = t; bubble.hidden = !t; place();
  }
  function setOn(on) {
    listening = on;
    if (!fab) return;
    fab.classList.toggle("on", on); fab.setAttribute("aria-pressed", String(on));
    fab.setAttribute("aria-label", AV.t(on ? "Parar ditado" : "Ditar por voz (Alt+Shift+D)"));
    document.documentElement.classList.toggle("voz-ativa", on);
    document.dispatchEvent(new CustomEvent("av-voz", { detail: { on, target } }));
    if (!on) { interim(""); if (!editable(document.activeElement)) hideSoon(); }
  }
  function firstUse() {
    if (!AV.LS || AV.LS.get("vozAviso")) return;
    AV.LS.set("vozAviso", 1);
    AV.toast(AV.t("Fale normalmente. Diga “vírgula”, “ponto final” ou “nova linha” para pontuar, “apagar” para desfazer e “enviar” para concluir."), 9000);
  }

  async function start(el) {
    if (el) target = el;
    if (!target || !target.isConnected) { AV.toast(AV.t("Toque em um campo de texto e depois no microfone.")); return; }
    const kind = await engine();
    if (!kind) { AV.toast(AV.t("Este navegador não tem ditado por voz. Use o Chrome, o Edge ou o Safari, ou o microfone do teclado do celular.")); return; }
    history = []; lastFinal = "";
    if (kind === "app") {
      if (!capBound) { capBound = true; cap.onFinal(({ text }) => handle(text)); if (cap.onPartial) cap.onPartial(({ text }) => interim(text)); }
      setOn(true);
      cap.start().catch(() => setOn(false));
      firstUse(); return;
    }
    rec = new SR();
    rec.lang = LOCALE[AV.lang()] || "pt-BR";
    rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i], t = res[0].transcript;
        if (res.isFinal) { if (t.trim() && t !== lastFinal) { lastFinal = t; handle(t); } } else live += t;
      }
      interim(live.trim());
    };
    rec.onerror = (e) => {
      const msg = { "not-allowed": "Permita o uso do microfone para ditar (no cadeado ao lado do endereço do site).", "service-not-allowed": "Permita o uso do microfone para ditar (no cadeado ao lado do endereço do site).", "audio-capture": "Nenhum microfone encontrado neste aparelho.", network: "O ditado precisa de internet. Verifique a conexão." }[e.error];
      if (msg) AV.toast(AV.t(msg), 7000);
      if (e.error !== "no-speech" && e.error !== "aborted") setOn(false);
    };
    /* o navegador encerra sozinho depois de um silêncio: se o professor não pediu para parar, continua ouvindo */
    rec.onend = () => { if (listening && rec) { try { rec.start(); return; } catch (e) {} } setOn(false); };
    try { rec.start(); setOn(true); firstUse(); } catch (e) { setOn(false); }
  }
  function stop() {
    if (!listening) return;
    setOn(false);
    if (rec) { const r = rec; rec = null; try { r.stop(); } catch (e) {} }
    if (cap) cap.stop().catch(() => {});
  }
  AV.Voz.start = (el) => { if (el && editable(el)) show(el); return start(el); };
  AV.Voz.stop = stop;
  AV.Voz.toggle = (el) => (listening ? stop() : AV.Voz.start(el));
  AV.Voz.listening = () => listening;

  document.addEventListener("focusin", (e) => { if (editable(e.target)) { if (listening && target !== e.target) stop(); show(e.target); } else if (fab && !fab.contains(e.target) && !listening) { clearTimeout(hideTimer); fab.hidden = true; target = null; } });
  document.addEventListener("focusout", () => hideSoon());
  addEventListener("scroll", () => { if (fab && !fab.hidden) place(); }, { passive: true, capture: true });
  addEventListener("resize", () => { if (fab && !fab.hidden) place(); });
  addEventListener("hashchange", () => stop());
  document.addEventListener("keydown", (e) => {
    if (e.altKey && e.shiftKey && (e.key === "D" || e.key === "d" || e.code === "KeyD")) {
      if (!enabled()) return;
      e.preventDefault();
      if (listening) stop(); else { const el = editable(document.activeElement) ? document.activeElement : target; if (el) AV.Voz.start(el); else AV.toast(AV.t("Toque em um campo de texto e depois no microfone.")); }
    } else if (e.key === "Escape" && listening) { e.stopImmediatePropagation(); stop(); }
  });

  /** opção em Configurações */
  AV.vozSettingsEl = function () {
    const box = h("label", { class: "check" }, h("input", { type: "checkbox", id: "cfg-voz", checked: enabled(), onchange: (e) => { AV.LS.set("voz", { on: e.target.checked }); if (!e.target.checked) { stop(); if (fab) fab.hidden = true; } AV.toast(AV.t("Salvo.")); } }), AV.t("Mostrar o microfone para ditar em todos os campos de texto"));
    const note = h("p", { class: "muted small" }, AV.t("Toque em qualquer campo e no microfone (ou Alt+Shift+D). Pontue falando: “vírgula”, “ponto final”, “nova linha”, “novo parágrafo”. Comandos: “apagar” desfaz o último trecho, “apagar tudo” limpa o campo, “enviar” conclui e “parar” encerra. No Chrome e no Edge a fala é convertida em texto pelo serviço de voz do navegador."));
    const status = h("p", { class: "small" });
    engine().then((k) => { status.textContent = k ? "✓ " + AV.t("Ditado disponível neste navegador.") : AV.t("Este navegador não tem ditado por voz. Use o Chrome, o Edge ou o Safari, ou o microfone do teclado do celular."); });
    return h("div", { style: { display: "grid", gap: "8px" } }, box, note, status);
  };
})(globalThis.AV = globalThis.AV || {});
