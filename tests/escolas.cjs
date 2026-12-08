// Escolha da instituição: todas as escolas do Censo Escolar e as faculdades e universidades do Censo Superior.
const { chromium } = require("playwright"); const http = require("http"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..", "dist/site");
let fails = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
const types = { ".html": "text/html", ".json": "application/json", ".js": "text/javascript" };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }).listen(8853);
(async () => {
  /* base completa: os 27 estados, 5.570 cidades, educação básica e superior */
  let total = 0, mun = 0, sup = 0, par = 0; const ufs = fs.readdirSync(path.join(root, "data/escolas"));
  for (const f of ufs) { const d = JSON.parse(fs.readFileSync(path.join(root, "data/escolas", f))); total += d.escolas.length; mun += Object.keys(d.municipios).length; sup += d.escolas.filter((e) => e[3] >= 5).length; par += d.escolas.filter((e) => e[5]).length; }
  ok(ufs.length === 27, "27 unidades da federação");
  ok(mun >= 5570, "todas as cidades do Brasil (" + mun + ")");
  ok(total > 200000, "instituições na base (" + total + ")");
  ok(sup > 2500, "faculdades e universidades em cada cidade onde têm sede ou curso (" + sup + ")");
  ok(par > 1000, "escolas paralisadas no Censo também aparecem (" + par + ")");
  const b = await chromium.launch(); const p = await (await b.newContext({ locale: "pt-BR" })).newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.route("**/api/conta**", (r) => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"ativo":false}' }));
  await p.goto("http://localhost:8853/"); await p.click("text=Explorar sem criar conta");
  await p.evaluate(() => { const s = AV.Conta.schoolPicker(); window.__sp = s; const d = document.createElement("div"); d.id = "sp"; d.appendChild(s.el); document.body.prepend(d); });
  await p.selectOption("#sp #cd-uf", "GO"); await p.waitForFunction(() => document.querySelector("#sp #cd-mun").options.length > 200);
  const rv = await p.evaluate(() => [...document.querySelector("#sp #cd-mun").options].find((o) => o.textContent === "Rio Verde").value);
  await p.selectOption("#sp #cd-mun", rv); await p.waitForTimeout(200);
  const n0 = await p.locator("#sp .cd-opt").count();
  ok(n0 >= 40 && /instituições encontradas/.test(await p.textContent("#sp .cd-school")), "escolher a cidade já lista as instituições (" + n0 + " na tela)");
  await p.fill("#sp #cd-escola", "escola municipal"); await p.waitForTimeout(300);
  const t1 = await p.locator("#sp .cd-opt b").allInnerTexts();
  ok(t1.length > 0, "\"escola municipal\" encontra escolas abreviadas no INEP (" + t1.slice(0, 2).join("; ") + ")");
  await p.fill("#sp #cd-escola", ""); await p.click("#sp .cd-filtros button:has-text('Faculdades e universidades')"); await p.waitForTimeout(300);
  const t2 = await p.locator("#sp .cd-opt small").allInnerTexts();
  ok(t2.length > 0 && t2.every((x) => /Superior/.test(x)), "filtro de faculdades e universidades em Rio Verde (" + t2.length + ")");
  await p.locator("#sp .cd-opt").first().click();
  const v = await p.evaluate(() => window.__sp.value());
  ok(v && v.escola_inep > 90000000 && v.municipio === "Rio Verde", "universidade escolhida fica no cadastro com o código do e-MEC");
  await p.click("#sp button:has-text('Minha instituição não está na lista')"); await p.fill("#sp #cd-escola-manual", "Escola Comunitária Nova Esperança");
  const m = await p.evaluate(() => window.__sp.value());
  ok(m && m.escola_inep === 0 && m.escola_nome === "Escola Comunitária Nova Esperança", "instituição fora da lista pode ser digitada");
  ok(await p.evaluate(() => AV.Conta.prettyName("EMEF PROF JOAO DA SILVA") === "EMEF Prof Joao da Silva"), "nomes do INEP ficam legíveis");
  ok(!errs.length, "sem erros de página " + errs.join(" | "));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
