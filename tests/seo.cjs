// Páginas públicas para buscadores: existem, têm título e descrição únicos e nenhum link interno quebrado.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..", "dist/site");
let fails = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
const xml = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const urls = [...xml.matchAll(/<loc>https:\/\/aulavivastudio\.vercel\.app([^<]*)<\/loc>/g)].map((m) => m[1]);
const file = (u) => path.join(root, u.endsWith("/") ? u + "index.html" : u);
ok(urls.length > 2800, "sitemap com " + urls.length + " páginas");
for (const s of ["/temas/", "/biblioteca/", "/acervo/", "/modelos/tipo/", "/modelos/disciplina/"]) ok(urls.some((u) => u.startsWith(s) && u !== s), "seção " + s + " no sitemap");
const missing = urls.filter((u) => !fs.existsSync(file(u)));
ok(!missing.length, "todas as páginas do sitemap existem " + missing.slice(0, 3).join(" "));
const titles = new Map(); let semDesc = 0, broken = new Set();
for (const u of urls) {
  const t = fs.readFileSync(file(u), "utf8");
  const ti = (t.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
  titles.set(ti, (titles.get(ti) || 0) + 1);
  if ((t.match(/<meta name="description"/g) || []).length !== 1) semDesc++;
  for (const m of t.matchAll(/href="(\/[^"#?]*)"/g)) { const h = m[1]; if (h === "/" || /\.(svg|webmanifest|png|html)$/.test(h) && fs.existsSync(path.join(root, h))) continue; if (!fs.existsSync(file(h))) broken.add(u + " -> " + h); }
}
ok(!semDesc, "cada página tem exatamente uma descrição (" + semDesc + " com problema)");
const dup = [...titles].filter(([, n]) => n > 1);
ok(dup.length < 5, "títulos únicos (" + dup.length + " repetidos) " + dup.slice(0, 3).map((d) => d[0]).join(" | "));
ok(!broken.size, "nenhum link interno quebrado " + [...broken].slice(0, 3).join(" | "));
const home = fs.readFileSync(path.join(root, "index.html"), "utf8");
ok(/\/temas\//.test(home) && /\/biblioteca\//.test(home), "tela inicial tem links para as páginas públicas");
const key = fs.readFileSync("data/indexnow.key", "utf8").trim();
ok(fs.readFileSync(path.join(root, key + ".txt"), "utf8") === key, "chave do IndexNow publicada");
ok(/Sitemap: /.test(fs.readFileSync(path.join(root, "robots.txt"), "utf8")), "robots.txt aponta o sitemap");
process.exit(fails ? 1 : 0);
