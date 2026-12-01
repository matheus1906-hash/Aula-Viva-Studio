/**
 * Busca de imagens didáticas com licença livre (função do Vercel).
 *
 * GET /api/imagens?q=water+cycle&n=3   ->  { images: [{ data, title, credit, license, source, provider }] }
 *
 * O servidor busca na Wikimedia Commons e no Openverse, escolhe as melhores (grandes, sem logotipos, bandeiras
 * ou ícones, só domínio público, CC0, CC BY e CC BY-SA) e devolve a imagem pronta (data URL) com autor, licença
 * e página da fonte. Assim a imagem entra no documento como imagem, sem depender das regras do navegador.
 * Só baixa de upload.wikimedia.org e api.openverse.org (sem SSRF).
 */
"use strict";

const S = require("./_seguranca");

const ipLimit = S.rateLimiter([[10 * 60e3, 60], [24 * 3600e3, 500]]);
const UA = "AulaVivaStudio/5 (educational app; https://aulavivastudio.vercel.app)";
const LICENSE_OK = /^(public domain|pdm|cc0|cc[ -]?by(?:[ -]sa)?(?: [\d.]+)?)$/i;
const WEAK = /\b(logo|icon|ícone|flag|bandeira|coat of arms|bras[aã]o|signature|assinatura|stamp|selo|banner|button|qr|map of|locator|diagram of)\b/i;
const ALLOWED_HOSTS = new Set(["upload.wikimedia.org", "api.openverse.org"]);
const MAX_BYTES = 1200000;

const plain = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

async function getJson(url, ms) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), ms || 8000);
  try {
    const r = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" }, signal: ctrl.signal });
    if (!r.ok) throw new Error("upstream " + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

/** candidatos da Wikimedia Commons */
async function commons(q, want) {
  const u = new URL("https://commons.wikimedia.org/w/api.php");
  u.search = new URLSearchParams({ action: "query", format: "json", formatversion: "2", generator: "search", gsrsearch: q + " filetype:bitmap", gsrnamespace: "6",
    gsrlimit: String(Math.min(30, want * 6 + 6)), prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "900", iiextmetadatafilter: "LicenseShortName|Artist|ObjectName" });
  const data = await getJson(u);
  return (data.query && data.query.pages || []).sort((a, b) => a.index - b.index).map((p) => {
    const info = p.imageinfo && p.imageinfo[0] || {}, meta = info.extmetadata || {};
    return { thumb: info.thumburl, w: info.width, h: info.height, title: plain((meta.ObjectName && meta.ObjectName.value) || p.title.replace(/^File:/, "").replace(/\.[^.]+$/, "")),
      credit: plain(meta.Artist && meta.Artist.value), license: plain(meta.LicenseShortName && meta.LicenseShortName.value), source: info.descriptionurl, provider: "Wikimedia Commons" };
  });
}

/** candidatos do Openverse (acervo aberto de imagens com licença livre) */
async function openverse(q, want) {
  const u = new URL("https://api.openverse.org/v1/images/");
  u.search = new URLSearchParams({ q, license: "by,by-sa,cc0,pdm", page_size: String(Math.min(20, want * 4 + 4)), mature: "false" });
  const data = await getJson(u);
  return (data.results || []).map((r) => ({
    thumb: "https://api.openverse.org/v1/images/" + encodeURIComponent(r.id) + "/thumb/", w: r.width, h: r.height, title: plain(r.title),
    credit: plain(r.creator), license: r.license === "pdm" ? "Public domain" : r.license === "cc0" ? "CC0" : ("CC " + String(r.license || "").toUpperCase() + (r.license_version ? " " + r.license_version : "")),
    source: r.foreign_landing_url, provider: "Openverse"
  }));
}

/** autor legível: tira nomes de arquivo e listas de obras derivadas que a Commons às vezes coloca no campo */
function cleanCredit(credit) {
  let c = String(credit || "").replace(/\b[\w-]+\.(?:svg|png|jpe?g|gif|tiff?)\b\s*:?\s*\*?/gi, " ").replace(/^\W+/, "").replace(/\s+/g, " ").trim();
  if (c.length > 70) c = c.split(/[;(]|\s-\s|\sderivative work\b/i)[0].trim();
  return c.length >= 2 ? c.slice(0, 80) : "vários autores (ver fonte)";
}

function acceptable(c) {
  if (!c.thumb || !c.source || !/^https:\/\//.test(c.source)) return false;
  let host; try { host = new URL(c.thumb).hostname; } catch (e) { return false; }
  if (!ALLOWED_HOSTS.has(host)) return false;
  if (!LICENSE_OK.test(c.license || "")) return false;
  if (/by/i.test(c.license) && !c.credit) return false;                    /* CC BY exige crédito ao autor */
  if (WEAK.test(c.title || "")) return false;                              /* as melhores: sem logotipos, bandeiras, ícones */
  if ((c.w && c.w < 500) || (c.h && c.h < 300)) return false;
  return true;
}

async function download(c) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 9000);
  try {
    const r = await fetch(c.thumb, { headers: { "user-agent": UA }, signal: ctrl.signal, redirect: "follow" });
    if (!r.ok) return null;
    if (!ALLOWED_HOSTS.has(new URL(r.url).hostname) && !/\.wikimedia\.org$|\.openverse\.org$|staticflickr\.com$/.test(new URL(r.url).hostname)) return null;
    const type = String(r.headers.get("content-type") || "").split(";")[0].trim();
    if (!/^image\/(jpeg|png|webp)$/.test(type)) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    if (!buf.length || buf.length > MAX_BYTES) return null;
    return "data:" + type + ";base64," + buf.toString("base64");
  } catch (e) { return null; } finally { clearTimeout(t); }
}

async function findImages(q, n) {
  const lists = await Promise.allSettled([commons(q, n), openverse(q, n)]);
  const pool = [];
  /* intercala as fontes: Commons primeiro (mais didático), Openverse completa */
  const [a, b] = lists.map((x) => (x.status === "fulfilled" ? x.value.filter(acceptable) : []));
  for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) pool.push(a[i]); if (b[i]) pool.push(b[i]); }
  const out = [], seen = new Set();
  for (let i = 0; i < pool.length && out.length < n; i += 3) {
    const batch = pool.slice(i, i + 3).filter((c) => !seen.has(c.source));
    batch.forEach((c) => seen.add(c.source));
    const datas = await Promise.all(batch.map(download));
    batch.forEach((c, k) => { if (datas[k] && out.length < n) out.push({ data: datas[k], title: c.title.slice(0, 140), credit: c.credit ? cleanCredit(c.credit) : "Autor desconhecido", license: c.license, source: c.source, provider: c.provider }); });
  }
  return out;
}

module.exports = async function handler(req, res) {
  if (!S.guard(req, res)) return;
  if (req.method !== "GET") return S.sendJson(res, 405, { error: "method", message: "Use GET." });
  if (!ipLimit(S.clientIp(req))) return S.sendJson(res, 429, { error: "rate_limited", message: "Muitas buscas de imagens seguidas. Aguarde um pouco." });
  const url = new URL(req.url, "http://x");
  const q = String(url.searchParams.get("q") || "").replace(/[^\p{L}\p{N} .,'-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 120);
  const n = Math.max(1, Math.min(4, parseInt(url.searchParams.get("n"), 10) || 1));
  if (q.length < 2) return S.sendJson(res, 400, { error: "query", message: "Informe o que buscar." });
  try {
    const images = await findImages(q, n);
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=86400");
    return S.sendJson(res, 200, { images });
  } catch (e) {
    return S.sendJson(res, 502, { error: "upstream", message: "A busca de imagens não respondeu agora." });
  }
};
module.exports.acceptable = acceptable;
module.exports.cleanCredit = cleanCredit;
