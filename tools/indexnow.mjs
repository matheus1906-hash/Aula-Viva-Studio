/**
 * Avisa os buscadores (Bing, Yandex, Naver, Seznam, Yep e, pelo Bing, DuckDuckGo, Yahoo e Ecosia)
 * pelo protocolo IndexNow que páginas do site foram publicadas ou mudaram.
 * Uso: node tools/indexnow.mjs [--all] [arquivo-com-urls-anteriores]
 *   --all: envia todas as páginas do sitemap; sem ele, só as novas e as páginas principais.
 */
import fs from "node:fs";
const SITE = "https://aulavivastudio.vercel.app", HOST = new URL(SITE).host;
const key = fs.readFileSync("data/indexnow.key", "utf8").trim();
const all = process.argv.includes("--all");
const prevFile = process.argv.filter((a) => !a.startsWith("--"))[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* espera o site publicado já ter a chave (a Vercel termina o deploy antes ou depois deste passo) */
for (let i = 0; i < 30; i++) {
  const r = await fetch(SITE + "/" + key + ".txt", { cache: "no-store" }).catch(() => null);
  if (r && r.ok && (await r.text()).trim() === key) break;
  if (i === 29) { console.log("A chave do IndexNow ainda não está no site; nada enviado."); process.exit(0); }
  await sleep(20000);
}
/* depois de um push: espera a Vercel publicar a mesma versão do sitemap gerada aqui */
const local = fs.existsSync("dist/site/sitemap.xml") ? fs.readFileSync("dist/site/sitemap.xml", "utf8").replace(/<lastmod>[^<]*<\/lastmod>/g, "") : "";
let xml = "";
for (let i = 0; i < 45; i++) {
  xml = await (await fetch(SITE + "/sitemap.xml?v=" + Date.now(), { cache: "no-store" })).text();
  if (!local || xml.replace(/<lastmod>[^<]*<\/lastmod>/g, "") === local) break;
  await sleep(20000);
}
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
let prev = new Set();
try { prev = new Set(fs.readFileSync(prevFile, "utf8").split("\n").filter(Boolean)); } catch (e) {}
const principais = ["/", "/modelos/", "/bncc/", "/temas/", "/biblioteca/", "/acervo/", "/planos.html"].map((u) => SITE + u);
const enviar = all || !prev.size ? urls : [...new Set(principais.concat(urls.filter((u) => !prev.has(u))))];
console.log("páginas no sitemap:", urls.length, "· enviando:", enviar.length);
for (let i = 0; i < enviar.length; i += 10000) {
  const body = { host: HOST, key, keyLocation: SITE + "/" + key + ".txt", urlList: enviar.slice(i, i + 10000) };
  for (const api of ["https://api.indexnow.org/indexnow", "https://www.bing.com/indexnow", "https://yandex.com/indexnow"]) {
    const r = await fetch(api, { method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body: JSON.stringify(body) }).catch((e) => ({ status: "erro " + e.message }));
    console.log(api, "->", r.status);
  }
}
if (prevFile) fs.writeFileSync(prevFile, urls.join("\n"));
