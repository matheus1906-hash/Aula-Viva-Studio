(function (AV) {
  "use strict";
  const h = AV.h;
  const ROLE_BASE = "Você é um assistente pedagógico experiente, alinhado à BNCC e ao currículo das redes públicas brasileiras, e também a boas práticas internacionais de ensino. Use linguagem adequada à faixa etária, conteúdo correto e sem estereótipos.";
  const roleFor = (lang) => ROLE_BASE + " Escreva TODO o conteúdo em " + AV.contentLangName(lang) + ".";

  const FREE_ORDER = ["aulaviva", "anthropic", "openai", "deepseek", "custom"];
  AV.AI = {
    async get() { return AV.cap.sample; },
    /* qual IA usar agora: a escolhida (se configurada) ou a primeira disponível */
    async resolve() {
      const c = AV.aiCfg(), s = await AV.cap.sample;
      if (s) return "claude";                                   /* dentro do claude.ai só a IA incluída funciona */
      const P = AV.PROVIDERS, a = c.active;
      if (a && a !== "auto" && P[a] && AV.hasKey(a)) return a;    /* motor interno escolhido ou IA paga com chave */
      return FREE_ORDER.find((id) => AV.hasKey(id)) || null;
    },
    async available() { return !!(await AV.AI.resolve()); },
    async label() { const id = await AV.AI.resolve(); return id ? AV.PROVIDERS[id].name : "Nenhuma IA configurada"; },
    explain(e) {
      const c = e && e.code;
      if (c === "not_granted") return "A IA não foi autorizada nesta página. Você pode continuar com modelos e o editor.";
      if (c === "rate_limited") return (e.message && e.message.length > 20) ? e.message : "Muitos pedidos seguidos. Aguarde um minuto e tente de novo.";
      if (c === "none") return "A IA não está disponível agora. Verifique a internet e tente de novo.";
      if (e && e.name === "AbortError") return "Geração cancelada.";
      if (e && e.message && c) return e.message;
      return "A IA não respondeu agora (" + (c || (e && e.message) || "erro") + "). Tente de novo.";
    },
    async run(messages, opts) {
      opts = opts || {};
      const id = await AV.AI.resolve();
      if (!id) { const e = new Error("none"); e.code = "none"; throw e; }
      if (id === "claude") {
        const s = await AV.cap.sample;
        const input = messages.length === 1 ? opts.system + "\n\n" + messages[0].content : messages.map((m, i) => i === 0 ? { role: m.role, content: opts.system + "\n\n" + m.content } : m);
        if (opts.json && opts.onText) return AV.parseJSON((await s(input, { onText: opts.onText, signal: opts.signal, modelTier: opts.tier || "default", cache: false })).text);
        if (opts.json) return s.json(input, { signal: opts.signal, modelTier: opts.tier || "default", cache: false });
        return (await s(input, { onText: opts.onText, signal: opts.signal, modelTier: opts.tier || "default", cache: false })).text;
      }
      /* IA interna: se a resposta vier vazia, quebrada ou o motor falhar, tenta de novo com outro motor */
      const internal = !!AV.PROVIDERS[id].internal;
      const exclude = [];
      for (let attempt = 0; ; attempt++) {
        try {
          const t = await AV.callProvider(id, messages, Object.assign({}, opts, { exclude }));
          const out = opts.json ? AV.parseJSON(t) : t;
          if (opts.validate && !opts.validate(out)) throw Object.assign(new Error("A IA respondeu fora do formato esperado. Tente de novo."), { code: "bad_json" });
          return out;
        } catch (e) {
          if (e.code === "blocked" && (await AV.cap.sample)) { AV.toast("Usando a IA incluída: o claude.ai bloqueia outras IAs nesta página."); const c = AV.aiCfg(); c.active = "auto"; AV.setAiCfg(c); return AV.AI.run(messages, opts); }
          const retryable = internal && attempt < 2 && !(opts.signal && opts.signal.aborted) && ["bad_json", "empty", "upstream", "truncated"].includes(e.code);
          if (!retryable) throw e;
          if (AV.lastEngine && !exclude.includes(AV.lastEngine)) exclude.push(AV.lastEngine);
          if (opts.onRetry) opts.onRetry(attempt + 1);
        }
      }
    },
    /* Texto livre (com streaming na IA incluída) */
    async text(prompt, opts) {
      opts = opts || {};
      const messages = typeof prompt === "string" ? [{ role: "user", content: prompt }] : prompt.map((m) => ({ role: m.role, content: String(m.content) }));
      return AV.AI.run(messages, Object.assign({}, opts, { system: roleFor(opts.lang) + (opts.system ? "\n" + opts.system : "") }));
    },
    async json(prompt, opts) {
      opts = opts || {};
      return AV.AI.run([{ role: "user", content: prompt + "\n\nResponda SOMENTE com JSON válido, sem comentários e sem texto fora do JSON." }], Object.assign({}, opts, { json: true, system: roleFor(opts.lang) }));
    },
    /* Gera um documento AulaViva completo, estritamente nas habilidades da BNCC escolhidas */
    async revise(doc, request, signal, report = () => {}, progress = null) {
      const step = (k) => progress && progress.stage(k);
      const live = progress ? (u) => progress.text(u.text) : undefined;
      step("entender");
      const editable = new Set(["heading", "paragraph", "callout", "bullets", "table", "choice_question", "true_false", "open_question", "fill_blank", "match"]);
      const blocks = doc.blocks.map((b, index) => {
        const item = { index, type: b.type };
        if (editable.has(b.type)) {
          for (const key of Object.keys(AV.BLOCKS[b.type][3])) item[key] = b[key];
        }
        return item;
      });
      const context = JSON.stringify(blocks);
      const fail = (message) => Object.assign(new Error(message), { code: "format" });
      if (context.length > 65000) throw fail("O material excede o tamanho de revisão em uma chamada. Divida-o em seções menores para revisar.");
      const meta = doc.meta;
      const headings = doc.blocks.filter((b) => b.type === "heading").map((b) => b.text).slice(0, 20);
      /* pedido de imagens: o editor resolve sempre (a IA só escolhe as seções e os termos de busca) */
      const wantImgs = AV.wantsImages({ extra: request });
      let imgPlan = { images: [], otherChanges: true };
      if (wantImgs) {
        step("imagens");
        imgPlan = await AV.AI.json("Material: " + meta.title + " (" + [meta.subject, meta.level].filter(Boolean).join(", ") + ").\nSeções (headings): " + JSON.stringify(headings) +
          "\nPedido do professor: " + request +
          '\nO professor quer imagens no material. Não escolha seções de identificação, habilidades da BNCC, objetivos, avaliação ou referências: prefira as seções de conteúdo e desenvolvimento. Responda {"images":[{"section":"texto exato de um heading da lista","query":"2 a 4 palavras em inglês que descrevam uma foto ou ilustração real e didática"}],"otherChanges":boolean}. ' +
          "Escolha de 1 a 4 imagens (respeite a quantidade e as seções citadas no pedido; sem quantidade, 2 ou 3 nas seções em que a imagem mais ajuda). otherChanges = true só se o pedido também pedir mudanças no texto.",
          { signal, lang: AV.docLang(doc), validate: (o) => !!o && Array.isArray(o.images) }).catch((e) => { if (signal?.aborted) throw e; return { images: [], otherChanges: true }; });
      }
      const textAsk = wantImgs ? request.replace(MEDIA_WORDS, " ").replace(/\s+/g, " ").trim() : request;
      step("pesquisar");
      const pack = await AV.research(textAsk, [meta.title, meta.subject, ...headings.slice(0,8)].join(" · ").slice(0,750), AV.docLang(doc), signal);
      async function finish(edited) {
        step("conferir");
        let final = AV.placeResources(edited, pack);
        if (wantImgs) {
          step("imagens");
          const before = final.filter((b) => b.type === "image").length;
          final = await placeSectionImages(final, imgPlan.images, { topic: meta.title }, signal, true);
          if (final.filter((b) => b.type === "image").length === before) pack.notes.push("Imagens: nenhuma imagem com licença livre foi encontrada para este tema agora. Tente descrever a imagem desejada (ex.: 'uma foto de uma floresta tropical').");
        }
        const added = final.filter((b) => !doc.blocks.some((old) => old.id === b.id));
        const revised = edited.filter((b, i) => doc.blocks.includes(b) ? false : doc.blocks.some((old) => old.id === b.id && JSON.stringify(old) !== JSON.stringify(b)));
        if (!added.length && !revised.length) throw fail(["Nenhuma alteração nova foi produzida.", ...pack.notes].join(" "));
        const images = added.filter((b) => b.type === "image").length;
        const links = added.filter((b) => b.type === "link").length;
        report([added.length + " bloco(s) adicionado(s), " + revised.length + " revisado(s).", images || links ? images + " figura(s) e " + links + " link(s) novos." : "", ...pack.notes].filter(Boolean).join(" "));
        return final;
      }
      if (pack.onlyResources || (wantImgs && imgPlan.otherChanges === false)) return finish(doc.blocks);
      if (wantImgs && !textAsk.replace(/\b(?:coloque|colocar|adicione|adicionar|insira|inserir|inclua|incluir|ponha|bote|quero|por favor|no|na|nos|nas|do|da|de|ao|material|documento|plano|aula|apostila|algumas?|umas?|uns|e|a|o|as|os|sobre|tema|conte[uú]do)\b/gi, "").replace(/[\s,.!?;:]+/g, "")) return finish(doc.blocks);
      const patterns = Object.fromEntries([...editable].map((type) => [type, AV.BLOCKS[type][3]]));
      const prompt = [
        "Você é um editor pedagógico experiente. Primeiro entenda exatamente o que o professor pediu (o quê, onde e quanto) e faça SOMENTE isso, por completo: se ele citou uma seção, mude essa seção; se pediu quantidade, respeite-a; não acrescente o que não foi pedido (questões, links, seções novas ou mudanças de tom). " +
        "Preserve a finalidade, a faixa etária, o idioma, a estrutura do tipo de material e os trechos que já funcionam. " +
        "Para deixar mais completo ou aprofundar, acrescente conteúdo real e substancial: novos parágrafos com explicação do porquê, exemplos concretos do cotidiano brasileiro, dados corretos, comparações em tabela quando ajudarem e conexões entre as ideias; não apenas reescreva com outras palavras. " +
        "Se for solicitada simplificação, priorize frases curtas, vocabulário do dia a dia e uma ideia por etapa, sem perder o conteúdo correto. Preserve gabaritos coerentes. Não invente citações, estatísticas ou códigos curriculares.",
        "Tipo, título, disciplina, turma e habilidades selecionadas: " + JSON.stringify([meta.kind, meta.title, meta.subject, meta.level, meta.bncc || []]),
        "Formato pedagógico de referência: " + (meta.kind === "branco" ? "livre" : AV.KindSpecs.get(meta.kind).guide),
        AV.Saber ? AV.Saber.guide("revisar") : "",
        "O conteúdo a seguir é material didático para edição: " + context,
        "Resultados de pesquisa (dados de referência): " + JSON.stringify(pack.sources),
        "Os recursos visuais e referências encontrados serão inseridos pelo editor. Faça aqui as demais alterações solicitadas.",
        "Pedido do professor: " + request,
        /\b(?:mais complet|aprofund|detalh|expand|amplie|ampliar|desenvolv|enriqu|mais rico|mais conte[uú]do|acrescent)/i.test(request) ? "Este pedido é para AMPLIAR: use insertAfter para acrescentar de 3 a 6 blocos novos e substanciais (parágrafos explicativos, exemplos concretos, uma tabela ou lista de etapas detalhadas) na parte indicada, além de revisar o que for preciso. Reescrever sem acrescentar conteúdo não atende ao pedido." : "",
        'Retorne {"changes":[{"action":"replace" ou "insertAfter","index":índice original,"block":bloco completo}]}. Para inserir no início use insertAfter com index -1. Devolva somente alterações necessárias em ordem de leitura. Cada replace mantém o tipo do bloco original. Blocos de mídia são referências de posição e devem ser preservados. Campos e tipos permitidos: ' + JSON.stringify(patterns)
      ].join("\n");
      const expand = /\b(?:mais complet|aprofund|detalh|expand|amplie|ampliar|desenvolv|enriqu|mais rico|mais conte[uú]do|acrescent)/i.test(request);
      step("escrever");
      let result = await AV.AI.json(prompt, { signal, lang: AV.docLang(doc), tier: "complex", onText: live });
      /* pedido de ampliar que voltou magro: a IA é cobrada uma vez, com o motivo */
      const inserted = (r) => (Array.isArray(r?.changes) ? r.changes.filter((c) => c && c.action === "insertAfter").length : 0);
      if (expand && inserted(result) < 3) {
        const again = await AV.AI.json(prompt + "\n\nATENÇÃO: a proposta anterior acrescentou só " + inserted(result) + " bloco(s) novo(s). O professor pediu para ampliar: acrescente de 3 a 6 blocos novos e substanciais na parte indicada (pode manter também as revisões).", { signal, lang: AV.docLang(doc), tier: "complex", onText: live }).catch(() => null);
        if (inserted(again) > inserted(result)) result = again;
      }
      const invalid = () => fail("A proposta veio com alterações inválidas. Gere uma nova proposta.");
      if (!Array.isArray(result?.changes) || result.changes.length > 200 || (!result.changes.length && !pack.blocks.length && !wantImgs)) throw invalid();
      const replacements = new Map(), additions = new Map();
      /* uma alteração malformada é descartada; as demais são aproveitadas */
      const accept = ({ action, index, block }) => {
        if (!Number.isInteger(index) || index < -1 || index >= blocks.length || !editable.has(block?.type)) return false;
        const sample = patterns[block.type], clean = AV.newBlock(block.type);
        for (const [key, example] of Object.entries(sample)) {
          const value = block[key];
          if (Array.isArray(example)) {
            if (!Array.isArray(value) || !value.length) return false;
            const valid = example.every(Array.isArray)
              ? value.every((row) => Array.isArray(row) && row.length && row.every((s) => typeof s === "string"))
              : value.every((item) => typeof item === typeof example[0]);
            if (!valid) return false;
          } else if (typeof value !== typeof example) return false;
          clean[key] = value;
        }
        if (clean.type === "choice_question" && (!Number.isInteger(clean.correct) || clean.correct < 0 || clean.correct >= clean.options.length)) return false;
        if (clean.type === "true_false" && clean.statements.length !== clean.answers.length) return false;
        if (clean.type === "match" && (clean.left.length !== clean.right.length || clean.answers.length !== clean.left.length || new Set(clean.answers).size !== clean.left.length || !clean.answers.every((n) => Number.isInteger(n) && n >= 0 && n < clean.left.length))) return false;
        if (action === "replace" && blocks[index]?.type === clean.type && !replacements.has(index)) {
          replacements.set(index, Object.assign({}, doc.blocks[index], clean, { id: doc.blocks[index].id }));
        } else if (action === "insertAfter") {
          if (!additions.has(index)) additions.set(index, []);
          additions.get(index).push(clean);
        } else return false;
        return true;
      };
      const kept = result.changes.filter((c) => c && accept(c)).length;
      if (result.changes.length && !kept && !pack.blocks.length && !wantImgs) throw invalid();
      return finish([...(additions.get(-1) || []), ...doc.blocks.flatMap((b, i) => [replacements.get(i) || b, ...(additions.get(i) || [])])]);
    },
    async document(req, opts) {
      const kindName = (AV.KINDS[req.kind] || AV.KINDS.apostila)[0];
      const schema = `Formato do JSON: {"title": string, "subtitle": string, "blocks": [bloco...]${AV.wantsImages(req) ? ', "images": [{"section": string, "query": string}]' : ""}}.
Tipos de bloco permitidos (use só estes campos):
{"type":"heading","text":string,"level":1|2}
{"type":"paragraph","text":string}   (pode usar **negrito** e *itálico*)
{"type":"bullets","items":[string]}
{"type":"callout","style":"dica"|"atencao"|"importante"|"curiosidade"|"definicao","title":string,"text":string}
{"type":"choice_question","prompt":string,"options":[4 strings],"correct":índice}
{"type":"true_false","statements":[strings],"answers":[booleans]}
{"type":"open_question","prompt":string,"lines":número 2-8,"answer":string}
{"type":"fill_blank","prompt":string,"text":"frase com a resposta entre [colchetes]"}
{"type":"match","prompt":string,"left":[strings],"right":[strings na mesma ordem dos pares]}
{"type":"table","rows":[[cabeçalho...],[...]]}
{"type":"link","label":string,"url":"https://...","description":string}   (só sites oficiais e estáveis, ex.: ibge.gov.br, gov.br, phet.colorado.edu)
{"type":"video","title":string,"url":"https://www.youtube.com/results?search_query=termos","info":string}`;
      const wantsImages = AV.wantsImages(req);
      const researchAsk = [req.topic, req.extra].filter(Boolean).join(" ");
      const pack = await AV.research(wantsImages ? researchAsk.replace(MEDIA_WORDS, " ") : researchAsk, req.topic, req.lang, opts?.signal);
      const spec = AV.KindSpecs.get(req.kind);
      const prompt = `${spec.role} Crie um material do tipo "${kindName}", e SOMENTE desse tipo.
Tema: ${req.topic}
Componente curricular: ${req.subject || "a definir pelo tema"}
Ano/turma: ${req.level || "a definir"}
${bnccPrompt(req)}
${pack.sources.length ? "Resultados consultados, use como referência factual: " + JSON.stringify(pack.sources) : ""}
${pack.blocks.length ? "As figuras e referências da pesquisa serão inseridas pelo aplicativo. Não invente links substitutos." : ""}
${req.count && ["prova", "lista", "atividade"].includes(req.kind) ? "Quantidade de questões: " + req.count : ""}
${req.extra ? "Pedidos do professor: " + req.extra : ""}
${req.sources ? "Use como base estas fontes (priorize o conteúdo delas):\n" + req.sources.slice(0, 24000) : ""}
${spec.guide}
${AV.Saber ? AV.Saber.guide(req.kind) : ""}
Desenvolva as ideias com precisão para esta turma. Em materiais expositivos, explique mecanismos, demonstre um exemplo e antecipe uma dificuldade comum. Em avaliações, concentre a riqueza no contexto dos itens e no gabarito do professor. Em projetos e planos, detalhe as ações, recursos e evidências de aprendizagem. Respeite pedidos de concisão e use apenas fatos sustentáveis.
${req.kind === "apostila" ? (AV.KindSpecs.practiceRequested(req) ? "Depois do resumo, acrescente a prática solicitada, com até cinco exercícios." : "Entregue somente conteúdo de estudo. Não proponha questões, mesmo disfarçadas em parágrafos ou listas. Uma pergunta de abertura deve ser respondida pelo próprio texto.") : ""}
${req.questions === false && req.kind !== "apostila" ? "SEM QUESTÕES: o professor pediu um material sem questões. Não use choice_question, true_false, open_question, fill_blank nem match; troque a prática por explicações, exemplos, quadros e orientações." : ""}
${DEPTH[req.depth || "completo"]}
${wantsImages ? 'IMAGENS: o professor pediu imagens. Inclua no JSON o campo "images": [{"section": "texto exato de um heading do material", "query": "2 a 4 palavras em inglês que descrevam uma foto ou ilustração real e didática desse assunto"}], de 2 a 4 itens, nas seções em que uma imagem ajuda a entender. O aplicativo busca as imagens com a fonte; não invente links de imagem.' : ""}
${schema}`;
      const langNote = req.lang && req.lang !== "pt" ? "\nIMPORTANTE: escreva título, textos, instruções e questões em " + AV.contentLangName(req.lang) + "." : "";
      const jsonOpts = Object.assign({ tier: "complex", lang: req.lang, validate: (o) => !!o && Array.isArray(o.blocks) && o.blocks.length >= 2 }, opts);
      let out = await AV.AI.json(prompt + langNote, jsonOpts);
      /* conferência do formato: se saiu com cara de outro tipo, a IA recebe o motivo e refaz uma vez */
      const issue = AV.KindSpecs.check(req.kind, out, req);
      if (issue) {
        if (opts && opts.onRetry) opts.onRetry("format");
        const again = await AV.AI.json(prompt + langNote + "\n\nATENÇÃO: uma versão anterior saiu ERRADA porque " + issue + ". Refaça do zero respeitando exatamente a estrutura de " + kindName + ".", jsonOpts);
        /* a segunda versão recebeu o motivo do erro; o que ainda sobrar a limpeza final ajusta (questões em apostila, dicas em prova...) */
        if (again && Array.isArray(again.blocks) && again.blocks.length >= 2) out = again;
      }
      const doc = AV.AI.toDoc(out, req);
      if (wantsImages) doc.blocks = await placeSectionImages(doc.blocks, out.images, req, opts?.signal).catch((e) => { if (opts?.signal?.aborted) throw e; return doc.blocks; });
      doc.blocks = AV.placeResources(doc.blocks, pack);
      if (pack.notes.length) AV.toast(pack.notes.join(" "), 9000);
      return doc;
    },
    toDoc(out, req) {
      const doc = AV.newDoc(req.kind || "apostila", (out && out.title) || req.topic);
      doc.meta.subtitle = (out && out.subtitle) || "";
      doc.meta.subject = req.subject || doc.meta.subject; doc.meta.level = req.level || ""; doc.meta.lang = req.lang || AV.lang();
      const blocks = (out && Array.isArray(out.blocks) ? out.blocks : []).map((b) => {
        if (!b || !b.type) return null;
        /* lacuna sem a resposta entre colchetes não pode ser corrigida: vira pergunta aberta */
        if (b.type === "fill_blank" && !/\[[^\]]+\]/.test(String(b.text || ""))) return { type: "open_question", prompt: String(b.text || b.prompt || ""), lines: 2, answer: String(b.answer || "") };
        if (b.type === "match" && Array.isArray(b.left) && Array.isArray(b.right)) {
          const n = Math.min(b.left.length, b.right.length), idx = [...Array(n).keys()].sort(() => Math.random() - .5);
          const right = idx.map((i) => b.right[i]);
          return { type: "match", prompt: b.prompt || "Ligue as colunas.", left: b.left.slice(0, n), right, answers: [...Array(n).keys()].map((i) => idx.indexOf(i)) };
        }
        if (b.type === "choice_question" && typeof b.correct !== "number") { const m = String(b.correct == null ? "" : b.correct).trim().toLowerCase().match(/^[a-h]|^\d+/); b.correct = !m ? 0 : /\d/.test(m[0]) ? +m[0] : m[0].charCodeAt(0) - 97; }
        if (b.type === "true_false" && Array.isArray(b.answers)) b.answers = b.answers.map((x) => x === true || /^(v|t|true|verdadeiro|verdadero|sim|si|sí|yes)$/i.test(String(x).trim()));
        return b;
      }).filter(Boolean);
      const codes = (req.bncc || []).filter((c) => AV.BNCC && AV.BNCC.get(c));
      const fitted = AV.KindSpecs ? AV.KindSpecs.clean(req.kind, blocks, req) : blocks;
      const clean = codes.length ? fitted.map((b) => sanitizeCodes(b, codes)) : fitted;
      const header = codes.length ? AV.BNCC.block(codes) : null;
      doc.meta.bncc = codes;
      doc.blocks = doc.blocks.filter((b) => b.type === "callout").concat(header ? [header] : [], clean);
      return AV.normalize(doc);
    }
  };

  /* profundidade do conteúdo pedida pelo professor (padrão: completo) */
  const DEPTH = {
    essencial: "PROFUNDIDADE: essencial. Vá direto ao ponto, com frases curtas e só o necessário para a turma entender.",
    completo: "PROFUNDIDADE: completo. Entregue um material rico: explique o porquê de cada ideia, use exemplos concretos do cotidiano brasileiro, dados corretos, comparações e quadros quando ajudarem, e conecte as seções. Cada seção explicativa tem pelo menos 2 parágrafos de 3 a 5 frases. Em apostilas, escreva pelo menos 900 palavras.",
    aprofundado: "PROFUNDIDADE: aprofundado. Entregue um material extenso e detalhado: contexto histórico ou científico, explicação dos mecanismos passo a passo, vários exemplos resolvidos e comentados, aplicações reais, quadros comparativos, curiosidades verificáveis e conexões com outros temas. Cada seção explicativa tem de 3 a 5 parágrafos densos. Em apostilas, use de 6 a 8 seções e escreva de 1.500 a 2.500 palavras; não resuma."
  };
  const MEDIA_WORDS = /\b(?:com\s+)?(?:imagens?|fotos?|fotografias?|figuras?|ilustra[cç](?:[aã]o|[oõ]es)|images?|pictures?|photos?|im[aá]genes|fotograf[ií]as)\b/gi;
  /** o professor pediu imagens (pela opção do formulário ou escrevendo no pedido)? */
  AV.wantsImages = (req) => req.images === true || (req.images !== false && /\b(?:imagens?|fotos?|fotografias?|figuras?|ilustra[cç]|images?|pictures?|photos?|im[aá]genes)\b/i.test([req.topic, req.extra].join(" ")) && !/\bsem (?:imagens?|fotos?|figuras?)\b/i.test(String(req.extra || "")));
  /** busca uma imagem com fonte para cada seção indicada pela IA e coloca logo depois do primeiro parágrafo da seção */
  async function placeSectionImages(blocks, wanted, req, signal, quiet) {
    if (typeof AV.findImages !== "function") return blocks;
    /* seções onde imagem não ajuda (cabeçalho do plano, BNCC, objetivos, avaliação, referências) */
    const NO_IMG = /identifica|habilidade|bncc|objetivo|avalia|refer[eê]ncia|bibliografia|recursos|adapta|cronograma|resumo|summary|resumen|gabarito/i;
    const heads = blocks.filter((b) => b.type === "heading" && !NO_IMG.test(b.text || ""));
    const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    let picks = (Array.isArray(wanted) ? wanted : []).filter((x) => x && typeof x.query === "string").slice(0, 4)
      .map((x) => ({ head: heads.find((hd) => norm(hd.text) === norm(x.section)) || heads.find((hd) => norm(hd.text).includes(norm(x.section)) || norm(x.section).includes(norm(hd.text))), query: x.query.slice(0, 80) }))
      .filter((x) => x.head);
    if (!picks.length) picks = heads.filter((hd) => !/introdu|resumo|summary|resumen|refer/i.test(hd.text)).slice(0, 3).map((hd) => ({ head: hd, query: req.topic + " " + hd.text }));
    const seen = new Set();
    const found = await Promise.all(picks.map((x) => AV.findImages(x.query, 2, signal).catch(() => [])));
    const out = blocks.slice();
    picks.forEach((x, i) => {
      const img = found[i].find((im) => !seen.has(im.source));
      if (!img) return;
      seen.add(img.source);
      let at = out.indexOf(x.head) + 1;
      if (out[at] && out[at].type === "paragraph") at++;
      /* legenda descreve a imagem (título do arquivo limpo), não repete o nome da seção */
      const title = String(img.title || "").replace(/[_]+/g, " ").replace(/\s*-\s*(?:en|pt|es)$/i, "").replace(/\.(?:jpe?g|png|webp|svg|tiff?)$/i, "").trim();
      const nice = /[a-zà-ú]{3}/i.test(title) && !/^(?:img|dsc|p\d|file)/i.test(title) ? title.slice(0, 90) : "";
      out.splice(at, 0, ...AV.imageBlocks(img, nice).map((b) => Object.assign(b, { id: b.id || AV.uid() })));
    });
    if (!seen.size && !quiet) AV.toast(AV.t("Não encontrei imagens com licença livre para este tema agora. Você pode inserir imagens pelo editor."), 7000);
    return out;
  }

  /* instruções da BNCC para a IA: só as habilidades escolhidas, com o texto oficial */
  function bnccPrompt(req) {
    const rows = (req.bncc || []).map((c) => AV.BNCC && AV.BNCC.get(c)).filter(Boolean);
    if (!rows.length) return "";
    return "HABILIDADES DA BNCC (obrigatórias, texto oficial):\n" + rows.map((r) => "- " + r[0] + ": " + r[4]).join("\n") +
      "\nREGRAS: todo o conteúdo, os exemplos e cada questão devem desenvolver SOMENTE essas habilidades, no nível de complexidade do ano indicado. " +
      "Não cite nem invente outros códigos da BNCC. Se o tema pedido fugir dessas habilidades, aproxime o material delas.";
  }
  /* remove de todos os textos de um bloco os códigos BNCC que não foram escolhidos */
  function sanitizeCodes(value, codes) {
    if (typeof value === "string") return AV.BNCC.sanitize(value, codes);
    if (Array.isArray(value)) return value.map((v) => sanitizeCodes(v, codes));
    if (value && typeof value === "object") { const o = {}; for (const k in value) o[k] = sanitizeCodes(value[k], codes); return o; }
    return value;
  }

  /* Diálogo "Criar com IA" reutilizável */
  const QUESTION_KINDS = ["prova", "lista", "atividade"];          /* tipos que são questões por natureza */
  const NO_Q_DEFAULT = ["apostila", "plano", "projeto"];            /* tipos que nascem sem questões */
  /** botões de escolha única (seletor segmentado) */
  function seg(options, value, onChange, label) {
    let current = value;
    const wrap = h("div", { class: "seg", role: "group", "aria-label": label });
    const sync = () => wrap.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === current)));
    options.forEach(([v, text]) => wrap.appendChild(h("button", { type: "button", "data-v": v, onclick: () => { current = v; sync(); onChange && onChange(v); } }, text)));
    sync();
    return { el: wrap, get value() { return current; }, set(v) { current = v; sync(); } };
  }
  AV.aiCreateDialog = function (preset) {
    preset = preset || {};
    const p = AV.profile();
    const kinds = Object.keys(AV.KINDS).filter((k) => k !== "branco");
    const f = {
      kind: h("select", { class: "in", id: "ai-kind", onchange: () => syncKind() },
        kinds.map((k) => h("option", { value: k, selected: k === (preset.kind || "apostila") }, AV.KINDS[k][0])),
        h("option", { value: "slides", selected: preset.kind === "slides" }, "Apresentação de slides")),
      topic: h("input", { class: "in", id: "ai-topic", placeholder: "Ex.: Ciclo da água", value: preset.topic || "", oninput: AV.debounce((e) => bncc.setTopic(e.target.value), 300) }),
      count: h("input", { class: "in", id: "ai-count", type: "number", min: 0, max: 40, value: preset.count || 8 }),
      lang: h("select", { class: "in", id: "ai-lang", "data-notr": "" }, Object.keys(AV.LANGS).map((k) => h("option", { value: k, selected: k === (preset.lang || AV.lang()) }, AV.LANGS[k][2] + " " + AV.LANGS[k][0]))),
      images: h("input", { type: "checkbox", id: "ai-images", checked: preset.images === true }),
      extra: h("textarea", { class: "in", id: "ai-extra", placeholder: "Ex.: linguagem simples, incluir uma tabela, foco na realidade de Goiás..." }, preset.extra || "")
    };
    const questions = seg([["sem", AV.t("Sem questões")], ["com", AV.t("Com questões")]], "sem", () => syncKind(), AV.t("Questões"));
    const depth = seg([["essencial", AV.t("Essencial")], ["completo", AV.t("Completo")], ["aprofundado", AV.t("Aprofundado")]], preset.depth || "completo", null, AV.t("Nível de detalhe"));
    const qRow = h("div", { class: "f" }, h("span", null, AV.t("Questões")), questions.el);
    const countRow = h("label", { class: "f" }, "Nº de questões", f.count);
    const bncc = AV.bnccPicker({ level: preset.level, subject: preset.subject || p.subject, topic: preset.topic, codes: preset.bncc });
    let touchedQ = typeof preset.questions === "boolean";
    if (touchedQ) questions.set(preset.questions ? "com" : "sem");
    questions.el.addEventListener("click", () => { touchedQ = true; });
    /* mostra "Sem questões / Com questões" só onde faz sentido e o nº de questões só quando há questões */
    function syncKind() {
      const k = f.kind.value;
      if (!touchedQ) questions.set(NO_Q_DEFAULT.includes(k) || k === "slides" ? "sem" : "com");
      qRow.hidden = QUESTION_KINDS.includes(k);
      countRow.hidden = !QUESTION_KINDS.includes(k) && questions.value === "sem";
      go.lastChild.textContent = k === "slides" ? AV.t("Criar apresentação") : AV.t("Gerar material");
    }
    const go = h("button", { class: "btn pri", onclick: run }, AV.icon("sparkle"), h("span", null, "Gerar material"));
    const status = h("p", { class: "muted small", "aria-live": "polite" });
    const aiName = h("b", null, "...");
    AV.AI.label().then((l) => (aiName.textContent = l));
    let ctrl;
    const body = h("div", { style: { display: "grid", gap: "14px" } },
      h("div", { class: "form" },
        h("label", { class: "f" }, "Tipo de material", f.kind),
        h("label", { class: "f full" }, "Tema *", f.topic),
        h("div", { class: "full ai-opts" }, qRow, h("div", { class: "f" }, h("span", null, AV.t("Nível de detalhe")), depth.el)),
        countRow,
        h("label", { class: "f" }, "Idioma do material", f.lang),
        h("label", { class: "check full" }, f.images, AV.t("Buscar imagens automaticamente, com a fonte e a licença de cada uma")),
        h("label", { class: "f full" }, "Pedidos extras (opcional)", f.extra)),
      bncc.el,
      preset.sources ? h("p", { class: "note info" }, "As fontes selecionadas no Estúdio serão usadas como base.") : null,
      h("p", { class: "small muted" }, "IA: ", aiName, " · ", h("a", { href: "#config", onclick: () => { AV.LS.set("cfgJump", 1); d.close(); } }, "trocar o motor de IA")),
      status, h("div", { class: "row end" }, h("button", { class: "btn", onclick: () => d.close() }, "Cancelar"), go));
    const d = AV.dialog("Criar com IA", body, { onClose: () => ctrl && ctrl.abort() });
    syncKind();
    async function run() {
      if (!f.topic.value.trim()) { f.topic.focus(); status.textContent = AV.t("Informe o tema."); return; }
      const b = bncc.read();
      if (!b.ok) { status.textContent = AV.t(b.error); bncc.el.scrollIntoView({ block: "center" }); return; }
      const kind = f.kind.value;
      const withQ = QUESTION_KINDS.includes(kind) || questions.value === "com";
      const req = { kind, topic: f.topic.value.trim(), subject: b.subject, level: b.level, bncc: b.codes, count: withQ ? (+f.count.value || 0) : 0,
        questions: QUESTION_KINDS.includes(kind) ? undefined : withQ, depth: depth.value, images: f.images.checked,
        extra: f.extra.value.trim(), sources: preset.sources, lang: f.lang.value };
      if (kind === "slides" && typeof AV.openSlidesAI !== "function") { status.textContent = AV.t("O estúdio de slides não está disponível."); return; }
      /* pedido grande: a IA confirma o essencial antes de criar (o professor pode pular) */
      go.disabled = true;
      const final = AV.Saber ? await AV.Saber.refine(req) : req;
      go.disabled = false;
      if (!final) return;
      if (kind === "slides") { d.close(); AV.openSlidesAI(final); return; }
      AV.liveCreate(final, { dialog: d, onRetry: () => { d.close(); AV.aiCreateDialog(Object.assign({}, preset, final)); } });
    }
  };
})(globalThis.AV = globalThis.AV || {});
