(function (AV) {
  "use strict";
  const media = /imag(?:em|ens|en|es)|image|foto|ilustr|illustr|figura|diagrama|diagram|esquema|fluxo(?:grama)?|flowchart|flujo|fluxograma|fluxogram|infogr/i;
  const search = /links?\b|fontes?\b|refer[eê]ncia|pesquis|busc|internet|online|sites?\b|sources?\b|research|search|fuentes?\b/i;
  const block = (type, fields) => Object.assign(AV.newBlock(type), fields);
  const plain = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim();
  async function pages(host, params, signal) {
    const u = new URL("https://" + host + "/w/api.php");
    u.search = new URLSearchParams({ action: "query", generator: "search", format: "json", formatversion: "2", origin: "*", ...params });
    const response = await fetch(u, { signal, credentials: "omit", referrerPolicy: "no-referrer" });
    if (!response.ok) throw Error("Busca indisponível");
    const data = await response.json();
    return (data.query?.pages || []).sort((a, b) => a.index - b.index);
  }

  async function articles(query, lang, signal) {
    const host = (["pt", "es", "en"].includes(lang) ? lang : "pt") + ".wikipedia.org";
    const hits = await pages(host, { gsrsearch: query, gsrlimit: 3, prop: "extracts", exintro: 1, explaintext: 1, exchars: 650 }, signal);
    return hits.filter((p) => p.pageid > 0).map((p) => ({
      title: p.title, url: "https://" + host + "/?curid=" + p.pageid, excerpt: plain(p.extract).slice(0,650)
    }));
  }

  async function publications(query, signal) {
    const url = new URL("https://api.crossref.org/works");
    url.search = new URLSearchParams({ "query.bibliographic": query, rows: 3, select: "DOI,title,publisher" });
    const response = await fetch(url, { signal, credentials: "omit" });
    if (!response.ok) throw Error("Catálogo indisponível");
    const records = (await response.json()).message?.items || [];
    return records.filter((item) => item.title?.[0] && /^10\.\d{4,9}\/\S+$/i.test(item.DOI)).map((item) => ({
      title: plain(item.title[0]), url: "https://doi.org/" + item.DOI.split("/").map(encodeURIComponent).join("/"),
      excerpt: "Registro bibliográfico · " + plain(item.publisher)
    }));
  }

  async function references(query, language, academic, signal) {
    const hits = await articles(query, language, signal).catch(() => []);
    if (hits.length && !academic) return hits;
    const papers = await publications(query, signal).catch(() => []);
    return [...hits, ...papers];
  }

  /* imagens de licença livre (domínio público, CC0, CC BY, CC BY-SA) da Wikimedia Commons, com autor, licença e página da fonte */
  const WEAK = /\b(logo|icon|ícone|flag|bandeira|coat of arms|bras[aã]o|signature|assinatura|stamp|selo|banner|button|qr)\b/i;
  /* imagens prontas pelo servidor do site (Commons + Openverse): não dependem das regras do navegador */
  const IMG_DATA = /^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/;
  async function serverImages(query, n, signal) {
    const base = AV.iaEndpoint ? AV.iaEndpoint().replace(/\/api\/ia$/, "/api/imagens") : "/api/imagens";
    const r = await fetch(base + "?" + new URLSearchParams({ q: String(query).slice(0, 120), n: String(n) }), { signal, credentials: "omit" });
    if (!r.ok) throw Error("Busca de imagens indisponível");
    const j = await r.json();
    return (Array.isArray(j.images) ? j.images : []).filter((x) => x && IMG_DATA.test(x.data || "") && /^https:\/\//.test(x.source || "")).slice(0, n)
      .map((x) => ({ data: x.data, title: plain(x.title).slice(0, 140), credit: plain(x.credit).slice(0, 90) || "Autor desconhecido", license: plain(x.license).slice(0, 40), source: x.source, provider: plain(x.provider).slice(0, 40) || "Wikimedia Commons" }));
  }
  async function findImages(query, n, signal) {
    n = Math.max(1, Math.min(6, n || 1));
    try { const got = await serverImages(query, n, signal); if (got.length) return got; } catch (e) { if (signal?.aborted) throw e; }
    return directImages(query, n, signal);
  }
  async function directImages(query, n, signal) {
    n = Math.max(1, Math.min(6, n || 1));
    const hits = await pages("commons.wikimedia.org", { gsrsearch: query + " filetype:bitmap", gsrnamespace: 6, gsrlimit: Math.min(24, n * 5 + 4), prop: "imageinfo", iiprop: "url|extmetadata|size|mime", iiextmetadatafilter: "LicenseShortName|Artist", iiurlwidth: 960 }, signal);
    const out = [];
    for (const hit of hits) {
      if (out.length >= n) break;
      const info = hit.imageinfo?.[0], meta = info?.extmetadata;
      const license = plain(meta?.LicenseShortName?.value), author = plain(meta?.Artist?.value);
      const title = hit.title.replace(/^File:/, "").replace(/\.[^.]+$/, "");
      if (!/^https:\/\/upload\.wikimedia\.org\//.test(info?.thumburl || "") || !/^https:\/\/commons\.wikimedia\.org\/wiki\//.test(info?.descriptionurl || "")) continue;
      if (!/^(public domain|CC0|CC BY(?:-SA)? [\d.]+)$/i.test(license) || (!author && /^CC BY/i.test(license))) continue;
      /* as melhores: fotos e ilustrações grandes, sem logotipos, bandeiras ou ícones */
      if (WEAK.test(title) || (info.width && info.width < 500) || (info.height && info.height < 300)) continue;
      try {
        const response = await fetch(info.thumburl, { signal, credentials: "omit", redirect: "error" });
        if (!response.ok) continue;
        const blob = await response.blob();
        if (blob.size > 1500000 || !/^image\/(png|jpeg|webp)$/.test(blob.type)) continue;
        const data = await new Promise((resolve, reject) => {
          const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(blob);
        });
        out.push({ data, title: title.slice(0, 140), credit: (author || "Autor desconhecido").slice(0, 85), license, source: info.descriptionurl });
      } catch (e) { if (signal?.aborted) throw e; }
    }
    return out;
  }
  AV.findImages = findImages;
  /* bloco de imagem com a legenda de crédito e o link da fonte logo abaixo */
  /* a imagem entra como imagem; autor, licença e endereço da fonte ficam na legenda (sem bloco de link que o professor não pediu) */
  const shortUrl = (u) => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, "") + decodeURIComponent(x.pathname)).slice(0, 110); } catch (e) { return ""; } };
  const imageBlocks = (img, caption) => [
    block("image", { data: img.data, width: 78, caption: [caption, "Imagem: " + img.credit, img.license, (img.provider || "Wikimedia Commons") + (shortUrl(img.source) ? " (" + shortUrl(img.source) + ")" : "")].filter(Boolean).join(" · ").slice(0, 300) })
  ];
  AV.imageBlocks = imageBlocks;
  async function photo(query, signal, n) {
    const imgs = await findImages(query, n || 1, signal);
    return imgs.flatMap((img) => imageBlocks(img));
  }

  function flow(labels) {
    if (!Array.isArray(labels) || labels.length < 2 || labels.length > 8 || labels.some((s) => typeof s !== "string" || !s.trim() || s.length > 75)) return [];
    const canvas = document.createElement("canvas");
    canvas.width = 940; canvas.height = labels.length * 112;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "bold 26px sans-serif";
    labels.forEach((label, i) => {
      const y = i * 112 + 8;
      ctx.fillStyle = "#e4f3f0"; ctx.fillRect(30, y, 880, 70);
      ctx.fillStyle = "#173c36"; ctx.fillText(label, 470, y + 35, 840);
      if (i < labels.length - 1) { ctx.fillRect(467, y + 70, 6, 22); ctx.beginPath(); ctx.moveTo(459, y+91); ctx.lineTo(481,y+91); ctx.lineTo(470,y+104); ctx.fill(); }
    });
    return [block("image", { data: canvas.toDataURL("image/png"), width: 85, caption: "Fluxograma · " + labels.join(" → ").slice(0,280) })];
  }

  AV.research = async function (request, topic, language, signal) {
    const empty = { blocks: [], sources: [], notes: [], anchor: "", onlyResources: false };
    if (!media.test(request) && !search.test(request)) return empty;
    const plan = await AV.AI.json("Interprete o pedido de recursos didáticos considerando negações. Tema: " + topic + "\nPedido: " + request +
      '\nResponda {"photo":boolean,"diagram":boolean,"links":boolean,"research":boolean,"academic":boolean,"onlyResources":boolean,"query":"tema preciso no idioma do material","imageQuery":"termos do assunto em inglês para Wikimedia Commons","anchor":"palavra do título da seção apropriada","steps":["etapas concretas e curtas do processo"]}. Marque só recursos pedidos. Diferencie uma imagem fotográfica de um fluxograma. Para busca na internet marque research; para inclusão de fontes marque links. Para artigos científicos ou bibliografia acadêmica marque academic e research. onlyResources indica ausência de outra alteração textual solicitada. Não inclua dados pessoais em consultas. Para diagramas produza de 2 a 8 etapas conectadas e específicas do tema.', { signal, lang: language, tier: "complex" });
    if (!plan || typeof plan !== "object") throw Error("Não foi possível interpretar o pedido de recursos.");
    const out = { ...empty, onlyResources: plan.onlyResources === true && [plan.photo,plan.diagram,plan.links,plan.research].includes(true), anchor: String(plan.anchor || "").slice(0,100) };
    const timed = new AbortController(), abort = () => timed.abort();
    if (signal?.aborted) signal.throwIfAborted();
    signal?.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(abort, 18000);
    try {
      const query = String(plan.query || topic).trim().slice(0,180);
      const [refs, photos] = await Promise.allSettled([
        plan.links === true || plan.research === true ? references(query, language, plan.academic === true, timed.signal) : [],
        plan.photo === true ? photo(String(plan.imageQuery || query).slice(0,180), timed.signal, /\b(?:imagens|fotos|figuras|ilustra[cç][oõ]es|images|photos|pictures|im[aá]genes)\b/i.test(request) ? 3 : 1) : []
      ]);
      if (signal?.aborted) signal.throwIfAborted();
      out.sources = refs.status === "fulfilled" ? refs.value : [];
      const images = photos.status === "fulfilled" ? photos.value : [];
      out.blocks.push(...images);
      if (plan.photo === true && !images.length) out.notes.push("Imagem: nenhuma miniatura com crédito e licença pôde ser incorporada.");
      if (plan.diagram === true) {
        const diagram = flow(plan.steps); out.blocks.push(...diagram);
        if (!diagram.length) out.notes.push("Fluxograma: a sequência de etapas ficou incompleta.");
      }
      /* as fontes sempre servem de referência para a IA; viram links no material só quando o professor pede links/fontes */
      const askedLinks = /\b(?:links?|fontes?|refer[eê]ncias?|sites?|bibliografia|artigos?|sources?|references?|fuentes?|referencias)\b/i.test(request);
      if (askedLinks) for (const s of out.sources) out.blocks.push(block("link", { label: s.title, url: s.url, description: s.excerpt.slice(0,260) }));
      if ((plan.links === true || plan.research === true) && !out.sources.length) out.notes.push("Busca de referências sem resultados disponíveis.");
      return out;
    } finally { clearTimeout(timer); signal?.removeEventListener("abort", abort); }
  };
  AV.placeResources = (blocks, pack) => {
    const seen = new Set(blocks.flatMap((b) => [b.url, b.data]).filter(Boolean));
    const extra = pack.blocks.filter((b) => { const key = b.url || b.data; if (seen.has(key)) return false; seen.add(key); return true; });
    const start = pack.anchor ? blocks.findIndex((b) => b.type === "heading" && String(b.text).toLowerCase().includes(pack.anchor.toLowerCase())) : -1;
    const next = start < 0 ? -1 : blocks.findIndex((b, i) => i > start && b.type === "heading");
    const at = next < 0 ? blocks.length : next;
    return [...blocks.slice(0, at), ...extra, ...blocks.slice(at)];
  };
})(globalThis.AV = globalThis.AV || {});
