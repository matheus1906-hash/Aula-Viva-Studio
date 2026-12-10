// Testes de mesa da base de conhecimento e das perguntas antes de criar (src/saber.js).
import fs from "node:fs"; import vm from "node:vm";
globalThis.AV = { KINDS: { plano: ["Plano de aula"], apostila: ["Apostila"], projeto: ["Projeto"], prova: ["Prova"] } };
vm.runInThisContext(fs.readFileSync(new URL("../src/saber.js", import.meta.url), "utf8"));
const S = AV.Saber; let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log("FALHA:", m); } };
ok(S.needsQuestions({ kind: "projeto", topic: "Água" }), "projeto pede perguntas");
ok(S.needsQuestions({ kind: "slides", topic: "Sistema solar" }), "slides pedem perguntas");
ok(!S.needsQuestions({ kind: "apostila", topic: "Ciclo da água", extra: "Linguagem simples" }), "apostila curta não pede perguntas");
ok(S.needsQuestions({ kind: "apostila", topic: "Células", depth: "aprofundado" }), "apostila aprofundada pede perguntas");
ok(!S.needsQuestions({ kind: "projeto", topic: "Água", extra: "x".repeat(300) }), "pedido já detalhado não pede perguntas");
ok(!S.needsQuestions({ kind: "plano", topic: "Água", extra: "Respostas do professor às perguntas: ..." }), "não pergunta de novo");
ok(!S.needsQuestions({ kind: "plano", topic: "Água", skipAsk: true }), "skipAsk respeitado");
const qs = S.cleanQuestions({ perguntas: [{ q: "Quantas aulas?", opcoes: ["1", "2 a 3", "4 a 6"] }, { q: "Sem opções", opcoes: [] }, { q: "", opcoes: ["a", "b"] }, { q: "Produto final?", opcoes: ["Feira", "Cartaz", "Vídeo"], multi: true }, { q: "A", opcoes: ["1", "2"] }, { q: "B", opcoes: ["1", "2"] }] });
ok(qs.length === 4 && qs[0].q === "Quantas aulas?" && qs[1].multi === true, "limpa perguntas inválidas e limita a 4");
ok(S.cleanQuestions({ blocks: [] }) === null, "resposta fora do formato é recusada");
ok(Array.isArray(S.cleanQuestions({ perguntas: [] })) && !S.cleanQuestions({ perguntas: [] }).length, "lista vazia = pedido já claro");
const r = S.withAnswers({ kind: "plano", topic: "Água", extra: "Foco em Goiás" }, [{ q: "Quantas aulas?", a: "4 a 6" }, { q: "Produto?", a: "" }]);
ok(/Foco em Goiás\nRespostas do professor/.test(r.extra) && /- Quantas aulas\? 4 a 6/.test(r.extra) && !/Produto/.test(r.extra), "respostas vão para os pedidos extras");
ok(S.withAnswers({ kind: "plano", extra: "" }, [{ q: "x", a: " " }]).extra === "", "sem respostas, pedido intacto");
const g = S.guide("prova");
ok(/INEP/.test(g) && /RIGOR/.test(g) && !/SLIDES/.test(g), "prova recebe elaboração de itens e rigor");
ok(/SLIDES/.test(S.guide("slides")) && /PROJETO EDUCACIONAL/.test(S.guide("projeto")) && /ESTRUTURA DE AULA/.test(S.guide("plano")), "cada tipo recebe suas referências");
ok(/^Um professor pediu/.test(S.questionsPrompt({ kind: "plano", topic: "Água", level: "5º ano" })) && /"turma":"5º ano"/.test(S.questionsPrompt({ kind: "plano", topic: "Água", level: "5º ano" })), "prompt das perguntas inclui o que já se sabe");
if (fails) { console.log(fails + " falha(s) na base de conhecimento"); process.exit(1); }
console.log("saber: ok");
