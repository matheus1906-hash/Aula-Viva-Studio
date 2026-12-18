/* Banco de questões: integridade dos dados gerados (gabarito, alternativas, BNCC, ids, textos) */
import fs from "node:fs";
const q = JSON.parse(fs.readFileSync(new URL("../data/questoes.json", import.meta.url)));
const bncc = new Set(JSON.parse(fs.readFileSync(new URL("../data/bncc.json", import.meta.url))).h.map((x) => x[0]));
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log("FAIL " + m); } };
ok(q.length >= 2500, "banco com pelo menos 2500 questões (" + q.length + ")");
ok(new Set(q.map((x) => x.id)).size === q.length, "ids únicos");
ok(new Set(q.map((x) => x.enun + "|" + (x.ops || x.itens || []).join("|"))).size === q.length, "sem questões repetidas");
for (const x of q) {
  const id = x.id + " " + (x.enun || "").slice(0, 50);
  ok(["EF", "EM"].includes(x.etapa) && (x.etapa === "EM" || x.anos.length > 0), "etapa/ano " + id);
  ok(x.bncc.length > 0 && x.bncc.every((c) => bncc.has(c)), "códigos BNCC reais " + id);
  ok([1, 2, 3].includes(x.dif), "dificuldade " + id);
  ok(typeof x.enun === "string" && x.enun.length > 5 && !/undefined|NaN/.test(x.enun), "enunciado " + id);
  if (x.t === "mc") {
    ok(x.ops.length >= 3 && new Set(x.ops).size === x.ops.length, "alternativas distintas " + id);
    ok(Number.isInteger(x.cor) && x.cor >= 0 && x.cor < x.ops.length, "gabarito válido " + id);
    ok(x.ops.every((o) => String(o).trim() && !/undefined|NaN/.test(o)), "alternativas preenchidas " + id);
  } else if (x.t === "vf") {
    ok(x.itens.length >= 2 && x.itens.length === x.resp.length && x.resp.every((v) => typeof v === "boolean"), "V/F coerente " + id);
  } else ok(x.t === "ab" && String(x.resp || "").length > 0, "aberta com resposta esperada " + id);
  if (x.texto) ok(x.texto.titulo && x.texto.corpo.length > 40, "texto-base " + id);
}
const comps = new Set(q.map((x) => x.comp));
ok(["Matemática", "Língua Portuguesa", "Ciências", "Geografia", "História", "Língua Inglesa"].every((c) => comps.has(c)), "componentes principais presentes");
for (let a = 1; a <= 9; a++) ok(q.some((x) => x.anos.includes(a)), "há questões do " + a + "º ano");
ok(q.some((x) => x.etapa === "EM"), "há questões do Ensino Médio");
/* o gerador é determinístico: rodar de novo não muda o arquivo */
console.log(fail ? fail + " falha(s)" : "questoes: OK (" + q.length + " questões)");
process.exit(fail ? 1 : 0);
