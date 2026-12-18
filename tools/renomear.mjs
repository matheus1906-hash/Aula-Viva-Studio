/* Uso: node tools/renomear.mjs "Novo Nome" [--logo "Parte1" "Parte2"] [--curto "Nome"]
   Grava brand.json guardando o nome anterior (para os buscadores ligarem o nome novo ao antigo). Depois: npm run build */
import fs from "node:fs";
import { loadBrand } from "../brand.mjs";
const a = process.argv.slice(2);
const name = a[0];
if (!name || name.startsWith("--")) { console.error('Uso: node tools/renomear.mjs "Novo Nome" [--logo "Parte1" "Parte2"] [--curto "Nome"]'); process.exit(1); }
const at = (flag, n) => { const i = a.indexOf(flag); return i < 0 ? null : a.slice(i + 1, i + 1 + n); };
const words = name.trim().split(/\s+/);
const logo = at("--logo", 2) || (words.length > 1 ? [words.slice(0, -1).join(" "), words[words.length - 1]] : [name.trim(), ""]);
const short = (at("--curto", 1) || [logo[0]])[0];
const old = loadBrand();
const formerly = old.name === name.trim() ? old.formerly : old.formerly || old.name;
fs.writeFileSync(new URL("../brand.json", import.meta.url), JSON.stringify({ name: name.trim(), logo, short, formerly }, null, 2) + "\n");
const b = loadBrand();
console.log("Marca:", b.name, "| logo:", b.logo.filter(Boolean).join(" · "), "| curto:", b.short, b.formerly ? "| antigo: " + b.formerly : "");
