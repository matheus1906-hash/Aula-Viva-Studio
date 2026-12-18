import { execSync } from "node:child_process";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { readingText } from "./reading-text.mjs";
import { buildSeo, homeHead, HOME_TITLE, NOSCRIPT } from "./seo.mjs";
import { gunzipSync, gzipSync } from "node:zlib";
import { loadBrand, rebrand, leftovers, isOriginal } from "./brand.mjs";
const BRAND = loadBrand();
const order = ["core.js", "shield.js", "home-icons.js", "vault.js", "i18n.js", "i18n-dict.js", "i18n-extra.js", "importers.js", "exporters.js", "atividades.js", "biblioteca-data.js", "providers.js", "bncc.js", "bncc-ui.js", "intent.js", "kinds.js", "research.js", "saber.js", "ai.js", "ai-live.js", "ai-settings.js", "preview.js", "editor.js", "home-planner.js", "views.js", "chat-studio.js", "animacao.js", "animacao-modelos.js", "slides-modelos.js", "slides.js", "reader.js", "views2.js", "questoes.js", "turma.js", "conta.js", "share.js", "nuvem.js", "auth.js", "motion.js", "voz.js", "main.js"];
/* SRI: o navegador só roda as bibliotecas do CDN se forem idênticas às versões verificadas */
const SRI_FILES = { jspdf: "jspdf/dist/jspdf.umd.min.js", docx: "docx/build/index.umd.js", pptx: "pptxgenjs/dist/pptxgen.bundle.js", jszip: "jszip/dist/jszip.min.js", mammoth: "mammoth/mammoth.browser.min.js", pdfjs: "pdfjs-dist/build/pdf.min.js" };
const SRI = {};
for (const [key, file] of Object.entries(SRI_FILES)) {
  const p = "node_modules/" + file;
  if (fs.existsSync(p)) SRI[key] = "sha384-" + createHash("sha384").update(fs.readFileSync(p)).digest("base64");
}
const animExtra = fs.existsSync("data/animacoes-extra.json") ? fs.readFileSync("data/animacoes-extra.json", "utf8").replace(/<\//g, "<\\/") : "[]";
const js = order.filter((f) => fs.existsSync("src/" + f)).map((f) => "/* " + f + " */\n" + fs.readFileSync("src/" + f, "utf8").replace("/*ANIM_EXTRA*/[]", () => animExtra).replace("/*SRI*/{}", () => JSON.stringify(SRI))).join("\n;\n");
const fonts = [["Figtree","figtree"],["Bricolage Grotesque","bricolagegrotesque"]].map(([family, file]) => {
  const encoded = fs.readFileSync("data/fonts/" + file + ".ttf").toString("base64");
  return "@font-face{font-family:'" + family + "';font-style:normal;font-weight:300 900;font-display:swap;src:url(data:font/ttf;base64," + encoded + ") format('truetype')}";
}).join("\n");
const css = fonts + "\n" + fs.readFileSync("src/app.css", "utf8") + "\n" + fs.readFileSync("src/theme-v4.css", "utf8");
const v4 = fs.existsSync("src/icons-v4.html") ? fs.readFileSync("src/icons-v4.html", "utf8") : "";
const v4ids = new Set([...v4.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]));
const strip = (t) => t.replace(/<symbol id="([^"]+)"[\s\S]*?<\/symbol>\s*/g, (m, id) => (v4ids.has(id) ? "" : m));
const icons = v4 + strip(fs.readFileSync("src/icons-app.html", "utf8"));
const shellSrc = strip(fs.readFileSync("src/shell.html", "utf8"));
let html = shellSrc.replace("<!--ICONS-->", () => icons);
if (js.includes("</script")) throw new Error("JS contains </script");
html = html.replace("/*CSS*/", () => css).replace("/*JS*/", () => js);
fs.mkdirSync("dist/data", { recursive: true });
fs.writeFileSync("dist/aulaviva-studio.html", html);
// modelos: originais + extras (placeholders de caça-palavras/cruzadinha viram atividades geradas)
globalThis.AV = {}; const vm = await import("node:vm");
vm.runInThisContext(fs.readFileSync("src/atividades.js", "utf8"));
let modelos = JSON.parse(fs.readFileSync("data/modelos.json", "utf8"));
let seed = 7;
for (const extraFile of ["data/modelos-extra.json", "data/modelos-novos.json"]) {
  if (!fs.existsSync(extraFile)) continue;
  const extra = JSON.parse(fs.readFileSync(extraFile, "utf8"));
  for (const x of extra) {
    x.doc.blocks = x.doc.blocks.flatMap((b) => {
      if (b.type === "gen_wordsearch") return AV.atividades.wordSearch({ title: b.title, words: b.words, seed: seed++ });
      if (b.type === "gen_crossword") return AV.atividades.crossword({ title: b.title, entries: (b.entries || []).map((e) => ({ answer: e[0], clue: e[1] })), seed: seed++ });
      return [b];
    });
  }
  const ids = new Set(modelos.map((m) => m.id)); modelos = modelos.concat(extra.filter((x) => !ids.has(x.id)));
}
/* BNCC nos modelos prontos: habilidades oficiais do ano e componente mais ligadas ao tema de cada modelo */
vm.runInThisContext(fs.readFileSync("src/bncc.js", "utf8"));
AV.BNCC.use(JSON.parse(fs.readFileSync("data/bncc.json", "utf8")));
let semBncc = 0;
for (const m of modelos) {
  /* habilidades escolhidas à mão pelo autor do modelo têm prioridade sobre a sugestão automática */
  if (Array.isArray(m.bncc) && m.bncc.length && m.bncc.every((c) => AV.BNCC.get(c))) { if (m.doc && m.doc.meta) m.doc.meta.bncc = m.bncc; continue; }
  const info = AV.BNCC.levelInfo(m.level || (m.doc && m.doc.meta && m.doc.meta.level));
  const sigla = AV.BNCC.siglaFor(m.subject, info.etapa);
  const list = info.etapa ? AV.BNCC.filter({ etapa: info.etapa, ano: info.etapa === "EM" ? 0 : info.ano, sigla }) : [];
  const codes = AV.BNCC.suggest(m.title + " " + (m.description || ""), list, 2).map((r) => r[0]);
  m.bncc = codes; if (m.doc && m.doc.meta) m.doc.meta.bncc = codes;
  if (!codes.length) semBncc++;
}
console.log("modelos com BNCC:", modelos.length - semBncc, "de", modelos.length);
fs.writeFileSync("dist/data/modelos.json", JSON.stringify(modelos));
/* banco de questões (gerado por tools/questoes-gerar.mjs): o site busca o arquivo; a versão offline leva embutido */
const questoesRaw = fs.readFileSync("data/questoes.json", "utf8");
for (const dir of ["dist/data", "dist/site/data"]) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(dir + "/questoes.json", questoesRaw); }
const repos = JSON.parse(fs.readFileSync("data/acervo-repos.json", "utf8"));
const obras = fs.existsSync("data/acervo-obras.json") ? JSON.parse(fs.readFileSync("data/acervo-obras.json", "utf8")) : [];
const acervo = { repositorios: repos, obras };
const { extras, edicoes } = JSON.parse(fs.readFileSync("data/edicoes.json", "utf8"));
const livros = JSON.parse(fs.readFileSync("data/livros.json", "utf8")).concat(extras);
const textosInline = {};
fs.rmSync("dist/site/data/textos", { recursive: true, force: true });
for (const dir of ["dist/data/textos", "dist/site/data/textos"]) fs.mkdirSync(dir, { recursive: true });
for (const livro of livros) {
  const edicao = edicoes[livro.id];
  if (!edicao) continue; // livros com leitura no acervo externo (Internet Archive), sem texto hospedado aqui
  Object.assign(livro, edicao);
  const compressed = fs.readFileSync("data/textos/" + livro.id + ".txt.gz");
  const texto = gunzipSync(compressed);
  if (texto.length !== edicao.bytes) throw new Error("Texto incompleto: " + livro.title);
  const formatted = Buffer.from(readingText(texto.toString("utf8"), livro));
  livro.bytes = formatted.length;
  livro.local = "data/textos/" + livro.id + ".txt";
  fs.writeFileSync("dist/" + livro.local, formatted);
  /* no site, o texto vai comprimido (o leitor descomprime): cada versão publicada fica bem menor */
  fs.writeFileSync("dist/site/" + livro.local + ".gz", gzipSync(formatted, { level: 9 }));
  /* a versão offline (um arquivo só) leva só o acervo original; os demais livros abrem pelo site */
  if (edicao.inline !== false) textosInline[livro.id] = gzipSync(formatted).toString("base64");
}
/* BNCC para ler na plataforma: gerada dos dados oficiais de habilidades (etapa, componente, ano, objeto de conhecimento) */
{
  const B = JSON.parse(fs.readFileSync("data/bncc.json", "utf8"));
  const ANOS = (a) => a.length > 1 ? a[0] + "º ao " + a[a.length - 1] + "º ano" : a[0] + "º ano";
  const make = (id, title, obra, etapas, intro) => {
    const parts = [title.toUpperCase(), "", intro, "", "Fonte: " + B.fonte, ""];
    for (const et of etapas) {
      const comps = Object.keys(B.componentes).filter((k) => k.startsWith(et + "-"));
      for (const ck of comps) {
        const hs = B.h.filter((x) => x[1] === et && x[2] === ck.split("-")[1]); if (!hs.length) continue;
        parts.push("", (et === "EI" ? "Educação Infantil — campo de experiência: " : et === "EM" ? "Ensino Médio — " : "Ensino Fundamental — ") + B.componentes[ck], "");
        const byYear = new Map(); for (const x of hs) { const k = et === "EI" ? (B.grupos_ei[x[3][0]] || "") : et === "EM" ? "" : ANOS(x[3]); if (!byYear.has(k)) byYear.set(k, []); byYear.get(k).push(x); }
        for (const [k, l] of byYear) { if (k) parts.push(k, ""); let obj = ""; for (const x of l) { if (x[5] && x[5] !== obj) { obj = x[5]; parts.push("Objeto de conhecimento: " + obj); } parts.push("(" + x[0] + ") " + x[4]); } parts.push(""); }
      }
    }
    const txt = Buffer.from(parts.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n");
    const livro = { id, title, authors: ["Brasil. Ministério da Educação"], year: 2018, group: "Documentos oficiais e legislação", area: "Educação", lang: "pt", doc: true, obra,
      credit: "Habilidades da BNCC (MEC, 2018), organizadas a partir dos dados abertos bncc-dados (CC BY 4.0)", read: "http://basenacionalcomum.mec.gov.br/", bytes: txt.length, local: "data/textos/" + id + ".txt" };
    fs.writeFileSync("dist/" + livro.local, txt); fs.writeFileSync("dist/site/" + livro.local + ".gz", gzipSync(txt, { level: 9 }));
    textosInline[id] = gzipSync(txt).toString("base64");
    livros.push(livro);
  };
  make("doc-bncc-habilidades", "Base Nacional Comum Curricular — Educação Infantil e Ensino Fundamental (objetivos e habilidades)", "bncc-2017-infantil-fundamental", ["EI", "EF"], "Todos os objetivos de aprendizagem da Educação Infantil e as habilidades do Ensino Fundamental, por componente, ano e objeto de conhecimento, com o código oficial de cada habilidade.");
  make("doc-bncc-em-habilidades", "Base Nacional Comum Curricular — Ensino Médio (habilidades)", "bncc-2018-ensino-medio", ["EM"], "Todas as habilidades do Ensino Médio, por área do conhecimento, com o código oficial de cada habilidade.");
}
fs.writeFileSync("dist/data/livros.json", JSON.stringify(livros));
/* acervo acadêmico: cada obra com texto hospedado aponta para o livro/documento lido no leitor da plataforma */
{
  const nrm = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const ALIAS = { "o alienista": "papeis avulsos", "memorias postumas de bras cubas": "memorias postumas de bras cubas" };
  const hosted = livros.filter((b) => b.bytes);
  let ligadas = 0;
  for (const o of obras) {
    let b = hosted.find((x) => x.obra === o.id);
    if (!b && o.type === "ebook") {
      const t = ALIAS[nrm(o.title)] || nrm(o.title), autor = nrm((o.authors || [])[0]).split(" ").pop();
      b = hosted.find((x) => nrm(x.title) === t && nrm((x.authors || []).join(" ")).includes(autor));
    }
    if (b) { o.bookId = b.id; ligadas++; }
  }
  console.log("acervo acadêmico: obras lidas na plataforma", ligadas, "de", obras.length);
}
/* BNCC oficial e escolas do Censo Escolar (INEP): o site carrega sob demanda */
const bnccRaw = fs.readFileSync("data/bncc.json", "utf8");
for (const dir of ["dist/data", "dist/site/data"]) { fs.mkdirSync(dir + "/escolas", { recursive: true }); fs.writeFileSync(dir + "/bncc.json", bnccRaw); }
for (const f of fs.readdirSync("data/escolas")) fs.copyFileSync("data/escolas/" + f, "dist/site/data/escolas/" + f);
fs.writeFileSync("dist/data/acervo.json", JSON.stringify(acervo));
// versão para hospedar: arquivo único, modelos embutidos
/* vitrine da tela de entrada: arquivos em alta resolução no site; embutidas só na versão offline */
const shotFiles = fs.existsSync("data/login") ? fs.readdirSync("data/login").filter((f) => f.endsWith(".webp")).sort() : [];
for (const dir of ["dist/login", "dist/site/login"]) { fs.mkdirSync(dir, { recursive: true }); shotFiles.forEach((f) => fs.copyFileSync("data/login/" + f, dir + "/" + f)); }
const shots = JSON.stringify(shotFiles.map((f) => "login/" + f));
const shotsInline = JSON.stringify(shotFiles.map((f) => "data:image/webp;base64," + fs.readFileSync("data/login/" + f).toString("base64")));
/* CSP: uma única fonte, o cabeçalho do vercel.json (o meta não aceita frame-ancestors) */
const CSP = JSON.parse(fs.readFileSync("vercel.json", "utf8")).headers[0].headers.find((x) => x.key === "Content-Security-Policy").value.replace(/;\s*frame-ancestors[^;]*/, "");

fs.writeFileSync("dist/csp.txt", CSP);
/* digitalizações: partes de até 6 MB servidas pela CDN do GitHub (jsDelivr), no commit desta versão */
{
  const files = fs.readdirSync("data/facsimiles").sort();
  for (const book of livros.filter((b) => b.facsimile)) { const f = book.id + ".pdf"; book.facsimileParts = files.filter((n) => n === f || n.startsWith(f + ".")); }
}
let SCAN_SHA = process.env.VERCEL_GIT_COMMIT_SHA || "";
if (!/^[0-9a-f]{40}$/.test(SCAN_SHA)) { try { SCAN_SHA = execSync("git rev-parse HEAD", { encoding: "utf8" }).trim(); } catch (e) { SCAN_SHA = "main"; } }
const SCAN_CDN = "https://cdn.jsdelivr.net/gh/matheus1906-hash/Aula-Viva-Studio@" + SCAN_SHA + "/data/facsimiles/";
const inline = "globalThis.AV=globalThis.AV||{};AV.STANDALONE=true;AV.SCAN_CDN=" + JSON.stringify(SCAN_CDN) + ";AV.BNCC_INLINE=" + bnccRaw.replace(/<\//g, "<\\/") + ";AV.LOGIN_SHOTS=" + shots + ";AV.MODELOS_INLINE=" + JSON.stringify(modelos).replace(/<\//g, "<\\/") + ";AV.ACERVO_INLINE=" + JSON.stringify(acervo).replace(/<\//g, "<\\/") + ";AV.LIVROS_INLINE=" + JSON.stringify(livros).replace(/<\//g, "<\\/") + ";\n";
const solo = shellSrc.replace("<!--ICONS-->", () => icons).replace("/*CSS*/", () => css).replace("/*JS*/", () => inline + js)
  .replace("<title>", '<!doctype html><html lang="pt-BR" translate="no" class="notranslate"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta http-equiv="Content-Security-Policy" content="' + CSP + '"><meta name="referrer" content="no-referrer"><title>').replace("<style>", "<style>body{margin:0}") + "</body></html>";
fs.writeFileSync("dist/aulaviva-studio-standalone.html", solo.replace('<svg width="0"', '</head><body><svg width="0"'));
// site pronto para hospedar (GitHub Pages, Vercel, Netlify): dist/site/index.html
fs.mkdirSync("dist/site", { recursive: true });
/* site oficial: cabeçalho de SEO (título, descrição, dados estruturados) e conteúdo para quem não roda JavaScript */
fs.writeFileSync("dist/site/index.html", fs.readFileSync("dist/aulaviva-studio-standalone.html", "utf8")
  .replace(/<meta name="description"[^>]*>/, "").replace("<title>AulaViva Studio</title>", () => "<title>" + HOME_TITLE + "</title>" + homeHead({ modelos: modelos.length, livros: livros.length }))
  .replace("<body>", () => "<body>" + NOSCRIPT));
fs.copyFileSync("data/og.png", "dist/site/og.png");
/* arquivos de verificação dos buscadores (Google Search Console, Bing): publicados na raiz, sem alteração */
if (fs.existsSync("data/verificacao")) for (const f of fs.readdirSync("data/verificacao")) if (/^(google[0-9a-f]+\.html|BingSiteAuth\.xml|yandex_[0-9a-f]+\.html)$/.test(f)) fs.copyFileSync("data/verificacao/" + f, "dist/site/" + f);
const seo = buildSeo({ outDir: "dist/site", modelos, bncc: JSON.parse(bnccRaw), livros, obras });
console.log("SEO: páginas no sitemap", seo.pages);
// Apenas a distribuição offline transporta o acervo inteiro no HTML.
const offline = fs.readFileSync("dist/site/index.html", "utf8").replace("AV.STANDALONE=true;", () =>
  "AV.STANDALONE=true;AV.TEXTOS_INLINE=" + JSON.stringify(textosInline) + ";AV.QUESTOES_INLINE=" + questoesRaw.replace(/<\//g, "<\\/") + ";").replace("AV.LOGIN_SHOTS=" + shots + ";", () => "AV.LOGIN_SHOTS=" + shotsInline + ";");
fs.writeFileSync("dist/aulaviva-studio-standalone.html", offline);
for (const dir of ["dist", "dist/site"]) {
  const scanDir = dir + "/data/facsimiles";
  const files = fs.readdirSync("data/facsimiles").sort();
  /* no site, as digitalizações (centenas de MB) não entram em cada versão da Vercel: o leitor baixa as
     partes pela CDN do GitHub (jsDelivr), fixadas no commit publicado */
  if (dir === "dist/site") { fs.rmSync(scanDir, { recursive: true, force: true }); continue; }
  fs.mkdirSync(scanDir, { recursive: true });
  for (const book of livros.filter(b => b.facsimile)) {
    const file = book.id + ".pdf";
    const parts = files.filter(name => name === file || name.startsWith(file + "."));
    if (!parts.length) throw new Error("Digitalização ausente: " + book.title);
    fs.writeFileSync(scanDir + "/" + file, "");
    const hash = createHash("sha256");
    for (const part of parts) {
      const data = fs.readFileSync("data/facsimiles/" + part);
      hash.update(data);
      fs.appendFileSync(scanDir + "/" + file, data);
    }
    if (hash.digest("hex") !== book.facsimileSha256) throw new Error("Digitalização incompleta: " + book.title);
  }
  fs.mkdirSync(dir + "/reader-pdf", { recursive: true });
  for (const file of ["pdf.min.mjs", "pdf.worker.min.mjs"]) fs.copyFileSync("node_modules/reader-pdf/build/" + file, dir + "/reader-pdf/" + file);
  for (const path of ["standard_fonts","cmaps","wasm","LICENSE"]) fs.cpSync("node_modules/reader-pdf/" + path, dir + "/reader-pdf/" + path, {recursive:true});
}
fs.copyFileSync("src/planos.html", "dist/site/planos.html");
fs.copyFileSync("src/planos.html", "dist/planos.html");
fs.writeFileSync("dist/site/.nojekyll", "");
/* marca: troca o nome visível em tudo o que é publicado (brand.json); identificadores internos ficam iguais */
if (!isOriginal(BRAND)) {
  const VERIFY = /^(google[0-9a-f]+\.html|BingSiteAuth\.xml|yandex_[0-9a-f]+\.html|[0-9a-f]{32}\.txt)$/;
  const walk = (dir, skip) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (skip.includes(e.name) ? [] : walk(dir + "/" + e.name, skip)) : [dir + "/" + e.name]);
  const files = [...walk("dist/site", ["data", "reader-pdf", "login"]), ...fs.readdirSync("dist").filter((f) => /\.html$/.test(f)).map((f) => "dist/" + f)]
    .filter((f) => /\.(html|xml|webmanifest|txt|svg)$/.test(f) && !VERIFY.test(f.split("/").pop()));
  const bad = [];
  for (const f of files) {
    const t = rebrand(fs.readFileSync(f, "utf8"), BRAND);
    fs.writeFileSync(f, t);
    if (!/\/sitemap\.xml$/.test(f)) for (const l of leftovers(t, BRAND)) bad.push(f + ": …" + l + "…");
  }
  if (bad.length) throw new Error("Nome antigo ainda aparece:\n" + bad.slice(0, 10).join("\n"));
  console.log("Marca:", BRAND.name, "em", files.length, "arquivos");
}
console.log("modelos", modelos.length, "obras", obras.length, "livros", livros.length);
console.log("dist/aulaviva-studio.html", (html.length / 1024).toFixed(0) + " KB", "missing:", order.filter((f) => !fs.existsSync("src/" + f)));
