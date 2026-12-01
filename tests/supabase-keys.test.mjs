// As chaves novas do Supabase (sb_publishable_/sb_secret_) vão só no cabeçalho apikey; as clássicas (JWT) também como Bearer.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const sent = [];
globalThis.fetch = async (url, opt) => { sent.push(opt.headers); return Response.json({}); };
const load = (anon, service) => { process.env.SUPABASE_URL = "https://abc.supabase.co"; process.env.SUPABASE_ANON_KEY = anon; process.env.SUPABASE_SERVICE_ROLE_KEY = service; delete require.cache[require.resolve("../api/_supabase.js")]; return require("../api/_supabase.js"); };
let SB = load("sb_publishable_x", "sb_secret_y");
assert.equal(SB.enabled(), true, "chaves novas ligam as contas");
await SB.call("/rest/v1/x", { key: "service" });
assert.equal(sent.at(-1).apikey, "sb_secret_y"); assert.equal(sent.at(-1).authorization, undefined, "chave secreta nova não vai como Bearer");
await SB.call("/rest/v1/x", { token: "eyJ.sessao" });
assert.equal(sent.at(-1).authorization, "Bearer eyJ.sessao", "sessão do usuário continua como Bearer");
SB = load("eyJanon", "eyJservice");
await SB.call("/rest/v1/x", { key: "service" });
assert.equal(sent.at(-1).authorization, "Bearer eyJservice", "chave clássica continua funcionando");
console.log("Supabase: chaves novas (sb_) e clássicas (JWT) enviadas do jeito certo.");
