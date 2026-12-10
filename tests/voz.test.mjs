// Testes de mesa do ditado por voz (src/voz.js): pontuação falada, comandos e junção com o texto existente.
import fs from "node:fs"; import vm from "node:vm";
globalThis.AV = {}; vm.runInThisContext(fs.readFileSync(new URL("../src/voz.js", import.meta.url), "utf8"));
const { parse, join } = AV.Voz;
let fails = 0;
const eq = (got, want, label) => { if (JSON.stringify(got) !== JSON.stringify(want)) { fails++; console.log("FALHA", label, "\n  obtido:  ", JSON.stringify(got), "\n  esperado:", JSON.stringify(want)); } };
eq(parse("eu gosto de frações vírgula decimais ponto final nova linha qual é o tema ponto de interrogação", "pt"), { text: "eu gosto de frações, decimais.\nQual é o tema?" }, "pontuação pt");
eq(parse("Ponto de vista é importante", "pt"), { text: "Ponto de vista é importante" }, "'ponto' comum não vira pontuação");
eq(parse("abre parênteses opcional fecha parênteses e dois pontos fim", "pt"), { text: "(opcional) e: fim" }, "parênteses e dois pontos");
eq(parse("vírgula e depois", "pt"), { text: ", e depois" }, "vírgula no início continua a frase anterior");
eq(parse("tema vírgula sem acento virgula fim", "pt"), { text: "tema, sem acento, fim" }, "vírgula com e sem acento");
eq(parse("primeira parte novo parágrafo segunda parte", "pt"), { text: "primeira parte\n\nSegunda parte" }, "novo parágrafo");
eq(parse("enviar", "pt"), { cmd: "enviar" }, "comando enviar");
eq(parse("Pesquisar.", "pt"), { cmd: "enviar" }, "comando pesquisar com ponto");
eq(parse("apagar", "pt"), { cmd: "apagar" }, "comando apagar");
eq(parse("apagar tudo", "pt"), { cmd: "limpar" }, "comando apagar tudo");
eq(parse("parar ditado", "pt"), { cmd: "parar" }, "comando parar");
eq(parse("enviar o material para a turma", "pt").cmd, undefined, "'enviar' dentro de frase é texto");
eq(parse("hello comma world period new paragraph next", "en"), { text: "hello, world.\n\nNext" }, "pontuação en");
eq(parse("hola coma mundo punto final", "es"), { text: "hola, mundo." }, "pontuação es");
eq(join("", "atividade sobre frações"), "Atividade sobre frações", "maiúscula no início");
eq(join("Olá.", "tudo bem"), " Tudo bem", "espaço e maiúscula depois de ponto");
eq(join("frações", "para o 5º ano"), " para o 5º ano", "espaço sem maiúscula no meio da frase");
eq(join("abc", ", def"), ", def", "sem espaço antes de vírgula");
eq(join("abc ", "def"), "def", "sem espaço duplo");
if (fails) { console.log(fails + " falha(s) no ditado por voz"); process.exit(1); }
console.log("ditado por voz: ok");
