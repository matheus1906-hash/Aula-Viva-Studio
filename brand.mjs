/**
 * Nome da marca em um só lugar (brand.json). O código-fonte continua escrito com "AulaViva Studio";
 * o build troca só o NOME VISÍVEL nos arquivos publicados. Identificadores internos (chaves "av:" do
 * navegador, nomes de arquivo, domínio aulavivastudio.vercel.app, tabelas do banco) não mudam, então
 * ninguém perde contas, projetos ou links. Para renomear: node tools/renomear.mjs "Novo Nome".
 */
import fs from "node:fs";
export const ORIGINAL = { name: "AulaViva Studio", logo: ["AulaViva", "Studio"], short: "AulaViva" };
export function loadBrand(file = new URL("./brand.json", import.meta.url)) {
  const b = JSON.parse(fs.readFileSync(file, "utf8"));
  const name = String(b.name || "").trim();
  if (!name || name.length > 40 || /[<>"'&\\`]/.test(name)) throw new Error("brand.json: nome inválido");
  const logo = Array.isArray(b.logo) && b.logo[0] ? [String(b.logo[0]), String(b.logo[1] || "")] : [name, ""];
  const short = String(b.short || logo[0]).trim();
  for (const t of [...logo, short, b.formerly || ""]) if (/[<>"'&\\`]/.test(t) || t.length > 40) throw new Error("brand.json: texto inválido");
  return { name, logo, short, formerly: String(b.formerly || "").trim() };
}
export const isOriginal = (b) => b.name === ORIGINAL.name && b.logo[0] === ORIGINAL.logo[0] && b.logo[1] === ORIGINAL.logo[1] && b.short === ORIGINAL.short;
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** troca o nome visível; não toca em "aulaviva" minúsculo (arquivos, domínio, chaves) nem em "AulaVivaStudio" colado (User-Agent) */
export function rebrand(text, b) {
  if (isOriginal(b)) return text;
  const [l0, l1] = b.logo;
  /* o nome antigo declarado aos buscadores (alternateName) fica como está */
  const keep = [];
  if (b.formerly) text = text.replace(new RegExp('"alternateName":' + reEsc(JSON.stringify(b.formerly)), "g"), (m) => "\u0000" + (keep.push(m) - 1) + "\u0000");
  return text
    .replace(/<b>AulaViva<\/b><span>Studio<\/span>/g, () => "<b>" + l0 + "</b>" + (l1 ? "<span>" + l1 + "</span>" : ""))
    .replace(/h\("b", null, "AulaViva"\), h\("span", null, "Studio"\)/g, () => 'h("b", null, ' + JSON.stringify(l0) + ")" + (l1 ? ', h("span", null, ' + JSON.stringify(l1) + ")" : ""))
    .replace(new RegExp(reEsc(ORIGINAL.name), "g"), () => b.name)
    .replace(/(?<![A-Za-z0-9_])AulaViva(?![A-Za-z0-9_])/g, () => b.short)
    .replace(/\u0000(\d+)\u0000/g, (m, i) => keep[+i]);
}
/** o que sobrou do nome antigo num texto já trocado (para o build falhar se escapar algo) */
export function leftovers(text, b) {
  if (isOriginal(b)) return [];
  const clean = b.formerly ? text.split(b.formerly).join("") : text;
  return [...clean.matchAll(/(?<![A-Za-z0-9_])AulaViva(?![A-Za-z0-9_])/g)].map((m) => clean.slice(Math.max(0, m.index - 40), m.index + 50));
}
