/* Gera o banco de questões (data/questoes.json) a partir dos geradores em tools/questoes/.
   Todas as questões são ORIGINAIS do AulaViva: matemática com resposta calculada, demais áreas a partir de
   fatos verificados e textos escritos para o banco. Cada questão é ligada a habilidades reais da BNCC.
   Uso: node tools/questoes-gerar.mjs */
import fs from "node:fs";
import { rng, hash } from "./questoes/lib.mjs";
const fontes = ["matematica", "ciencias", "humanas", "linguagens", "textos", "textos2"].filter((f) => fs.existsSync(new URL("./questoes/" + f + ".mjs", import.meta.url)));
const bncc = JSON.parse(fs.readFileSync("data/bncc.json", "utf8"));
const codes = new Map(bncc.h.map((x) => [x[0], x]));
const out = [], seen = new Set(), erros = [];
for (const f of fontes) {
  const { GERADORES } = await import("./questoes/" + f + ".mjs");
  for (const g of GERADORES) {
    for (const c of g.bncc) if (!codes.has(c)) erros.push(f + " / " + g.tema + ": código BNCC inexistente " + c);
    const r = rng(hash(f + g.tema + g.bncc.join())); let made = 0, tries = 0;
    while (made < g.n && tries++ < g.n * 12) {
      let q; try { q = g.gen(r, made); } catch (e) { erros.push(f + " / " + g.tema + ": " + e.message); break; }
      if (!q) continue;
      const k = (q.enun + "|" + (q.ops || q.itens || []).join("|")).toLowerCase();
      if (seen.has(k)) continue;
      if (q.t === "mc" && (q.ops.length < 3 || q.cor < 0 || new Set(q.ops).size !== q.ops.length || q.ops.some((o) => /NaN|undefined|Infinity/.test(o)))) { erros.push(f + " / " + g.tema + ": alternativas inválidas " + JSON.stringify(q.ops)); continue; }
      if (/NaN|undefined|Infinity/.test(q.enun + (q.res || "") + (q.resp || ""))) { erros.push(f + " / " + g.tema + ": texto inválido " + q.enun); continue; }
      seen.add(k); made++;
      const anos = g.etapa === "EM" ? [] : g.anos;
      out.push(Object.assign({ id: "q" + hash(k).toString(36), comp: g.comp, etapa: g.etapa, anos, bncc: g.bncc, tema: g.tema, dif: q.dif || g.dif, estilo: g.estilo || (g.etapa === "EM" ? "enem" : "saeb") }, q, g.texto ? { texto: g.texto } : {}));
    }
    if (made < Math.min(g.n, 3)) erros.push(f + " / " + g.tema + ": só " + made + " questões");
  }
}
if (erros.length) { console.error(erros.slice(0, 40).join("\n")); if (process.argv.includes("--estrito")) process.exit(1); }
fs.writeFileSync("data/questoes.json", JSON.stringify(out));
const by = {}; for (const q of out) by[q.comp] = (by[q.comp] || 0) + 1;
console.log("questões:", out.length, by, "erros:", erros.length);
