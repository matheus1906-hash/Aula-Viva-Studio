/* Compartilhar por link: o professor publica uma cópia do material (documento ou slides) e manda só o link.
   Privado = só quem tem o link abre; Público = também aparece na galeria de projetos públicos.
   Banco: tabela public.compartilhamentos (RLS ligado e forçado) + funções ver_compartilhamento / projetos_publicos. */
(function (AV) {
  "use strict";
  const h = AV.h;
  const SITE = "https://aulavivastudio.vercel.app/";
  const base = () => (/^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) ? location.origin + location.pathname : SITE);
  const linkOf = (t) => base() + "#ver/" + t;
  const enc = encodeURIComponent;
  const COLS = "id,token,origem,tipo,titulo,visibilidade,permitir_copia,ativo,visualizacoes,atualizado_em";
  const S = AV.Share = {
    linkOf,
    available: () => !!(AV.Conta && AV.Conta.active && AV.Conta.active()),
    cloud: async () => !!(AV.Conta && (await AV.Conta.loadConfig())),
    async mine(origem) { const l = await AV.Conta.request("/rest/v1/compartilhamentos?select=" + COLS + "&origem=eq." + enc(origem)); return (l && l[0]) || null; },
    async list() { return (await AV.Conta.request("/rest/v1/compartilhamentos?select=" + COLS + "&order=atualizado_em.desc&limit=200")) || []; },
    async save(item, o) {
      const row = { origem: String(item.id).slice(0, 80), tipo: item.kind, titulo: String(item.title || "Sem título").slice(0, 200), autor: o.autor ? String(o.autor).slice(0, 120) : null,
        disciplina: item.subject ? String(item.subject).slice(0, 120) : null, visibilidade: o.publico ? "publico" : "link", permitir_copia: !!o.copia, ativo: true, conteudo: item.data };
      const size = new Blob([JSON.stringify(row.conteudo)]).size;
      if (size > 5800000) throw new Error("O material está grande demais para compartilhar (" + Math.round(size / 1e6) + " MB). Reduza ou remova algumas imagens.");
      const old = await S.mine(row.origem);
      const r = old ? await AV.Conta.request("/rest/v1/compartilhamentos?id=eq." + enc(old.id), { method: "PATCH", body: row, prefer: "return=representation" })
        : await AV.Conta.request("/rest/v1/compartilhamentos", { method: "POST", body: row, prefer: "return=representation" });
      return (Array.isArray(r) ? r[0] : r) || (await S.mine(row.origem));
    },
    async setActive(id, ativo) { await AV.Conta.request("/rest/v1/compartilhamentos?id=eq." + enc(id), { method: "PATCH", body: { ativo }, prefer: "return=minimal" }); },
    async remove(id) { await AV.Conta.request("/rest/v1/compartilhamentos?id=eq." + enc(id), { method: "DELETE", prefer: "return=minimal" }); },
    async open(token) {
      if (!(await S.cloud())) throw new Error("Os links de projetos funcionam no site oficial: " + SITE);
      const r = await AV.Conta.anon("/rest/v1/rpc/ver_compartilhamento", { method: "POST", body: { p_token: token } });
      return (Array.isArray(r) ? r[0] : r) || null;
    },
    async gallery(q) { if (!(await S.cloud())) return []; return (await AV.Conta.anon("/rest/v1/rpc/projetos_publicos", { method: "POST", body: { p_busca: q || "", p_limite: 60 } })) || []; }
  };

  /* ---------- janela "Compartilhar por link" ---------- */
  S.dialog = async function (item) {
    const box = h("div", { class: "share-dlg", style: { display: "grid", gap: "14px" } });
    const d = AV.dialog("Compartilhar por link", box);
    if (!S.available()) {
      const cloud = await S.cloud().catch(() => false);
      box.append(h("p", null, AV.t("Mande só o link do projeto, sem baixar arquivo nem enviar pelo WhatsApp. Quem recebe abre direto na plataforma, no celular ou no computador.")),
        h("p", { class: "note info" }, cloud ? AV.t("Para criar links, entre na sua conta AulaViva (o link fica guardado na sua conta).") : AV.t("Os links de projetos funcionam no site oficial, com a sua conta AulaViva: ") + SITE),
        cloud ? h("button", { class: "btn pri", onclick: () => { try { sessionStorage.setItem("av:share-after-login", JSON.stringify({ kind: item.kind, id: item.id })); } catch (e) {} AV.Vault && AV.Vault.lock ? AV.Vault.lock() : location.reload(); } }, AV.icon("key"), AV.t("Entrar na conta")) : null);
      return d;
    }
    box.append(h("div", { class: "empty" }, h("span", { class: "spin" }), " " + AV.t("Carregando...")));
    let cur = null; try { cur = await S.mine(String(item.id)); } catch (e) {}
    box.textContent = "";
    const opt = (v, title, desc, on) => h("label", { class: "share-opt" }, h("input", { type: "radio", name: "share-vis", value: v, checked: on }), h("span", null, h("b", null, AV.t(title)), h("small", null, AV.t(desc))));
    const priv = opt("link", "Privado: só quem tiver o link", "Você escolhe para quem mandar. Ninguém encontra o projeto sem o link.", !cur || cur.visibilidade !== "publico");
    const pub = opt("publico", "Público", "Qualquer pessoa com o link e também na galeria de Projetos públicos da plataforma.", !!cur && cur.visibilidade === "publico");
    const copia = h("input", { type: "checkbox", checked: cur ? cur.permitir_copia : true });
    const autor = h("input", { type: "checkbox", checked: true });
    const out = h("div", { style: { display: "grid", gap: "10px" } });
    const go = h("button", { class: "btn pri", onclick: async () => {
      AV.busy(go, true, AV.t("Gerando o link..."));
      try {
        cur = await S.save(item, { publico: box.querySelector("input[name=share-vis]:checked").value === "publico", copia: copia.checked, autor: autor.checked ? (AV.Conta.userName() || (AV.profile && AV.profile().name) || "") : "" });
        AV.toast(AV.t("Link pronto. Copie e mande para quem quiser."));
        draw();
      } catch (e) { AV.toast(e.message || AV.t("Não foi possível criar o link.")); }
      AV.busy(go, false); go.textContent = AV.t(cur ? "Atualizar o link com a versão atual" : "Criar link");
    } }, AV.icon("link"), AV.t(cur ? "Atualizar o link com a versão atual" : "Criar link"));
    box.append(h("p", { class: "muted small" }, AV.t("Mande o link em vez do arquivo: quem recebe abre o projeto na plataforma, sem baixar nada.")),
      h("div", { class: "share-opts", role: "radiogroup", "aria-label": AV.t("Quem pode ver") }, priv, pub),
      h("label", { class: "check" }, copia, AV.t("Permitir que façam uma cópia para editar na conta deles")),
      h("label", { class: "check" }, autor, AV.t("Mostrar meu nome como autor(a)")),
      go, out);
    function draw() {
      out.textContent = "";
      if (!cur) return;
      const url = linkOf(cur.token);
      const inp = h("input", { class: "in", readonly: true, value: url, "aria-label": AV.t("Link do projeto"), onfocus: (e) => e.target.select() });
      const msg = AV.t("Veja o projeto") + " “" + item.title + "” " + AV.t("no AulaViva Studio:") + " " + url;
      const qr = AV.qr && AV.qr.dataUrl ? AV.qr.dataUrl(url, 5) : "";
      out.append(
        h("div", { class: "row", style: { flexWrap: "nowrap" } }, inp, h("button", { class: "btn pri", onclick: () => AV.copy(url) }, AV.icon("copy"), AV.t("Copiar"))),
        h("div", { class: "row share-to" },
          h("a", { class: "btn sm", href: "https://wa.me/?text=" + enc(msg), target: "_blank", rel: "noopener noreferrer" }, "WhatsApp"),
          h("a", { class: "btn sm", href: "https://t.me/share/url?url=" + enc(url) + "&text=" + enc(item.title), target: "_blank", rel: "noopener noreferrer" }, "Telegram"),
          h("a", { class: "btn sm", href: "mailto:?subject=" + enc(item.title) + "&body=" + enc(msg) }, AV.t("E-mail")),
          h("a", { class: "btn sm", href: "https://classroom.google.com/share?url=" + enc(url), target: "_blank", rel: "noopener noreferrer" }, "Google Classroom"),
          navigator.share ? h("button", { class: "btn sm", onclick: () => navigator.share({ title: item.title, text: AV.t("Veja o projeto no AulaViva Studio"), url }).catch(() => {}) }, AV.icon("share"), AV.t("Mais opções")) : null),
        qr ? h("div", { class: "row" }, h("img", { src: qr, alt: AV.t("QR code do link"), width: 112, height: 112, style: { borderRadius: "8px", background: "#fff" } }),
          h("div", { class: "small muted", style: { flex: 1, minWidth: "160px" } }, AV.t("Projete ou imprima o QR code: os alunos abrem o projeto apontando a câmera do celular."), h("br"),
            h("b", null, (cur.visualizacoes || 0) + " " + AV.t("visualizações")), " · ", AV.t(cur.visibilidade === "publico" ? "Público" : "Privado (só com o link)"), cur.ativo ? "" : " · " + AV.t("desativado"))) : null,
        h("div", { class: "row" },
          h("button", { class: "btn sm ghost", onclick: async () => { await S.setActive(cur.id, !cur.ativo); cur.ativo = !cur.ativo; AV.toast(AV.t(cur.ativo ? "Link reativado." : "Link desativado: ninguém mais abre por ele.")); draw(); } }, AV.t(cur.ativo ? "Desativar o link" : "Reativar o link")),
          h("button", { class: "btn sm ghost danger", onclick: async () => { if (!(await AV.confirm(AV.t("Excluir o link?"), AV.t("Quem tiver o link não vai mais conseguir abrir o projeto. O seu material continua salvo.")))) return; await S.remove(cur.id); cur = null; go.textContent = AV.t("Criar link"); draw(); AV.toast(AV.t("Link excluído.")); } }, AV.icon("trash"), AV.t("Excluir o link"))));
    }
    draw();
    return d;
  };

  /* atalhos para o editor de documentos e a lista de materiais */
  S.shareDoc = function (doc) { return S.dialog({ kind: "doc", id: doc.id, title: (doc.meta && doc.meta.title) || "Sem título", subject: doc.meta && doc.meta.subject, data: doc }); };

  /* ---------- página que abre o projeto pelo link: #ver/<token> ---------- */
  AV.views.ver = {
    title: "Projeto compartilhado",
    render(main, arg) {
      const token = String(arg || "").toLowerCase();
      const wrap = h("div", { class: "wrap share-view" }); main.appendChild(wrap);
      wrap.append(h("div", { class: "empty" }, h("span", { class: "spin" }), " " + AV.t("Abrindo o projeto...")));
      if (!/^[0-9a-f]{64}$/.test(token)) { fail(AV.t("Este link não é válido. Confira se ele foi copiado inteiro.")); return; }
      let stop = false;
      S.open(token).then((p) => { if (stop) return; if (!p) return fail(AV.t("Este projeto não está mais disponível. O link pode ter sido desativado pelo autor.")); show(p); })
        .catch((e) => fail(e.message || AV.t("Não foi possível abrir o projeto.")));
      return () => { stop = true; };
      function fail(m) { wrap.textContent = ""; wrap.append(h("div", { class: "empty" }, h("p", null, m), h("a", { class: "btn pri", href: "#inicio" }, AV.t("Ir para o início")))); }
      function show(p) {
        wrap.textContent = "";
        const guest = !!(AV.Vault && AV.Vault.guest);
        const meta = [p.tipo === "deck" ? AV.t("Apresentação") : AV.t("Material"), p.disciplina, p.autor ? AV.t("por") + " " + p.autor : null, (p.visualizacoes || 0) + " " + AV.t("visualizações")].filter(Boolean).join(" · ");
        const copy = async () => {
          if (guest) { try { sessionStorage.setItem("av:pending-share", token); } catch (e) {} AV.toast(AV.t("Entre ou crie sua conta grátis: a cópia aparece nos seus materiais.")); setTimeout(() => { history.replaceState(null, "", "#inicio"); location.reload(); }, 900); return; }
          S.importInto(p);
        };
        const view = h("div", { class: "share-body" });
        wrap.append(h("div", { class: "share-head" },
          h("div", { style: { minWidth: 0 } }, h("p", { class: "kicker" }, AV.t("Projeto compartilhado no AulaViva Studio")), h("h1", { "data-notr": "" }, p.titulo), h("p", { class: "muted" }, meta)),
          h("div", { class: "row" },
            p.tipo === "deck" ? h("button", { class: "btn pri", onclick: () => AV.slides.present(p.conteudo, 0) }, AV.icon("play"), AV.t("Apresentar")) : h("button", { class: "btn", onclick: () => window.print() }, AV.icon("doc"), AV.t("Imprimir")),
            p.permitir_copia ? h("button", { class: "btn" + (p.tipo === "deck" ? "" : " pri"), onclick: copy }, AV.icon("copy"), AV.t(guest ? "Criar conta e fazer uma cópia" : "Fazer uma cópia para editar")) : null,
            h("button", { class: "btn ghost", onclick: () => AV.copy(linkOf(token)) }, AV.icon("link"), AV.t("Copiar link")))),
          view,
          guest ? h("section", { class: "card share-cta" }, h("h2", null, AV.t("Crie materiais como este em minutos")),
            h("p", null, AV.t("Apostilas, provas, planos de aula e slides com IA, alinhados à BNCC, e compartilhe tudo por link.")),
            h("button", { class: "btn pri", onclick: () => { try { sessionStorage.setItem("av:back-to-share", token); } catch (e) {} history.replaceState(null, "", "#inicio"); location.reload(); } }, AV.t("Criar conta grátis"))) : null);
        if (p.tipo === "deck") {
          const deck = AV.slides.cleanDeck(p.conteudo);
          const grid = h("div", { class: "share-slides" });
          deck.slides.forEach((s, i) => grid.appendChild(h("button", { class: "share-slide", "aria-label": AV.t("Apresentar a partir do slide") + " " + (i + 1), onclick: () => AV.slides.present(deck, i) }, AV.slides.mini(s), h("span", null, String(i + 1)))));
          view.append(grid);
        } else {
          try { view.append(AV.renderPaper(p.conteudo, "aluno")); } catch (e) { view.append(h("div", { class: "empty" }, AV.t("Não foi possível mostrar este material."))); }
        }
      }
    }
  };

  /* cópia para a conta de quem recebeu */
  S.importInto = function (p) {
    const c = AV.clone(p.conteudo);
    if (p.tipo === "deck") { const d = AV.slides.cleanDeck(c); d.id = AV.uid(); d.title = p.titulo + " (cópia)"; d.created = Date.now(); AV.slides.store.save(d); AV.toast(AV.t("Cópia salva nos seus slides.")); AV.LS.set("deckOpen", d.id); AV.go("slides"); }
    else { c.id = AV.uid(); if (c.meta) c.meta.title = (c.meta.title || p.titulo) + " (cópia)"; AV.Store.put(c); AV.LS.set("lastDoc", c.id); AV.toast(AV.t("Cópia salva nos seus materiais.")); AV.go("editor"); }
  };
  /* depois de entrar: termina a cópia ou o compartilhamento pedido antes do login */
  S.resume = function () {
    let t = null, sh = null; try { t = sessionStorage.getItem("av:pending-share"); sh = JSON.parse(sessionStorage.getItem("av:share-after-login") || "null"); sessionStorage.removeItem("av:pending-share"); sessionStorage.removeItem("av:share-after-login"); } catch (e) {}
    let back = null; try { back = sessionStorage.getItem("av:back-to-share"); sessionStorage.removeItem("av:back-to-share"); } catch (e) {}
    if (back && !(AV.Vault && AV.Vault.guest) && /^[0-9a-f]{64}$/.test(back)) location.hash = "ver/" + back;
    if (t && !(AV.Vault && AV.Vault.guest)) S.open(t).then((p) => p && p.permitir_copia && S.importInto(p)).catch(() => {});
    if (sh && sh.kind === "doc" && S.available()) { const doc = AV.Store.get(sh.id); if (doc) setTimeout(() => S.shareDoc(doc), 800); }
  };

  /* ---------- galeria de projetos públicos ---------- */
  AV.views.comunidade = {
    title: "Projetos públicos",
    render(main) {
      const list = h("div", { class: "grid share-gal" });
      const q = h("input", { class: "in search-xl", type: "search", placeholder: AV.t("Busque por tema, disciplina ou autor"), oninput: AV.debounce(() => load(), 300) });
      main.appendChild(h("div", { class: "wrap" }, AV.pageHead("Projetos públicos", "Materiais e apresentações que professores compartilharam com todos. Abra, apresente ou faça uma cópia para adaptar."),
        h("div", { class: "search-row" }, q), list,
        S.available() ? h("p", { class: "muted small" }, AV.t("Para compartilhar o seu: abra o material ou a apresentação e toque em Compartilhar.")) : null));
      load();
      async function load() {
        list.textContent = ""; list.appendChild(h("div", { class: "empty" }, h("span", { class: "spin" }), " " + AV.t("Carregando...")));
        let l = []; try { l = await S.gallery(q.value.trim()); } catch (e) {}
        list.textContent = "";
        if (!l.length) { list.appendChild(h("div", { class: "empty" }, AV.t(q.value.trim() ? "Nenhum projeto encontrado." : "Ainda não há projetos públicos. Compartilhe o primeiro!"))); return; }
        l.forEach((p) => list.appendChild(h("a", { class: "tile", href: "#ver/" + p.token },
          AV.appIcon(p.tipo === "deck" ? "slides" : "doc", p.tipo === "deck" ? "violet" : "blue"),
          h("h3", { "data-notr": "" }, p.titulo), h("p", null, [p.disciplina, p.autor].filter(Boolean).join(" · ") || AV.t("Projeto compartilhado")),
          h("small", { class: "muted" }, (p.visualizacoes || 0) + " " + AV.t("visualizações")))));
      }
    }
  };
})(globalThis.AV = globalThis.AV || {});
