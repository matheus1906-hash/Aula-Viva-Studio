(function (AV) {
  "use strict";
  /**
   * Conteúdo do site editável pela administração (/admin): textos da tela de entrada, fotos da vitrine,
   * aviso no topo, "Quem somos", galeria de fotos, contato e o destaque da tela inicial.
   * Lido do Supabase (tabela pública site_conteudo) com a chave pública; guardado neste aparelho para abrir rápido
   * e sem internet. Sem conteúdo salvo, valem os textos padrão abaixo (e as traduções da interface).
   */
  const DEFAULTS = {
    aviso: { ativo: false, texto: "", link: "", cor: "verde" },
    vitrine: {
      titulo: "Bem-vindo(a) ao AulaViva Studio",
      texto: "A plataforma que prepara suas aulas com você: crie materiais completos com IA, transforme-os em PDF interativo, Word ou PowerPoint e leve para a sala em minutos.",
      destaques: ["Materiais alinhados à BNCC em português, inglês e espanhol", "Vídeos animados, atividades e 590 modelos prontos", "Biblioteca com livros reais em domínio público", "Provas e listas com gabarito e versão do aluno"],
      fotos: [
        { src: "padrao:0", titulo: "Crie com IA e acompanhe ao vivo", texto: "A IA escreve apostilas, provas e planos alinhados à BNCC, bloco a bloco, enquanto você assiste." },
        { src: "padrao:1", titulo: "Vídeos animados para crianças", texto: "Personagens, cenários, falas, legendas e narração, prontos em minutos." },
        { src: "padrao:2", titulo: "Livros reais, grátis, com capa", texto: "Clássicos em domínio público para ler online, com referência ABNT." },
        { src: "padrao:3", titulo: "Editor com prévia do aluno e do professor", texto: "PDF interativo, Word e PowerPoint, com gabarito automático." },
        { src: "padrao:4", titulo: "Atividades prontas para imprimir", texto: "Caça-palavras, cruzadinha, contas, sílabas e mais 9 tipos." },
        { src: "padrao:5", titulo: "Estúdio de fontes", texto: "Resumos, quizzes, mapas mentais e áudio a partir dos seus textos." }
      ]
    },
    inicio: { selo: "14 dias gratuitos · Planos mensal e anual", texto: "Crie aulas, atividades, provas, projetos e vídeos animados em minutos, com IA, e exporte para PDF interativo, Word e PowerPoint." },
    sobre: { ativo: false, titulo: "Quem somos", texto: "", foto: "" },
    galeria: { ativo: false, titulo: "Galeria", fotos: [] },
    contato: { whatsapp: "", email: "", instagram: "", site: "" }
  };
  const KEYS = Object.keys(DEFAULTS);
  const CACHE = "av-site-conteudo";
  let data = {};
  try { data = JSON.parse(localStorage.getItem(CACHE) || "{}") || {}; } catch (e) { data = {}; }

  const merge = (def, val) => {
    if (!val || typeof val !== "object" || Array.isArray(val)) return JSON.parse(JSON.stringify(def));
    const o = JSON.parse(JSON.stringify(def));
    for (const k of Object.keys(def)) if (val[k] !== undefined && typeof val[k] === typeof def[k] && Array.isArray(val[k]) === Array.isArray(def[k])) o[k] = val[k];
    return o;
  };
  /** só endereços seguros: https, e-mail; nada de javascript: */
  const safeUrl = (u) => { const s = String(u || "").trim(); return /^https:\/\/[^\s<>"']+$/i.test(s) ? s : ""; };
  /** foto: padrão do site, ou https (Storage do Supabase ou outro endereço seguro) */
  const photo = (src) => { const m = /^padrao:(\d)$/.exec(String(src || "")); if (m) return (AV.LOGIN_SHOTS || [])[+m[1]] || ""; return safeUrl(src); };

  AV.Site = {
    DEFAULTS, KEYS, safeUrl, photo, merge,
    get: (k) => merge(DEFAULTS[k], data[k]),
    /** a administração mudou esta parte? (senão os textos padrão seguem traduzidos no idioma da pessoa) */
    custom: (k) => !!data[k],
    /** texto: o da administração, ou o padrão traduzido */
    txt(k, field, i) {
      const v = AV.Site.get(k)[field]; const t = i == null ? v : (v || [])[i];
      if (AV.Site.custom(k)) return t;
      const tr = (x) => (typeof x === "string" ? AV.t(x) : Array.isArray(x) ? x.map(tr) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([a, b]) => [a, tr(b)])) : x);
      return tr(t);
    },
    /** busca o conteúdo atual no servidor (no máximo 4 s; se falhar, fica o que já estava guardado) */
    async load() {
      try {
        const cfg = AV.Conta ? await AV.Conta.loadConfig() : false;
        if (!cfg) return data;
        const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 4000);
        const hd = { apikey: cfg.anon }; if (!/^sb_/.test(cfg.anon)) hd.authorization = "Bearer " + cfg.anon;
        const r = await fetch(cfg.url + "/rest/v1/site_conteudo?select=chave,valor", { headers: hd, credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: ctrl.signal });
        clearTimeout(t);
        if (!r.ok) return data;
        const rows = await r.json();
        const next = {};
        (Array.isArray(rows) ? rows : []).forEach((row) => { if (row && KEYS.includes(row.chave) && row.valor && typeof row.valor === "object") next[row.chave] = row.valor; });
        data = next;
        try { localStorage.setItem(CACHE, JSON.stringify(data)); } catch (e) {}
      } catch (e) {}
      return data;
    },
    /** aviso no topo do app e da tela de entrada */
    banner() {
      const a = AV.Site.get("aviso");
      if (!a.ativo || !String(a.texto).trim()) return null;
      const h = AV.h, url = safeUrl(a.link);
      const cor = ["verde", "azul", "laranja", "vermelho", "roxo"].includes(a.cor) ? a.cor : "verde";
      const el = h("div", { class: "site-aviso cor-" + cor, role: "status" }, h("span", null, String(a.texto).slice(0, 300)),
        url ? h("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, AV.t("Saiba mais")) : null,
        h("button", { type: "button", class: "site-aviso-x", "aria-label": AV.t("Fechar aviso"), onclick: () => { el.remove(); try { sessionStorage.setItem("av-aviso-fechado", String(a.texto)); } catch (e) {} } }, "×"));
      try { if (sessionStorage.getItem("av-aviso-fechado") === String(a.texto)) return null; } catch (e) {}
      return el;
    },
    /** blocos extras da tela de entrada: Quem somos, Galeria e Contato */
    extras() {
      const h = AV.h, out = [];
      const s = AV.Site.get("sobre");
      if (s.ativo && (String(s.texto).trim() || photo(s.foto))) {
        out.push(h("section", { class: "site-sobre" }, photo(s.foto) ? h("img", { src: photo(s.foto), alt: s.titulo || "", loading: "lazy", decoding: "async" }) : null,
          h("div", null, h("h2", null, s.titulo || AV.t("Quem somos")), ...String(s.texto).split(/\n{2,}/).filter((p) => p.trim()).slice(0, 8).map((p) => h("p", null, p.trim())))));
      }
      const g = AV.Site.get("galeria"), fotos = (g.fotos || []).filter((f) => f && photo(f.src)).slice(0, 40);
      if (g.ativo && fotos.length) {
        out.push(h("section", { class: "site-galeria" }, h("h2", null, g.titulo || AV.t("Galeria")),
          h("div", { class: "site-galeria-grid" }, fotos.map((f) => h("figure", null, h("img", { src: photo(f.src), alt: f.legenda || "", loading: "lazy", decoding: "async" }), f.legenda ? h("figcaption", null, f.legenda) : null)))));
      }
      const c = AV.Site.get("contato"), links = [];
      const wa = String(c.whatsapp || "").replace(/\D/g, "");
      if (wa.length >= 10) links.push(h("a", { href: "https://wa.me/" + (wa.length <= 11 ? "55" + wa : wa), target: "_blank", rel: "noopener noreferrer" }, AV.icon("wa"), "WhatsApp"));
      if (/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(String(c.email || "").trim())) links.push(h("a", { href: "mailto:" + String(c.email).trim() }, AV.icon("send"), String(c.email).trim()));
      const ig = String(c.instagram || "").trim().replace(/^@/, "").replace(/^https:\/\/(www\.)?instagram\.com\//i, "").replace(/\/.*$/, "");
      if (/^[A-Za-z0-9._]{1,30}$/.test(ig)) links.push(h("a", { href: "https://instagram.com/" + ig, target: "_blank", rel: "noopener noreferrer" }, AV.icon("image"), "@" + ig));
      if (safeUrl(c.site)) links.push(h("a", { href: safeUrl(c.site), target: "_blank", rel: "noopener noreferrer" }, AV.icon("link"), safeUrl(c.site).replace(/^https:\/\//, "").replace(/\/$/, "")));
      if (links.length) out.push(h("nav", { class: "site-contato", "aria-label": AV.t("Fale conosco") }, h("b", null, AV.t("Fale conosco:")), links));
      return out;
    }
  };
})(globalThis.AV = globalThis.AV || {});
