// QR Code do vídeo: SVG para a animação e PNG em alta resolução (300 dpi, 5 x 5 polegadas) para impressão.
import QR from "qrcode"; import fs from "node:fs"; import zlib from "node:zlib";
const URL = process.argv[2] || "https://aulavivastudio.vercel.app/?utm_source=video&utm_campaign=lancamento";
fs.mkdirSync("public", { recursive: true }); fs.mkdirSync("out", { recursive: true });
fs.writeFileSync("public/qr.svg", await QR.toString(URL, { type: "svg", errorCorrectionLevel: "H", margin: 1, color: { dark: "#1E1E2F", light: "#FFFFFF" } }));
const png = await QR.toBuffer(URL, { type: "png", errorCorrectionLevel: "H", margin: 4, width: 1500, color: { dark: "#1E1E2F", light: "#FFFFFF" } });
/* grava a resolução de 300 dpi no PNG (bloco pHYs: 11811 pixels por metro) */
const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let x = 0xffffffff; for (const v of b) x = t[(x ^ v) & 0xff] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
const data = Buffer.alloc(9); data.writeUInt32BE(11811, 0); data.writeUInt32BE(11811, 4); data[8] = 1;
const type = Buffer.from("pHYs"), len = Buffer.alloc(4), c = Buffer.alloc(4); len.writeUInt32BE(9); c.writeUInt32BE(crc(Buffer.concat([type, data])));
const ihdrEnd = 8 + 8 + 13 + 4;
fs.writeFileSync("out/qrcode-aulaviva-300dpi.png", Buffer.concat([png.subarray(0, ihdrEnd), len, type, data, c, png.subarray(ihdrEnd)]));
fs.writeFileSync("out/qrcode-aulaviva.svg", await QR.toString(URL, { type: "svg", errorCorrectionLevel: "H", margin: 4 }));
console.log("QR ->", URL);
