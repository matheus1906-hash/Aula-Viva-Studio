/* Turma on-line: professor publica do Banco de questões e do editor, aluno responde sem conta (correção no "banco"),
   professor vê notas/acertos/corrige aberta/baixa CSV; escola: gestor cria, professor entra, painel.
   O Supabase é simulado aqui (mesma regra das funções SQL, que têm testes próprios em tests/sql). */
const { chromium } = require("playwright"); const path = require("path"), fs = require("fs");
const root = path.join(__dirname, ".."); const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) process.exitCode = 1; };
const axe = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const SB = "https://teste-av.supabase.co";
const FILE = "file://" + path.join(root, "dist/aulaviva-studio-standalone.html");

/* ---------- Supabase simulado ---------- */
const db = { tarefas: [], respostas: [], orgs: [], membros: [], calls: [] };
let seq = 0; const uid = () => "00000000-0000-4000-8000-" + String(++seq).padStart(12, "0");
const PROF = "11111111-1111-4111-8111-111111111111", COLEGA = "22222222-2222-4222-8222-222222222222";
const sem = (q) => q.t === "mc" ? { t: "mc", enun: q.enun, ops: q.ops, texto: q.texto || null } : q.t === "vf" ? { t: "vf", enun: q.enun, itens: q.itens, texto: q.texto || null } : { t: "ab", enun: q.enun, texto: q.texto || null };
function enviar({ p_codigo, p_nome, p_turma, p_respostas }) {
  const t = db.tarefas.find((x) => x.codigo === String(p_codigo).toUpperCase() && x.ativo);
  if (!t) return [400, { code: "P0002", message: "Tarefa não encontrada ou encerrada pelo professor." }];
  if (!p_nome || p_nome.trim().length < 2) return [400, { code: "23514", message: "Escreva seu nome." }];
  let pontos = 0, total = 0, abertas = 0; const det = [], gab = [];
  t.questoes.forEach((q, i) => { const a = p_respostas[i];
    if (q.t === "mc") { total++; const v = a === q.cor ? 1 : 0; pontos += v; det.push(v); gab.push({ cor: q.cor, res: q.res }); }
    else if (q.t === "vf") { total++; const c = q.resp.filter((r, k) => Array.isArray(a) && a[k] === r).length; const v = Math.round((c / q.resp.length) * 100) / 100; pontos += v; det.push(v); gab.push({ resp: q.resp, res: q.res }); }
    else { abertas++; det.push(null); gab.push({ resp: q.resp, res: q.res }); } });
  const nota = total ? Math.round((100 * pontos) / total) / 10 : null;
  db.respostas.push({ id: uid(), tarefa: t.id, nome: p_nome.trim(), turma: p_turma || null, respostas: p_respostas, pontos, total, nota, abertas, detalhe: det, nota_professor: null, comentario: null, enviado_em: new Date().toISOString() });
  return [200, { pontos, total, nota, abertas, detalhe: det, gabarito: t.mostrar_gabarito ? gab : null }];
}
function painel(org) {
  const ms = db.membros.filter((m) => m.org === org);
  return { org: db.orgs.find((o) => o.id === org), tarefas: db.tarefas.map((t) => ({ titulo: t.titulo, professor: "Ana", criado_em: t.criado_em, questoes: t.questoes.length, respostas: db.respostas.filter((r) => r.tarefa === t.id).length, media: 7.5 })),
    membros: ms.map((m) => ({ usuario: m.usuario, nome: m.usuario === PROF ? "Ana Souza" : "Bia Lima", papel: m.papel, tarefas: m.usuario === PROF ? db.tarefas.length : 0, respostas: m.usuario === PROF ? db.respostas.length : 0, media: m.usuario === PROF ? 7.5 : null, compartilhados: 0, ultimo_acesso: new Date().toISOString() })) };
}
function handle(method, url, body, who) {
  const u = new URL(url); const p = u.pathname, q = u.searchParams; db.calls.push(method + " " + p);
  const eq = (k) => (q.get(k) || "").replace(/^eq\./, "");
  if (p === "/rest/v1/rpc/tarefa_aluno") { const t = db.tarefas.find((x) => x.codigo === String(body.p_codigo).toUpperCase() && x.ativo); return [200, t ? [{ titulo: t.titulo, instrucoes: t.instrucoes, questoes: t.questoes.map(sem), aceita_ate: null, professor: "Ana" }] : []]; }
  if (p === "/rest/v1/rpc/enviar_resposta") return enviar(body);
  if (!who) return [401, { message: "JWT required" }];
  if (p === "/rest/v1/tarefas" && method === "POST") { const t = Object.assign({ id: uid(), codigo: "K7P2QX", dono: who, ativo: true, criado_em: new Date().toISOString() }, body); db.tarefas.push(t); return [201, [t]]; }
  if (p === "/rest/v1/tarefas" && method === "GET") return [200, db.tarefas.filter((t) => t.dono === who).map((t) => Object.assign({}, t, { respostas: [{ count: db.respostas.filter((r) => r.tarefa === t.id).length }] }))];
  if (p === "/rest/v1/tarefas" && method === "PATCH") { Object.assign(db.tarefas.find((t) => t.id === eq("id")), body); return [204, null]; }
  if (p === "/rest/v1/tarefas" && method === "DELETE") { db.tarefas = db.tarefas.filter((t) => t.id !== eq("id")); return [204, null]; }
  if (p === "/rest/v1/respostas" && method === "GET") return [200, db.respostas.filter((r) => r.tarefa === eq("tarefa"))];
  if (p === "/rest/v1/respostas" && method === "PATCH") { const r = db.respostas.find((x) => x.id === eq("id")); r.nota_professor = body.nota_professor; r.comentario = body.comentario; return [204, null]; }
  if (p === "/rest/v1/rpc/minhas_organizacoes") return [200, db.membros.filter((m) => m.usuario === who).map((m) => { const o = db.orgs.find((x) => x.id === m.org); return { id: o.id, nome: o.nome, tipo: o.tipo, papel: m.papel, convite: m.papel === "gestor" ? o.convite : null, membros: db.membros.filter((x) => x.org === o.id).length }; })];
  if (p === "/rest/v1/rpc/criar_organizacao") { const o = { id: uid(), nome: body.p_nome, tipo: body.p_tipo, convite: "ESCOLA23" }; db.orgs.push(o); db.membros.push({ org: o.id, usuario: who, papel: "gestor" }); return [200, o]; }
  if (p === "/rest/v1/rpc/entrar_organizacao") { const o = db.orgs.find((x) => x.convite === body.p_convite); if (!o) return [400, { code: "P0002", message: "Código de convite não encontrado." }]; db.membros.push({ org: o.id, usuario: who, papel: "professor" }); return [200, o]; }
  if (p === "/rest/v1/rpc/painel_organizacao") return [200, painel(body.p_org)];
  if (p === "/rest/v1/rpc/trocar_convite") { const o = db.orgs.find((x) => x.id === body.p_org); o.convite = "NOVO2345"; return [200, o.convite]; }
  if (p === "/rest/v1/membros" && method === "DELETE") { db.membros = db.membros.filter((m) => !(m.org === eq("org") && m.usuario === eq("usuario"))); return [204, null]; }
  return [404, { message: "não simulado: " + method + " " + p }];
}
async function wire(ctx, conta) {
  await ctx.route("https://fonts.**", (r) => r.abort());
  await ctx.route("**/api/conta**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(conta ? { ativo: true, url: SB, anon: "sb_publishable_teste" } : { ativo: false }) }));
  await ctx.route(SB + "/**", (r) => {
    const req = r.request(); const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS" };
    if (req.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
    const auth = req.headers()["authorization"] || ""; const who = /Bearer prof-/.test(auth) ? PROF : /Bearer colega-/.test(auth) ? COLEGA : null;
    let body = null; try { body = JSON.parse(req.postData() || "null"); } catch (e) {}
    const [st, out] = handle(req.method(), req.url(), body, who);
    r.fulfill({ status: st, headers: cors, contentType: "application/json", body: out == null ? "" : JSON.stringify(out) });
  });
}
/* professor "logado": a sessão real exige o e-mail; aqui a conta é simulada sobre o mesmo Supabase falso */
async function login(p, token, id) {
  await p.evaluate(({ SB, token, id }) => {
    AV.Conta.active = () => true; AV.Conta.userId = () => id; AV.Conta.loadConfig = async () => ({ url: SB });
    AV.Conta.request = async (pth, o) => { o = o || {}; const r = await fetch(SB + pth, { method: o.method || "GET", headers: { "content-type": "application/json", authorization: "Bearer " + token, prefer: o.prefer || "" }, body: o.body == null ? undefined : JSON.stringify(o.body) });
      const txt = await r.text(); const data = txt ? JSON.parse(txt) : null; if (!r.ok) throw Object.assign(new Error("Não foi possível concluir. Confira os dados."), { status: r.status, data }); return data; };
  }, { SB, token, id });
}

(async () => {
  const b = await chromium.launch(); const errs = [];
  /* ===== professor ===== */
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, reducedMotion: "reduce" });
  await ctx.addInitScript(() => { localStorage.setItem("av:profile", JSON.stringify({ lang: "pt" })); });
  await wire(ctx, false);
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push("prof: " + e));
  p.on("dialog", (d) => d.accept());
  await p.goto(FILE); await p.click("text=Explorar sem criar conta"); await p.waitForSelector("#hero-q");
  /* sem conta: explica e não quebra */
  await p.goto(FILE + "#turmas"); await p.waitForSelector(".tm-prof .note");
  ok(/Turma on-line/.test(await p.textContent(".tm-prof")), "Turma on-line explica o recurso para quem não entrou");
  await login(p, "prof-1", PROF);
  await p.goto(FILE + "#questoes"); await p.waitForSelector(".qb-q");
  await p.selectOption("#qb-ano", "5"); await p.selectOption("#qb-comp", "Matemática"); await p.selectOption("#qb-tipo", "mc");
  const cbs = await p.$$(".qb-q input[type=checkbox]"); for (const c of cbs.slice(0, 3)) await c.check();
  await p.selectOption("#qb-ano", ""); await p.selectOption("#qb-comp", ""); await p.selectOption("#qb-tipo", "vf"); await (await p.$(".qb-q input[type=checkbox]")).check();
  ok(await p.$("#qb-turma"), "botão Enviar para a turma no Banco de questões");
  await p.click("#qb-turma"); await p.waitForSelector("#tm-go");
  await p.fill("#tm-titulo", "Revisão de Matemática"); await p.fill("#tm-inst", "Leia com atenção.");
  await p.click("#tm-go"); await p.waitForSelector("#tm-codigo");
  ok(await p.textContent("#tm-codigo") === "K7P2QX", "código da tarefa exibido");
  const t0 = db.tarefas[0];
  ok(t0 && t0.questoes.length === 4 && t0.questoes.slice(0, 3).every((q) => q.t === "mc" && Number.isInteger(q.cor)) && t0.questoes[3].t === "vf", "tarefa gravada com 4 questões e gabarito (no banco)");
  ok(t0.mostrar_gabarito === true && t0.instrucoes === "Leia com atenção.", "opções da tarefa gravadas");
  ok(/#aluno\/K7P2QX$/.test(await p.inputValue(".tm-code input")), "link do aluno com o código");
  /* do editor: questões de um material viram tarefa (inclui aberta) */
  const conv = await p.evaluate(() => AV.docQuestoes({ blocks: [{ type: "paragraph", text: "oi" }, { type: "choice_question", prompt: "2+2?", options: ["3", "4", "5"], correct: 1 }, { type: "true_false", statements: ["Sol é estrela", "Lua é planeta"], answers: [true, false] }, { type: "open_question", prompt: "Explique a fotossíntese.", answer: "Produção de alimento com luz" }] }));
  ok(conv.length === 3 && conv[0].cor === 1 && conv[1].resp.join() === "true,false" && conv[2].t === "ab", "questões do editor convertidas para a tarefa");
  await p.keyboard.press("Escape");
  await p.evaluate((q) => AV.turmaPublicar({ titulo: "Ciências", questoes: q }), conv); await p.waitForSelector("#tm-go"); await p.click("#tm-go"); await p.waitForSelector("#tm-codigo");
  db.tarefas[1].codigo = "CEMN23";
  await p.keyboard.press("Escape");

  /* ===== aluno (outro aparelho, sem conta) ===== */
  const ctxA = await b.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await ctxA.addInitScript(() => { localStorage.setItem("av:profile", JSON.stringify({ lang: "pt" })); });
  await wire(ctxA, true);
  const a = await ctxA.newPage(); a.on("pageerror", (e) => errs.push("aluno: " + e)); a.on("dialog", (d) => d.accept());
  await a.goto(FILE + "#aluno"); await a.waitForSelector("#al-codigo");
  ok(!(await a.$(".auth")) || !(await a.isVisible(".auth")), "aluno não passa pela tela de login");
  ok(await a.evaluate(() => document.documentElement.classList.contains("modo-aluno") && getComputedStyle(document.querySelector(".bnav")).display === "none"), "aluno não vê o menu do professor");
  await a.fill("#al-codigo", "zzz"); await a.click("#al-abrir"); ok(/6 letras/.test(await a.textContent(".tm-err")), "código curto avisado");
  await a.fill("#al-codigo", "k7p2qx"); await a.click("#al-abrir"); await a.waitForSelector(".tm-q");
  ok(await a.$$eval(".tm-q", (l) => l.length) === 4, "tarefa abre com as 4 questões");
  ok(!/Correta|Resposta esperada/.test(await a.textContent(".tm-aluno")), "aluno não vê o gabarito antes de enviar");
  ok(/Leia com atenção/.test(await a.textContent(".tm-inst")), "instruções do professor aparecem");
  await a.click("#al-enviar"); ok(/nome/.test(await a.textContent(".tm-send .tm-err")), "nome obrigatório");
  await a.fill("#al-nome", "Lucas Lima"); await a.fill("#al-turma", "5º A");
  /* acerta as duas primeiras, erra a terceira, V/F: tudo V */
  const qs = db.tarefas[0].questoes;
  for (let i = 0; i < 3; i++) { const k = i < 2 ? qs[i].cor : (qs[i].cor + 1) % qs[i].ops.length; await a.click(`.tm-q:nth-child(${i + 1}) .tm-op:nth-child(${k + 1})`); }
  const vfs = await a.$$(".tm-q:nth-child(4) .tm-vf-b:first-child"); for (const v of vfs) await v.click();
  ok(/4\/4/.test(await a.textContent(".tm-prog")), "progresso das respostas");
  await a.click("#al-enviar"); await a.waitForSelector(".tm-res");
  const vfHit = qs[3].resp.filter((x) => x === true).length / qs[3].resp.length;
  const esperado = Math.round((100 * (2 + Math.round(vfHit * 100) / 100)) / 4) / 10;
  ok(Math.abs(parseFloat((await a.textContent("#al-nota .tm-nota-n")).replace(",", ".")) - esperado) < 0.01, "nota calculada na hora: " + esperado);
  ok(await a.$$eval(".tm-corr .tm-q.ok", (l) => l.length) === 2 + (vfHit === 1 ? 1 : 0) && await a.$(".tm-corr .tm-q.erro"), "gabarito com certo/errado depois de enviar");
  await a.evaluate(axe);
  const v = await a.evaluate(async () => (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations.map((x) => x.id + ":" + x.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")));
  ok(!v.length, "resultado do aluno acessível " + v.join("; "));
  ok(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "sem rolagem lateral no celular");
  /* segundo aluno, tarefa com aberta */
  await a.goto(FILE + "#aluno/CEMN23"); await a.waitForSelector(".tm-q");
  await a.evaluate(axe);
  const v2 = await a.evaluate(async () => (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations.map((x) => x.id + ":" + x.nodes.slice(0, 2).map((n) => n.target.join(" ") + " " + (n.failureSummary || "").replace(/\s+/g, " ").slice(0, 160)).join(" | ")));
  ok(!v2.length, "formulário do aluno acessível " + v2.join("; "));
  await a.fill("#al-nome", "Maria"); await a.click(".tm-q:nth-child(1) .tm-op:nth-child(2)");
  await a.click(".tm-q:nth-child(2) .tm-vf-row:nth-child(1) .tm-vf-b:nth-child(1)"); await a.click(".tm-q:nth-child(2) .tm-vf-row:nth-child(2) .tm-vf-b:nth-child(2)");
  await a.fill(".tm-q:nth-child(3) textarea", "As plantas usam luz para fazer alimento.");
  await a.click("#al-enviar"); await a.waitForSelector(".tm-res");
  ok(/10/.test(await a.textContent("#al-nota")) && /aberta para o professor/.test(await a.textContent(".tm-res")), "objetivas 10 e aberta aguardando o professor");
  await a.goto(FILE + "#aluno/AAAAAA"); await a.waitForSelector(".tm-err");
  ok(/não encontrada/.test(await a.textContent(".tm-err")), "código inexistente explicado");

  /* ===== professor acompanha ===== */
  await p.goto(FILE + "#turmas"); await login(p, "prof-1", PROF); await p.goto(FILE + "#inicio"); await p.goto(FILE + "#turmas"); await p.waitForSelector(".tm-item");
  ok(await p.$$eval(".tm-item", (l) => l.length) === 2 && /1 resposta/.test(await p.textContent(".tm-list")), "lista de tarefas com o número de respostas");
  await p.click(`a[href="#turmas/${db.tarefas[1].id}"]`); await p.waitForSelector(".tm-table");
  ok(/para você corrigir/.test(await p.textContent(".tm-stats")), "painel indica respostas abertas para corrigir");
  ok(await p.$$eval(".tm-bars li", (l) => l.length) === 3, "acertos por questão");
  await p.click(".tm-table tbody button"); await p.waitForSelector(".tm-aberta");
  ok(/plantas usam luz/.test(await p.textContent(".tm-aberta")), "professor lê a resposta aberta");
  await p.fill('input[type=number]', "9.5"); await p.fill("textarea[placeholder*='Comentário']", "Muito bem!"); await p.click("text=Salvar nota");
  await p.waitForFunction(() => /9,5/.test(document.querySelector(".tm-table").textContent));
  ok(db.respostas.find((r) => r.nome === "Maria").nota_professor === 9.5, "nota do professor salva");
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#tm-csv")]);
  const csv = fs.readFileSync(await dl.path(), "utf8");
  ok(/Maria/.test(csv) && /9\.5/.test(csv) && /plantas usam luz/.test(csv), "planilha CSV com notas e respostas");
  await p.click("text=Encerrar"); await p.waitForTimeout(200); ok(db.tarefas[1].ativo === false, "professor encerra a tarefa");

  /* ===== escola ===== */
  await p.goto(FILE + "#escola"); await p.waitForSelector("#org-criar");
  await p.fill("#org-nome", "Escola Municipal Ipê"); await p.click("#org-criar"); await p.waitForSelector("#org-codigo");
  ok(await p.textContent("#org-codigo") === "ESCOLA23", "gestor cria a escola e vê o convite");
  const ctxC = await b.newContext(); await ctxC.addInitScript(() => { localStorage.setItem("av:profile", JSON.stringify({ lang: "pt" })); }); await wire(ctxC, false);
  const c = await ctxC.newPage(); c.on("pageerror", (e) => errs.push("colega: " + e));
  await c.goto(FILE); await c.click("text=Explorar sem criar conta"); await c.waitForSelector("#hero-q"); await login(c, "colega-1", COLEGA);
  await c.goto(FILE + "#escola"); await c.waitForSelector("#org-entrar");
  await c.fill("#org-convite", "errado12"); await c.click("#org-entrar"); await c.waitForFunction(() => /não encontrado/.test(document.querySelector(".tm-escola .tm-err").textContent));
  ok(true, "convite errado explicado");
  await c.fill("#org-convite", "escola23"); await c.click("#org-entrar"); await c.waitForSelector(".tm-item");
  ok(/professor\(a\)/.test(await c.textContent(".tm-item")) && !(await c.$("a.tm-item")), "professor entra e não abre o painel do gestor");
  await p.goto(FILE + "#escola"); await p.waitForSelector("a.tm-item"); await p.click("a.tm-item"); await p.waitForSelector("#org-membros");
  ok(await p.$$eval("#org-membros tbody tr", (l) => l.length) === 2, "painel mostra os 2 professores");
  ok(/tarefas enviadas/.test(await p.textContent(".tm-stats")), "painel com números gerais");
  await p.evaluate(axe);
  const v3 = await p.evaluate(async () => (await axe.run(document.querySelector("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations.map((x) => x.id + ":" + x.nodes.slice(0, 2).map((n) => n.target.join(" ") + " " + (n.failureSummary || "").replace(/\s+/g, " ").slice(0, 160)).join(" | ")));
  ok(!v3.length, "painel da escola acessível " + v3.join("; "));
  await p.click("text=Trocar código"); await p.waitForFunction(() => document.querySelector("#org-codigo").textContent === "NOVO2345"); ok(true, "gestor troca o convite");
  await p.click("#org-membros >> text=Remover"); await p.waitForFunction(() => document.querySelectorAll("#org-membros tbody tr").length === 1); ok(true, "gestor remove professor");
  ok(!errs.length, "sem erros de JS " + errs.join(" | "));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
