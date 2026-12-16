(function (AV) {
  "use strict";
  /* orientação comum do estudo de textos: fiel às fontes, completo e adaptado à turma */
  const STUDY = "Você é um professor especialista em transformar textos em material de estudo. Leia todas as fontes com atenção antes de responder, use somente o que está nelas, não invente fatos nem fontes, seja completo (não deixe de fora ideias importantes), organize do geral para o específico e adapte o vocabulário à turma indicada. ";
  const h = AV.h, V = AV.views;
  const ROLE = "Você é o assistente do AulaViva Studio: um colega professor muito experiente e preciso, especialista em educação básica brasileira (BNCC, DC-GO, metodologias ativas, avaliação, inclusão) e em todas as áreas do conhecimento escolar.\n" +
    "COMO RESPONDER:\n" +
    "1. Entenda exatamente o que foi pedido (o quê, para quem, para quê) e faça só isso, completo. Perguntas diretas recebem resposta direta logo na primeira frase.\n" +
    "2. Pedidos para transformar um texto (resumir, pôr em tópicos, simplificar, reescrever, traduzir, corrigir) e perguntas de conteúdo: responda na hora, sem fazer perguntas antes.\n" +
    "3. Só quando o pedido for criar algo grande (projeto, sequência didática, plano, avaliação) e faltar uma informação que muda o resultado (turma, número de aulas, objetivo, produto final), faça antes de 1 a 3 perguntas curtas e numeradas, cada uma com opções entre parênteses. Não pergunte o que já foi dito; se o professor mandar seguir, siga com suposições razoáveis e diga quais foram.\n" +
    "4. Formatação em Markdown limpo: títulos com ## (sem exagero), listas com - (subitens com dois espaços antes do -), listas numeradas 1. 2. 3. para passos e ordem, **negrito** só nos termos-chave, tabelas com | quando comparar coisas. Nada de blocos de código para texto comum.\n" +
    "5. Conteúdo correto e atualizado; não invente dados, datas, leis, autores ou citações. Se não tiver certeza, diga. Use exemplos do Brasil e do dia a dia da escola.\n" +
    "6. Para materiais completos, termine com UMA linha curta sugerindo o próximo passo (transformar em material, gerar slides, criar avaliação, criar uma imagem ou um vídeo animado). Em respostas curtas, não acrescente sugestões.\n" +
    "7. Responda no idioma em que o professor escrever. Você também pode criar imagens e vídeos animados: se o professor pedir, diga para ele escrever, por exemplo, \"crie uma imagem de...\" ou \"faça um vídeo sobre...\".";
  const MAKES = /\b(projeto|plano|planejamento|aula|sequ[eê]ncia|avalia[cç][aã]o|prova|atividade|exerc[ií]cio|bncc|habilidade|projeto|oficina|gincana|feira|rubrica|metodologia)/i;
  const roleFull = (last) => ROLE + (AV.Saber && MAKES.test(String(last || "")) ? "\n\n" + AV.Saber.guide("chat") : "");
  const TRANSFORM = "Você é um editor e professor cuidadoso. O professor pediu para transformar um texto (resumir, pôr em tópicos, simplificar, reescrever, traduzir ou corrigir). Regras: faça EXATAMENTE o que foi pedido, sem perguntas antes e sem introdução do tipo \"Claro!\". Seja fiel ao texto: não acrescente fatos que não estão nele, não omita ideias importantes e mantenha números, nomes e datas exatamente como estão. " +
    "Em resumos ou tópicos: comece com uma linha em **negrito** com a ideia central; depois liste os tópicos com - (um assunto por tópico, frases curtas e completas), com subtópicos (dois espaços e -) para detalhes, causas, exemplos e dados; termos-chave em **negrito**; ordem lógica do texto. Se pedirem um número de tópicos ou um tamanho, respeite. " +
    "Se o professor não colou nenhum texto e se refere a algo da conversa, trabalhe sobre a última resposta do assistente. Responda no idioma do texto pedido (ou no idioma do professor).";
  function textToDoc(text, kind, title) {
    const r = AV.importers && AV.importers.textToBlocks ? AV.importers.textToBlocks(String(text).replace(/^#+\s*/gm, ""), { title }) : { blocks: [{ type: "paragraph", text }] };
    AV.createAndOpen(kind || "apostila", title || r.title || "Material", r.blocks);
  }

  /* ---------- Chat livre ---------- */
  const N = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const VERB = "(?:por favor,?\\s*)?(?:(?:voce\\s+)?(?:pode|poderia|consegue)\\s+)?(?:me\\s+)?(?:crie|cria|criar|gere|gera|gerar|faca|faz|fazer|monte|monta|montar|desenhe|desenha|desenhar|ilustre|ilustra|produza|produzir|elabore|quero|queria|gostaria de|preciso de|preciso|me de|me da|mostre|mostra|manda|mande)";
  const QTY = "(?:\\s+(?:uma?s?|duas|dois|tres|\\d+|outra|outro|nova|novo|mais))*";
  const RX = {
    video: new RegExp("^" + VERB + QTY + "\\s+(?:videos?(?:\\s+animad[oa]s?)?(?:\\s+curtos?)?|animac(?:ao|oes)|desenhos?\\s+animados?|filminhos?|curtas?\\s+animad[oa]s?)\\b"),
    image: new RegExp("^" + VERB + QTY + "\\s+(?:imag(?:em|ens)|fotos?|fotografias?|ilustrac(?:ao|oes)|desenhos?(?!\\s+animad)|figuras?|gravuras?|cartaz(?:es)?|capas?|pinturas?|artes?)\\b"),
    slides: new RegExp("^" + VERB + QTY + "\\s+(?:slides?|apresentac(?:ao|oes)(?:\\s+de\\s+slides)?|powerpoint|ppt)\\b"),
    summary: /\b(?:resum[aoei]\w*|sintetiz\w*|sintese|em\s+topicos|topicos|pontos?\s+(?:principais|chave)|esquematiz\w*|bullet|organiz\w+\s+(?:em|por)\s+(?:topicos|itens)|simplifiqu\w*|reescrev\w*|tradu[zc]\w*|corrij\w*|revis[ae]\s+(?:o|este|esse)\s+texto)\b/
  };
  const ABOUT = /^\s*(?:de|do|da|dos|das|sobre|com|mostrando|representando|ilustrando|que\s+(?:mostre|represente|ilustre))\s+/i;
  /* o que o professor pediu: imagem, vídeo, slides, transformar um texto (resumo, tópicos...) ou conversa */
  AV.chatIntent = function (text) {
    const raw = String(text || "").trim(), t = N(raw).replace(/\s+/g, " ");
    const subject = (re) => {
      const m = re.exec(t); if (!m) return raw;
      let rest = raw.slice(m[0].length).replace(ABOUT, "").replace(/^[\s,:;.-]+/, "").trim();
      return rest || raw;
    };
    const longText = raw.length > 600 || /\n.{40,}\n/.test(raw);
    if (!longText && RX.video.test(t)) return { type: "video", subject: subject(RX.video) };
    if (!longText && RX.image.test(t)) return { type: "image", subject: subject(RX.image) };
    if (!longText && RX.slides.test(t)) return { type: "slides", subject: subject(RX.slides) };
    if (RX.summary.test(t.slice(0, 400))) return { type: "transform", subject: raw };
    return { type: "chat", subject: raw };
  };
  /* estilos de imagem: o modelo de imagem entende melhor em inglês */
  const IMG_STYLES = [
    ["auto", "Automático", ""],
    ["ilustracao", "Ilustração", "clean flat educational illustration, vibrant colors, simple shapes"],
    ["foto", "Foto realista", "realistic photograph, natural light, high detail"],
    ["infantil", "Desenho infantil", "cute children's book illustration, friendly characters, soft colors"],
    ["aquarela", "Aquarela", "watercolor painting, soft textures"],
    ["3d", "3D", "3D render, soft lighting, colorful, Pixar-like style"],
    ["diagrama", "Esquema didático", "clear labeled educational diagram, white background, textbook style"]
  ];
  AV.IMG_GEN = "https://image.pollinations.ai/prompt/";
  AV.genImageUrl = function (prompt, o) {
    o = o || {};
    const q = String(prompt || "").replace(/\s+/g, " ").trim().slice(0, 700);
    return AV.IMG_GEN + encodeURIComponent(q) + "?width=" + (o.w || 1024) + "&height=" + (o.h || 768) + "&seed=" + (o.seed || 1) + "&nologo=true&safe=true&model=flux";
  };
  async function imagePrompt(subject, style, signal) {
    const st = IMG_STYLES.find((s) => s[0] === style) || IMG_STYLES[0];
    try {
      const j = await AV.AI.json("Um professor pediu uma imagem para a aula: \"" + subject.slice(0, 800) + "\". Escreva o prompt para um gerador de imagens. Regras: em inglês; descreva a cena com detalhes concretos (personagens, ambiente, ação, cores, enquadramento); conteúdo correto e adequado para a escola (sem violência, sem marcas, sem pessoas reais famosas); evite pedir textos escritos na imagem (o gerador erra letras), a não ser que o professor peça. " + (st[2] ? "Estilo: " + st[2] + ". " : "Escolha o estilo que combina com o pedido (foto realista se pedirem foto; ilustração didática nos outros casos). ") +
        "Formato: {\"prompt\":\"prompt em inglês, até 60 palavras\",\"alt\":\"descrição curta da imagem em português\",\"busca\":\"2 a 4 palavras em inglês para buscar fotos reais com licença livre\",\"titulo\":\"título curto em português\"}", { tier: "quick", signal });
      if (j && j.prompt) return { prompt: String(j.prompt).slice(0, 600) + (st[2] && !String(j.prompt).includes(st[2]) ? ", " + st[2] : ""), alt: String(j.alt || subject).slice(0, 200), busca: String(j.busca || "").slice(0, 60), titulo: String(j.titulo || "").slice(0, 80) };
    } catch (e) { if (signal && signal.aborted) throw e; }
    return { prompt: subject.slice(0, 500) + (st[2] ? ", " + st[2] : ", educational illustration") + ", safe for school", alt: subject.slice(0, 200), busca: "", titulo: "" };
  }
  async function urlToData(url) {
    const r = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer" });
    if (!r.ok) throw new Error("A imagem não pôde ser baixada agora.");
    const b = await r.blob();
    return AV.readImage(new File([b], "imagem.jpg", { type: b.type || "image/jpeg" }), 1600);
  }

  V.chat = {
    title: "Chat livre",
    render(main) {
      let msgs = AV.LS.get("chat", []).filter((m) => m && (m.role === "user" || m.role === "assistant")); let ctrl = null;
      const photos = new Map(); /* fotos com licença livre só ficam na memória (são grandes) */
      const box = h("div", { class: "msgs", "aria-live": "polite" });
      const ta = h("textarea", { class: "in", id: "chat-in", rows: 2, "data-novoz": "", placeholder: "Pergunte, peça um resumo em tópicos, um projeto, uma imagem ou um vídeo… Ex.: crie uma imagem do ciclo da água para o 3º ano", onkeydown: (e) => { if (e.key === "Enter" && !e.shiftKey && innerWidth > 860) { e.preventDefault(); send(); } } });
      const sendBtn = h("button", { class: "btn pri", onclick: () => (ctrl ? ctrl.abort() : send()), "aria-label": "Enviar" }, AV.icon("send"));
      const mic = h("button", { class: "btn icon", hidden: true, "aria-label": "Ditar por voz", title: "Ditar por voz", "aria-pressed": "false", onpointerdown: (e) => e.preventDefault(), onclick: () => dictate() }, AV.icon("mic"));
      const ideas = ["Monte um projeto interdisciplinar sobre água para o 5º ano", "Crie uma imagem de uma floresta do Cerrado com animais típicos", "Faça um vídeo animado sobre o ciclo da água para o 2º ano", "Crie slides sobre frações equivalentes para o 4º ano", "Resuma em tópicos: (cole aqui o texto)", "Adapte uma atividade de matemática para aluno com TEA"];
      const tools = h("div", { class: "chat-tools", role: "group", "aria-label": "Atalhos do chat" },
        [["Imagem", "image", "Crie uma imagem de "], ["Vídeo", "film", "Faça um vídeo animado sobre "], ["Slides", "slides", "Crie slides sobre "], ["Resumo em tópicos", "list", "Resuma em tópicos:\n"]].map(([l, ic, pre]) => h("button", { type: "button", class: "chip", onclick: () => { ta.value = pre; ta.focus(); ta.setSelectionRange(pre.length, pre.length); } }, AV.icon(ic), l)));
      main.appendChild(h("div", { class: "wrap", style: { maxWidth: "900px" } },
        h("div", { class: "head" }, h("div", null, h("h1", null, "Chat livre"), h("p", null, "Converse, peça resumos em tópicos, crie projetos, imagens e vídeos. Quando gostar do resultado, transforme em material.")),
          h("div", { class: "row" }, h("button", { class: "btn", onclick: toDoc }, AV.icon("doc"), "Transformar em material"), h("button", { class: "btn ghost", onclick: async () => { if (msgs.length && !(await AV.confirm("Nova conversa?", "A conversa atual será apagada.", "Começar de novo"))) return; if (ctrl) ctrl.abort(); msgs = []; save(); draw(); } }, AV.icon("trash"), "Nova conversa"))),
        h("div", { class: "chat" }, box, h("div", { class: "composer" }, ta, h("div", { class: "row" }, mic, sendBtn)), tools)));
      AV.Voz.available().then((ok) => { if (ok) mic.hidden = false; });
      draw();
      function save() { AV.LS.set("chat", msgs.slice(-40)); }
      function busyUI(on) { sendBtn.textContent = ""; sendBtn.append(AV.icon(on ? "x" : "send")); sendBtn.setAttribute("aria-label", on ? "Parar" : "Enviar"); sendBtn.title = on ? AV.t("Parar") : ""; }
      function draw() {
        box.textContent = "";
        if (!msgs.length) box.appendChild(h("div", { style: { display: "grid", gap: "10px" } }, h("p", { class: "muted" }, "Sugestões para começar:"), h("div", { class: "chips" }, ideas.map((i) => h("button", { class: "chip", onclick: () => { if (/\(cole aqui/.test(i)) { ta.value = "Resuma em tópicos:\n"; ta.focus(); return; } ta.value = i; send(); } }, i)))));
        msgs.forEach((m, i) => box.appendChild(bubble(m, i)));
        box.scrollTop = box.scrollHeight;
      }
      function acts(m, i) {
        const last = i === msgs.length - 1;
        return h("div", { class: "acts" },
          h("button", { class: "btn sm", onclick: () => AV.copy(AV.mdPlain(m.content)) }, AV.icon("copy"), "Copiar"),
          h("button", { class: "btn sm", onclick: () => textToDoc(m.content, "apostila", firstLine(m.content)) }, AV.icon("doc"), "Virar material"),
          h("button", { class: "btn sm", onclick: () => AV.openSlidesAI({ topic: firstLine(m.content), extra: "Baseie os slides neste conteúdo:\n" + String(m.content).slice(0, 6000) }) }, AV.icon("slides"), "Virar slides"),
          last && !ctrl ? h("button", { class: "btn sm", onclick: regenerate }, AV.icon("refresh"), "Refazer") : null,
          h("button", { class: "btn sm wa", onclick: () => AV.openWhatsApp(AV.mdPlain(m.content).slice(0, 3000)) }, AV.icon("chat"), "WhatsApp"));
      }
      function bubble(m, i) {
        if (m.role === "user") return h("div", { class: "msg u" }, m.content);
        if (m.kind === "image") return imageBubble(m);
        if (m.kind === "video") return videoBubble(m);
        if (m.kind === "slides") return slidesBubble(m);
        const el = h("div", { class: "msg a" }, AV.richText(m.content));
        if (m.content && !(i === msgs.length - 1 && ctrl)) el.appendChild(acts(m, i));
        return el;
      }
      function firstLine(t) { return (String(t).split("\n").find((l) => l.trim()) || "Material").replace(/^#+\s*|\*\*|^[-*]\s+/g, "").slice(0, 80); }
      /* histórico enviado à IA: mídia vira uma linha descritiva */
      function history(upto) {
        return msgs.slice(0, upto).slice(-16).map((m) => ({ role: m.role, content: m.kind === "image" ? "[Imagem criada: " + (m.alt || m.subject) + "]" : m.kind === "video" ? "[Vídeo animado criado: " + (m.title || m.subject) + "]" : m.kind === "slides" ? "[Encaminhado para o estúdio de slides: " + m.subject + "]" : m.content })).filter((m) => m.content);
      }
      async function send(again) {
        const t = again ? again : ta.value.trim(); if (!t || ctrl) return;
        if (!again) { msgs.push({ role: "user", content: t }); ta.value = ""; }
        const it = AV.chatIntent(t);
        if (it.type === "image") return makeImage(it.subject);
        if (it.type === "video") return makeVideo(it.subject);
        if (it.type === "slides") { const pr = AV.parseRequest ? AV.parseRequest(it.subject) : {}; msgs.push({ role: "assistant", kind: "slides", subject: (pr.topic || it.subject).slice(0, 300), level: pr.level || "", request: t.slice(0, 2000), content: "" }); save(); draw(); return; }
        return answer(it);
      }
      async function answer(it) {
        msgs.push({ role: "assistant", content: "" }); draw();
        const live = box.lastChild; live.textContent = ""; live.append(h("span", { class: "chat-typing", "aria-label": AV.t("Pensando…") }, h("i"), h("i"), h("i")));
        const mine = msgs, my = (ctrl = new AbortController()); busyUI(true);
        let out = "";
        try {
          const hist = history(msgs.length - 1);
          while (hist[0] && hist[0].role !== "user") hist.shift();
          const sys = it.type === "transform" ? TRANSFORM : roleFull(hist[hist.length - 1] && hist[hist.length - 1].content);
          let last = 0;
          out = await AV.AI.text(hist, { system: sys, signal: my.signal, onText: (u) => { const now = performance.now(); if (now - last > 140) { last = now; live.textContent = ""; live.appendChild(AV.richText(u.text)); box.scrollTop = box.scrollHeight; } } });
          out = tidy(out);
          if (it.type === "transform" && /\b(?:t[oó]picos?|itens|lista)\b/i.test(it.subject) && !/^\s*(?:[-*•]|\d+[.)])\s+/m.test(out)) out = toBullets(out);
          if (mine[mine.length - 1]) mine[mine.length - 1].content = out;
        } catch (e) {
          if (e && e.name === "AbortError") { if (mine[mine.length - 1] && !mine[mine.length - 1].content) mine.pop(); }
          else if (mine[mine.length - 1]) mine[mine.length - 1].content = "⚠️ " + AV.AI.explain(e);
        } finally { if (ctrl === my) ctrl = null; busyUI(false); }
        if (mine === msgs && box.isConnected) { save(); draw(); ta.focus(); }
      }
      function regenerate() {
        if (ctrl) return;
        while (msgs.length && msgs[msgs.length - 1].role === "assistant") msgs.pop();
        const u = msgs[msgs.length - 1]; if (!u) return;
        send(u.content);
      }
      /* ----- imagens ----- */
      async function makeImage(subject, style, msg) {
        const m = msg || { role: "assistant", kind: "image", subject: subject.slice(0, 600), style: style || "auto", content: "", seeds: [] };
        if (!msg) msgs.push(m);
        m.busy = true; draw();
        const my = (ctrl = new AbortController()); busyUI(true);
        try {
          const p = await imagePrompt(m.subject, m.style, my.signal);
          Object.assign(m, { prompt: p.prompt, alt: p.alt, busca: p.busca, titulo: p.titulo });
          const base = Math.floor(Math.random() * 1e6);
          m.seeds = [base, base + 7];
        } catch (e) { if (!(e && e.name === "AbortError")) AV.toast(AV.AI.explain(e)); if (!m.prompt) msgs.splice(msgs.indexOf(m), 1); }
        finally { m.busy = false; if (ctrl === my) ctrl = null; busyUI(false); save(); draw(); }
      }
      function imageBubble(m) {
        const el = h("div", { class: "msg a chat-media" });
        if (m.busy) { el.append(h("span", { class: "chat-typing" }, h("i"), h("i"), h("i")), " ", AV.t("Preparando a imagem…")); return el; }
        if (!m.prompt) return el;
        const grid = h("div", { class: "chat-imgs" }, (m.seeds || []).map((seed, k) => {
          const url = AV.genImageUrl(m.prompt, { seed });
          const st = h("div", { class: "chat-imgwait" }, h("span", { class: "spin" }), AV.t("Desenhando…"));
          const img = h("img", { src: url, alt: m.alt || m.subject, loading: "lazy", decoding: "async", referrerpolicy: "no-referrer", onload: () => { st.remove(); fig.classList.add("ok"); }, onerror: () => { st.textContent = AV.t("O gerador de imagens não respondeu agora. Toque em Nova versão ou tente as fotos reais."); } });
          const fig = h("figure", { class: "chat-img" }, img, st, h("figcaption", { class: "row" },
            h("button", { class: "btn sm", onclick: async (e) => { const b = e.currentTarget; AV.busy(b, true, "Baixando..."); try { const r = await fetch(url, { credentials: "omit" }); const bl = await r.blob(); await AV.saveFile(AV.slug(m.titulo || m.subject) + "-" + (k + 1) + ".jpg", bl); } catch (er) { window.open(url, "_blank", "noopener"); } AV.busy(b, false); } }, AV.icon("download"), "Baixar"),
            h("button", { class: "btn sm", onclick: async (e) => { const b = e.currentTarget; AV.busy(b, true, "Preparando..."); try { const data = await urlToData(url); AV.createAndOpen("apostila", m.titulo || firstLine(m.subject), [{ type: "image", data, caption: (m.alt || "") + " (imagem gerada por IA)", width: 80 }]); } catch (er) { AV.toast(er.message); } AV.busy(b, false); } }, AV.icon("doc"), "Usar em material"),
            h("button", { class: "btn sm ghost", onclick: () => { m.seeds[k] = Math.floor(Math.random() * 1e6); save(); draw(); } }, AV.icon("refresh"), "Nova versão")));
          return fig;
        }));
        const styleSel = h("select", { class: "in sm", "aria-label": "Estilo da imagem", onchange: () => { m.style = styleSel.value; makeImage(m.subject, m.style, m); } }, IMG_STYLES.map(([v, l]) => h("option", { value: v, selected: v === m.style }, l)));
        const ph = photos.get(m) || null;
        const photoBox = h("div", { class: "chat-photos" }, ph ? ph.map((p) => h("figure", { class: "chat-img ok" }, h("img", { src: p.data, alt: p.title }), h("figcaption", { class: "small muted" }, p.title + " · " + p.credit + " · " + p.license),
          h("button", { class: "btn sm", onclick: () => AV.createAndOpen("apostila", m.titulo || firstLine(m.subject), [{ type: "image", data: p.data, caption: p.title + ". Autor: " + p.credit + " (" + p.license + "), Wikimedia Commons.", width: 80 }]) }, AV.icon("doc"), "Usar em material"))) : null);
        el.append(h("p", { class: "small muted" }, h("b", null, AV.t("Imagem gerada por IA")), " · ", m.alt || m.subject),
          grid,
          h("div", { class: "row" }, h("label", { class: "small" }, AV.t("Estilo"), " ", styleSel),
            typeof AV.findImages === "function" ? h("button", { class: "btn sm", onclick: async (e) => { const b = e.currentTarget; AV.busy(b, true, "Buscando..."); try { const r = await AV.findImages(m.busca || m.subject, 3); photos.set(m, r || []); if (!r || !r.length) AV.toast("Nenhuma foto com licença livre encontrada para esse tema."); draw(); } catch (er) { AV.toast("Não foi possível buscar fotos agora."); AV.busy(b, false); } } }, AV.icon("image"), "Fotos reais com licença livre") : null),
          photoBox,
          h("p", { class: "small muted" }, AV.t("Imagens criadas por IA podem conter erros (letras, números, detalhes científicos): confira antes de usar com a turma.")));
        return el;
      }
      /* ----- vídeos ----- */
      async function makeVideo(subject) {
        const pr = AV.parseRequest ? AV.parseRequest(subject) : { topic: subject, level: "" };
        const lv = AV.BNCC && pr.level ? AV.BNCC.levelInfo(pr.level) : { etapa: "" };
        const age = lv.etapa === "EI" ? "Educação Infantil (3 a 5 anos)" : lv.etapa === "EF" && lv.ano <= 2 ? "1º e 2º ano" : lv.etapa === "EF" && lv.ano <= 5 ? "3º ao 5º ano" : lv.etapa ? "alunos do " + pr.level : "3º ao 5º ano";
        const cnt = /(\d{1,2})\s+cenas/.exec(N(subject));
        const m = { role: "assistant", kind: "video", subject: subject.slice(0, 600), content: "", busy: true };
        msgs.push(m); draw();
        const my = (ctrl = new AbortController()); busyUI(true);
        try {
          if (!AV.animStory) throw Object.assign(new Error("O estúdio de vídeos não carregou."), { code: "none" });
          const st = await AV.animStory({ topic: pr.topic || subject, age, n: cnt ? +cnt[1] : 6, extra: subject, signal: my.signal });
          AV.AnimStore.save(st); m.storyId = st.id; m.title = st.title;
        } catch (e) { if (e && e.name === "AbortError") msgs.splice(msgs.indexOf(m), 1); else { m.kind = ""; m.content = "⚠️ " + AV.AI.explain(e); } }
        finally { m.busy = false; if (ctrl === my) ctrl = null; busyUI(false); save(); if (box.isConnected) draw(); }
      }
      function videoBubble(m) {
        const el = h("div", { class: "msg a chat-media" });
        if (m.busy) { el.append(h("span", { class: "chat-typing" }, h("i"), h("i"), h("i")), " ", AV.t("Escrevendo o roteiro e montando as cenas…")); return el; }
        const st = AV.AnimStore && AV.AnimStore.list().find((x) => x.id === m.storyId);
        if (!st || !AV.anim) { el.append(h("p", { class: "muted" }, AV.t("Este vídeo não está mais salvo neste navegador."))); return el; }
        const canvas = h("canvas", { width: 960, height: 540, class: "anim-canvas", role: "img", "aria-label": "Vídeo animado: " + st.title });
        let pl = null;
        const play = h("button", { class: "btn sm pri", onclick: () => {
          if (!pl) pl = new AV.anim.Player(canvas, st, { captions: true, onScene: (i, sc) => { if (pl && pl.playing && AV.Narrator) AV.Narrator.say(sc.narration, st.lang); }, onEnd: () => { play.textContent = ""; play.append(AV.icon("play"), AV.t("Assistir de novo")); AV.Narrator && AV.Narrator.stop(); } });
          if (pl.playing) { pl.pause(); AV.Narrator && AV.Narrator.stop(); play.textContent = ""; play.append(AV.icon("play"), AV.t("Continuar")); }
          else { if (pl.time >= AV.anim.duration(st) - 0.05) pl.seek(0); pl.play(); const sc = st.scenes[0]; if (pl.time < 0.1 && AV.Narrator && sc) AV.Narrator.say(sc.narration, st.lang); play.textContent = ""; play.append(AV.icon("pause"), AV.t("Pausar")); }
        } }, AV.icon("play"), "Assistir");
        requestAnimationFrame(() => { if (canvas.isConnected) { try { pl = new AV.anim.Player(canvas, st, { captions: true, onEnd: () => { play.textContent = ""; play.append(AV.icon("play"), AV.t("Assistir de novo")); } }); } catch (e) {} } });
        const dl = h("button", { class: "btn sm", onclick: async () => { AV.busy(dl, true, "Gravando 0%"); try { const blob = await AV.anim.exportWebM(st, { captions: true, fps: 30, onProgress: (f) => { dl.lastChild.textContent = " " + AV.t("Gravando") + " " + Math.round(f * 100) + "%"; } }); await AV.saveFile(AV.slug(st.title) + ".webm", blob); } catch (e) { AV.toast((e && e.message) || "Não foi possível gravar o vídeo."); } AV.busy(dl, false); } }, AV.icon("download"), "Baixar vídeo");
        el.append(h("p", null, h("b", null, st.title), " · ", st.scenes.length + " " + AV.t("cenas"), " · ", Math.round(AV.anim.duration(st)) + " s"),
          h("div", { class: "chat-video" }, canvas),
          h("div", { class: "row" }, play, h("button", { class: "btn sm", onclick: () => AV.openAnimStory(st) }, AV.icon("pen"), "Editar no estúdio"), dl,
            h("button", { class: "btn sm ghost", onclick: () => { const i = msgs.indexOf(m); msgs.splice(i, 1); save(); makeVideo(m.subject); } }, AV.icon("refresh"), "Refazer")),
          h("p", { class: "small muted" }, AV.t("No estúdio você troca cenários, personagens, falas e a narração. O arquivo baixado leva as legendas.")));
        return el;
      }
      /* ----- slides: o estúdio de slides faz o trabalho completo ----- */
      function slidesBubble(m) {
        return h("div", { class: "msg a chat-media" },
          h("p", null, AV.t("Vou montar a apresentação no estúdio de slides, com roteiro, layouts variados, imagens com crédito e notas do apresentador.")),
          h("p", { class: "small muted" }, AV.t("Tema") + ": " + m.subject + (m.level ? " · " + m.level : "")),
          h("div", { class: "row" }, h("button", { class: "btn sm pri", onclick: () => AV.openSlidesAI({ topic: m.subject, level: m.level, request: m.request, extra: m.request, fromChat: true }) }, AV.icon("slides"), "Criar a apresentação")));
      }
      async function toDoc() {
        if (!msgs.length) { AV.toast("Converse primeiro para ter conteúdo."); return; }
        const conv = msgs.filter((m) => !m.kind).map((m) => (m.role === "user" ? "PROFESSOR: " : "ASSISTENTE: ") + m.content).join("\n\n").slice(-30000);
        AV.liveCreate({ kind: "projeto", topic: "o projeto/material construído nesta conversa", extra: "Transforme fielmente o resultado final da conversa em material (escolha o tipo adequado no título). Conversa:\n" + conv });
      }
      /* microfone do chat: usa o ditado do site (pontuação falada e "enviar" manda a mensagem) */
      const onVoz = (e) => mic.setAttribute("aria-pressed", String(!!(e.detail.on && e.detail.target === ta)));
      document.addEventListener("av-voz", onVoz);
      function dictate() { AV.Voz.toggle(ta); }
      return () => { if (ctrl) ctrl.abort(); document.removeEventListener("av-voz", onVoz); if (AV.Voz.listening()) AV.Voz.stop(); if (AV.Narrator) AV.Narrator.stop(); };
    }
  };
  /* limpeza da resposta: tira cercas ```markdown em volta de tudo e espaços sobrando */
  function tidy(t) {
    let s = String(t || "").trim();
    const m = /^```(?:markdown|md|text)?\s*\n([\s\S]*?)\n```\s*$/i.exec(s); if (m) s = m[1].trim();
    return s.replace(/\n{3,}/g, "\n\n");
  }
  /* resposta sem lista quando o professor pediu tópicos: cada frase vira um tópico */
  function toBullets(t) {
    return String(t).split(/\n+/).map((p) => p.trim()).filter(Boolean).map((p) => /^#/.test(p) ? p : p.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])/).map((x) => "- " + x.trim()).join("\n")).join("\n");
  }
  AV.chatTidy = { tidy, toBullets };

  /* ---------- Estúdio de fontes ---------- */
  const OUTS = [
    ["resumo", "Resumo", "Pontos principais com citações das fontes", "text"],
    ["guia", "Guia de estudo", "Conceitos-chave, perguntas e respostas para revisar", "text"],
    ["faq", "Perguntas frequentes", "As dúvidas mais comuns, respondidas", "text"],
    ["linha", "Linha do tempo", "Fatos em ordem cronológica", "text"],
    ["glossario", "Glossário", "Termos difíceis explicados com palavras simples", "text"],
    ["mapa", "Mapa mental", "Ideias organizadas em ramos", "mind"],
    ["quiz", "Quiz interativo", "Teste rápido com correção na hora", "quiz"],
    ["cards", "Flashcards", "Cartões para memorizar: toque para virar", "cards"],
    ["audio", "Resumo em áudio", "Dois apresentadores conversam sobre as fontes", "audio"],
    ["plano", "Plano de aula", "Com habilidades da BNCC, metodologia e avaliação", "doc"],
    ["sequencia", "Sequência didática", "De 4 a 6 aulas, passo a passo", "doc"],
    ["projeto", "Projeto educacional", "Estrutura profissional: justificativa, objetivos, cronograma, avaliação, referências", "doc"],
    ["material", "Apostila ou lista", "Material completo para os alunos", "create"]
  ];
  const OUT_ICON = { resumo: ["summary", "amber"], guia: ["cap", "indigo"], faq: ["faq", "sky"], linha: ["timeline", "teal"], glossario: ["glossary", "violet"], mapa: ["mind", "pink"], quiz: ["quiz", "green"], cards: ["cards", "orange"], audio: ["headphones", "red"], plano: ["calendar", "violet"], sequencia: ["steps", "cyan"], projeto: ["rocket", "blue"], material: ["book", "slate"] };
  V.estudio = {
    title: "Estúdio de fontes",
    render(main) {
      let sources = AV.LS.get("sources", []);
      const saveSrc = () => { if (!AV.LS.set("sources", sources)) AV.toast("Fontes grandes demais para guardar neste navegador; elas valem até fechar a página."); };
      const srcList = h("div", { style: { display: "grid", gap: "8px" } });
      const outBox = h("div", { style: { display: "grid", gap: "12px" } });
      const ask = h("input", { class: "in", id: "st-ask", placeholder: "Pergunte algo sobre as fontes...", onkeydown: (e) => { if (e.key === "Enter") askSources(); } });
      const level = h("input", { class: "in", id: "st-level", list: "dl-levels", placeholder: "Ano / turma (opcional)" });
      const topic = AV.LS.get("studioTopic"); if (topic) AV.LS.del("studioTopic");
      main.appendChild(h("div", { class: "wrap" },
        h("div", { class: "head" }, h("div", null, h("h1", null, "Estúdio de fontes"), h("p", null, "Reúna textos, arquivos e materiais. O assistente responde só com base nas fontes e cria resumos, quizzes, mapas mentais, áudio e projetos."))),
        h("div", { class: "studio" },
          h("div", { class: "card", style: { display: "grid", gap: "12px" } }, h("h2", null, "Fontes"),
            h("div", { class: "row" }, h("button", { class: "btn sm", onclick: addFile }, AV.icon("upload"), "Arquivo"), h("button", { class: "btn sm", onclick: addText }, AV.icon("doc"), "Colar texto"), h("button", { class: "btn sm", onclick: addMaterial }, AV.icon("folder"), "Meus materiais")),
            h("button", { class: "btn sm", onclick: addTopic }, AV.icon("sparkle"), "Pesquisar um tema com a IA"),
            srcList, h("p", { class: "muted small" }, "Arquivos aceitos: Word, PowerPoint, PDF, ODT, TXT, RTF e legendas de vídeo (.srt/.vtt).")),
          h("div", { style: { display: "grid", gap: "14px", alignContent: "start" } },
            h("div", { class: "card", style: { display: "grid", gap: "10px" } }, h("h2", null, "Perguntar às fontes"), h("div", { class: "composer" }, ask, h("button", { class: "btn pri", onclick: askSources, "aria-label": "Perguntar" }, AV.icon("send")))),
            outBox,
            h("div", { class: "card", style: { display: "grid", gap: "10px" } }, h("div", { class: "row" }, h("h2", null, "Criar a partir das fontes"), h("span", { class: "spacer" }), h("div", { style: { width: "200px" } }, level)),
              h("div", { class: "menu cols" }, OUTS.map((o) => h("button", { onclick: (e) => make(o, e.currentTarget) }, AV.appIcon(OUT_ICON[o[0]][0], OUT_ICON[o[0]][1]), h("b", null, o[1]), h("span", null, o[2]))))),
            outBox))));
      drawSrc();
      if (topic) researchTopic(topic);
      return () => { AV.cap.tts.then((t) => { if (t) t.stop().catch(() => {}); }); };
      function drawSrc() {
        srcList.textContent = "";
        if (!sources.length) srcList.appendChild(h("div", { class: "empty" }, "Nenhuma fonte ainda. Adicione um arquivo, cole um texto ou use um material seu."));
        sources.forEach((s, i) => srcList.appendChild(h("div", { class: "src" },
          h("input", { type: "checkbox", checked: s.on !== false, "aria-label": "Usar " + s.title, onchange: (e) => { s.on = e.target.checked; saveSrc(); } }),
          h("div", { style: { minWidth: 0 } }, h("b", null, "[" + (i + 1) + "] " + s.title), h("span", null, s.text.length.toLocaleString("pt-BR") + " caracteres")),
          h("button", { class: "btn ghost sm icon", "aria-label": "Remover fonte", onclick: () => { sources.splice(i, 1); saveSrc(); drawSrc(); } }, AV.icon("x")))));
      }
      function addSource(title, text) {
        sources = AV.LS.get("sources", sources);
        text = String(text || "").trim(); if (!text) { AV.toast("A fonte está vazia."); return; }
        const total = sources.reduce((a, s) => a + s.text.length, 0);
        if (total + text.length > 400000) { AV.toast("Limite de fontes atingido. Remova alguma antes."); return; }
        sources.push({ id: AV.uid(), title: title.slice(0, 80), text: text.slice(0, 200000), on: true }); saveSrc(); drawSrc();
      }
      async function addFile() {
        const fs = await AV.pickFile(".docx,.odt,.pptx,.pdf,.txt,.md,.rtf,.srt,.vtt", true);
        for (const f of fs) { try { AV.toast("Lendo " + f.name + "..."); const r = await AV.importers.importFile(f); addSource(f.name, r.text || (r.doc ? AV.docText(r.doc) : "")); } catch (e) { AV.toast(f.name + ": " + ((e && e.message) || "erro")); } }
      }
      function addText() {
        const t = h("input", { class: "in", placeholder: "Título da fonte" }), ta = h("textarea", { class: "in", rows: 10, placeholder: "Cole aqui um texto, artigo, trecho de livro ou transcrição de vídeo." });
        const d = AV.dialog("Colar texto", h("div", { style: { display: "grid", gap: "10px" } }, t, ta, h("div", { class: "row end" }, h("button", { class: "btn pri", onclick: () => { addSource(t.value.trim() || "Texto colado", ta.value); d.close(); } }, "Adicionar fonte"))), { large: true });
      }
      function addMaterial() {
        const l = AV.Store.list(); if (!l.length) { AV.toast("Você ainda não tem materiais."); return; }
        const d = AV.dialog("Usar um material como fonte", h("div", { class: "menu" }, l.map((x) => h("button", { onclick: () => { addSource(x.meta.title, AV.docText(x)); d.close(); } }, AV.icon("doc"), h("b", null, x.meta.title), h("span", null, AV.fmtDate(x.updated))))));
      }
      function addTopic() {
        const t = h("input", { class: "in", placeholder: "Ex.: Ciclo da água" });
        const d = AV.dialog("Pesquisar um tema", h("div", { style: { display: "grid", gap: "10px" } }, h("p", { class: "muted small" }, "A IA escreve um texto-base de referência sobre o tema, que vira uma fonte. Confira as informações antes de usar."), t, h("div", { class: "row end" }, h("button", { class: "btn pri", onclick: () => { if (t.value.trim()) { d.close(); researchTopic(t.value.trim()); } } }, "Criar texto-base"))));
      }
      async function researchTopic(t) {
        const card = h("div", { class: "card" }, h("span", { class: "spin" }), " Escrevendo texto-base sobre " + t + "..."); outBox.prepend(card);
        try { const txt = await AV.AI.text("Escreva um texto-base didático e correto (800 a 1200 palavras) sobre: " + t + ". Inclua conceitos, exemplos do Brasil, dados confiáveis (cite a instituição) e curiosidades. Use títulos com #."); addSource("Texto-base: " + t, txt); card.remove(); AV.toast("Fonte criada."); }
        catch (e) { card.textContent = AV.AI.explain(e); }
      }
      function corpus() {
        const on = sources.map((s, i) => [s, i]).filter(([s]) => s.on !== false);
        if (!on.length) return "";
        let budget = 60000 / on.length;
        return on.map(([s, i]) => "[Fonte " + (i + 1) + ": " + s.title + "]\n" + s.text.slice(0, budget)).join("\n\n");
      }
      function card(title, kids, text, kind) {
        const c = h("section", { class: "card", style: { display: "grid", gap: "10px" } }, h("div", { class: "row" }, h("h2", null, title), h("span", { class: "spacer" }),
          text ? h("button", { class: "btn sm", onclick: () => AV.copy(text) }, AV.icon("copy"), "Copiar") : null,
          text ? h("button", { class: "btn sm", onclick: () => textToDoc(text, kind || "apostila", title) }, AV.icon("doc"), "Salvar como material") : null,
          text ? h("button", { class: "btn sm wa icon", "aria-label": "WhatsApp", onclick: () => AV.openWhatsApp(("*" + title + "*\n\n" + text).slice(0, 3000)) }, AV.icon("chat")) : null,
          h("button", { class: "btn ghost sm icon", "aria-label": "Fechar", onclick: () => c.remove() }, AV.icon("x"))), kids);
        outBox.prepend(c); c.scrollIntoView({ block: "nearest", behavior: "smooth" }); return c;
      }
      async function askSources() {
        const q = ask.value.trim(), cp = corpus(); if (!q) return; if (!cp) { AV.toast("Adicione e marque ao menos uma fonte."); return; }
        ask.value = ""; const lp = AV.liveProgress([["ler", "Lendo as fontes"], ["escrever", "Escrevendo a resposta"]], { title: AV.t("A IA está consultando as fontes") }); const body = lp.el; const c = card(q, body);
        try {
          const out = await AV.AI.text(STUDY + "Responda à pergunta usando SOMENTE as fontes abaixo, de forma completa e bem organizada: comece pela resposta direta, depois explique o porquê com os detalhes e exemplos das fontes. Cite as fontes no formato [Fonte n] após cada informação. Se a resposta não estiver nas fontes, diga isso claramente e diga o que as fontes trazem de mais próximo.\n\nPergunta: " + q + "\n\n" + cp, { onText: (u) => { lp.stage("escrever"); lp.text(u.text); } });
          c.replaceWith(card(q, AV.richText(out), out));
        } catch (e) { lp.fail(AV.AI.explain(e)); }
      }
      async function make(o, btn) {
        const cp = corpus(); if (!cp) { AV.toast("Adicione e marque ao menos uma fonte."); return; }
        const lv = level.value.trim(), who = lv ? " para alunos do " + lv : "";
        if (o[3] === "create") { AV.aiCreateDialog({ kind: "apostila", topic: sources.filter((s) => s.on !== false).map((s) => s.title).join(", "), level: lv, sources: cp }); return; }
        if (o[3] === "doc") {
          AV.busy(btn, true, "Gerando...");
          AV.busy(btn, false);
          AV.liveCreate({ kind: o[0] === "projeto" ? "projeto" : "plano", topic: "o conteúdo das fontes", level: lv, sources: cp, extra: o[0] === "sequencia" ? "Organize como sequência didática de 4 a 6 aulas de 50 minutos, cada aula com objetivo, etapas, recursos e avaliação." : o[0] === "projeto" ? "Projeto educacional profissional, pronto para apresentar à coordenação ou compor um produto educacional de mestrado." : "" });
          return;
        }
        AV.busy(btn, true, "Gerando...");
        /* andamento ao vivo: etapas e o texto aparecendo, no lugar da bolinha girando */
        const lp = AV.liveProgress([["ler", "Lendo as fontes"], ["escrever", "Escrevendo " + String(o[1] || "").toLowerCase()], ["montar", "Montando o resultado"]], { title: AV.t("A IA está estudando as fontes") });
        const lpCard = card(o[1], lp.el);
        const live = (u) => { lp.stage("escrever"); lp.text(u.text); };
        setTimeout(() => lp.stage("escrever"), 900);
        try {
          if (o[3] === "text") {
            const ask = {
              resumo: "um resumo estruturado e completo: a ideia central em 2 ou 3 frases; os conceitos-chave, cada um explicado com as palavras do aluno e um exemplo tirado das fontes; as relações de causa e consequência entre as ideias; dados e datas importantes; e uma conclusão. Não omita pontos importantes das fontes",
              guia: "um guia de estudo: objetivos do estudo; conceitos-chave explicados; um quadro-resumo; 8 perguntas de revisão em ordem crescente de dificuldade, cada uma com a resposta e a explicação; erros comuns a evitar; e dicas de estudo",
              faq: "de 8 a 10 perguntas que os alunos realmente fariam sobre o conteúdo, com respostas claras e completas, cada uma com um exemplo das fontes",
              linha: "uma linha do tempo completa em ordem cronológica (formato: - data: fato e por que ele importa), com todos os marcos citados nas fontes",
              glossario: "um glossário em ordem alfabética com todos os termos importantes das fontes, cada um com uma definição clara e um exemplo de uso"
            }[o[0]];
            const out = await AV.AI.text(STUDY + "Com base SOMENTE nas fontes, crie " + ask + who + ". Use títulos com # e cite [Fonte n] depois de cada informação.\n\n" + cp, { onText: live });
            lp.stage("montar"); lpCard.remove(); card(o[1], AV.richText(out), out);
          } else if (o[3] === "quiz") {
            const j = await AV.AI.json(STUDY + "Com base nas fontes, crie um quiz" + who + " com 8 questões que cubram todo o conteúdo, da mais fácil à mais difícil (lembrar, compreender, aplicar, analisar). Alternativas incorretas plausíveis (erros comuns), a correta em posições variadas e uma explicação que diga por que ela está certa, citando [Fonte n]. Formato: {\"questions\":[{\"prompt\":\"\",\"options\":[\"\",\"\",\"\",\"\"],\"correct\":0,\"explanation\":\"\"}]}\n\n" + cp, { onText: live });
            lp.stage("montar"); lpCard.remove(); quiz(j.questions || []);
          } else if (o[3] === "cards") {
            const j = await AV.AI.json(STUDY + "Com base nas fontes, crie 12 flashcards" + who + " cobrindo os conceitos mais importantes; o verso traz a resposta curta e precisa. Formato: {\"cards\":[{\"front\":\"pergunta ou termo\",\"back\":\"resposta curta\"}]}\n\n" + cp, { tier: "quick", onText: live });
            lp.stage("montar"); lpCard.remove(); cards(j.cards || []);
          } else if (o[3] === "mind") {
            const j = await AV.AI.json(STUDY + "Com base nas fontes, crie um mapa mental que organize TODO o conteúdo em categorias lógicas (sem repetir ideias entre ramos). Formato: {\"center\":\"tema\",\"branches\":[{\"label\":\"\",\"children\":[\"\",\"\"]}]} com 4 a 7 ramos e até 4 filhos curtos cada.\n\n" + cp, { tier: "quick", onText: live });
            lp.stage("montar"); lpCard.remove(); mind(j);
          } else if (o[3] === "audio") {
            const j = await AV.AI.json("Escreva o roteiro de um resumo em áudio, como um podcast curto (3 a 4 minutos), em que dois apresentadores, Ana e Léo, conversam de forma leve e didática" + who + " sobre as fontes. Formato: {\"title\":\"\",\"lines\":[{\"speaker\":\"Ana\"|\"Léo\",\"text\":\"\"}]} com 14 a 22 falas curtas.\n\n" + cp, { onText: live });
            lp.stage("montar"); lpCard.remove(); audio(j);
          }
        } catch (e) { lp.fail(AV.AI.explain(e)); AV.toast(AV.AI.explain(e)); }
        AV.busy(btn, false);
      }
      function quiz(qs) {
        qs = (Array.isArray(qs) ? qs : []).filter((q) => q && Array.isArray(q.options) && q.options.length > 1 && Number.isInteger(+q.correct) && +q.correct >= 0 && +q.correct < q.options.length).map((q) => Object.assign({}, q, { correct: +q.correct }));
        if (!qs.length) { AV.toast("A IA não montou o quiz direito. Tente de novo."); return; }
        let score = 0, answered = 0; const sc = h("b", { "aria-live": "polite" }, "");
        const list = h("div", { style: { display: "grid", gap: "14px" } }, qs.map((q, i) => {
          const fb = h("p", { class: "small" });
          const opts = h("div", { style: { display: "grid", gap: "6px" } }, (q.options || []).map((o, j) => h("button", { class: "btn", style: { justifyContent: "flex-start", whiteSpace: "normal", textAlign: "left" }, onclick: () => {
            if (opts.dataset.done) return; opts.dataset.done = 1; answered++;
            const ok = j === q.correct; if (ok) score++;
            opts.children[q.correct].style.borderColor = "var(--ok)"; opts.children[q.correct].style.background = "var(--ok-soft)";
            if (!ok) { opts.children[j].style.borderColor = "var(--bad)"; opts.children[j].style.background = "var(--bad-soft)"; }
            fb.textContent = (ok ? "Certo! " : "Não foi dessa vez. ") + (q.explanation || ""); sc.textContent = score + " de " + answered + " certas";
          } }, "abcd"[j] + ") " + o)));
          return h("div", { style: { display: "grid", gap: "6px" } }, h("b", null, (i + 1) + ". " + q.prompt), opts, fb);
        }));
        const toBlocks = () => qs.map((q) => ({ type: "choice_question", prompt: q.prompt, options: q.options, correct: q.correct }));
        const c = card("Quiz interativo", [sc, list, h("div", { class: "row" }, h("button", { class: "btn", onclick: () => AV.createAndOpen("lista", "Quiz", toBlocks()) }, AV.icon("doc"), "Salvar como lista de exercícios"))]);
        return c;
      }
      function cards(cs) {
        cs = (Array.isArray(cs) ? cs : []).filter((c) => c && c.front && c.back);
        if (!cs.length) { AV.toast("A IA não montou os cartões. Tente de novo."); return; }
        let i = 0;
        const fl = h("div", { class: "flash", role: "button", tabindex: 0, "aria-label": "Virar cartão", "aria-live": "polite", onclick: () => { fl.classList.toggle("on"); label(); }, onkeydown: (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); fl.classList.toggle("on"); label(); } } }, h("div", { class: "flash-in" }, h("div", { class: "flash-f" }), h("div", { class: "flash-b" })));
        const pos = h("span", { class: "muted" });
        const label = () => fl.setAttribute("aria-label", AV.t("Cartão") + " " + (i + 1) + ": " + (fl.classList.contains("on") ? cs[i].back : cs[i].front) + ". " + AV.t("Toque para virar."));
        const show = () => { fl.classList.remove("on"); fl.querySelector(".flash-f").textContent = cs[i] ? cs[i].front : ""; fl.querySelector(".flash-b").textContent = cs[i] ? cs[i].back : ""; pos.textContent = (i + 1) + " / " + cs.length; label(); };
        show();
        card("Flashcards", [fl, h("div", { class: "row" }, h("button", { class: "btn", onclick: () => { i = (i - 1 + cs.length) % cs.length; show(); } }, "Anterior"), pos, h("button", { class: "btn", onclick: () => { i = (i + 1) % cs.length; show(); } }, "Próximo"), h("span", { class: "spacer" }),
          h("button", { class: "btn", onclick: () => AV.createAndOpen("atividade", "Flashcards", [{ type: "table", rows: [["Frente", "Verso"]].concat(cs.map((c) => [c.front, c.back])) }]) }, AV.icon("doc"), "Salvar para imprimir"))]);
      }
      function mind(j) {
        const br = (Array.isArray(j && j.branches) ? j.branches : []).filter((b) => b && b.label).map((b) => Object.assign({}, b, { children: Array.isArray(b.children) ? b.children : [] })).slice(0, 8), NSs = "http://www.w3.org/2000/svg";
        const rows = br.reduce((a, b) => a + Math.max(1, (b.children || []).length), 0), H = Math.max(220, rows * 30 + 40), W = 760;
        const svg = document.createElementNS(NSs, "svg"); svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("width", W); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "Mapa mental: " + (j.center || ""));
        const el = (t, a) => { const e = document.createElementNS(NSs, t); for (const k in a) e.setAttribute(k, a[k]); svg.appendChild(e); return e; };
        const txt = (x, y, s, anchor) => { const e = el("text", { x, y, "text-anchor": anchor || "start", "dominant-baseline": "middle" }); e.textContent = String(s).slice(0, 42); return e; };
        const colors = ["#2563EB", "#EA7A1F", "#0F9F6E", "#7C3AED", "#DB2777", "#0E7490", "#B45309", "#334155"];
        let y = 20; const cy = H / 2;
        br.forEach((b, bi) => {
          const kids = (b.children || []).slice(0, 5), n = Math.max(1, kids.length), by = y + n * 15;
          el("path", { d: "M150 " + cy + " C 200 " + cy + ", 200 " + by + ", 250 " + by, stroke: colors[bi % 8], fill: "none", "stroke-width": 2.5 });
          el("rect", { x: 250, y: by - 13, width: 190, height: 26, rx: 13, fill: colors[bi % 8] }); const t = txt(345, by, b.label, "middle"); t.setAttribute("style", "fill:#fff");
          kids.forEach((k, ki) => { const ky = y + 15 + ki * 30; el("path", { d: "M440 " + by + " C 470 " + by + ", 470 " + ky + ", 500 " + ky, stroke: colors[bi % 8], fill: "none", "stroke-width": 1.5 }); txt(506, ky, k); });
          y += n * 30;
        });
        el("rect", { x: 10, y: cy - 22, width: 140, height: 44, rx: 22, fill: "#111827" }); const c = txt(80, cy, j.center || "Tema", "middle"); c.setAttribute("style", "fill:#fff;font-weight:800");
        const outline = "# " + (j.center || "") + "\n" + br.map((b) => "- " + b.label + "\n" + (b.children || []).map((k) => "  - " + k).join("\n")).join("\n");
        card("Mapa mental", h("div", { class: "mind" }, svg), outline);
      }
      async function audio(j) {
        const lines = (Array.isArray(j && j.lines) ? j.lines : []).filter((l) => l && l.text);
        const tr = h("div", { class: "out", style: { maxHeight: "260px", overflow: "auto" } }, lines.map((l) => h("p", null, h("b", null, l.speaker + ": "), l.text)));
        const play = h("button", { class: "btn pri" }, AV.icon("audio"), "Ouvir");
        const stop = h("button", { class: "btn", hidden: true }, "Parar");
        const t = await AV.cap.tts;
        if (!t) play.replaceWith(h("p", { class: "note" }, "O áudio não está disponível neste navegador. O roteiro está abaixo para ler ou gravar com a turma."));
        else {
          play.onclick = () => { stop.hidden = false; play.disabled = true; t.speak(lines.map((l, i) => ({ text: l.text.slice(0, 1900), voice: /l[eé]o/i.test(l.speaker) ? "rounded" : "airy", language: "pt-BR", id: "l" + i }))).catch(() => {}).finally(() => { stop.hidden = true; play.disabled = false; }); };
          stop.onclick = () => t.stop();
          t.onLine && t.onLine(({ id }) => { const k = +String(id || "").slice(1); [...tr.children].forEach((p, i) => (p.style.background = i === k ? "var(--pri-soft)" : "")); });
        }
        card(j.title || "Resumo em áudio", [h("div", { class: "row" }, play, stop), tr], lines.map((l) => l.speaker + ": " + l.text).join("\n"));
      }
    }
  };
})(globalThis.AV = globalThis.AV || {});
