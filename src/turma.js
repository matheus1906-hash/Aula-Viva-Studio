/* Área do aluno com correção automática + painel de escolas e redes.
   Professor: publica uma tarefa (do Banco de questões ou de um material com questões) e recebe um código.
   Aluno: abre #aluno/<código>, sem conta, responde e vê a nota na hora; quem corrige é o banco (o gabarito
   nunca chega ao navegador do aluno). Professor: vê notas, acertos por questão, respostas abertas, comenta e exporta.
   Escola/rede: o gestor cria, convida professores por código e acompanha números agregados.
   Banco: tabelas tarefas, respostas, organizacoes, membros (RLS ligado e forçado) + funções em supabase/schema.sql. */
(function (AV) {
  "use strict";
  const h = AV.h;
  const SITE = "https://aulavivastudio.vercel.app/";
  const base = () => (/^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) ? location.origin + location.pathname : SITE);
  const linkOf = (c) => base() + "#aluno/" + c;
  const enc = encodeURIComponent;
  const L = "ABCDEFGH";
  const CODE = /^[A-HJKMNP-Z2-9]{6}$/;
  /* mensagens das funções do banco (são escritas para o usuário); o resto passa pela tradução amigável */
  const msg = (e) => (e && e.data && /^(P0002|23514|42501)$/.test(e.data.code || "") && e.data.message) || (e && e.message) || AV.t("Não foi possível concluir agora.");
  const when = (d) => { try { return new Date(d).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }); } catch (e) { return ""; } };
  const fmt = (n) => (n == null ? "—" : Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 1 }));

  const T = AV.Turma = {
    linkOf,
    available: () => !!(AV.Conta && AV.Conta.active && AV.Conta.active()),
    cloud: async () => !!(AV.Conta && (await AV.Conta.loadConfig())),
    async criar(t) {
      const r = await AV.Conta.request("/rest/v1/tarefas", { method: "POST", prefer: "return=representation", body: { titulo: t.titulo, instrucoes: t.instrucoes || null, questoes: t.questoes, mostrar_gabarito: !!t.mostrar_gabarito, aceita_ate: t.aceita_ate || null } });
      return r && r[0];
    },
    async listar() { return (await AV.Conta.request("/rest/v1/tarefas?select=id,codigo,titulo,instrucoes,questoes,mostrar_gabarito,aceita_ate,ativo,criado_em,respostas(count)&order=criado_em.desc&limit=200")) || []; },
    async respostas(id) { return (await AV.Conta.request("/rest/v1/respostas?tarefa=eq." + enc(id) + "&select=*&order=enviado_em.asc&limit=2000")) || []; },
    async alterar(id, campos) { await AV.Conta.request("/rest/v1/tarefas?id=eq." + enc(id), { method: "PATCH", body: campos, prefer: "return=minimal" }); },
    async apagar(id) { await AV.Conta.request("/rest/v1/tarefas?id=eq." + enc(id), { method: "DELETE", prefer: "return=minimal" }); },
    async avaliar(id, nota, comentario) { await AV.Conta.request("/rest/v1/respostas?id=eq." + enc(id), { method: "PATCH", body: { nota_professor: nota, comentario: comentario || null }, prefer: "return=minimal" }); },
    async apagarResposta(id) { await AV.Conta.request("/rest/v1/respostas?id=eq." + enc(id), { method: "DELETE", prefer: "return=minimal" }); },
    /* aluno, sem conta */
    async abrir(codigo) {
      if (!(await T.cloud())) throw new Error(AV.t("As tarefas da turma funcionam no site oficial:") + " " + SITE);
      const r = await AV.Conta.anon("/rest/v1/rpc/tarefa_aluno", { method: "POST", body: { p_codigo: codigo } });
      return (r && r[0]) || null;
    },
    async enviar(codigo, nome, turma, respostas) { return AV.Conta.anon("/rest/v1/rpc/enviar_resposta", { method: "POST", body: { p_codigo: codigo, p_nome: nome, p_turma: turma || "", p_respostas: respostas } }); },
    /* escolas e redes */
    async orgs() { return (await AV.Conta.request("/rest/v1/rpc/minhas_organizacoes", { method: "POST", body: {} })) || []; },
    async criarOrg(nome, tipo) { return AV.Conta.request("/rest/v1/rpc/criar_organizacao", { method: "POST", body: { p_nome: nome, p_tipo: tipo } }); },
    async entrarOrg(convite) { return AV.Conta.request("/rest/v1/rpc/entrar_organizacao", { method: "POST", body: { p_convite: convite } }); },
    async painel(id) { return AV.Conta.request("/rest/v1/rpc/painel_organizacao", { method: "POST", body: { p_org: id } }); },
    async trocarConvite(id) { return AV.Conta.request("/rest/v1/rpc/trocar_convite", { method: "POST", body: { p_org: id } }); },
    async removerMembro(org, usuario) { await AV.Conta.request("/rest/v1/membros?org=eq." + enc(org) + "&usuario=eq." + enc(usuario), { method: "DELETE", prefer: "return=minimal" }); },
    async papel(org, usuario, papel) { await AV.Conta.request("/rest/v1/membros?org=eq." + enc(org) + "&usuario=eq." + enc(usuario), { method: "PATCH", body: { papel }, prefer: "return=minimal" }); }
  };

  /* ---------- questões de um material do editor (questões objetivas e abertas) ---------- */
  AV.docQuestoes = function (doc) {
    const out = [];
    (doc.blocks || []).forEach((b) => {
      if (b.type === "choice_question" && Array.isArray(b.options) && b.options.filter(Boolean).length >= 2) {
        const ops = b.options.map(String); const cor = Number.isInteger(+b.correct) && +b.correct >= 0 && +b.correct < ops.length ? +b.correct : 0;
        out.push({ t: "mc", enun: String(b.prompt || ""), ops, cor });
      } else if (b.type === "true_false" && Array.isArray(b.statements) && b.statements.length) {
        out.push({ t: "vf", enun: AV.t("Marque V (verdadeiro) ou F (falso):"), itens: b.statements.map(String).slice(0, 12), resp: b.statements.slice(0, 12).map((_, i) => !!(b.answers || [])[i]) });
      } else if (b.type === "open_question" && b.prompt) out.push({ t: "ab", enun: String(b.prompt), resp: String(b.answer || "") });
    });
    return out.filter((q) => q.enun.trim()).slice(0, 100);
  };
  const limpa = (q) => {
    const o = { t: q.t, enun: String(q.enun || "").slice(0, 3000) };
    if (q.texto && q.texto.corpo) o.texto = { titulo: String(q.texto.titulo || ""), genero: String(q.texto.genero || ""), corpo: String(q.texto.corpo).slice(0, 6000) };
    if (q.res) o.res = String(q.res).slice(0, 800);
    if (q.t === "mc") { o.ops = q.ops.map(String); o.cor = +q.cor; }
    else if (q.t === "vf") { o.itens = q.itens.map(String); o.resp = q.resp.map(Boolean); }
    else o.resp = String(q.resp || "");
    return o;
  };

  /* ---------- janela "Enviar para a turma" ---------- */
  AV.turmaPublicar = async function ({ titulo, questoes }) {
    const qs = (questoes || []).map(limpa).filter((q) => q.enun);
    const box = h("div", { class: "form tm-pub" });
    const d = AV.dialog(AV.t("Enviar para a turma"), box);
    if (!qs.length) { box.append(h("p", null, AV.t("Este material não tem questões para responder on-line. Adicione questões de múltipla escolha, verdadeiro ou falso ou abertas."))); return d; }
    if (!T.available()) {
      const cloud = await T.cloud().catch(() => false);
      box.append(h("p", null, AV.t("Os alunos respondem pelo celular ou computador, sem criar conta, e a correção das questões objetivas sai na hora.")),
        h("p", { class: "note info" }, cloud ? AV.t("Para enviar tarefas, entre na sua conta AulaViva: as respostas ficam guardadas na sua conta.") : AV.t("As tarefas da turma funcionam no site oficial, com a sua conta AulaViva:") + (cloud ? "" : " " + SITE)),
        cloud ? h("button", { class: "btn pri", type: "button", onclick: () => { AV.Vault && AV.Vault.lock ? AV.Vault.lock() : location.reload(); } }, AV.icon("key"), AV.t("Entrar na conta")) : null);
      return d;
    }
    const nome = h("input", { class: "in", id: "tm-titulo", value: titulo || AV.t("Tarefa"), maxlength: 200 });
    const inst = h("textarea", { class: "in", id: "tm-inst", rows: 2, maxlength: 2000, placeholder: AV.t("Instruções para os alunos (opcional)") });
    const gab = h("input", { type: "checkbox", id: "tm-gab", checked: true });
    const prazo = h("input", { class: "in", type: "datetime-local", id: "tm-prazo", "aria-label": AV.t("Prazo (opcional)") });
    const ab = qs.filter((q) => q.t === "ab").length;
    const go = h("button", { class: "btn pri", type: "button", id: "tm-go" }, AV.icon("send"), AV.t("Gerar código da tarefa"));
    const out = h("div", { "aria-live": "polite" });
    box.append(h("p", { class: "muted" }, qs.length + " " + AV.t(qs.length === 1 ? "questão" : "questões") + (ab ? " · " + ab + " " + AV.t(ab === 1 ? "aberta (você corrige)" : "abertas (você corrige)") : "") + " · " + AV.t("as objetivas são corrigidas automaticamente")),
      h("label", { class: "f" }, AV.t("Título"), nome), h("label", { class: "f" }, AV.t("Instruções"), inst),
      h("label", { class: "f" }, AV.t("Prazo (opcional)"), prazo),
      h("label", { class: "row", style: { gap: "8px" } }, gab, AV.t("Mostrar o gabarito ao aluno depois que ele enviar")),
      h("div", { class: "row end" }, go), out);
    go.onclick = async () => {
      if (!nome.value.trim()) { nome.focus(); return; }
      AV.busy(go, true, AV.t("Publicando…"));
      try {
        const t = await T.criar({ titulo: nome.value.trim(), instrucoes: inst.value.trim(), questoes: qs, mostrar_gabarito: gab.checked, aceita_ate: prazo.value ? new Date(prazo.value).toISOString() : null });
        if (!t || !t.codigo) throw new Error(AV.t("Não foi possível publicar a tarefa."));
        box.textContent = "";
        box.append(codigoCard(t), h("div", { class: "row end" }, h("a", { class: "btn", href: "#turmas/" + t.id, onclick: () => d.close() }, AV.icon("target"), AV.t("Acompanhar respostas"))));
      } catch (e) { out.textContent = msg(e); }
      AV.busy(go, false);
    };
    nome.focus();
    return d;
  };
  function codigoCard(t) {
    const link = linkOf(t.codigo);
    const wa = "https://wa.me/?text=" + enc(AV.t("Tarefa:") + " " + t.titulo + "\n" + AV.t("Responda aqui:") + " " + link + "\n" + AV.t("Código:") + " " + t.codigo);
    return h("div", { class: "tm-code" },
      h("p", { class: "kicker" }, AV.t("Código da tarefa")),
      h("p", { class: "tm-big", id: "tm-codigo", "data-notr": "" }, t.codigo),
      h("p", { class: "small muted" }, AV.t("Os alunos entram em") + " " + base().replace(/^https?:\/\//, "") + "#aluno " + AV.t("e digitam o código, ou abrem o link direto.")),
      h("input", { class: "in", readonly: true, value: link, "aria-label": AV.t("Link da tarefa"), onfocus: (e) => e.target.select() }),
      h("div", { class: "row" },
        h("button", { class: "btn pri sm", type: "button", onclick: () => AV.copy(link) }, AV.icon("link"), AV.t("Copiar link")),
        h("a", { class: "btn sm wa", href: wa, target: "_blank", rel: "noopener noreferrer" }, AV.icon("chat"), "WhatsApp")));
  }

  /* ---------- página do aluno: #aluno ou #aluno/<código> ---------- */
  AV.views.aluno = {
    title: "Área do aluno", nav: "aluno",
    render(main, arg) {
      const wrap = h("div", { class: "wrap tm-aluno" }); main.appendChild(wrap);
      /* quem chega pelo link da tarefa (sem conta) vê só a tarefa, sem o menu do professor */
      const aluno = !!(AV.Vault && AV.Vault.guest); if (aluno) document.documentElement.classList.add("modo-aluno");
      const sai = () => document.documentElement.classList.remove("modo-aluno");
      const codigo = String(arg || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (!CODE.test(codigo)) { entrada(wrap, codigo); return sai; }
      wrap.append(h("div", { class: "empty" }, h("span", { class: "spin" }), " " + AV.t("Abrindo a tarefa…")));
      let stop = false;
      T.abrir(codigo).then((t) => { if (stop) return; wrap.textContent = ""; if (!t) return entrada(wrap, codigo, AV.t("Tarefa não encontrada ou encerrada. Confira o código com o professor.")); responder(wrap, codigo, t); })
        .catch((e) => { if (!stop) { wrap.textContent = ""; entrada(wrap, codigo, msg(e)); } });
      return () => { stop = true; sai(); };
    }
  };
  function entrada(wrap, codigo, erro) {
    const inp = h("input", { class: "in tm-big-in", id: "al-codigo", maxlength: 6, autocomplete: "off", autocapitalize: "characters", spellcheck: "false", value: codigo || "", placeholder: "ABC234", "aria-label": AV.t("Código da tarefa") });
    const go = () => { const c = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (!CODE.test(c)) { err.textContent = AV.t("O código tem 6 letras e números. Confira com o professor."); inp.focus(); return; } location.hash = "#aluno/" + c; };
    const err = h("p", { class: "tm-err", role: "alert" }, erro || "");
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    wrap.append(h("section", { class: "card tm-entrada" },
      h("h1", null, AV.t("Área do aluno")),
      h("p", { class: "muted" }, AV.t("Digite o código que o professor passou para abrir a tarefa. Não precisa criar conta.")),
      inp, err, h("button", { class: "btn pri", type: "button", id: "al-abrir", onclick: go }, AV.t("Abrir tarefa"))));
    setTimeout(() => inp.focus(), 50);
  }
  function responder(wrap, codigo, t) {
    const qs = Array.isArray(t.questoes) ? t.questoes : [];
    const resp = qs.map((q) => (q.t === "vf" ? q.itens.map(() => null) : null));
    const key = "aluno:" + codigo;
    let saved = {}; try { saved = JSON.parse(sessionStorage.getItem("av:" + key) || "{}") || {}; } catch (e) {}
    if (Array.isArray(saved.resp) && saved.resp.length === resp.length) saved.resp.forEach((v, i) => { resp[i] = v; });
    const keep = () => { try { sessionStorage.setItem("av:" + key, JSON.stringify({ resp, nome: nome.value, turma: turma.value })); } catch (e) {} };
    const nome = h("input", { class: "in", id: "al-nome", maxlength: 80, autocomplete: "name", value: saved.nome || "", oninput: keep });
    const turma = h("input", { class: "in", id: "al-turma", maxlength: 40, value: saved.turma || "", placeholder: AV.t("ex.: 5º A"), oninput: keep });
    const prog = h("span", { class: "tm-prog" });
    const upd = () => { const n = resp.filter((r) => (Array.isArray(r) ? r.every((x) => x !== null) : r !== null && r !== "")).length; prog.textContent = n + "/" + qs.length + " " + AV.t("respondidas"); keep(); };
    const textos = new Set();
    const list = h("ol", { class: "tm-qs" }, qs.map((q, i) => {
      const li = h("li", { class: "tm-q" });
      if (q.texto && q.texto.corpo && !textos.has(q.texto.corpo)) { textos.add(q.texto.corpo); li.append(h("div", { class: "tm-texto" }, h("b", null, q.texto.titulo), h("p", null, q.texto.corpo))); }
      li.append(h("p", { class: "tm-enun" }, h("b", null, (i + 1) + ". "), q.enun));
      if (q.t === "mc") {
        li.append(h("div", { class: "tm-ops", role: "radiogroup", "aria-label": AV.t("Questão") + " " + (i + 1) }, q.ops.map((o, k) => h("label", { class: "tm-op" },
          h("input", { type: "radio", name: "q" + i, value: k, checked: resp[i] === k, onchange: () => { resp[i] = k; upd(); } }), h("span", { class: "tm-l" }, L[k]), h("span", null, o)))));
      } else if (q.t === "vf") {
        li.append(h("div", { class: "tm-vf" }, q.itens.map((it, k) => h("div", { class: "tm-vf-row", role: "radiogroup", "aria-label": it },
          h("span", null, it),
          h("span", { class: "tm-vf-btns" }, [true, false].map((v) => h("label", { class: "tm-vf-b" }, h("input", { type: "radio", name: "q" + i + "-" + k, checked: resp[i][k] === v, onchange: () => { resp[i][k] = v; upd(); } }), v ? "V" : "F")))))));
      } else {
        li.append(h("textarea", { class: "in", rows: 4, maxlength: 3000, "aria-label": AV.t("Sua resposta para a questão") + " " + (i + 1), oninput: (e) => { resp[i] = e.target.value; upd(); } }, typeof resp[i] === "string" ? resp[i] : ""));
      }
      return li;
    }));
    const err = h("p", { class: "tm-err", role: "alert" });
    const send = h("button", { class: "btn pri", type: "button", id: "al-enviar" }, AV.icon("send"), AV.t("Enviar respostas"));
    send.onclick = async () => {
      err.textContent = "";
      if (nome.value.trim().length < 2) { err.textContent = AV.t("Escreva seu nome para o professor saber quem respondeu."); nome.focus(); return; }
      const falta = resp.filter((r) => (Array.isArray(r) ? r.some((x) => x === null) : r === null || r === "")).length;
      if (falta && !confirm(AV.t("Ainda faltam") + " " + falta + " " + AV.t("questão(ões). Enviar mesmo assim?"))) return;
      AV.busy(send, true, AV.t("Enviando…"));
      try {
        const r = await T.enviar(codigo, nome.value.trim(), turma.value.trim(), resp.map((x) => (Array.isArray(x) ? x.map((v) => (v === null ? null : v)) : x)));
        try { sessionStorage.removeItem("av:" + key); } catch (e) {}
        resultado(wrap, t, qs, resp, r, nome.value.trim());
      } catch (e) { err.textContent = msg(e); AV.busy(send, false); }
    };
    wrap.append(h("div", { class: "tm-head" },
      h("p", { class: "kicker" }, AV.t("Tarefa") + (t.professor ? " · " + AV.t("Prof.") + " " + t.professor : "")),
      h("h1", { "data-notr": "" }, t.titulo),
      t.instrucoes ? h("p", { class: "tm-inst" }, t.instrucoes) : null,
      t.aceita_ate ? h("p", { class: "small muted" }, AV.t("Aceita respostas até") + " " + when(t.aceita_ate)) : null),
      h("div", { class: "card tm-id" }, h("label", { class: "f" }, AV.t("Seu nome"), nome), h("label", { class: "f" }, AV.t("Turma (opcional)"), turma)),
      list, h("div", { class: "tm-send" }, prog, err, send));
    upd();
  }
  function resultado(wrap, t, qs, resp, r, nome) {
    wrap.textContent = "";
    const det = r.detalhe || [], gab = r.gabarito;
    const nota = r.nota == null ? null : Number(r.nota);
    wrap.append(h("section", { class: "card tm-res" },
      h("p", { class: "kicker" }, AV.t("Respostas enviadas") + " ✓"),
      h("h1", { "data-notr": "" }, t.titulo),
      nota == null ? h("p", null, AV.t("O professor vai corrigir as suas respostas.")) :
        h("div", { class: "tm-nota", id: "al-nota" }, h("span", { class: "tm-nota-n" }, fmt(nota)), h("span", null, AV.t("de 10"))),
      h("p", { class: "muted" }, nome + " · " + fmt(r.pontos) + " " + AV.t("de") + " " + r.total + " " + AV.t("objetivas certas") + (r.abertas ? " · " + r.abertas + " " + AV.t(r.abertas === 1 ? "aberta para o professor corrigir" : "abertas para o professor corrigir") : ""))),
      gab ? h("ol", { class: "tm-qs tm-corr" }, qs.map((q, i) => {
        const g = gab[i] || {}, v = det[i];
        const cls = v == null ? "" : v >= 1 ? " ok" : v > 0 ? " meio" : " erro";
        return h("li", { class: "tm-q" + cls },
          h("p", { class: "tm-enun" }, h("b", null, (i + 1) + ". "), q.enun),
          q.t === "mc" ? h("p", null, AV.t("Sua resposta:") + " " + (resp[i] == null ? "—" : L[resp[i]] + ") " + q.ops[resp[i]]), h("br"), h("b", null, AV.t("Correta:") + " " + L[g.cor] + ") " + q.ops[g.cor])) :
          q.t === "vf" ? h("p", null, q.itens.map((it, k) => h("span", { class: "tm-vf-c" + (resp[i][k] === g.resp[k] ? " ok" : " erro") }, (g.resp[k] ? "V" : "F") + " · " + it))) :
          h("p", null, AV.t("Resposta esperada:") + " " + (g.resp || "—")),
          g.res ? h("p", { class: "small muted" }, AV.t("Resolução:") + " " + g.res) : null);
      })) : null,
      h("div", { class: "row center" }, h("a", { class: "btn", href: "#aluno" }, AV.t("Abrir outra tarefa"))));
    scrollTo(0, 0);
  }

  /* ---------- professor: #turmas (minhas tarefas) e #turmas/<id> (resultados) ---------- */
  AV.views.turmas = {
    title: "Turma on-line", nav: "turmas",
    render(main, arg) {
      const wrap = h("div", { class: "wrap tm-prof" }); main.appendChild(wrap);
      if (!T.available()) {
        T.cloud().catch(() => false).then((cloud) => wrap.append(h("div", { class: "tm-head" }, h("h1", null, AV.t("Turma on-line")),
          h("p", { class: "muted" }, AV.t("Envie tarefas com correção automática: os alunos respondem pelo celular ou computador, sem criar conta, e você acompanha as notas e os acertos de cada questão.")),
          h("p", { class: "note info" }, cloud ? AV.t("Entre na sua conta AulaViva para enviar e acompanhar tarefas.") : AV.t("As tarefas da turma funcionam no site oficial:") + " " + SITE),
          h("p", null, h("a", { class: "btn", href: "#questoes" }, AV.icon("list"), AV.t("Ir para o Banco de questões"))))));
        return;
      }
      wrap.append(h("div", { class: "empty" }, h("span", { class: "spin" }), " " + AV.t("Carregando…")));
      let stop = false;
      T.listar().then((l) => { if (stop) return; wrap.textContent = ""; const t = arg && l.find((x) => x.id === arg); t ? detalhe(wrap, t) : lista(wrap, l); })
        .catch((e) => { if (!stop) wrap.textContent = msg(e); });
      return () => { stop = true; };
    }
  };
  function lista(wrap, l) {
    wrap.append(h("div", { class: "tm-head row", style: { justifyContent: "space-between", flexWrap: "wrap" } },
      h("div", null, h("h1", null, AV.t("Turma on-line")), h("p", { class: "muted" }, AV.t("Tarefas enviadas aos alunos, com correção automática das questões objetivas."))),
      h("div", { class: "row" }, h("a", { class: "btn pri", href: "#questoes" }, AV.icon("plus"), AV.t("Nova tarefa do Banco de questões")), h("a", { class: "btn", href: "#aluno", target: "_blank", rel: "noopener" }, AV.icon("eye"), AV.t("Ver como aluno")))));
    if (!l.length) { wrap.append(h("div", { class: "empty" }, h("p", null, AV.t("Nenhuma tarefa ainda. Marque questões no Banco de questões ou abra um material com questões e use \"Enviar para a turma\".")))); return; }
    wrap.append(h("ul", { class: "tm-list" }, l.map((t) => {
      const n = (t.respostas && t.respostas[0] && t.respostas[0].count) || 0;
      return h("li", null, h("a", { class: "tm-item", href: "#turmas/" + t.id },
        h("span", { class: "tm-item-code", "data-notr": "" }, t.codigo),
        h("span", { class: "tm-item-t" }, h("b", { "data-notr": "" }, t.titulo), h("small", null, (t.questoes || []).length + " " + AV.t("questões") + " · " + when(t.criado_em) + (t.ativo ? "" : " · " + AV.t("encerrada")))),
        h("span", { class: "chip" + (n ? " mine" : "") }, n + " " + AV.t(n === 1 ? "resposta" : "respostas"))));
    })));
  }
  function detalhe(wrap, t) {
    const qs = t.questoes || [];
    const body = h("div", null, h("div", { class: "empty" }, h("span", { class: "spin" })));
    const ativo = h("button", { class: "btn sm", type: "button", onclick: async () => { try { await T.alterar(t.id, { ativo: !t.ativo }); t.ativo = !t.ativo; ativo.lastChild.textContent = AV.t(t.ativo ? "Encerrar" : "Reabrir"); AV.toast(AV.t(t.ativo ? "Tarefa reaberta." : "Tarefa encerrada: não recebe mais respostas.")); } catch (e) { AV.toast(msg(e)); } } }, AV.icon(t.ativo ? "x" : "refresh"), h("span", null, AV.t(t.ativo ? "Encerrar" : "Reabrir")));
    const del = h("button", { class: "btn ghost sm danger", type: "button", onclick: async () => { if (!confirm(AV.t("Apagar esta tarefa e todas as respostas?"))) return; try { await T.apagar(t.id); location.hash = "#turmas"; } catch (e) { AV.toast(msg(e)); } } }, AV.icon("trash"), AV.t("Apagar"));
    wrap.append(h("p", null, h("a", { class: "btn ghost sm", href: "#turmas" }, AV.icon("back"), AV.t("Todas as tarefas"))),
      h("div", { class: "tm-head" }, h("h1", { "data-notr": "" }, t.titulo), h("p", { class: "muted" }, qs.length + " " + AV.t("questões") + " · " + AV.t("criada em") + " " + when(t.criado_em))),
      codigoCard(t), h("div", { class: "row", style: { margin: "10px 0 18px" } }, ativo, del), body);
    const carregar = () => T.respostas(t.id).then((rs) => { body.textContent = ""; resultados(body, t, qs, rs, carregar); }).catch((e) => { body.textContent = msg(e); });
    carregar();
  }
  function resultados(body, t, qs, rs, recarregar) {
    if (!rs.length) { body.append(h("div", { class: "empty" }, h("p", null, AV.t("Ainda não chegaram respostas. Mande o código ou o link para a turma.")))); return; }
    const notaDe = (r) => (r.nota_professor != null ? Number(r.nota_professor) : r.nota != null ? Number(r.nota) : null);
    const notas = rs.map(notaDe).filter((n) => n != null);
    const media = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
    const acima = notas.filter((n) => n >= 6).length;
    body.append(h("div", { class: "tm-stats" },
      stat(rs.length, AV.t(rs.length === 1 ? "resposta" : "respostas")), stat(fmt(media), AV.t("média da turma")),
      stat(notas.length ? Math.round((100 * acima) / notas.length) + "%" : "—", AV.t("com nota 6 ou mais")),
      stat(rs.filter((r) => r.abertas > 0 && r.nota_professor == null).length, AV.t("para você corrigir"))));
    /* acertos por questão */
    const taxa = qs.map((q, i) => { const v = rs.map((r) => (r.detalhe || [])[i]).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + Number(b), 0) / v.length : null; });
    body.append(h("h2", null, AV.t("Acertos por questão")), h("ol", { class: "tm-bars" }, qs.map((q, i) => h("li", null,
      h("span", { class: "tm-bar-t", title: q.enun }, (i + 1) + ". " + q.enun.slice(0, 90)),
      taxa[i] == null ? h("span", { class: "small muted" }, AV.t("aberta")) :
        h("span", { class: "tm-bar" + (taxa[i] < 0.5 ? " baixo" : "") }, h("span", { style: { width: Math.round(taxa[i] * 100) + "%" } }), h("b", null, Math.round(taxa[i] * 100) + "%"))))));
    const dif = taxa.map((v, i) => [v, i]).filter((x) => x[0] != null && x[0] < 0.5);
    if (dif.length) body.append(h("p", { class: "note info" }, AV.t("Vale retomar em aula:") + " " + dif.map((x) => AV.t("questão") + " " + (x[1] + 1)).join(", ") + "."));
    /* alunos */
    const csv = () => {
      const esc = (s) => '"' + String(s == null ? "" : s).replace(/"/g, '""') + '"';
      const rows = [["Nome", "Turma", "Nota automática", "Nota do professor", "Acertos", "Objetivas", "Abertas", "Enviado em"].concat(qs.map((_, i) => "Q" + (i + 1)))]
        .concat(rs.map((r) => [r.nome, r.turma, r.nota, r.nota_professor, r.pontos, r.total, r.abertas, when(r.enviado_em)].concat(qs.map((q, i) => { const a = (r.respostas || [])[i]; return q.t === "mc" ? (a == null ? "" : L[a]) : q.t === "vf" ? (Array.isArray(a) ? a.map((v) => (v == null ? "-" : v ? "V" : "F")).join("") : "") : a || ""; }))));
      const blob = new Blob(["\ufeff" + rows.map((r) => r.map(esc).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" });
      const a = h("a", { href: URL.createObjectURL(blob), download: (t.titulo || "tarefa").replace(/[^\w\- ]+/g, "").slice(0, 60) + " - notas.csv" }); document.body.appendChild(a); a.click(); a.remove();
    };
    body.append(h("div", { class: "row", style: { justifyContent: "space-between", marginTop: "18px" } }, h("h2", null, AV.t("Alunos")), h("button", { class: "btn sm", type: "button", id: "tm-csv", onclick: csv }, AV.icon("download"), AV.t("Baixar planilha (CSV)"))),
      h("div", { class: "tm-table-wrap" }, h("table", { class: "tm-table" },
        h("thead", null, h("tr", null, ["Aluno", "Turma", "Nota", "Acertos", "Enviado", ""].map((x) => h("th", { scope: "col" }, AV.t(x))))),
        h("tbody", null, rs.map((r) => h("tr", null,
          h("td", { "data-notr": "" }, r.nome), h("td", null, r.turma || "—"),
          h("td", null, h("b", null, fmt(notaDe(r))), r.nota_professor != null ? h("small", { class: "muted" }, " (" + AV.t("sua nota") + ")") : r.abertas ? h("small", { class: "muted" }, " (" + AV.t("parcial") + ")") : null),
          h("td", null, fmt(r.pontos) + "/" + r.total), h("td", null, when(r.enviado_em)),
          h("td", null, h("button", { class: "btn ghost sm", type: "button", onclick: () => verAluno(t, qs, r, recarregar) }, AV.t(r.abertas && r.nota_professor == null ? "Corrigir" : "Ver")))))))));
  }
  const stat = (v, l) => h("div", { class: "tm-stat" }, h("b", null, String(v)), h("span", null, l));
  function verAluno(t, qs, r, recarregar) {
    const nota = h("input", { class: "in", type: "number", min: 0, max: 10, step: 0.1, value: r.nota_professor != null ? r.nota_professor : r.nota != null ? r.nota : "", "aria-label": AV.t("Nota final (0 a 10)") });
    const com = h("textarea", { class: "in", rows: 2, maxlength: 1000, placeholder: AV.t("Comentário para o aluno (opcional)") }, r.comentario || "");
    const save = h("button", { class: "btn pri", type: "button" }, AV.t("Salvar nota"));
    const d = AV.dialog(r.nome, h("div", { class: "form" },
      h("ol", { class: "tm-qs tm-corr" }, qs.map((q, i) => {
        const a = (r.respostas || [])[i], v = (r.detalhe || [])[i];
        const cls = v == null ? "" : v >= 1 ? " ok" : v > 0 ? " meio" : " erro";
        return h("li", { class: "tm-q" + cls }, h("p", { class: "tm-enun" }, h("b", null, (i + 1) + ". "), q.enun),
          q.t === "mc" ? h("p", null, AV.t("Resposta:") + " " + (a == null ? "—" : L[a] + ") " + q.ops[a]) + " · " + AV.t("Correta:") + " " + L[q.cor]) :
          q.t === "vf" ? h("p", null, q.itens.map((it, k) => h("span", { class: "tm-vf-c" + (Array.isArray(a) && a[k] === q.resp[k] ? " ok" : " erro") }, (Array.isArray(a) && a[k] != null ? (a[k] ? "V" : "F") : "—") + " · " + it))) :
          h("div", null, h("p", { class: "tm-aberta" }, a || "—"), q.resp ? h("p", { class: "small muted" }, AV.t("Resposta esperada:") + " " + q.resp) : null));
      })),
      h("label", { class: "f" }, AV.t("Nota final (0 a 10)"), nota), h("label", { class: "f" }, AV.t("Comentário"), com),
      h("div", { class: "row end" }, h("button", { class: "btn ghost sm danger", type: "button", onclick: async () => { if (!confirm(AV.t("Apagar a resposta deste aluno?"))) return; try { await T.apagarResposta(r.id); d.close(); recarregar(); } catch (e) { AV.toast(msg(e)); } } }, AV.icon("trash"), AV.t("Apagar")), save)));
    save.onclick = async () => {
      const n = nota.value === "" ? null : Math.max(0, Math.min(10, Math.round(Number(nota.value) * 10) / 10));
      AV.busy(save, true);
      try { await T.avaliar(r.id, n, com.value.trim()); d.close(); AV.toast(AV.t("Nota salva.")); recarregar(); } catch (e) { AV.toast(msg(e)); AV.busy(save, false); }
    };
  }

  /* ---------- escolas e redes: #escola ---------- */
  AV.views.escola = {
    title: "Escola ou rede", nav: "escola",
    render(main, arg) {
      const wrap = h("div", { class: "wrap tm-escola" }); main.appendChild(wrap);
      const head = h("div", { class: "tm-head" }, h("h1", null, AV.t("Escola ou rede")),
        h("p", { class: "muted" }, AV.t("Reúna os professores da escola ou da rede de ensino, acompanhe o uso da plataforma e os resultados das tarefas em um só painel. O gestor vê números gerais, nunca o conteúdo dos materiais de cada professor.")));
      wrap.append(head);
      if (!T.available()) {
        T.cloud().catch(() => false).then((cloud) => wrap.append(h("p", { class: "note info" }, cloud ? AV.t("Entre na sua conta AulaViva para criar ou entrar em uma escola ou rede.") : AV.t("Escolas e redes funcionam no site oficial:") + " " + SITE),
          h("p", null, h("a", { class: "btn", href: "planos.html#escolas" }, AV.t("Conhecer o plano para escolas e redes")))));
        return;
      }
      const body = h("div", null, h("div", { class: "empty" }, h("span", { class: "spin" })));
      wrap.append(body);
      const load = () => T.orgs().then((os) => { body.textContent = ""; const o = arg && os.find((x) => x.id === arg); o && o.papel === "gestor" ? painel(body, o, load) : orgsUI(body, os, load); }).catch((e) => { body.textContent = msg(e); });
      load();
    }
  };
  function orgsUI(body, os, load) {
    if (os.length) body.append(h("h2", null, AV.t("Minhas escolas e redes")), h("ul", { class: "tm-list" }, os.map((o) => h("li", null,
      h(o.papel === "gestor" ? "a" : "div", { class: "tm-item", href: o.papel === "gestor" ? "#escola/" + o.id : null },
        h("span", { class: "tm-item-code" }, AV.t(o.tipo === "rede" ? "Rede" : "Escola")),
        h("span", { class: "tm-item-t" }, h("b", { "data-notr": "" }, o.nome), h("small", null, AV.t(o.papel === "gestor" ? "Você é gestor(a)" : "Você é professor(a)") + " · " + o.membros + " " + AV.t(Number(o.membros) === 1 ? "membro" : "membros"))),
        o.papel === "gestor" ? h("span", { class: "chip mine" }, AV.t("Abrir painel")) : h("button", { class: "btn ghost sm", type: "button", onclick: async () => { if (!confirm(AV.t("Sair desta escola ou rede?"))) return; try { await T.removerMembro(o.id, AV.Conta.userId()); load(); } catch (e) { AV.toast(msg(e)); } } }, AV.t("Sair")))))));
    const conv = h("input", { class: "in", id: "org-convite", maxlength: 8, autocapitalize: "characters", placeholder: "ABCD2345", "aria-label": AV.t("Código de convite") });
    const nome = h("input", { class: "in", id: "org-nome", maxlength: 160, placeholder: AV.t("ex.: Escola Municipal Ipê"), "aria-label": AV.t("Nome da escola ou rede") });
    const tipo = h("select", { class: "in", id: "org-tipo", "aria-label": AV.t("Tipo") }, h("option", { value: "escola" }, AV.t("Escola")), h("option", { value: "rede" }, AV.t("Rede de ensino (secretaria)")));
    const st = h("p", { class: "tm-err", role: "alert" });
    const entrar = h("button", { class: "btn", type: "button", id: "org-entrar" }, AV.t("Entrar"));
    const criar = h("button", { class: "btn pri", type: "button", id: "org-criar" }, AV.t("Criar e ser gestor(a)"));
    entrar.onclick = async () => { st.textContent = ""; const c = conv.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (c.length !== 8) { st.textContent = AV.t("O convite tem 8 letras e números."); return; } AV.busy(entrar, true); try { const o = await T.entrarOrg(c); AV.toast(AV.t("Você entrou em") + " " + o.nome + "."); load(); } catch (e) { st.textContent = msg(e); AV.busy(entrar, false); } };
    criar.onclick = async () => { st.textContent = ""; if (nome.value.trim().length < 2) { nome.focus(); return; } AV.busy(criar, true); try { const o = await T.criarOrg(nome.value.trim(), tipo.value); location.hash = "#escola/" + o.id; } catch (e) { st.textContent = msg(e); AV.busy(criar, false); } };
    body.append(h("div", { class: "tm-cols" },
      h("section", { class: "card" }, h("h2", null, AV.t("Sou professor(a)")), h("p", { class: "muted" }, AV.t("Recebeu um código de convite da coordenação? Digite aqui.")), conv, h("div", { class: "row end" }, entrar)),
      h("section", { class: "card" }, h("h2", null, AV.t("Sou gestor(a)")), h("p", { class: "muted" }, AV.t("Crie a escola ou a rede e convide os professores com um código.")), nome, tipo, h("div", { class: "row end" }, criar))), st);
  }
  function painel(body, o, load) {
    body.append(h("div", { class: "empty" }, h("span", { class: "spin" })));
    T.painel(o.id).then((p) => {
      body.textContent = "";
      const ms = p.membros || [], ts = p.tarefas || [];
      const notas = ts.filter((x) => x.media != null);
      const media = notas.length ? notas.reduce((a, b) => a + Number(b.media) * Number(b.respostas), 0) / Math.max(1, notas.reduce((a, b) => a + Number(b.respostas), 0)) : null;
      const ativos = ms.filter((m) => m.ultimo_acesso && Date.now() - new Date(m.ultimo_acesso) < 30 * 864e5).length;
      const conv = h("span", { class: "tm-big", id: "org-codigo", "data-notr": "" }, p.org.convite);
      body.append(h("p", null, h("a", { class: "btn ghost sm", href: "#escola" }, AV.icon("back"), AV.t("Minhas escolas e redes"))),
        h("div", { class: "tm-head" }, h("p", { class: "kicker" }, AV.t(p.org.tipo === "rede" ? "Painel da rede" : "Painel da escola")), h("h1", { "data-notr": "" }, p.org.nome)),
        h("section", { class: "card tm-code" }, h("p", { class: "kicker" }, AV.t("Convite para professores")), conv,
          h("p", { class: "small muted" }, AV.t("Os professores entram em Escola ou rede, no menu, e digitam este código.")),
          h("div", { class: "row" }, h("button", { class: "btn sm pri", type: "button", onclick: () => AV.copy(p.org.convite) }, AV.icon("copy"), AV.t("Copiar código")),
            h("button", { class: "btn sm", type: "button", onclick: async () => { if (!confirm(AV.t("Trocar o código? O antigo deixa de funcionar."))) return; try { conv.textContent = await T.trocarConvite(o.id); } catch (e) { AV.toast(msg(e)); } } }, AV.icon("refresh"), AV.t("Trocar código")))),
        h("div", { class: "tm-stats" }, stat(ms.length, AV.t("professores e gestores")), stat(ativos, AV.t("ativos nos últimos 30 dias")),
          stat(ms.reduce((a, m) => a + Number(m.tarefas || 0), 0), AV.t("tarefas enviadas")), stat(ms.reduce((a, m) => a + Number(m.respostas || 0), 0), AV.t("respostas de alunos")), stat(fmt(media), AV.t("média geral"))),
        h("h2", null, AV.t("Professores")),
        h("div", { class: "tm-table-wrap" }, h("table", { class: "tm-table", id: "org-membros" },
          h("thead", null, h("tr", null, ["Nome", "Papel", "Tarefas", "Respostas", "Média", "Links publicados", "Último acesso", ""].map((x) => h("th", { scope: "col" }, AV.t(x))))),
          h("tbody", null, ms.map((m) => {
            const eu = m.usuario === AV.Conta.userId();
            return h("tr", null, h("td", { "data-notr": "" }, m.nome, m.escola ? h("small", { class: "muted" }, " · " + m.escola) : null),
              h("td", null, AV.t(m.papel === "gestor" ? "Gestor(a)" : "Professor(a)")), h("td", null, m.tarefas), h("td", null, m.respostas), h("td", null, fmt(m.media)), h("td", null, m.compartilhados),
              h("td", null, m.ultimo_acesso ? when(m.ultimo_acesso) : "—"),
              h("td", null, eu ? null : h("span", { class: "row", style: { gap: "4px", flexWrap: "nowrap" } },
                h("button", { class: "btn ghost sm", type: "button", onclick: async () => { try { await T.papel(o.id, m.usuario, m.papel === "gestor" ? "professor" : "gestor"); load(); } catch (e) { AV.toast(msg(e)); } } }, AV.t(m.papel === "gestor" ? "Tornar professor(a)" : "Tornar gestor(a)")),
                h("button", { class: "btn ghost sm danger", type: "button", onclick: async () => { if (!confirm(AV.t("Remover este professor da escola ou rede?"))) return; try { await T.removerMembro(o.id, m.usuario); load(); } catch (e) { AV.toast(msg(e)); } } }, AV.t("Remover")))));
          })))),
        h("h2", null, AV.t("Tarefas recentes")),
        ts.length ? h("div", { class: "tm-table-wrap" }, h("table", { class: "tm-table" },
          h("thead", null, h("tr", null, ["Tarefa", "Professor(a)", "Questões", "Respostas", "Média", "Data"].map((x) => h("th", { scope: "col" }, AV.t(x))))),
          h("tbody", null, ts.map((x) => h("tr", null, h("td", { "data-notr": "" }, x.titulo), h("td", null, x.professor), h("td", null, x.questoes), h("td", null, x.respostas), h("td", null, fmt(x.media)), h("td", null, when(x.criado_em)))))))
          : h("p", { class: "muted" }, AV.t("Os professores ainda não enviaram tarefas.")));
    }).catch((e) => { body.textContent = msg(e); });
  }
})(globalThis.AV = globalThis.AV || {});
