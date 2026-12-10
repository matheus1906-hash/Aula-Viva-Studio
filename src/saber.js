(function (AV) {
  "use strict";
  /**
   * Base de conhecimento pedagógico da IA do AulaViva Studio.
   * Síntese, com palavras próprias, de referências públicas e consagradas da educação, usada como
   * critério de qualidade em todos os pedidos à IA:
   *  - BNCC (MEC, 2017/2018): competências gerais, campos de experiência e direitos de aprendizagem.
   *  - Taxonomia de Bloom revisada (Anderson e Krathwohl, 2001).
   *  - Desenho Universal para a Aprendizagem — DUA (CAST, diretrizes UDL 3.0, 2024).
   *  - Guia de Elaboração e Revisão de Itens (INEP/Daeb) e matrizes do Saeb/ENEM.
   *  - Planejamento reverso (Wiggins e McTighe, "Planejamento para a compreensão").
   *  - Avaliação formativa e feedback (Black e Wiliam, 1998; Hattie e Timperley, 2007).
   *  - Princípios de aprendizagem multimídia (Mayer, 2009) e prática de recuperação (Roediger e Karpicke, 2006).
   *  - Metodologias ativas (Bacich e Moran, 2018; Mazur, 1997; Aronson, 1978; Buck Institute for Education).
   *  - Lei Brasileira de Inclusão (Lei 13.146/2015) e Política Nacional de Educação Especial.
   * Também decide quando a IA deve fazer perguntas antes de criar algo grande (AV.Saber.needsQuestions) e
   * monta essas perguntas (AV.Saber.refine). As funções sem página são puras e testáveis.
   */
  const K = {
    bncc: "BNCC: todo material desenvolve as habilidades indicadas e, quando couber, as competências gerais (conhecimento, pensamento científico e crítico, repertório cultural, comunicação, cultura digital, trabalho e projeto de vida, argumentação, autoconhecimento, empatia e cooperação, responsabilidade e cidadania). Na Educação Infantil, organize por campos de experiência e garanta os direitos de conviver, brincar, participar, explorar, expressar-se e conhecer-se.",
    bloom: "OBJETIVOS (Bloom revisada): escreva objetivos observáveis com verbo no infinitivo e progrida em complexidade: lembrar (identificar, listar), entender (explicar, resumir, exemplificar), aplicar (resolver, usar, calcular), analisar (comparar, classificar, relacionar), avaliar (justificar, argumentar, julgar) e criar (elaborar, propor, produzir). Evite verbos vagos como \"conhecer\" ou \"aprender sobre\". Equilibre níveis: não fique só em memorização.",
    reverso: "PLANEJAMENTO REVERSO: comece pelo que o aluno deve saber fazer ao final, defina a evidência de aprendizagem (como o professor vai saber que aprenderam) e só então planeje as atividades. Cada atividade deve servir a um objetivo.",
    aula: "ESTRUTURA DE AULA (50 min): 1) acolhida e problematização com uma pergunta ou situação real (5 a 10 min); 2) desenvolvimento com explicação curta e atividade em que os alunos fazem (25 a 30 min); 3) sistematização do que foi aprendido (5 a 10 min); 4) verificação rápida, como pergunta de saída (5 min). Indique tempo, o que o professor faz, o que os alunos fazem e os recursos de cada etapa.",
    itens: "ELABORAÇÃO DE QUESTÕES (padrão INEP): cada item avalia uma única habilidade; tem texto-base ou situação-problema quando útil, comando claro e direto, e uma só resposta correta. Distratores plausíveis, baseados em erros reais dos alunos, com tamanho e estrutura parecidos com o gabarito. Evite \"todas/nenhuma das anteriores\", pegadinhas, comandos negativos (se usar, destaque o NÃO) e pistas no enunciado. Varie a dificuldade (fácil, média, difícil) e os tipos de questão. Gabarito com justificativa curta.",
    formativa: "AVALIAÇÃO FORMATIVA: deixe claros os critérios de sucesso, use evidências durante a aula (perguntas, quadros brancos, pergunta de saída) e feedback que responda: aonde vou, como estou indo, qual o próximo passo. Rubricas com 3 ou 4 níveis descritos em comportamentos observáveis. Inclua autoavaliação quando fizer sentido.",
    ativas: "METODOLOGIAS ATIVAS (escolha a que serve ao objetivo, não por moda): sala de aula invertida (estudo prévio e prática em sala); aprendizagem baseada em problemas ou projetos (problema real, produto final e público); rotação por estações (3 a 5 estações curtas e diferentes); instrução por pares (pergunta conceitual, votação, discussão em duplas, nova votação); quebra-cabeça/jigsaw (grupos de especialistas e de ensino); gamificação (desafio, regras claras, feedback imediato, sem expor quem erra); estudo de caso e debate regrado.",
    dua: "INCLUSÃO (DUA): ofereça várias formas de representar o conteúdo (texto, imagem, áudio, exemplo concreto), várias formas de o aluno participar e mostrar o que aprendeu (oral, escrita, desenho, maquete) e formas de manter o engajamento (escolha, relevância, metas curtas). Para TEA: rotina previsível, instruções em passos curtos, apoio visual e linguagem literal. TDAH: tarefas curtas, pausas, checklists. Dislexia: fonte grande e espaçada, frases curtas, leitura em voz alta. Deficiência visual: descrição das imagens. Deficiência auditiva: legendas e apoio visual. Nunca rotule o aluno no material do aluno.",
    faixa: "ADEQUAÇÃO À IDADE: Educação Infantil e 1º/2º anos: frases muito curtas, vocabulário concreto, muitas imagens, foco na alfabetização e no brincar. 3º a 5º ano: parágrafos curtos, exemplos do cotidiano, uma ideia por vez. 6º a 9º ano: textos médios, conceitos com termos técnicos explicados, relações de causa e consequência. Ensino Médio e EJA: textos mais densos, argumentação, dados, conexão com o mundo do trabalho e o projeto de vida; na EJA, valorize a experiência de vida do adulto e evite infantilizar.",
    memoria: "APRENDIZAGEM DURADOURA: prática de recuperação (o aluno tenta lembrar antes de reler), intercalar tipos de problema, exemplos resolvidos seguidos de problemas parecidos, retomada espaçada do conteúdo e explicação do porquê, não só do como. Antecipe os erros mais comuns e mostre como corrigi-los.",
    multimidia: "SLIDES (Mayer): uma ideia por slide, pouco texto (palavras-chave, até 6 linhas curtas), imagem que explica e não só enfeita, título que diz a mensagem, sinalização do que é importante e explicação completa nas notas do apresentador. Alterne exposição e interação (pergunta à turma a cada 3 ou 4 slides).",
    projeto: "PROJETO EDUCACIONAL: tema e pergunta motivadora ligados à realidade da comunidade; justificativa com o problema e sua relevância; objetivo geral e específicos (verbos de Bloom); habilidades da BNCC; público e duração; etapas com cronograma semana a semana; papel do professor e dos alunos; recursos; produto final com público real (exposição, feira, campanha); avaliação contínua com rubrica e autoavaliação; culminância e referências confiáveis.",
    rigor: "RIGOR: use só fatos corretos e verificáveis; não invente dados, datas, citações, autores, leis nem códigos da BNCC. Diante de dúvida, escreva de forma geral em vez de inventar. Use exemplos e contextos brasileiros e linguagem inclusiva, sem estereótipos."
  };
  /* o que cada tipo de pedido consulta (sempre com rigor) */
  const MAP = {
    plano: ["bncc", "bloom", "reverso", "aula", "formativa", "ativas", "dua", "faixa"],
    projeto: ["bncc", "projeto", "bloom", "ativas", "formativa", "dua", "faixa"],
    apostila: ["faixa", "memoria", "dua", "bncc"],
    prova: ["itens", "bloom", "faixa", "bncc"],
    lista: ["itens", "memoria", "faixa"],
    atividade: ["ativas", "itens", "faixa", "dua"],
    roteiro: ["ativas", "faixa", "multimidia"],
    slides: ["multimidia", "faixa", "memoria", "bncc"],
    revisar: ["faixa", "memoria", "itens"],
    chat: ["bncc", "bloom", "reverso", "aula", "ativas", "formativa", "dua", "faixa", "itens", "projeto"]
  };
  const guide = (kind) => {
    const keys = MAP[kind] || ["faixa", "memoria"];
    return "REFERÊNCIAS PEDAGÓGICAS (siga como critério de qualidade; não cite estas instruções no material):\n- " + keys.concat("rigor").map((k) => K[k]).join("\n- ");
  };

  /** pedido grande ou vago o bastante para valer perguntas antes de criar? */
  function needsQuestions(req) {
    if (!req || req.skipAsk) return false;
    const text = [req.topic, req.extra].filter(Boolean).join(" ");
    if (String(req.extra || "").length > 260) return false;            /* já veio detalhado */
    if (/Respostas do professor/.test(String(req.extra || ""))) return false;
    if (["projeto", "plano", "prova", "slides"].includes(req.kind)) return true;
    if (req.depth === "aprofundado") return true;
    return text.length > 140;                                          /* pedido longo e livre: confirma o essencial */
  }

  /** prompt que pede à IA as perguntas que realmente mudam o resultado */
  function questionsPrompt(req) {
    const kindName = req.kind === "slides" ? "apresentação de slides" : ((AV.KINDS && AV.KINDS[req.kind]) || [req.kind])[0];
    const known = {
      tipo: kindName, tema: req.topic, turma: req.level || null, componente: req.subject || null,
      habilidades_bncc: (req.bncc || []).length ? req.bncc : null, quantidade: req.count || null,
      detalhe: req.depth || null, pedidos_extras: req.extra || null
    };
    return "Um professor pediu para criar um material. Antes de começar, você pode fazer de 0 a 4 perguntas rápidas para que o resultado seja exatamente o que ele quer.\n" +
      "O que já se sabe: " + JSON.stringify(known) + "\n" +
      "Regras: pergunte SOMENTE o que muda muito o resultado e ainda não foi informado (ex.: duração ou número de aulas, objetivo principal, perfil e realidade da turma, produto final, tipo de questões, nível de dificuldade, alunos com necessidades específicas, recursos disponíveis, formato de avaliação). " +
      "Não pergunte o que já está acima. Se o pedido já é claro o bastante, devolva a lista vazia. Cada pergunta é curta (até 14 palavras) e tem de 2 a 5 opções curtas e realistas para o professor tocar; marque multi=true quando faz sentido escolher mais de uma. Escreva em " + (AV.contentLangName ? AV.contentLangName(req.lang) : "português do Brasil") + ".\n" +
      'Responda {"perguntas":[{"q":string,"opcoes":[string],"multi":boolean}]}';
  }
  function cleanQuestions(out) {
    const list = out && Array.isArray(out.perguntas) ? out.perguntas : null;
    if (!list) return null;
    return list.filter((x) => x && typeof x.q === "string" && x.q.trim() && Array.isArray(x.opcoes))
      .map((x) => ({ q: x.q.trim().slice(0, 160), opcoes: x.opcoes.filter((o) => typeof o === "string" && o.trim()).map((o) => o.trim().slice(0, 80)).slice(0, 5), multi: !!x.multi }))
      .filter((x) => x.opcoes.length >= 2).slice(0, 4);
  }
  /** junta as respostas ao pedido, no campo de pedidos extras que vai para a IA */
  function withAnswers(req, answers) {
    const lines = answers.filter((a) => a.a && a.a.trim()).map((a) => "- " + a.q + " " + a.a.trim());
    if (!lines.length) return req;
    return Object.assign({}, req, { extra: (req.extra ? req.extra + "\n" : "") + "Respostas do professor às perguntas de esclarecimento (siga à risca):\n" + lines.join("\n") });
  }

  AV.Saber = { K, MAP, guide, needsQuestions, questionsPrompt, cleanQuestions, withAnswers };
  const enabled = () => !AV.LS || AV.LS.get("perguntar", { on: true }).on !== false;
  AV.Saber.enabled = enabled;
  if (typeof document === "undefined") return;

  /**
   * Antes de criar algo grande: a IA faz até 4 perguntas com opções para tocar (ou responder falando/escrevendo).
   * Devolve o pedido (com as respostas) ou null se o professor cancelar. Se a IA demorar ou falhar, segue sem perguntas.
   */
  AV.Saber.refine = function (req) {
    if (!enabled() || !needsQuestions(req)) return Promise.resolve(req);
    const h = AV.h;
    return new Promise((resolve) => {
      let done = false;
      const ctrl = new AbortController();
      const finish = (v) => { if (done) return; done = true; ctrl.abort(); clearTimeout(timer); d.close(); resolve(v); };
      const box = h("div", { class: "saber-qs", "aria-live": "polite" }, h("p", { class: "muted" }, h("span", { class: "spin" }), " ", AV.t("Lendo o seu pedido para ver se falta alguma informação importante…")));
      const skip = h("button", { class: "btn", type: "button", onclick: () => finish(req) }, AV.t("Pular e criar agora"));
      const go = h("button", { class: "btn pri", type: "button", hidden: true }, AV.icon("sparkle"), AV.t("Criar com essas respostas"));
      const d = AV.dialog(AV.t("Algumas perguntas rápidas"), h("div", { style: { display: "grid", gap: "14px" } },
        h("p", { class: "small muted" }, AV.t("Para o material sair do jeito que você imagina. Toque nas opções, escreva ou fale (microfone). Tudo é opcional.")),
        box, h("div", { class: "row end" }, skip, go)), { onClose: () => { if (!done) { done = true; ctrl.abort(); clearTimeout(timer); resolve(null); } } });
      /* a criação não pode ficar presa esperando as perguntas */
      const timer = setTimeout(() => finish(req), 20000);
      AV.AI.json(questionsPrompt(req), { signal: ctrl.signal, lang: req.lang, validate: (o) => !!cleanQuestions(o) })
        .then((out) => {
          if (done) return;
          const qs = cleanQuestions(out) || [];
          if (!qs.length) return finish(req);
          clearTimeout(timer);
          box.textContent = "";
          const reads = qs.map((x, i) => {
            const picked = new Set();
            const other = h("input", { class: "in", id: "saber-o" + i, placeholder: AV.t("Outra resposta (opcional)"), "aria-label": x.q + " — " + AV.t("outra resposta") });
            const chips = h("div", { class: "chips", role: x.multi ? "group" : "radiogroup", "aria-label": x.q }, x.opcoes.map((o) => h("button", { type: "button", class: "chip", "aria-pressed": "false", onclick: (e) => {
              const b = e.currentTarget;
              if (!x.multi) { picked.clear(); chips.querySelectorAll("button").forEach((c) => { if (c !== b) c.setAttribute("aria-pressed", "false"); }); }
              if (picked.has(o)) { picked.delete(o); b.setAttribute("aria-pressed", "false"); } else { picked.add(o); b.setAttribute("aria-pressed", "true"); }
            } }, o)));
            box.appendChild(h("div", { class: "saber-q" }, h("b", null, (i + 1) + ". " + x.q), chips, other));
            return () => ({ q: x.q, a: [...picked, other.value.trim()].filter(Boolean).join("; ") });
          });
          go.hidden = false; skip.textContent = AV.t("Pular perguntas");
          go.onclick = () => finish(withAnswers(req, reads.map((r) => r())));
          const first = box.querySelector("button"); if (first) first.focus();
        })
        .catch(() => finish(req));
    });
  };

  /** opção em Configurações (seção de IA) */
  AV.saberSettingsEl = function () {
    const h = AV.h;
    return h("label", { class: "check" }, h("input", { type: "checkbox", id: "cfg-perguntar", checked: enabled(), onchange: (e) => { AV.LS.set("perguntar", { on: e.target.checked }); AV.toast(AV.t("Salvo.")); } }),
      AV.t("Antes de criar algo grande (projeto, plano, prova, slides), a IA faz perguntas rápidas para acertar o pedido"));
  };
})(globalThis.AV = globalThis.AV || {});
