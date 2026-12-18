(function (AV) {
  "use strict";
  /* ================= Banco de questões =================
     Questões originais do AulaViva ligadas à BNCC (data/questoes.json, geradas por tools/questoes-gerar.mjs)
     + "Minhas questões" (criadas pela IA ou pelo professor, salvas no navegador e na nuvem com o resto dos dados).
     Filtra, mostra resposta e resolução, seleciona e monta prova ou lista em um clique. */
  const h = AV.h;
  let banco = null;
  AV.loadQuestoes = async function () {
    if (banco) return banco;
    if (AV.QUESTOES_INLINE) return (banco = AV.QUESTOES_INLINE);
    const r = await fetch("data/questoes.json"); if (!r.ok) throw new Error("Não foi possível carregar o banco de questões.");
    return (banco = await r.json());
  };
  const minhas = () => (AV.LS.get("questoes:minhas", []) || []).filter((q) => q && q.enun);
  const DIF = { 1: "Fácil", 2: "Média", 3: "Difícil" };
  const TIPO = { mc: "Múltipla escolha", vf: "Verdadeiro ou falso", ab: "Aberta" };
  const L = "ABCDEFGH";
  const anoLabel = (q) => (q.etapa === "EM" ? "Ensino Médio" : q.anos && q.anos.length ? q.anos.map((a) => a + "º").join(", ") + " ano" : "Fundamental");
  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  /** questão do banco -> blocos do editor (prova/lista) */
  AV.questaoBlocos = function (list) {
    const out = [], textos = new Set();
    for (const q of list) {
      if (q.texto && !textos.has(q.texto.titulo)) {
        textos.add(q.texto.titulo);
        out.push({ type: "callout", style: "leitura" in (AV.CALLOUTS || {}) ? "leitura" : "dica", title: "Texto: " + q.texto.titulo, text: q.texto.corpo });
      }
      if (q.t === "mc") out.push({ type: "choice_question", prompt: q.enun, options: q.ops.slice(), correct: q.cor });
      else if (q.t === "vf") { if (!/^Marque V \(verdadeiro\) ou F \(falso\):?$/.test(q.enun)) out.push({ type: "paragraph", text: "**" + q.enun + "**" }); out.push({ type: "true_false", statements: q.itens.slice(), answers: q.resp.slice() }); }
      else out.push({ type: "open_question", prompt: q.enun, lines: 4, answer: q.resp || "" });
    }
    return out;
  };

  AV.views.questoes = {
    title: "Banco de questões", nav: "questoes",
    render(main) {
      const root = h("div", { class: "wrap qb" });
      main.appendChild(root);
      const status = h("p", { class: "muted", "aria-live": "polite" }, AV.t("Carregando o banco de questões…"));
      root.append(h("div", { class: "qb-head" },
        h("div", null, h("h1", null, AV.t("Banco de questões")), h("p", { class: "muted" }, AV.t("Questões originais alinhadas à BNCC, no estilo das avaliações externas (SAEB e ENEM). Filtre, confira a resposta e a resolução, marque as que quiser e monte sua prova ou lista em um clique."))),
        h("a", { class: "btn ghost sm", href: "https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais", target: "_blank", rel: "noopener noreferrer" }, AV.icon("link"), AV.t("Provas oficiais do INEP"))), status);
      AV.loadQuestoes().then((base) => { status.remove(); ui(root, base); }).catch((e) => { status.textContent = AV.t(e.message || "Não foi possível carregar o banco de questões."); });
    }
  };

  function ui(root, base) {
    const sel = new Map(); /* id -> questão */
    let page = 1;
    const all = () => minhas().map((q) => Object.assign({ minha: true }, q)).concat(base);
    const opt = (v, t) => h("option", { value: v }, AV.t(t));
    const fBusca = h("input", { class: "in", id: "qb-busca", type: "search", placeholder: AV.t("Buscar por palavra, tema ou código (ex.: frações, EF05MA04)"), "aria-label": AV.t("Buscar questões") });
    const fAno = h("select", { class: "in", id: "qb-ano", "aria-label": AV.t("Ano ou etapa") }, opt("", "Todos os anos"), [1, 2, 3, 4, 5, 6, 7, 8, 9].map((a) => h("option", { value: String(a) }, a + "º ano")), opt("EM", "Ensino Médio"));
    const comps = [...new Set(base.map((q) => q.comp))].sort((a, b) => a.localeCompare(b, "pt"));
    const fComp = h("select", { class: "in", id: "qb-comp", "aria-label": AV.t("Componente") }, opt("", "Todos os componentes"), comps.map((c) => opt(c, c)));
    const fDif = h("select", { class: "in", id: "qb-dif", "aria-label": AV.t("Dificuldade") }, opt("", "Qualquer dificuldade"), opt("1", "Fácil"), opt("2", "Média"), opt("3", "Difícil"));
    const fTipo = h("select", { class: "in", id: "qb-tipo", "aria-label": AV.t("Tipo de questão") }, opt("", "Todos os tipos"), opt("mc", "Múltipla escolha"), opt("vf", "Verdadeiro ou falso"), opt("ab", "Aberta"), opt("texto", "Com texto-base"), opt("minhas", "Minhas questões"));
    const count = h("p", { class: "qb-count", "aria-live": "polite" });
    const list = h("ol", { class: "qb-list" });
    const more = h("button", { class: "btn", type: "button", onclick: () => { page++; draw(false); } }, AV.t("Mostrar mais"));
    const selN = h("b", null, "0");
    const bar = h("div", { class: "qb-bar", hidden: true },
      h("span", null, selN, " ", AV.t("selecionada(s)")),
      h("button", { class: "btn pri sm", type: "button", id: "qb-prova", onclick: () => criar("prova") }, AV.icon("doc"), AV.t("Criar prova")),
      h("button", { class: "btn sm", type: "button", id: "qb-lista", onclick: () => criar("lista") }, AV.icon("list"), AV.t("Criar lista")),
      AV.turmaPublicar ? h("button", { class: "btn sm", type: "button", id: "qb-turma", onclick: () => AV.turmaPublicar({ titulo: tituloSel(), questoes: [...sel.values()] }) }, AV.icon("send"), AV.t("Enviar para a turma")) : null,
      h("button", { class: "btn ghost sm", type: "button", onclick: () => { sel.clear(); sync(); draw(false, true); } }, AV.t("Limpar")));
    const sortN = h("select", { class: "in sm", "aria-label": AV.t("Quantas questões sortear") }, [5, 10, 15, 20].map((n) => h("option", { value: n }, n + " " + AV.t("questões"))));
    const tools = h("div", { class: "qb-tools" },
      h("span", { class: "small muted" }, AV.t("Sortear dos filtros:")), sortN,
      h("button", { class: "btn sm", type: "button", id: "qb-sortear", onclick: () => { const f = filtered(); const n = +sortN.value; const pick = f.slice().sort(() => Math.random() - 0.5).slice(0, n); pick.forEach((q) => sel.set(q.id, q)); sync(); draw(false, true); AV.toast(AV.t("Questões sorteadas:") + " " + pick.length); } }, AV.icon("refresh"), AV.t("Sortear")),
      h("button", { class: "btn sm", type: "button", id: "qb-ia", onclick: () => gerarIA() }, AV.icon("sparkle"), AV.t("Criar novas com IA")));
    root.append(h("div", { class: "qb-filters" }, fBusca, fAno, fComp, fDif, fTipo), tools, count, list, h("div", { class: "row center" }, more), bar);
    const refilter = AV.debounce(() => { page = 1; draw(true); }, 200);
    [fAno, fComp, fDif, fTipo].forEach((x) => x.addEventListener("change", () => { page = 1; draw(true); }));
    fBusca.addEventListener("input", refilter);

    function filtered() {
      const b = norm(fBusca.value).trim(), terms = b ? b.split(/\s+/) : [];
      return all().filter((q) => {
        if (fAno.value === "EM" ? q.etapa !== "EM" : fAno.value && !(q.anos || []).includes(+fAno.value)) return false;
        if (fComp.value && q.comp !== fComp.value) return false;
        if (fDif.value && String(q.dif) !== fDif.value) return false;
        if (fTipo.value === "texto" ? !q.texto : fTipo.value === "minhas" ? !q.minha : fTipo.value && q.t !== fTipo.value) return false;
        if (terms.length) { const hay = norm([q.enun, q.tema, q.comp, (q.bncc || []).join(" "), (q.ops || q.itens || []).join(" "), q.texto ? q.texto.corpo : ""].join(" ")); if (!terms.every((t) => hay.includes(t))) return false; }
        return true;
      });
    }
    function sync() { selN.textContent = sel.size; bar.hidden = !sel.size; }
    function card(q) {
      const chk = h("input", { type: "checkbox", checked: sel.has(q.id), "aria-label": AV.t("Selecionar questão"), onchange: () => { if (chk.checked) sel.set(q.id, q); else sel.delete(q.id); sync(); li.classList.toggle("on", chk.checked); } });
      const ans = h("div", { class: "qb-ans", hidden: true },
        q.t === "mc" ? h("p", null, h("b", null, AV.t("Resposta:") + " "), L[q.cor] + ") " + q.ops[q.cor]) :
        q.t === "vf" ? h("p", null, h("b", null, AV.t("Resposta:") + " "), q.resp.map((v, i) => (i + 1) + "-" + (v ? "V" : "F")).join("   ")) :
        h("p", null, h("b", null, AV.t("Resposta esperada:") + " "), q.resp || ""),
        q.res ? h("p", { class: "small" }, h("b", null, AV.t("Resolução:") + " "), q.res) : null);
      const tog = h("button", { class: "btn ghost sm", type: "button", "aria-expanded": "false", onclick: () => { ans.hidden = !ans.hidden; tog.setAttribute("aria-expanded", String(!ans.hidden)); tog.lastChild.textContent = AV.t(ans.hidden ? "Ver resposta" : "Esconder resposta"); } }, AV.icon("eye"), h("span", null, AV.t("Ver resposta")));
      const li = h("li", { class: "qb-q" + (sel.has(q.id) ? " on" : ""), "data-id": q.id },
        h("div", { class: "qb-tags" }, h("label", { class: "qb-chk" }, chk), h("span", { class: "chip" }, q.comp), h("span", { class: "chip" }, anoLabel(q)), (q.bncc || []).slice(0, 2).map((c) => h("span", { class: "chip code", title: AV.t("Habilidade da BNCC") }, c)), h("span", { class: "chip d" + (q.dif || 2) }, AV.t(DIF[q.dif] || "Média")), h("span", { class: "chip" }, AV.t(TIPO[q.t] || "")), q.minha ? h("span", { class: "chip mine" }, AV.t("Minha")) : null),
        q.texto ? h("details", { class: "qb-texto" }, h("summary", null, AV.t("Texto-base:") + " " + q.texto.titulo + " (" + q.texto.genero + ")"), h("p", null, q.texto.corpo)) : null,
        h("p", { class: "qb-enun" }, q.enun),
        q.t === "mc" ? h("ol", { class: "qb-ops", type: "A" }, q.ops.map((o) => h("li", null, o))) : null,
        q.t === "vf" ? h("ol", { class: "qb-ops vf" }, q.itens.map((o) => h("li", null, "( ) " + o))) : null,
        h("div", { class: "row" }, tog, q.minha ? h("button", { class: "btn ghost sm danger", type: "button", onclick: () => { AV.LS.set("questoes:minhas", minhas().filter((x) => x.id !== q.id)); sel.delete(q.id); sync(); draw(false, true); } }, AV.icon("trash"), AV.t("Excluir")) : null), ans);
      return li;
    }
    function draw(reset, keepScroll) {
      const f = filtered(), y = keepScroll ? scrollY : 0;
      count.textContent = f.length.toLocaleString("pt-BR") + " " + AV.t(f.length === 1 ? "questão encontrada" : "questões encontradas");
      list.textContent = "";
      f.slice(0, page * 20).forEach((q) => list.appendChild(card(q)));
      more.hidden = f.length <= page * 20;
      if (!f.length) list.appendChild(h("li", { class: "qb-empty" }, AV.t("Nenhuma questão com esses filtros. Tente outro ano ou componente, ou crie novas questões com a IA.")));
      if (keepScroll) scrollTo(0, y);
    }
    function tituloSel() {
      const qs = [...sel.values()], c = [...new Set(qs.map((q) => q.comp))], a = [...new Set(qs.map(anoLabel))];
      return (c.length === 1 ? c[0] : AV.t("Avaliação")) + (a.length === 1 ? " · " + a[0] : "");
    }
    function criar(kind) {
      const qs = [...sel.values()]; if (!qs.length) return;
      const bncc = [...new Set(qs.flatMap((q) => q.bncc || []))];
      AV.createAndOpen(kind, tituloSel(), AV.questaoBlocos(qs), { bncc, subject: [...new Set(qs.map((q) => q.comp))].join(", ") });
    }
    /* novas questões com IA no mesmo formato, salvas em "Minhas questões" */
    async function gerarIA() {
      const tema = h("input", { class: "in", id: "qb-ia-tema", placeholder: AV.t("Tema (ex.: frações equivalentes, ciclo da água)"), value: fBusca.value });
      const ano = h("select", { class: "in", "aria-label": AV.t("Ano ou etapa") }, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((a) => h("option", { value: String(a), selected: fAno.value === String(a) }, a + "º ano")), h("option", { value: "EM", selected: fAno.value === "EM" }, AV.t("Ensino Médio")));
      const comp = h("select", { class: "in", "aria-label": AV.t("Componente") }, comps.map((c) => h("option", { value: c, selected: c === fComp.value }, c)));
      const n = h("select", { class: "in", "aria-label": AV.t("Quantidade") }, [3, 5, 8, 10].map((x) => h("option", { value: x, selected: x === 5 }, x + " " + AV.t("questões"))));
      const go = h("button", { class: "btn pri", type: "button", id: "qb-ia-go" }, AV.icon("sparkle"), AV.t("Criar questões"));
      const st = h("p", { class: "small muted", "aria-live": "polite" });
      const d = AV.dialog(AV.t("Criar questões com IA"), h("div", { class: "form" }, h("label", { class: "f" }, AV.t("Tema"), tema), h("label", { class: "f" }, AV.t("Ano"), ano), h("label", { class: "f" }, AV.t("Componente"), comp), h("label", { class: "f" }, AV.t("Quantidade"), n), st, h("div", { class: "row end" }, go)));
      go.onclick = async () => {
        if (!tema.value.trim()) { tema.focus(); return; }
        AV.busy(go, true, AV.t("Criando…")); st.textContent = AV.t("A IA está escrevendo e conferindo as questões…");
        const etapa = ano.value === "EM" ? "EM" : "EF";
        try {
          const out = await AV.AI.json("Crie " + n.value + " questões ORIGINAIS de " + comp.value + " para o " + (etapa === "EM" ? "Ensino Médio" : ano.value + "º ano do Ensino Fundamental") + " sobre: " + tema.value.trim() + ".\n" +
            "Estilo das avaliações externas brasileiras (" + (etapa === "EM" ? "ENEM: situação-problema contextualizada, 5 alternativas" : "SAEB: enunciado claro, 4 alternativas") + "). Varie a dificuldade. Conteúdo correto, adequado à idade, sem copiar questões de provas existentes. Indique o código da habilidade da BNCC mais adequada.\n" +
            'Responda {"questoes":[{"t":"mc","enun":string,"ops":[string],"cor":índice da correta (0..),"res":resolução curta,"dif":1|2|3,"bncc":[código]}]}', { tier: "complex", validate: (o) => o && Array.isArray(o.questoes) && o.questoes.length > 0 });
          const valid = (out.questoes || []).filter((q) => q && typeof q.enun === "string" && Array.isArray(q.ops) && q.ops.length >= 3 && Number.isInteger(+q.cor) && +q.cor >= 0 && +q.cor < q.ops.length).slice(0, 12)
            .map((q) => ({ id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: "mc", comp: comp.value, etapa, anos: etapa === "EM" ? [] : [+ano.value], bncc: (Array.isArray(q.bncc) ? q.bncc : []).filter((c) => /^E[FMI]\d{2}[A-Z]{2,3}\d{2,3}$/.test(c)).slice(0, 3), tema: tema.value.trim().slice(0, 80), dif: [1, 2, 3].includes(+q.dif) ? +q.dif : 2, enun: String(q.enun).slice(0, 1500), ops: q.ops.map((o) => String(o).slice(0, 400)), cor: +q.cor, res: String(q.res || "").slice(0, 800), estilo: etapa === "EM" ? "enem" : "saeb" }));
          if (!valid.length) throw new Error(AV.t("A IA não devolveu questões válidas. Tente de novo."));
          AV.LS.set("questoes:minhas", valid.concat(minhas()).slice(0, 2000));
          d.close(); fTipo.value = "minhas"; fBusca.value = ""; page = 1; draw(true);
          AV.toast(valid.length + " " + AV.t("questões criadas. Confira cada uma antes de usar com a turma."), 6000);
        } catch (e) { st.textContent = AV.AI.explain ? AV.AI.explain(e) : String(e.message || e); }
        AV.busy(go, false);
      };
      tema.focus();
    }
    draw(true);
  }
})(globalThis.AV = globalThis.AV || {});
