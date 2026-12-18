/* Marca configurável: o nome visível muda; identificadores internos (contas, links, chaves) não */
import assert from "node:assert/strict";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { loadBrand, rebrand, leftovers, isOriginal, ORIGINAL } from "../brand.mjs";
const tmp = (obj) => { const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "brand-")), "brand.json"); fs.writeFileSync(f, JSON.stringify(obj)); return f; };
assert.ok(isOriginal(loadBrand()), "brand.json publicado mantém o nome atual até a troca ser decidida");
const src = `<title>AulaViva Studio</title><a class="tb-brand"><b>AulaViva</b><span>Studio</span></a>
h("b", null, "AulaViva"), h("span", null, "Studio")
"Bem-vindo(a) ao AulaViva Studio" localStorage "av:profile" aulaviva-studio.html https://aulavivastudio.vercel.app UA AulaVivaStudio/5 short_name:"AulaViva"
{"alternateName":"AulaViva Studio"}`;
assert.equal(rebrand(src, ORIGINAL), src, "sem troca, nada muda");
const one = loadBrand(tmp({ name: "Aulora", logo: ["Aulora", ""], short: "Aulora", formerly: "AulaViva Studio" }));
const out = rebrand(src, one);
assert.ok(out.includes("<title>Aulora</title>") && out.includes("<b>Aulora</b></a>") && !out.includes("<span>Studio</span>"), "logo de uma palavra");
assert.ok(out.includes('h("b", null, "Aulora")\n'), "logo da tela de entrada");
assert.ok(out.includes("Bem-vindo(a) ao Aulora") && out.includes('short_name:"Aulora"'), "textos e nome curto");
assert.ok(out.includes('"av:profile"') && out.includes("aulaviva-studio.html") && out.includes("aulavivastudio.vercel.app") && out.includes("AulaVivaStudio/5"), "identificadores internos intactos");
assert.ok(out.includes('{"alternateName":"AulaViva Studio"}'), "nome antigo continua declarado aos buscadores");
assert.deepEqual(leftovers(out, one), [], "nenhuma sobra do nome antigo");
const two = loadBrand(tmp({ name: "Gizluz Escola", logo: ["Gizluz", "Escola"], short: "Gizluz" }));
assert.ok(rebrand(src, two).includes("<b>Gizluz</b><span>Escola</span>"), "logo de duas partes");
assert.throws(() => loadBrand(tmp({ name: "<script>" })), /inválido/, "nome com HTML é recusado");
assert.deepEqual(leftovers("texto do AulaViva sobrando", one).length, 1, "build acusa sobra");
console.log("marca: ok");
