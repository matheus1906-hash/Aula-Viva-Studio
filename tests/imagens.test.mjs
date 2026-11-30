// Busca de imagens no servidor (api/imagens.js) com a rede simulada.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const handler = require("../api/imagens.js");
const { acceptable } = handler;
const ok = { thumb: "https://upload.wikimedia.org/a.jpg", source: "https://commons.wikimedia.org/wiki/File:A.jpg", license: "CC BY-SA 4.0", credit: "Ana", title: "Rain forest", w: 1200, h: 800 };
assert.equal(acceptable(ok), true, "foto boa com licença livre e autor");
assert.equal(acceptable({ ...ok, license: "All rights reserved" }), false, "licença fechada fica de fora");
assert.equal(acceptable({ ...ok, credit: "" }), false, "CC BY sem autor fica de fora");
assert.equal(acceptable({ ...ok, title: "Flag of Brazil" }), false, "bandeira/logotipo fica de fora");
assert.equal(acceptable({ ...ok, w: 200 }), false, "imagem pequena fica de fora");
assert.equal(acceptable({ ...ok, thumb: "https://evil.example/a.jpg" }), false, "só baixa de hosts permitidos");
assert.equal(acceptable({ ...ok, license: "Public domain", credit: "" }), true, "domínio público sem autor é aceito");

const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
globalThis.fetch = async (input) => {
  const u = new URL(input instanceof Request ? input.url : String(input));
  if (u.hostname === "commons.wikimedia.org") return Response.json({ query: { pages: [
    { index: 1, title: "File:Logo.png", imageinfo: [{ thumburl: "https://upload.wikimedia.org/logo.png", width: 900, height: 600, descriptionurl: "https://commons.wikimedia.org/wiki/File:Logo.png", extmetadata: { LicenseShortName: { value: "CC0" }, ObjectName: { value: "School logo" } } }] },
    { index: 2, title: "File:Water.jpg", imageinfo: [{ thumburl: "https://upload.wikimedia.org/water.jpg", width: 1600, height: 1000, descriptionurl: "https://commons.wikimedia.org/wiki/File:Water.jpg", extmetadata: { LicenseShortName: { value: "CC BY 4.0" }, Artist: { value: "<a href='x'>Bia</a>" } } }] }
  ] } });
  if (u.hostname === "api.openverse.org" && u.pathname === "/v1/images/") return Response.json({ results: [] });
  if (u.hostname === "upload.wikimedia.org") { const r = new Response(jpeg, { headers: { "content-type": "image/jpeg" } }); Object.defineProperty(r, "url", { value: u.href }); return r; }
  throw new Error("host inesperado " + u.hostname);
};
const call = (url) => new Promise((resolve) => {
  const res = { headers: {}, statusCode: 200, setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, end(b) { resolve({ status: this.statusCode, body: b ? JSON.parse(b) : null, headers: this.headers }); } };
  handler({ method: "GET", url, headers: { host: "aulavivastudio.vercel.app", "x-forwarded-for": "1.2.3.4" } }, res);
});
const r = await call("/api/imagens?q=water+cycle&n=2");
assert.equal(r.status, 200);
assert.equal(r.body.images.length, 1, "o logotipo foi descartado");
assert.match(r.body.images[0].data, /^data:image\/jpeg;base64,/);
assert.equal(r.body.images[0].credit, "Bia", "autor sem HTML");
assert.equal(r.body.images[0].license, "CC BY 4.0");
assert.equal((await call("/api/imagens?q=x")).status, 400, "busca curta demais é recusada");
console.log("api/imagens: licença, autor, qualidade, hosts permitidos e resposta com a imagem pronta verificados.");
