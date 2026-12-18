/* Utilitários do banco de questões: sorteio reproduzível, formatação pt-BR e montagem das questões. */
export function rng(seed) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.shuffle = (arr) => { const a2 = arr.slice(); for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; } return a2; };
  r.sample = (arr, n) => r.shuffle(arr).slice(0, n);
  return r;
}
export const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
/** número no formato brasileiro: 1.234,5 */
export function num(n, dec) {
  if (typeof n !== "number" || !isFinite(n)) return String(n);
  const d = dec === undefined ? (Number.isInteger(n) ? 0 : Math.min(4, String(+n.toFixed(4)).split(".")[1].length)) : dec;
  const [i, f] = Math.abs(n).toFixed(d).split(".");
  return (n < 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (f ? "," + f : "");
}
export const reais = (n) => "R$ " + num(n, 2);
export const NOMES = ["Ana", "Bruno", "Carla", "Davi", "Elisa", "Felipe", "Gabriela", "Heitor", "Isabela", "João", "Kauã", "Larissa", "Miguel", "Nina", "Otávio", "Pietra", "Rafael", "Sofia", "Thiago", "Valentina", "Yasmin", "Lucas", "Maria", "Pedro", "Júlia", "Arthur", "Helena", "Bernardo", "Luana", "Caio", "Beatriz", "Enzo", "Lívia", "Samuel", "Alice", "Iara", "Raoni", "Jandira", "Tainá", "Wesley"];
/**
 * Múltipla escolha: recebe a resposta certa e candidatas a distratores; garante alternativas distintas,
 * completa com vizinhas se faltar e embaralha. n = 4 (Fundamental) ou 5 (Médio, estilo ENEM).
 */
export function mc(r, { enun, cor, dis, n = 4, res, fill }) {
  const key = (x) => String(x).trim().toLowerCase();
  const seen = new Set([key(cor)]);
  const ops = [];
  for (const d of dis) { if (ops.length >= n - 1) break; const k = key(d); if (d === undefined || d === null || d === "" || seen.has(k)) continue; seen.add(k); ops.push(String(d)); }
  let tries = 0;
  while (ops.length < n - 1 && fill && tries++ < 60) { const d = fill(tries); const k = key(d); if (!seen.has(k)) { seen.add(k); ops.push(String(d)); } }
  if (ops.length < n - 1) return null;
  const all = r.shuffle([String(cor), ...ops]);
  return { t: "mc", enun, ops: all, cor: all.indexOf(String(cor)), res: res || "" };
}
export const vf = (enun, itens, res) => ({ t: "vf", enun, itens: itens.map((x) => x[0]), resp: itens.map((x) => !!x[1]), res: res || "" });
export const aberta = (enun, resp, res) => ({ t: "ab", enun, resp, res: res || "" });
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a, b) => (a / gcd(a, b)) * b;
export const frac = (a, b) => { const g = gcd(a, b); return (a / g) + "/" + (b / g); };
