// Pesquisa e recursos visuais na edição com IA (src/research.js + AV.AI.revise), com respostas simuladas.
import assert from "node:assert/strict";
import "../src/ai.js";
import "../src/research.js";
const av = globalThis.AV;
let id = 0;
av.newBlock = type => ({ type, id: String(++id) });
av.uid = () => "u" + (++id);
av.t = (s) => s;
av.toast = () => {};
av.docLang = () => "pt";
av.iaEndpoint = () => "https://aulavivastudio.vercel.app/api/ia";
av.BLOCKS = Object.fromEntries(["heading","paragraph","callout","table","bullets","choice_question","true_false","open_question","fill_blank","match"].map(type => [type, [null,null,null,{ text: "" }]]));
av.KindSpecs = { get: () => ({ guide: "Explique." }) };
const doc = { meta: { title: "Ciclo da água", kind: "plano" }, blocks: [{ type: "heading", id: "h", text: "Evaporação", level: 1 }, { type: "paragraph", id: "p", text: "A água evapora." }] };
const signal = new AbortController().signal;
const plan = { photo: false, diagram: true, links: true, onlyResources: true, query: "ciclo da água", imageQuery: "water cycle", steps: ["Evaporação", "Condensação", "Precipitação"] };
/* a IA escolhe a seção e os termos da imagem; no resto responde o plano de recursos */
let imgAsk = 0;
av.AI.json = async (prompt) => /quer imagens no material/.test(prompt) ? (imgAsk++, { images: [{ section: "Evaporação", query: "water evaporation" }], otherChanges: false }) : plan;
globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect(){}, fillText(){}, beginPath(){}, moveTo(){}, lineTo(){}, fill(){} }), toDataURL: () => "data:image/png;base64,ZGlhZw==" }) };
globalThis.FileReader = class { readAsDataURL() { this.result = "data:image/jpeg;base64,aW1n"; this.onload(); } };
let serverCalls = 0;
globalThis.fetch = async input => {
  const url = new URL(input);
  if (url.pathname === "/api/imagens") { serverCalls++; return Response.json({ images: [{ data: "data:image/jpeg;base64,aW1n", title: "Evaporation", credit: "Autora", license: "CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:Evap.jpg", provider: "Wikimedia Commons" }] }); }
  return Response.json({ query: { pages: [{ pageid: 123, title: "Ciclo da água", extract: "Circulação da água." }] } });
};

/* 1) imagens + fluxograma + links pedidos: imagem entra como IMAGEM (crédito na legenda), sem bloco de link da imagem */
let summary;
const revision = await av.AI.revise(doc, "Adicione imagens, fluxogramas e links.", signal, text => { summary = text; });
const images = revision.filter(b => b.type === "image");
assert.equal(imgAsk, 1, "a IA escolhe a seção da imagem");
assert.equal(serverCalls, 1, "a imagem vem do servidor do site");
assert.equal(images.length, 2, "foto da seção + fluxograma");
assert.match(images.find((b) => /Autora/.test(b.caption)).caption, /CC BY 4\.0 · Wikimedia Commons \(commons\.wikimedia\.org\/wiki\/File:Evap\.jpg\)/, "crédito, licença e fonte na legenda");
assert.equal(revision.indexOf(images.find((b) => /Autora/.test(b.caption))), 2, "a imagem entra logo depois do primeiro parágrafo da seção");
assert.ok(revision.filter(b => b.type === "link").every((b) => !/imagem/i.test(b.label)), "nenhum link de 'fonte da imagem'");
assert.equal(revision.filter(b => b.type === "link").length, 1, "links de referência só porque foram pedidos");
assert.match(summary, /2 figura/);
assert.equal(doc.blocks.length, 2, "o original não muda");

/* 2) só imagens: nenhum link de referência entra */
const onlyImages = await av.AI.revise(doc, "Coloque imagens no plano de aula", signal);
assert.equal(onlyImages.filter(b => b.type === "image").length, 1);
assert.equal(onlyImages.filter(b => b.type === "link").length, 0, "pedido de imagens não vira links");

/* 3) substituição idêntica é recusada */
av.AI.json = async () => ({ changes: [{ action: "replace", index: 1, block: { type: "paragraph", text: "A água evapora." } }] });
await assert.rejects(av.AI.revise(doc, "Melhore.", signal), /Nenhuma alteração/);

/* 4) sem rede: o professor é avisado em vez de receber links no lugar das imagens */
av.AI.json = async (prompt) => /quer imagens no material/.test(prompt) ? { images: [{ section: "Evaporação", query: "x" }], otherChanges: false } : { ...plan, diagram: false, links: false };
globalThis.fetch = async () => { throw Error("offline"); };
await assert.rejects(av.AI.revise(doc, "Adicione imagens.", signal), /nenhuma imagem com licença livre/i);
console.log("Pesquisa: imagem pelo servidor com crédito na legenda, sem links não pedidos, fluxograma, links pedidos, substituição idêntica e falha de rede verificados.");
