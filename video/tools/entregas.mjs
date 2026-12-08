// Gera os materiais de apoio do vídeo: legendas (SRT/VTT), roteiro em PDF, storyboard em PDF,
// assets gráficos (SVG + PNG) e o documento de licenças. Uso: node tools/entregas.mjs <pasta-de-saida>
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { execSync } from "node:child_process";
const req = createRequire(import.meta.url); let pw; try { pw = req("playwright"); } catch { pw = req(execSync("npm root -g").toString().trim() + "/playwright"); }
const { chromium } = pw;
const OUT = path.resolve(process.argv[2] || "out/entregas");
for (const d of ["", "legendas", "documentos", "assets/svg", "assets/png"]) fs.mkdirSync(path.join(OUT, d), { recursive: true });

/* narração: lida direto do código do vídeo, para nunca divergir */
const src = fs.readFileSync("src/Lancamento.tsx", "utf8");
const NARR = [...src.matchAll(/\{ de: ([\d.]+), ate: ([\d.]+), texto: "([^"]+)" \}/g)].map((m) => ({ de: +m[1], ate: +m[2], texto: m[3] }));
if (NARR.length < 10) throw new Error("narração não encontrada");
const tc = (t, sep) => { const ms = Math.round(t * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":") + sep + String(ms % 1000).padStart(3, "0"); };
fs.writeFileSync(path.join(OUT, "legendas/aulaviva-lancamento.pt-BR.srt"), NARR.map((n, i) => `${i + 1}\n${tc(n.de, ",")} --> ${tc(n.ate, ",")}\n${n.texto}\n`).join("\n"));
fs.writeFileSync(path.join(OUT, "legendas/aulaviva-lancamento.pt-BR.vtt"), "WEBVTT\n\n" + NARR.map((n) => `${tc(n.de, ".")} --> ${tc(n.ate, ".")}\n${n.texto}\n`).join("\n"));
const palavras = NARR.map((n) => n.texto).join(" ").split(/\s+/).length;

const CENAS = [
  ["00:00–00:05", "Abertura", "Logotipo AulaViva Studio gira em 3D e se forma no centro; partículas de luz azuis e laranja se espalham. Texto “Lançamento oficial”.", "Trilha entra (pad + piano).", 60],
  ["00:05–00:10", "Desafios", "Sala de aula tradicional ilustrada; papéis voam do quadro. Cadeado vermelho surge e treme. Código MFA semitransparente no canto.", "Whoosh na entrada.", 250],
  ["00:10–00:15", "A solução", "Ícone e marca com brilho passando; frase “Tudo o que a sua escola precisa”. Chips Professores, Gestores, Alunos em pop-up.", "Whoosh; baixo entra.", 400],
  ["00:15–00:35", "Recursos (a–g)", "Lista animada à esquerda (no celular, indicador de progresso) e cartão com mini-interface de cada recurso: plano BNCC/DC-GO, quiz, teste corrigido, troca de tema em 0,5 s, painel de segurança (com overlay MFA), acessibilidade, relatórios.", "Bateria entra; whoosh a cada recurso; clique na troca de tema.", 700],
  ["00:35–00:40", "Tour no computador", "Notebook com a plataforma: criar plano (campos sendo preenchidos), lançar teste, ver resultados. Cursor clica nos botões.", "Cliques de interface.", 1100],
  ["00:40–00:45", "Tour no celular", "O notebook se transforma em celular (re-enquadramento vertical) e a mesma sequência se repete com a interface móvel.", "Whoosh na transição; cliques.", 1250],
  ["00:45–00:55", "Depoimentos", "Cartões com avatar ilustrado e frase digitada: Prof.ª Ana e Diretora Carla. Selo “Depoimento ilustrativo”. Overlay MFA no depoimento sobre segurança.", "Bateria mais leve.", 1450],
  ["00:55–01:00", "Chamada para ação", "“Comece agora” + botão laranja “Teste grátis por 30 dias”, endereço do site e QR Code pulsando no ritmo da música.", "Pulso na batida.", 1700],
  ["01:00–01:05", "Encerramento", "Logotipo + slogan “Educação que transforma, com segurança.” Luz final branca e fade-out.", "Rise & shine; acorde final.", 1900]
];
const css = `@page{size:A4;margin:16mm}body{font-family:'Open Sans',Arial,sans-serif;color:#1E1E2F;font-size:11pt;line-height:1.45}h1{font-family:Montserrat,Arial;color:#0066CC;font-size:22pt;margin:0 0 4pt}h2{font-family:Montserrat,Arial;color:#0066CC;font-size:14pt;margin:18pt 0 6pt}.sub{color:#5B6475;margin-bottom:14pt}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #E3E7EF;padding:6pt;vertical-align:top;text-align:left}th{background:#F5F7FA;font-family:Montserrat,Arial}.t{white-space:nowrap;color:#FF6F00;font-weight:700}.nota{background:#FFF4E8;border-left:4px solid #FF6F00;padding:8pt 10pt;margin:10pt 0}`;
const fontes = `<link rel="preconnect" href="https://fonts.googleapis.com"><style>${css}</style>`;
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const roteiro = `<!doctype html><meta charset="utf-8">${fontes}<h1>Roteiro — Lançamento oficial do AulaViva Studio</h1>
<div class="sub">Vídeo de 1 min 05 s · versões computador (16:9, 3840×2160) e celular (9:16, 2160×3840) · 30 fps · ${palavras} palavras de narração (≈${Math.round(palavras / (65 / 60))} palavras por minuto, contando pausas e música)</div>
<h2>Narração e legendas</h2><p>Voz neutra, português do Brasil, tom confiante e amigável. Os tempos abaixo são os mesmos das legendas (arquivo SRT/VTT).</p>
<table><tr><th>Tempo</th><th>Texto</th></tr>${NARR.map((n) => `<tr><td class="t">${tc(n.de, ",").slice(3, 9)} – ${tc(n.ate, ",").slice(3, 9)}</td><td>${esc(n.texto)}</td></tr>`).join("")}</table>
<h2>Cenas, imagem e som</h2><table><tr><th>Tempo</th><th>Cena</th><th>Imagem</th><th>Som</th></tr>${CENAS.map((c) => `<tr><td class="t">${c[0]}</td><td><b>${c[1]}</b></td><td>${c[2]}</td><td>${c[3]}</td></tr>`).join("")}</table>
<h2>Observações antes de publicar</h2>
<div class="nota">Os depoimentos da Prof.ª Ana e da Diretora Carla são ilustrativos e aparecem marcados assim no vídeo. Troque por depoimentos reais (com autorização por escrito) antes de usar em anúncios.</div>
<div class="nota">Confira se todas as promessas correspondem ao que a plataforma oferece hoje: período de teste (o site atual oferece 14 dias; o vídeo diz 30), DC-GO, correção automática, relatórios para famílias e backups diários.</div>
<div class="nota">Endereço usado no vídeo e no QR Code: aulavivastudio.vercel.app (o briefing trazia “aulaivastudio.com”, que não é o endereço do site).</div>`;

const storyboard = (ver, w, h) => `<!doctype html><meta charset="utf-8"><style>${css}@page{size:A4 ${ver === "PC" ? "landscape" : "portrait"};margin:12mm}.g{display:grid;grid-template-columns:repeat(${ver === "PC" ? 3 : 3},1fr);gap:10pt}.q{break-inside:avoid;border:1px solid #E3E7EF;border-radius:8pt;overflow:hidden}.q img{width:100%;display:block;aspect-ratio:${w}/${h};object-fit:cover}.q div{padding:6pt 8pt;font-size:9pt}.q b{color:#0066CC}</style>
<h1>Storyboard — versão ${ver === "PC" ? "computador (16:9)" : "celular (9:16)"}</h1><div class="sub">Quadros reais do vídeo, um por cena.</div>
<div class="g">${CENAS.map((c) => { const img = "data:image/png;base64," + fs.readFileSync(`out/teste/${ver}-${c[4]}.png`).toString("base64"); return `<div class="q"><img src="${img}"><div><span class="t">${c[0]}</span> · <b>${c[1]}</b><br>${c[2]}</div></div>`; }).join("")}</div>`;

const licencas = `# Licenças — vídeo de lançamento do AulaViva Studio

## Música e efeitos sonoros
A trilha (“AulaViva — Lançamento”, 120 bpm, piano + synth, 65 s) e os efeitos sonoros (whoosh, clique de interface, rise & shine) são **originais**, sintetizados por código (\`video/tools/trilha.py\`) especificamente para este vídeo. Não usam amostras, loops ou gravações de terceiros.
Titular: AulaViva Studio. Uso livre e irrestrito pela marca em qualquer mídia, território e prazo, incluindo anúncios pagos, sem royalties nem atribuição.
Observação: a faixa “Inspire Corporate” citada no briefing não foi usada, porque não foi fornecido arquivo nem licença dela. Se preferir essa faixa, compre a licença no banco de músicas e substitua \`public/audio/trilha.wav\`.

## Fontes
- Montserrat — SIL Open Font License 1.1 (© The Montserrat Project Authors).
- Open Sans — SIL Open Font License 1.1 (© The Open Sans Project Authors).
Ambas podem ser usadas comercialmente em vídeo sem custo. Incluídas via pacotes @fontsource.

## Imagens e ilustrações
Logotipo, ícones, ilustrações de sala de aula, avatares e telas da plataforma foram desenhados em código (SVG/CSS) para este vídeo. Nenhum banco de imagens foi usado.

## Software
Animação feita com Remotion (licença gratuita para pessoas físicas e empresas de até 3 funcionários; empresas maiores precisam de licença de empresa em remotion.pro). Codificação final com FFmpeg (LGPL/GPL).

## Depoimentos
Os depoimentos são ilustrativos (texto e avatar fictícios) e estão marcados assim no vídeo. Para veicular depoimentos reais, obtenha autorização de uso de imagem e voz por escrito.
`;
fs.writeFileSync(path.join(OUT, "documentos/LICENCAS.md"), licencas);

/* assets: logotipo, marca, ícones e paleta */
const logo = (s = 512) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 64 64"><defs><linearGradient id="lg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#3D8BFF"/><stop offset="1" stop-color="#0066CC"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#lg)"/><path d="M14 22c6-3 12-3 18 1v24c-6-4-12-4-18-1z" fill="#fff"/><path d="M50 22c-6-3-12-3-18 1v24c6-4 12-4 18-1z" fill="#FF6F00"/><circle cx="47" cy="15" r="4" fill="#FF6F00"/></svg>`;
const assets = {
  "logo-icone": logo(),
  "paleta": `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="300" viewBox="0 0 1200 300">${[["#0066CC", "Azul"], ["#FF6F00", "Laranja"], ["#F5F7FA", "Cinza claro"], ["#1E1E2F", "Fundo escuro"]].map(([c, n], i) => `<rect x="${i * 300}" y="0" width="300" height="220" fill="${c}"/><text x="${i * 300 + 20}" y="265" font-family="Montserrat,Arial" font-weight="700" font-size="28" fill="#1E1E2F">${n} ${c}</text>`).join("")}</svg>`,
  "qrcode": fs.readFileSync("out/qrcode-aulaviva.svg", "utf8")
};
for (const [n, svg] of Object.entries(assets)) fs.writeFileSync(path.join(OUT, `assets/svg/${n}.svg`), svg);

const browser = await chromium.launch(); const page = await browser.newPage();
const pdf = async (html, file, landscape = false) => { await page.setContent(html, { waitUntil: "load" }); await page.pdf({ path: path.join(OUT, "documentos", file), format: "A4", landscape, printBackground: true, preferCSSPageSize: true }); };
await pdf(roteiro, "roteiro-aulaviva-lancamento.pdf");
await pdf(storyboard("PC", 16, 9), "storyboard-versao-computador.pdf", true);
await pdf(storyboard("Mobile", 9, 16), "storyboard-versao-celular.pdf");
for (const [n, svg] of Object.entries(assets)) {
  const m = svg.match(/width="(\d+)" height="(\d+)"/) || [0, 1000, 1000]; const sc = n === "logo-icone" ? 4 : 2;
  await page.setViewportSize({ width: +m[1], height: +m[2] });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${m[1]}px;height:${m[2]}px}</style>${svg}`);
  const p2 = await browser.newPage({ deviceScaleFactor: sc, viewport: { width: +m[1], height: +m[2] } });
  await p2.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${m[1]}px;height:${m[2]}px}</style>${svg}`);
  await p2.screenshot({ path: path.join(OUT, `assets/png/${n}.png`), omitBackground: true }); await p2.close();
}
await browser.close();
console.log("entregas ->", OUT, NARR.length, "legendas,", palavras, "palavras");
