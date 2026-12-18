/* Matemática: geradores com a resposta CALCULADA (nada digitado à mão), do 1º ano ao Ensino Médio.
   Cada gerador: { bncc, anos, etapa, tema, dif, n (quantas variações), estilo, gen(r) -> questão } */
import { mc, vf, aberta, num, reais, NOMES, gcd, lcm, frac } from "./lib.mjs";
const C = "Matemática";
const near = (v, r, spread = 3) => (k) => v + (r.int(1, spread) * (r() < 0.5 ? -1 : 1)) * Math.ceil(k / 6 + 0.01);
const OBJ = [["figurinhas", "figurinha"], ["bolinhas de gude", "bolinha"], ["lápis de cor", "lápis"], ["livros", "livro"], ["balas", "bala"], ["tampinhas", "tampinha"], ["adesivos", "adesivo"], ["laranjas", "laranja"]];

export const GERADORES = [
  /* ---------- 1º e 2º anos ---------- */
  { bncc: ["EF01MA06", "EF01MA08"], anos: [1], tema: "Adição", dif: 1, n: 40, gen(r) {
    const a = r.int(2, 9), b = r.int(1, 9), [o] = r.pick(OBJ), p = r.pick(NOMES);
    return mc(r, { enun: `${p} tinha ${a} ${o} e ganhou mais ${b}. Com quantos ${o} ${p} ficou?`, cor: a + b, dis: [a + b + 1, a + b - 1, Math.abs(a - b), a + b + 2], res: `${a} + ${b} = ${a + b}.` });
  } },
  { bncc: ["EF01MA08"], anos: [1], tema: "Subtração", dif: 1, n: 40, gen(r) {
    const a = r.int(6, 19), b = r.int(1, Math.min(9, a - 1)), [o] = r.pick(OBJ), p = r.pick(NOMES);
    return mc(r, { enun: `Havia ${a} ${o} em uma caixa. ${p} tirou ${b}. Quantos ${o} ficaram na caixa?`, cor: a - b, dis: [a + b, a - b + 1, a - b - 1, b], res: `${a} − ${b} = ${a - b}.` });
  } },
  { bncc: ["EF01MA05", "EF02MA01"], anos: [1, 2], tema: "Comparação de números", dif: 1, n: 30, gen(r) {
    const xs = r.sample([...Array(90).keys()].map((x) => x + 10), 4); const m = Math.max(...xs);
    return mc(r, { enun: "Qual destes números é o MAIOR?", cor: m, dis: xs.filter((x) => x !== m), res: `${m} tem mais dezenas que os outros.` });
  } },
  { bncc: ["EF02MA06"], anos: [2], tema: "Adição e subtração", dif: 2, n: 40, gen(r) {
    const a = r.int(120, 480), b = r.int(110, 400), p = r.pick(NOMES);
    return mc(r, { enun: `Uma escola arrecadou ${a} livros em março e ${b} livros em abril. Quantos livros foram arrecadados nos dois meses?`, cor: a + b, dis: [a + b + 10, a + b - 10, a + b + 100, Math.abs(a - b)], res: `${a} + ${b} = ${a + b}.` });
  } },
  { bncc: ["EF02MA07"], anos: [2], tema: "Multiplicação", dif: 1, n: 30, gen(r) {
    const k = r.pick([2, 3, 4, 5]), g = r.int(2, 9), [o] = r.pick(OBJ);
    return mc(r, { enun: `Em cada pacote há ${k} ${o}. Quantos ${o} há em ${g} pacotes?`, cor: k * g, dis: [k + g, k * g + k, k * g - k, k * (g + 2)], res: `${g} × ${k} = ${k * g}.` });
  } },
  { bncc: ["EF02MA08"], anos: [2], tema: "Dobro, metade, triplo e terça parte", dif: 1, n: 40, gen(r) {
    const ops = [["dobro", 2, (x) => x * 2], ["triplo", 3, (x) => x * 3], ["metade", 2, (x) => x / 2], ["terça parte", 3, (x) => x / 3]];
    const [nm, d, f] = r.pick(ops); let x = r.int(2, 15) * (nm === "metade" ? 2 : nm === "terça parte" ? 3 : 1);
    const v = f(x);
    return mc(r, { enun: `Qual é ${nm === "metade" || nm === "terça parte" ? "a" : "o"} ${nm} de ${x}?`, cor: v, dis: [x * 2, x / 2, x * 3, x + 2, x - 2].filter((y) => Number.isInteger(y) && y !== v), res: `${nm} de ${x} = ${v}.` });
  } },
  { bncc: ["EF02MA09", "EF02MA11"], anos: [2], tema: "Sequências numéricas", dif: 1, n: 30, gen(r) {
    const s = r.int(1, 30), p = r.pick([2, 3, 5, 10]), seq = [0, 1, 2, 3, 4].map((i) => s + i * p), miss = r.int(1, 3);
    const show = seq.map((x, i) => (i === miss ? "___" : x)).join(", ");
    return mc(r, { enun: `Qual número completa a sequência? ${show}`, cor: seq[miss], dis: [seq[miss] + 1, seq[miss] - 1, seq[miss] + p, seq[miss] - p], res: `A sequência aumenta de ${p} em ${p}.` });
  } },
  { bncc: ["EF01MA19", "EF02MA20"], anos: [1, 2], tema: "Sistema monetário", dif: 1, n: 30, gen(r) {
    const c = r.pick([2, 5, 10, 20]), q = r.int(2, 5);
    return mc(r, { enun: `Quantos reais há em ${q} cédulas de ${reais(c).replace(",00", "")}?`, cor: reais(c * q), dis: [reais(c + q), reais(c * (q + 1)), reais(c * (q - 1)), reais(c * q + 5)], res: `${q} × ${c} = ${c * q} reais.` });
  } },
  { bncc: ["EF02MA19", "EF03MA22"], anos: [2, 3], tema: "Medidas de tempo", dif: 2, n: 30, gen(r) {
    const h = r.int(7, 16), m = r.pick([0, 15, 30, 45]), d = r.pick([15, 30, 45, 60, 90]);
    const t = h * 60 + m + d, hh = Math.floor(t / 60), mm = t % 60, f = (H, M) => `${H}h${String(M).padStart(2, "0")}`;
    return mc(r, { enun: `Uma aula começou às ${f(h, m)} e durou ${d} minutos. A que horas terminou?`, cor: f(hh, mm), dis: [f(hh, (mm + 15) % 60), f(hh + 1, mm), f(h, (m + d) % 60), f(hh - 1 < h ? h : hh - 1, mm)], res: `${f(h, m)} + ${d} min = ${f(hh, mm)}.` });
  } },
  /* ---------- 3º ao 5º ano ---------- */
  { bncc: ["EF03MA02"], anos: [3], tema: "Sistema de numeração decimal", dif: 1, n: 30, gen(r) {
    const n = r.int(1001, 9999), d = String(n).split("").map(Number);
    return mc(r, { enun: `Como se decompõe o número ${num(n)}?`, cor: `${d[0]} unidades de milhar, ${d[1]} centenas, ${d[2]} dezenas e ${d[3]} unidades`, dis: [`${d[1]} unidades de milhar, ${d[0]} centenas, ${d[2]} dezenas e ${d[3]} unidades`, `${d[0]} unidades de milhar, ${d[2]} centenas, ${d[1]} dezenas e ${d[3]} unidades`, `${d[3]} unidades de milhar, ${d[2]} centenas, ${d[1]} dezenas e ${d[0]} unidades`, `${d[0]} centenas, ${d[1]} dezenas e ${d[2] + d[3]} unidades`], res: `${n} = ${d[0] * 1000} + ${d[1] * 100} + ${d[2] * 10} + ${d[3]}.` });
  } },
  { bncc: ["EF03MA07"], anos: [3], tema: "Multiplicação", dif: 1, n: 40, gen(r) {
    const k = r.pick([2, 3, 4, 5, 10]), g = r.int(3, 12);
    return mc(r, { enun: `Uma sala tem ${g} fileiras com ${k} carteiras em cada uma. Quantas carteiras há na sala?`, cor: g * k, dis: [g + k, g * k + g, g * k - k, g * (k + 1)], res: `${g} × ${k} = ${g * k}.` });
  } },
  { bncc: ["EF03MA08"], anos: [3], tema: "Divisão", dif: 2, n: 40, gen(r) {
    const d = r.int(2, 10), q = r.int(2, 10), t = d * q, p = r.pick(NOMES);
    return mc(r, { enun: `${p} vai dividir ${t} balas igualmente entre ${d} amigos. Quantas balas cada amigo vai receber?`, cor: q, dis: [q + 1, q - 1, t - d, d], res: `${t} ÷ ${d} = ${q}.` });
  } },
  { bncc: ["EF04MA06"], anos: [4], tema: "Multiplicação", dif: 2, n: 40, gen(r) {
    const a = r.int(12, 98), b = r.int(3, 9);
    return mc(r, { enun: `Um ônibus escolar faz ${b} viagens por dia levando ${a} alunos em cada viagem. Quantos alunos são transportados por dia?`, cor: a * b, dis: [a * b + 10, a * b - b, a + b, a * (b + 1)], res: `${a} × ${b} = ${a * b}.` });
  } },
  { bncc: ["EF04MA07"], anos: [4], tema: "Divisão com resto", dif: 2, n: 40, gen(r) {
    const d = r.int(3, 9), q = r.int(5, 30), rs = r.int(1, d - 1), t = d * q + rs;
    return mc(r, { enun: `${t} alunos serão organizados em grupos de ${d}. Quantos grupos completos serão formados e quantos alunos sobrarão?`, cor: `${q} grupos e sobram ${rs}`, dis: [`${q + 1} grupos e sobram ${rs}`, `${q} grupos e sobram ${d - rs}`, `${q - 1} grupos e sobram ${rs + d}`, `${q} grupos e não sobra nenhum`], res: `${t} = ${d} × ${q} + ${rs}.` });
  } },
  { bncc: ["EF04MA09"], anos: [4], tema: "Frações unitárias", dif: 1, n: 30, gen(r) {
    const d = r.pick([2, 3, 4, 5, 10]), t = d * r.int(2, 12), nm = { 2: "metade", 3: "terça parte", 4: "quarta parte", 5: "quinta parte", 10: "décima parte" }[d];
    return mc(r, { enun: `Quanto é 1/${d} (${nm}) de ${t}?`, cor: t / d, dis: [t / d + 1, t - t / d, t * d, t / d - 1, d], res: `${t} ÷ ${d} = ${t / d}.` });
  } },
  { bncc: ["EF04MA20", "EF05MA19"], anos: [4, 5], tema: "Perímetro", dif: 2, n: 40, gen(r) {
    const a = r.int(3, 25), b = r.int(2, 18);
    return mc(r, { enun: `Um terreno retangular mede ${a} m de comprimento e ${b} m de largura. Quantos metros de cerca são necessários para contorná-lo?`, cor: `${2 * (a + b)} m`, dis: [`${a + b} m`, `${a * b} m`, `${2 * a + b} m`, `${2 * (a + b) + 2} m`], res: `Perímetro = 2 × (${a} + ${b}) = ${2 * (a + b)} m.` });
  } },
  { bncc: ["EF04MA21", "EF05MA19"], anos: [4, 5], tema: "Área", dif: 2, n: 40, gen(r) {
    const a = r.int(3, 20), b = r.int(2, 15);
    return mc(r, { enun: `Uma sala retangular mede ${a} m por ${b} m. Qual é a área do piso?`, cor: `${a * b} m²`, dis: [`${a + b} m²`, `${2 * (a + b)} m²`, `${a * b + a} m²`, `${a * (b - 1)} m²`], res: `Área = ${a} × ${b} = ${a * b} m².` });
  } },
  { bncc: ["EF04MA23"], anos: [4], tema: "Temperatura", dif: 1, n: 20, gen(r) {
    const a = r.int(12, 22), d = r.int(4, 12), cid = r.pick(["Curitiba", "Porto Alegre", "Belo Horizonte", "São Paulo", "Brasília", "Florianópolis"]);
    return mc(r, { enun: `Em ${cid}, a temperatura às 6h era ${a} °C e subiu ${d} °C até o meio-dia. Qual era a temperatura ao meio-dia?`, cor: `${a + d} °C`, dis: [`${a - d} °C`, `${a + d + 2} °C`, `${d} °C`, `${a + 2 * d} °C`], res: `${a} + ${d} = ${a + d} °C.` });
  } },
  { bncc: ["EF05MA04"], anos: [5], tema: "Frações equivalentes", dif: 2, n: 40, gen(r) {
    const b = r.pick([2, 3, 4, 5, 6, 8]), a = r.int(1, b - 1), k = r.int(2, 5);
    if (gcd(a, b) !== 1) return null;
    return mc(r, { enun: `Qual fração é equivalente a ${a}/${b}?`, cor: `${a * k}/${b * k}`, dis: [`${a + k}/${b + k}`, `${a * k}/${b}`, `${a}/${b * k}`, `${b * k}/${a * k}`, `${a * k + 1}/${b * k}`], res: `Multiplicando numerador e denominador por ${k}: ${a * k}/${b * k}.` });
  } },
  { bncc: ["EF05MA06"], anos: [5], tema: "Porcentagem", dif: 1, n: 40, gen(r) {
    const p = r.pick([10, 25, 50, 75]), t = r.int(2, 30) * 4 * (p === 10 ? 5 : 1) / (p === 10 ? 2 : 1), v = (t * p) / 100;
    if (!Number.isInteger(v) || !Number.isInteger(t)) return null;
    return mc(r, { enun: `Em uma turma de ${t} alunos, ${p}% foram à excursão. Quantos alunos foram?`, cor: v, dis: [t - v, v + 1, p, t / 2 === v ? t / 4 : t / 2], res: `${p}% de ${t} = ${v}.` });
  } },
  { bncc: ["EF05MA07"], anos: [5], tema: "Números decimais", dif: 2, n: 40, gen(r) {
    const a = r.int(150, 4999) / 100, b = r.int(100, 2999) / 100, p = r.pick(NOMES);
    const t = Math.round((a + b) * 100) / 100;
    return mc(r, { enun: `${p} comprou um caderno por ${reais(a)} e uma caneta por ${reais(b)}. Quanto gastou ao todo?`, cor: reais(t), dis: [reais(t + 1), reais(t - 0.1), reais(Math.abs(a - b)), reais(t + 0.1)], res: `${reais(a)} + ${reais(b)} = ${reais(t)}.` });
  } },
  { bncc: ["EF05MA08"], anos: [5], tema: "Multiplicação e divisão", dif: 2, n: 40, gen(r) {
    const pr = r.int(2, 15) + r.pick([0, 0.5, 0.25]), q = r.int(3, 12);
    const t = Math.round(pr * q * 100) / 100;
    return mc(r, { enun: `Um pão de queijo custa ${reais(pr)}. Quanto custam ${q} pães de queijo?`, cor: reais(t), dis: [reais(t + pr), reais(t - pr), reais(pr + q), reais(Math.round(pr * (q + 2) * 100) / 100)], res: `${q} × ${reais(pr)} = ${reais(t)}.` });
  } },
  { bncc: ["EF05MA09"], anos: [5], tema: "Princípio multiplicativo", dif: 2, n: 30, gen(r) {
    const a = r.int(2, 6), b = r.int(2, 5), p = r.pick(NOMES);
    return mc(r, { enun: `${p} tem ${a} camisetas e ${b} bermudas diferentes. De quantas maneiras pode combinar uma camiseta com uma bermuda?`, cor: a * b, dis: [a + b, a * b + 1, 2 * a + b, a * b - 1], res: `${a} × ${b} = ${a * b} combinações.` });
  } },
  { bncc: ["EF05MA12"], anos: [5], tema: "Proporcionalidade", dif: 2, n: 30, gen(r) {
    const ov = r.int(2, 4), far = r.int(1, 3) * 100, k = r.int(2, 5);
    return mc(r, { enun: `Uma receita usa ${ov} ovos para ${far} g de farinha. Para ${far * k} g de farinha, quantos ovos são necessários?`, cor: ov * k, dis: [ov + k, ov * k + 1, ov * (k + 1), ov * k - 1], res: `A farinha foi multiplicada por ${k}; os ovos também: ${ov} × ${k} = ${ov * k}.` });
  } },
  { bncc: ["EF05MA23"], anos: [5], tema: "Probabilidade", dif: 2, n: 30, gen(r) {
    const az = r.int(1, 6), vm = r.int(1, 6), am = r.int(1, 6), t = az + vm + am;
    return mc(r, { enun: `Em um saco há ${az} bolas azuis, ${vm} vermelhas e ${am} amarelas. Sorteando uma bola, qual a chance de sair azul?`, cor: `${az} em ${t}`, dis: [`${az} em ${vm + am}`, `1 em ${t}`, `${vm} em ${t}`, `${az} em ${t + 1}`], res: `Casos favoráveis ${az}, casos possíveis ${t}.` });
  } },
  { bncc: ["EF05MA21"], anos: [5], tema: "Volume", dif: 2, n: 30, gen(r) {
    const a = r.int(2, 6), b = r.int(2, 6), c = r.int(2, 6);
    return mc(r, { enun: `Uma caixa foi preenchida com cubinhos de 1 cm³: cabem ${a} na largura, ${b} no comprimento e ${c} na altura. Qual é o volume da caixa?`, cor: `${a * b * c} cm³`, dis: [`${a + b + c} cm³`, `${a * b} cm³`, `${2 * (a * b + b * c + a * c)} cm³`, `${a * b * c + a} cm³`], res: `${a} × ${b} × ${c} = ${a * b * c} cm³.` });
  } },
  /* ---------- 6º ao 9º ano ---------- */
  { bncc: ["EF06MA05"], anos: [6], tema: "Números primos", dif: 2, n: 30, gen(r) {
    const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
    const comp = [9, 15, 21, 25, 27, 33, 35, 39, 45, 49, 51, 55, 57, 63, 65, 69, 77, 81, 85, 87, 91, 93, 95];
    return mc(r, { enun: "Qual destes números é primo?", cor: r.pick(primes.slice(4)), dis: r.sample(comp, 4), res: "Número primo tem exatamente dois divisores: 1 e ele mesmo." });
  } },
  { bncc: ["EF06MA06", "EF07MA01"], anos: [6, 7], tema: "MMC", dif: 2, n: 40, gen(r) {
    const a = r.pick([4, 6, 8, 9, 10, 12, 15]), b = r.pick([6, 8, 10, 12, 14, 18, 20]); if (a === b) return null;
    const m = lcm(a, b);
    return mc(r, { enun: `Dois ônibus saem juntos de um terminal às 7h. Um passa a cada ${a} minutos e o outro a cada ${b} minutos. Depois de quantos minutos sairão juntos de novo?`, cor: `${m} minutos`, dis: [`${a * b} minutos`, `${a + b} minutos`, `${gcd(a, b)} minutos`, `${m * 2} minutos`], res: `MMC(${a}, ${b}) = ${m}.` });
  } },
  { bncc: ["EF06MA06"], anos: [6], tema: "MDC", dif: 2, n: 30, gen(r) {
    const g = r.pick([2, 3, 4, 5, 6, 8, 10, 12]), a = g * r.int(2, 9), b = g * r.int(2, 9); if (gcd(a, b) !== g || a === b) return null;
    return mc(r, { enun: `Uma professora tem ${a} lápis e ${b} borrachas e quer montar kits iguais, com o maior número possível de kits, sem sobrar nada. Quantos kits ela consegue montar?`, cor: g, dis: [lcm(a, b), a + b, g * 2, g / 2].filter((x) => Number.isInteger(x)), res: `MDC(${a}, ${b}) = ${g}.` });
  } },
  { bncc: ["EF06MA09"], anos: [6], tema: "Fração de quantidade", dif: 2, n: 40, gen(r) {
    const b = r.pick([3, 4, 5, 6, 8]), a = r.int(1, b - 1), t = b * r.int(3, 20); if (gcd(a, b) !== 1) return null;
    return mc(r, { enun: `Uma escola tem ${t} alunos e ${a}/${b} deles praticam esporte. Quantos alunos praticam esporte?`, cor: (t / b) * a, dis: [t / b, t - (t / b) * a, (t / b) * a + b, t * a], res: `${t} ÷ ${b} × ${a} = ${(t / b) * a}.` });
  } },
  { bncc: ["EF06MA13", "EF07MA02"], anos: [6, 7], tema: "Porcentagem", dif: 2, n: 50, gen(r) {
    const p = r.pick([5, 10, 15, 20, 25, 30, 40]), v = r.int(4, 60) * 10, d = (v * p) / 100;
    const k = r.pick(["desconto", "aumento"]);
    const f = k === "desconto" ? v - d : v + d;
    return mc(r, { enun: `Um produto que custava ${reais(v)} teve ${k} de ${p}%. Qual é o novo preço?`, cor: reais(f), dis: [reais(k === "desconto" ? v + d : v - d), reais(d), reais(v - p), reais(f + 10)], res: `${p}% de ${reais(v)} = ${reais(d)}; ${reais(v)} ${k === "desconto" ? "−" : "+"} ${reais(d)} = ${reais(f)}.` });
  } },
  { bncc: ["EF06MA16"], anos: [6], tema: "Plano cartesiano", dif: 1, n: 20, gen(r) {
    const x = r.int(1, 9), y = r.int(1, 9); if (x === y) return null;
    return mc(r, { enun: `O ponto P fica 1 unidade à direita do ponto (${x - 1}, ${y}). Quais são as coordenadas de P?`, cor: `(${x}, ${y})`, dis: [`(${y}, ${x})`, `(${x - 1}, ${y + 1})`, `(${x}, ${y + 1})`, `(${x - 2}, ${y})`], res: `Andar para a direita aumenta só a abscissa x.` });
  } },
  { bncc: ["EF06MA30", "EF07MA34"], anos: [6, 7], tema: "Probabilidade", dif: 2, n: 30, gen(r) {
    const evs = [["um número par", 3], ["um número maior que 4", 2], ["um múltiplo de 3", 2], ["o número 6", 1], ["um número menor que 3", 2], ["um número primo", 3]];
    const [e, f] = r.pick(evs);
    return mc(r, { enun: `Ao lançar um dado comum de seis faces, qual a probabilidade de sair ${e}?`, cor: frac(f, 6), dis: [frac(f + 1, 6), `${f}/12`, "1/2" === frac(f, 6) ? "1/3" : "1/2", `${f}/5`, "1/6"], res: `${f} casos favoráveis em 6: ${frac(f, 6)}.` });
  } },
  { bncc: ["EF07MA03"], anos: [7], tema: "Números inteiros", dif: 2, n: 30, gen(r) {
    const a = r.int(-12, 8), d = r.int(3, 15), b = a - d;
    return mc(r, { enun: `Em uma cidade, a temperatura era ${num(a)} °C e caiu ${d} °C durante a madrugada. Qual foi a temperatura mínima?`, cor: `${num(b)} °C`, dis: [`${num(a + d)} °C`, `${num(-b)} °C`, `${num(b + 1)} °C`, `${num(d - a)} °C`], res: `${num(a)} − ${d} = ${num(b)}.` });
  } },
  { bncc: ["EF07MA18"], anos: [7], tema: "Equação do 1º grau", dif: 2, n: 60, gen(r) {
    const x = r.int(-9, 15), a = r.int(2, 9), b = r.int(-20, 20), c = a * x + b;
    const lhs = `${a}x ${b < 0 ? "−" : "+"} ${Math.abs(b)}`;
    return mc(r, { enun: `Qual é a solução da equação ${lhs} = ${num(c)}?`, cor: `x = ${num(x)}`, dis: [`x = ${num(x + 1)}`, `x = ${num(-x || 1)}`, `x = ${num((c + b) / a)}`, `x = ${num(c - b)}`], res: `${a}x = ${num(c)} ${b < 0 ? "+" : "−"} ${Math.abs(b)} = ${num(c - b)}; x = ${num(x)}.` });
  } },
  { bncc: ["EF07MA18"], anos: [7], tema: "Problemas com equação", dif: 3, n: 30, gen(r) {
    const x = r.int(5, 40), k = r.int(2, 4), s = x + k * x, p1 = r.pick(NOMES), p2 = r.pick(NOMES.filter((y) => y !== p1));
    return mc(r, { enun: `${p1} e ${p2} juntos têm ${s} figurinhas. ${p2} tem ${k === 2 ? "o dobro" : k === 3 ? "o triplo" : "o quádruplo"} de figurinhas de ${p1}. Quantas figurinhas tem ${p1}?`, cor: x, dis: [k * x, s / 2 === x ? x + 2 : Math.floor(s / 2), x + k, s - x - 1], res: `x + ${k}x = ${s} → ${k + 1}x = ${s} → x = ${x}.` });
  } },
  { bncc: ["EF07MA17"], anos: [7], tema: "Proporcionalidade inversa", dif: 3, n: 30, gen(r) {
    const w = r.pick([2, 3, 4, 6]), d = r.pick([6, 8, 12, 24]), w2 = w * r.pick([2, 3]); const d2 = (w * d) / w2; if (!Number.isInteger(d2)) return null;
    return mc(r, { enun: `${w} pintores pintam uma escola em ${d} dias. Trabalhando no mesmo ritmo, em quantos dias ${w2} pintores fariam o mesmo serviço?`, cor: `${d2} dias`, dis: [`${(d * w2) / w} dias`, `${d - (w2 - w)} dias`, `${d} dias`, `${d2 + 1} dias`], res: `Grandezas inversamente proporcionais: ${w} × ${d} = ${w2} × x → x = ${d2}.` });
  } },
  { bncc: ["EF07MA27"], anos: [7], tema: "Ângulos de polígonos", dif: 2, n: 14, gen(r) {
    const n = r.int(3, 12), s = (n - 2) * 180, nomes = { 3: "triângulo", 4: "quadrado", 5: "pentágono", 6: "hexágono", 7: "heptágono", 8: "octógono", 9: "eneágono", 10: "decágono", 11: "undecágono", 12: "dodecágono" };
    return mc(r, { enun: `Qual é a soma das medidas dos ângulos internos de um ${nomes[n]}?`, cor: `${s}°`, dis: [`${s + 180}°`, `${s - 180}°`, `${n * 180}°`, `360°`, `${n * 90}°`], res: `(n − 2) × 180° = (${n} − 2) × 180° = ${s}°.` });
  } },
  { bncc: ["EF07MA33"], anos: [7], tema: "Circunferência", dif: 2, n: 30, gen(r) {
    const rr = r.int(2, 30), c = Math.round(2 * 3.14 * rr * 100) / 100;
    return mc(r, { enun: `Uma roda tem raio de ${rr} cm. Usando π = 3,14, qual é o comprimento da circunferência?`, cor: `${num(c)} cm`, dis: [`${num(Math.round(3.14 * rr * 100) / 100)} cm`, `${num(Math.round(3.14 * rr * rr * 100) / 100)} cm`, `${num(2 * rr)} cm`, `${num(c + 3.14)} cm`], res: `C = 2πr = 2 × 3,14 × ${rr} = ${num(c)} cm.` });
  } },
  { bncc: ["EF07MA35", "EF08MA25"], anos: [7, 8], tema: "Média, moda e mediana", dif: 2, n: 50, gen(r) {
    const xs = Array.from({ length: 5 }, () => r.int(2, 10)); const s = xs.reduce((a, b) => a + b, 0); if (s % 5) return null;
    const m = s / 5, sorted = xs.slice().sort((a, b) => a - b), med = sorted[2];
    return mc(r, { enun: `As notas de um aluno em cinco provas foram ${xs.join(", ")}. Qual é a média aritmética?`, cor: num(m), dis: [num(med === m ? m + 1 : med), num(m + 0.5), num(s), num(Math.max(...xs) - Math.min(...xs))], res: `(${xs.join(" + ")}) ÷ 5 = ${s} ÷ 5 = ${num(m)}.` });
  } },
  { bncc: ["EF08MA01"], anos: [8], tema: "Potências", dif: 2, n: 40, gen(r) {
    const b = r.int(2, 6), e = r.int(2, 5), v = b ** e;
    return mc(r, { enun: `Qual é o valor de ${b}${"⁰¹²³⁴⁵⁶⁷⁸⁹"[e]}?`, cor: num(v), dis: [num(b * e), num(b ** (e + 1)), num(e ** b === v ? v + b : e ** b), num(v + b)], res: `${b} multiplicado por ele mesmo ${e} vezes = ${v}.` });
  } },
  { bncc: ["EF08MA02"], anos: [8], tema: "Raiz quadrada", dif: 1, n: 25, gen(r) {
    const v = r.int(4, 30), s = v * v;
    return mc(r, { enun: `Um terreno quadrado tem área de ${num(s)} m². Quanto mede cada lado?`, cor: `${v} m`, dis: [`${s / 4} m`, `${v * 2} m`, `${v + 1} m`, `${s / 2} m`], res: `√${s} = ${v}, pois ${v} × ${v} = ${s}.` });
  } },
  { bncc: ["EF08MA06"], anos: [8], tema: "Valor numérico", dif: 2, n: 40, gen(r) {
    const a = r.int(2, 6), b = r.int(-9, 9), x = r.int(-5, 6), v = a * x * x + b;
    return mc(r, { enun: `Qual é o valor numérico de ${a}x² ${b < 0 ? "−" : "+"} ${Math.abs(b)} para x = ${num(x)}?`, cor: num(v), dis: [num(a * x * 2 + b), num((a * x) ** 2 + b), num(a * x * x - b), num(v + a)], res: `${a} × (${num(x)})² ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${a} × ${x * x} ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${num(v)}.` });
  } },
  { bncc: ["EF08MA08"], anos: [8], tema: "Sistema de equações", dif: 3, n: 40, gen(r) {
    const x = r.int(5, 30), y = r.int(5, 30), pa = r.pick([2, 3, 4, 5]), pb = r.pick([6, 7, 8, 10]);
    return mc(r, { enun: `Em uma lanchonete, sucos custam R$ ${pa} e sanduíches R$ ${pb}. Foram vendidos ${x + y} itens, arrecadando R$ ${pa * x + pb * y}. Quantos sucos foram vendidos?`, cor: x, dis: [y, x + 1, x + y - x - 2 === y ? y + 3 : y - 2, Math.round((pa * x + pb * y) / (pa + pb))], res: `x + y = ${x + y} e ${pa}x + ${pb}y = ${pa * x + pb * y} → x = ${x}, y = ${y}.` });
  } },
  { bncc: ["EF08MA22", "EF09MA20"], anos: [8, 9], tema: "Probabilidade", dif: 3, n: 30, gen(r) {
    const s = r.int(4, 11), ways = [...Array(6)].flatMap((_, i) => [...Array(6)].map((_, j) => i + j + 2)).filter((v) => v === s).length;
    return mc(r, { enun: `Dois dados comuns são lançados. Qual a probabilidade de a soma dos resultados ser ${s}?`, cor: frac(ways, 36), dis: [`1/${s}`, frac(ways + 1, 36), `${ways}/12`, "1/6" === frac(ways, 36) ? "1/12" : "1/6"], res: `Há ${ways} pares com soma ${s} entre 36 possíveis: ${frac(ways, 36)}.` });
  } },
  { bncc: ["EF09MA14"], anos: [9], tema: "Teorema de Pitágoras", dif: 2, n: 40, gen(r) {
    const tr = r.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [7, 24, 25], [12, 16, 20], [20, 21, 29]]), k = r.pick([1, 1, 2, 3]);
    const [a, b, c] = tr.map((x) => x * k);
    const sc = r.pick([`Uma escada de ${c} m está apoiada em um muro, com o pé a ${a} m da base do muro. A que altura a escada toca o muro?`, `Um triângulo retângulo tem hipotenusa ${c} cm e um cateto ${a} cm. Quanto mede o outro cateto?`]);
    return mc(r, { enun: sc, cor: `${b} ${/escada/.test(sc) ? "m" : "cm"}`, dis: [c - a, c + a, b + 1, Math.round(Math.sqrt(c * c + a * a))].map((v) => `${v} ${/escada/.test(sc) ? "m" : "cm"}`), res: `${c}² = ${a}² + x² → x² = ${c * c - a * a} → x = ${b}.` });
  } },
  { bncc: ["EF09MA16"], anos: [9], tema: "Distância entre pontos", dif: 3, n: 30, gen(r) {
    const tr = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10]]), x1 = r.int(-5, 5), y1 = r.int(-5, 5);
    return mc(r, { enun: `Qual é a distância entre os pontos A(${num(x1)}, ${num(y1)}) e B(${num(x1 + tr[0])}, ${num(y1 + tr[1])})?`, cor: tr[2], dis: [tr[0] + tr[1], tr[2] + 1, tr[0] * tr[1], tr[2] * tr[2]], res: `d = √(${tr[0]}² + ${tr[1]}²) = √${tr[2] * tr[2]} = ${tr[2]}.` });
  } },
  { bncc: ["EF09MA19"], anos: [9], tema: "Volume de cilindro", dif: 3, n: 30, gen(r) {
    const rr = r.int(1, 10), h = r.int(2, 20), v = Math.round(3.14 * rr * rr * h * 100) / 100;
    return mc(r, { enun: `Uma caixa-d'água cilíndrica tem raio de ${rr} m e altura de ${h} m. Usando π = 3,14, qual é o volume?`, cor: `${num(v)} m³`, dis: [`${num(Math.round(2 * 3.14 * rr * h * 100) / 100)} m³`, `${num(Math.round(3.14 * rr * h * 100) / 100)} m³`, `${num(rr * rr * h)} m³`, `${num(Math.round(3.14 * 4 * rr * rr * h * 100) / 100)} m³`], res: `V = πr²h = 3,14 × ${rr * rr} × ${h} = ${num(v)} m³.` });
  } },
  { bncc: ["EF09MA05"], anos: [9], tema: "Porcentagens sucessivas", dif: 3, n: 30, gen(r) {
    const p1 = r.pick([10, 20, 25]), p2 = r.pick([10, 20, 30]), f = (1 + p1 / 100) * (1 - p2 / 100), pct = Math.round((f - 1) * 10000) / 100;
    const lbl = (x) => (x > 0 ? `aumento de ${num(x)}%` : x < 0 ? `redução de ${num(-x)}%` : "nenhuma variação");
    return mc(r, { enun: `O preço de um produto aumentou ${p1}% e, no mês seguinte, teve desconto de ${p2}%. Em relação ao preço inicial, houve:`, cor: lbl(pct), dis: [lbl(p1 - p2), lbl(p1 + p2), lbl(-pct || 5), lbl(p2 - p1 || 1)], res: `Fator: ${num(1 + p1 / 100)} × ${num(1 - p2 / 100)} = ${num(Math.round(f * 10000) / 10000)} → ${lbl(pct)}.` });
  } },
  { bncc: ["EF09MA09"], anos: [9], tema: "Equação do 2º grau", dif: 3, n: 40, gen(r) {
    const a = r.int(-8, 8), b = r.int(-8, 8); if (a === b) return null;
    const s = a + b, p = a * b, sg = (v) => (v < 0 ? "− " + Math.abs(v) : "+ " + v);
    const lo = Math.min(a, b), hi = Math.max(a, b);
    return mc(r, { enun: `Quais são as raízes da equação x² ${sg(-s)}x ${sg(p)} = 0?`, cor: `${num(lo)} e ${num(hi)}`, dis: [`${num(-hi)} e ${num(-lo)}`, `${num(lo)} e ${num(-hi)}`, `${num(s)} e ${num(p)}`, `${num(lo + 1)} e ${num(hi + 1)}`], res: `Soma = ${num(s)} e produto = ${num(p)}: as raízes são ${num(lo)} e ${num(hi)}.` });
  } },
  /* ---------- Ensino Médio (estilo ENEM, 5 alternativas) ---------- */
  { bncc: ["EM13MAT303"], etapa: "EM", tema: "Juros simples e compostos", dif: 3, n: 40, gen(r) {
    const c = r.int(1, 20) * 500, i = r.pick([1, 2, 3, 5, 10]), t = r.int(2, 4), tipo = r.pick(["simples", "compostos"]);
    const m = tipo === "simples" ? c * (1 + (i / 100) * t) : Math.round(c * (1 + i / 100) ** t * 100) / 100;
    const outro = tipo === "simples" ? Math.round(c * (1 + i / 100) ** t * 100) / 100 : c * (1 + (i / 100) * t);
    return mc(r, { n: 5, enun: `Uma pessoa aplicou ${reais(c)} a juros ${tipo} de ${i}% ao mês durante ${t} meses. Qual o montante ao final do período?`, cor: reais(m), dis: [reais(outro), reais(c * (i / 100) * t), reais(c + c * (i / 100)), reais(m + c * (i / 100)), reais(c * (1 + i / 100 * (t + 1)))], res: tipo === "simples" ? `M = C(1 + it) = ${reais(c)} × (1 + ${num(i / 100)} × ${t}) = ${reais(m)}.` : `M = C(1 + i)ᵗ = ${reais(c)} × ${num(1 + i / 100)}^${t} = ${reais(m)}.` });
  } },
  { bncc: ["EM13MAT302", "EM13MAT401"], etapa: "EM", tema: "Função afim", dif: 2, n: 40, gen(r) {
    const fixo = r.int(3, 12) + 0.5 * r.int(0, 1), km = r.pick([1.5, 2, 2.5, 3]), d = r.int(4, 30);
    const v = Math.round((fixo + km * d) * 100) / 100;
    return mc(r, { n: 5, enun: `Uma corrida de táxi custa ${reais(fixo)} de bandeirada mais ${reais(km)} por quilômetro rodado. Quanto custa uma corrida de ${d} km?`, cor: reais(v), dis: [reais(km * d), reais(fixo * d), reais((fixo + km) * d), reais(v + km), reais(fixo + km + d)], res: `f(x) = ${num(fixo)} + ${num(km)}x → f(${d}) = ${reais(v)}.` });
  } },
  { bncc: ["EM13MAT402", "EM13MAT503"], etapa: "EM", tema: "Função quadrática: máximo", dif: 3, n: 30, gen(r) {
    const a = -r.int(1, 5), xv = r.int(1, 12), c = r.int(0, 30), b = -2 * a * xv, yv = a * xv * xv + b * xv + c;
    return mc(r, { n: 5, enun: `A altura, em metros, de um objeto lançado é dada por h(t) = ${num(a)}t² + ${b}t ${c ? "+ " + c : ""}, com t em segundos. Qual a altura máxima atingida?`, cor: `${num(yv)} m`, dis: [`${xv} m`, `${num(yv + a)} m`, `${num(b)} m`, `${num(yv - c)} m`, `${num(2 * yv)} m`], res: `t do vértice = −b/2a = ${xv} s; h(${xv}) = ${num(yv)} m.` });
  } },
  { bncc: ["EM13MAT507"], etapa: "EM", tema: "Progressão aritmética", dif: 2, n: 30, gen(r) {
    const a1 = r.int(1, 20), rz = r.int(2, 9), n = r.int(8, 30), an = a1 + (n - 1) * rz;
    return mc(r, { n: 5, enun: `Uma pessoa guarda ${reais(a1)} na primeira semana e, a cada semana, ${reais(rz)} a mais que na anterior. Quanto guardará na ${n}ª semana?`, cor: reais(an), dis: [reais(a1 + n * rz), reais(a1 * n), reais(an - rz), reais(rz * n), reais(a1 + (n - 2) * rz)], res: `aₙ = a₁ + (n − 1)r = ${a1} + ${n - 1} × ${rz} = ${an}.` });
  } },
  { bncc: ["EM13MAT508", "EM13MAT304"], etapa: "EM", tema: "Progressão geométrica e crescimento", dif: 3, n: 25, gen(r) {
    const a = r.int(1, 9) * 100, q = r.pick([2, 3]), n = r.int(3, 6), v = a * q ** n;
    return mc(r, { n: 5, enun: `Uma cultura tem ${num(a)} bactérias e a população ${q === 2 ? "dobra" : "triplica"} a cada hora. Quantas bactérias haverá depois de ${n} horas?`, cor: num(v), dis: [num(a * q * n), num(a + q * n), num(a * q ** (n - 1)), num(a * q ** (n + 1)), num(a * n ** q)], res: `${num(a)} × ${q}^${n} = ${num(v)}.` });
  } },
  { bncc: ["EM13MAT309", "EM13MAT504"], etapa: "EM", tema: "Volume de prismas", dif: 2, n: 30, gen(r) {
    const a = r.int(2, 12) * 10, b = r.int(2, 8) * 10, h = r.int(2, 10) * 10, v = (a * b * h) / 1000;
    return mc(r, { n: 5, enun: `Um aquário tem a forma de bloco retangular com ${a} cm de comprimento, ${b} cm de largura e ${h} cm de altura. Quantos litros de água cabem nele? (1 L = 1.000 cm³)`, cor: `${num(v)} L`, dis: [`${num(v * 10)} L`, `${num(v / 10)} L`, `${num(a + b + h)} L`, `${num((2 * (a * b + a * h + b * h)) / 1000)} L`, `${num(v * 100)} L`], res: `${a} × ${b} × ${h} = ${num(a * b * h)} cm³ = ${num(v)} L.` });
  } },
  { bncc: ["EM13MAT102", "EM13MAT406"], etapa: "EM", tema: "Estatística: mediana", dif: 2, n: 30, gen(r) {
    const xs = Array.from({ length: 7 }, () => r.int(10, 60)); const s = xs.slice().sort((a, b) => a - b); const md = s[3]; const mean = xs.reduce((a, b) => a + b, 0) / 7;
    return mc(r, { n: 5, enun: `O número de livros lidos por sete turmas em um semestre foi: ${xs.join(", ")}. Qual é a mediana desses dados?`, cor: md, dis: [Math.round(mean) === md ? md + 2 : Math.round(mean), xs[3] === md ? s[4] : xs[3], s[6] - s[0], s[2], s[4]], res: `Em ordem: ${s.join(", ")}. O valor central é ${md}.` });
  } },
  { bncc: ["EM13MAT106"], etapa: "EM", tema: "Escolha da melhor opção", dif: 2, n: 30, gen(r) {
    const p1 = r.int(30, 80), q1 = r.pick([2, 3]), p2 = r.int(20, 60), pr = (x) => x;
    const unit1 = p1 / (q1 * 500), unit2 = p2 / 500; if (Math.abs(unit1 - unit2) < 0.005) return null;
    const best = unit1 < unit2 ? `o pacote com ${q1} unidades` : "a unidade avulsa";
    return mc(r, { n: 5, enun: `Um café de 500 g custa ${reais(p2 / 10)} e um pacote promocional com ${q1} unidades de 500 g custa ${reais(p1 / 10)}. Qual opção tem o menor preço por quilo?`, cor: best, dis: [best === "a unidade avulsa" ? `o pacote com ${q1} unidades` : "a unidade avulsa", "as duas têm o mesmo preço por quilo", "não é possível comparar sem saber a marca", "depende da quantidade comprada"], res: `Avulsa: ${reais(p2 / 10 * 2)}/kg; pacote: ${reais(Math.round(p1 / 10 / q1 * 2 * 100) / 100)}/kg.` });
  } },
  { bncc: ["EM13MAT305"], etapa: "EM", tema: "Logaritmos", dif: 3, n: 20, gen(r) {
    const b = r.pick([2, 3, 5, 10]), e = r.int(2, b === 10 ? 6 : 5), v = b ** e;
    return mc(r, { n: 5, enun: `Qual é o valor do logaritmo de ${num(v)} na base ${b}?`, cor: e, dis: [e + 1, e - 1, v / b, b * e, e * 2], res: `${b}^${e} = ${num(v)}.` });
  } },
  /* verdadeiro ou falso e abertas */
  { bncc: ["EF06MA05", "EF06MA06"], anos: [6], tema: "Divisibilidade", dif: 2, n: 30, t: "vf", gen(r) {
    const ns = r.sample([12, 18, 21, 25, 30, 36, 42, 45, 48, 51, 54, 60, 63, 72, 75, 81, 90, 96, 99, 105], 4), ds = [2, 3, 5, 9];
    return vf("Marque V (verdadeiro) ou F (falso):", ns.map((n) => { const d = r.pick(ds); return [`${n} é divisível por ${d}.`, n % d === 0]; }), "Use os critérios de divisibilidade: por 2 (par), 3 e 9 (soma dos algarismos), 5 (termina em 0 ou 5).");
  } },
  { bncc: ["EF05MA08", "EF05MA07"], anos: [5], tema: "Problema aberto", dif: 3, n: 25, t: "ab", gen(r) {
    const pr = r.int(3, 9), q = r.int(3, 8), pago = Math.ceil((pr * q) / 10) * 10 + r.pick([0, 10, 20]), p = r.pick(NOMES);
    return aberta(`${p} comprou ${q} cadernos de ${reais(pr)} cada e pagou com ${reais(pago)}. Quanto recebeu de troco? Mostre como calculou.`, `${reais(pago - pr * q)} (${q} × ${reais(pr)} = ${reais(pr * q)}; ${reais(pago)} − ${reais(pr * q)} = ${reais(pago - pr * q)})`);
  } }
].map((g) => Object.assign({ comp: C, etapa: g.etapa || (g.anos && g.anos[0] >= 1 ? "EF" : "EM"), anos: g.anos || [1, 2, 3] }, g));
