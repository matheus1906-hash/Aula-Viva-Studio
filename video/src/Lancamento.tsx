import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

/* ------------------------------------------------------------------ base */
export const FPS = 30;
export const DURACAO = 65 * FPS; // 1 min 05 s
const BEAT = 15; // 120 bpm a 30 fps: uma batida a cada 15 quadros
const C = { azul: "#0066CC", azulClaro: "#3D8BFF", laranja: "#FF6F00", cinza: "#F5F7FA", escuro: "#1E1E2F", escuro2: "#2A2A40", texto: "#E9ECF3", verde: "#18B47B", vermelho: "#E5484D" };
const TIT = "Montserrat, sans-serif";
const CORPO = "'Open Sans', sans-serif";
const s = (x: number) => x; // unidades do quadro virtual (1920 x 1080 ou 1080 x 1920), escalado 2x para 4K
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type P = { vertical: boolean };
const Ctx = React.createContext<{ V: boolean; W: number; H: number }>({ V: false, W: 1920, H: 1080 });
const useLayout = () => React.useContext(Ctx);

/* pulso na batida da música (equivalente às expressões do After Effects) */
const useBeat = (f: number) => { const k = (f % BEAT) / BEAT; return Math.exp(-k * 5); };
const fadeIn = (f: number, a = 0, d = 12) => interpolate(f, [a, a + d], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
const fadeOut = (f: number, end: number, d = 10) => interpolate(f, [end - d, end], [1, 0], clamp);
const slide = (f: number, a = 0, dist = 80, d = 16) => interpolate(f, [a, a + d], [dist, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
const pop = (f: number, fps: number, delay = 0) => spring({ frame: f - delay, fps, config: { damping: 11, stiffness: 160, mass: 0.7 } });

/* ------------------------------------------------------------------ roteiro: narração e legendas */
export const NARRACAO: { de: number; ate: number; texto: string }[] = [
  { de: 0.6, ate: 4.6, texto: "AulaViva Studio." },
  { de: 5.0, ate: 10.0, texto: "Desafios da educação atual: recursos fragmentados, segurança frágil." },
  { de: 10.2, ate: 14.8, texto: "Chegou o AulaViva Studio: tudo o que a sua escola precisa, em um só lugar." },
  { de: 15.0, ate: 17.8, texto: "Planejamento alinhado à BNCC e ao DC-GO." },
  { de: 17.9, ate: 20.7, texto: "Metodologias ativas: quizzes, jogos e projetos colaborativos." },
  { de: 20.8, ate: 23.6, texto: "Testes digitais com correção automática e feedback imediato." },
  { de: 23.7, ate: 26.5, texto: "Tema claro e escuro, com troca em um clique." },
  { de: 26.6, ate: 29.4, texto: "Segurança de nível empresarial: criptografia AES-256, MFA e backups diários." },
  { de: 29.5, ate: 32.2, texto: "Acessibilidade total: leitores de tela, contraste ajustável e legendas automáticas." },
  { de: 32.3, ate: 35.0, texto: "Relatórios analíticos para gestores e famílias." },
  { de: 35.2, ate: 40.0, texto: "Crie o plano, lance o teste e veja os resultados no computador..." },
  { de: 40.1, ate: 44.8, texto: "...ou no celular, com a mesma facilidade." },
  { de: 45.0, ate: 49.8, texto: "“O AulaViva Studio mudou a forma como organizo minhas aulas.”" },
  { de: 50.0, ate: 54.8, texto: "“A segurança dos dados dos nossos alunos nunca foi tão confiável.”" },
  { de: 55.0, ate: 59.8, texto: "Comece agora: teste grátis por 30 dias. Escaneie o QR Code ou clique no link." },
  { de: 60.2, ate: 64.6, texto: "AulaViva Studio: educação que transforma, com segurança." }
];

/* ------------------------------------------------------------------ elementos visuais */
const LogoIcon: React.FC<{ size: number; glow?: number }> = ({ size, glow = 0 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" style={{ filter: glow ? `drop-shadow(0 0 ${glow}px ${C.azulClaro})` : undefined }}>
    <defs><linearGradient id="lg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor={C.azulClaro} /><stop offset="1" stopColor={C.azul} /></linearGradient></defs>
    <rect width="64" height="64" rx="16" fill="url(#lg)" />
    <path d="M14 22c6-3 12-3 18 1v24c-6-4-12-4-18-1z" fill="#fff" />
    <path d="M50 22c-6-3-12-3-18 1v24c6-4 12-4 18-1z" fill={C.laranja} />
    <circle cx="47" cy="15" r="4" fill={C.laranja} />
  </svg>
);
const Wordmark: React.FC<{ size: number; color?: string }> = ({ size, color = "#fff" }) => (
  <div style={{ fontFamily: TIT, fontWeight: 800, fontSize: size, color, letterSpacing: -size * 0.02, lineHeight: 1 }}>
    AulaViva<span style={{ color: C.laranja }}> Studio</span>
  </div>
);

const Fundo: React.FC<{ claro?: number }> = ({ claro = 0 }) => {
  const f = useCurrentFrame(); const { W, H } = useLayout();
  const bg = claro ? mix(C.escuro, C.cinza, claro) : C.escuro;
  return (
    <AbsoluteFill style={{ background: bg, overflow: "hidden" }}>
      {[0, 1, 2].map((i) => {
        const x = W * (0.2 + 0.6 * random("bx" + i)) + Math.sin(f / (70 + i * 20) + i) * 120;
        const y = H * (0.2 + 0.6 * random("by" + i)) + Math.cos(f / (90 + i * 15) + i) * 100;
        const r = Math.max(W, H) * (0.35 + 0.1 * i);
        const cor = i === 1 ? "255,111,0" : "0,102,204", op = claro ? 0.1 : 0.22;
        return <div key={i} style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, background: `radial-gradient(circle, rgba(${cor},${op}) 0%, rgba(${cor},${op * 0.45}) 30%, rgba(${cor},0) 65%)` }} />;
      })}
    </AbsoluteFill>
  );
};
function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "rgb(" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",") + ")";
}

const Particulas: React.FC<{ n?: number; cor?: string; intens?: number }> = ({ n = 60, cor = "#fff", intens = 1 }) => {
  const f = useCurrentFrame(); const { W, H } = useLayout();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: n }).map((_, i) => {
        const sp = 0.3 + random("ps" + i) * 1.2, ang = random("pa" + i) * Math.PI * 2;
        const d = ((f * sp * 3 + random("pd" + i) * 900) % 900);
        const x = W / 2 + Math.cos(ang) * d * (W / 1100), y = H / 2 + Math.sin(ang) * d * (H / 1100) * (W > H ? 1.2 : 0.8);
        const sz = 2 + random("pz" + i) * 6, op = Math.sin((d / 900) * Math.PI) * intens;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: sz, height: sz, borderRadius: "50%", background: i % 5 === 0 ? C.laranja : cor, opacity: op, boxShadow: `0 0 ${sz * 3}px ${i % 5 === 0 ? C.laranja : C.azulClaro}` }} />;
      })}
    </AbsoluteFill>
  );
};

const Card: React.FC<{ style?: React.CSSProperties; dark?: boolean; children?: React.ReactNode }> = ({ style, dark = true, children }) => (
  <div style={{ background: dark ? C.escuro2 : "#fff", color: dark ? C.texto : C.escuro, borderRadius: 28, boxShadow: "0 30px 80px rgba(0,0,0,.35)", border: `1px solid ${dark ? "rgba(255,255,255,.08)" : "rgba(0,0,0,.06)"}`, padding: 28, fontFamily: CORPO, ...style }}>{children}</div>
);
const Chip: React.FC<{ cor?: string; children?: React.ReactNode; style?: React.CSSProperties }> = ({ cor = C.azul, children, style }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 8, background: cor, color: "#fff", borderRadius: 999, padding: "8px 18px", fontFamily: TIT, fontWeight: 700, fontSize: 22, ...style }}>{children}</span>
);

/* ícones simples (traço) */
const Ico: React.FC<{ n: string; size?: number; cor?: string }> = ({ n, size = 64, cor = "#fff" }) => {
  const p: Record<string, React.ReactNode> = {
    plano: <><rect x="10" y="8" width="44" height="50" rx="6" /><path d="M20 22h24M20 32h24M20 42h14" /></>,
    jogo: <><rect x="6" y="18" width="52" height="30" rx="14" /><path d="M20 28v10M15 33h10" /><circle cx="42" cy="30" r="3" /><circle cx="48" cy="36" r="3" /></>,
    teste: <><rect x="10" y="8" width="44" height="50" rx="6" /><path d="M18 24l5 5 9-9M18 42l5 5 9-9M38 26h8M38 44h8" /></>,
    tema: <><circle cx="32" cy="32" r="18" /><path d="M32 14a18 18 0 0 1 0 36z" fill={cor} /></>,
    escudo: <><path d="M32 6l22 8v16c0 14-10 24-22 28C20 54 10 44 10 30V14z" /><path d="M22 32l7 7 13-14" /></>,
    acesso: <><circle cx="32" cy="12" r="5" /><path d="M14 22h36M32 22v16M32 38l-10 18M32 38l10 18" /></>,
    grafico: <><path d="M8 56h48" /><rect x="14" y="34" width="8" height="18" /><rect x="28" y="22" width="8" height="30" /><rect x="42" y="12" width="8" height="40" /></>,
    cadeado: <><rect x="12" y="28" width="40" height="28" rx="6" /><path d="M20 28v-8a12 12 0 0 1 24 0v8" /></>,
    cursor: <path d="M10 6l36 20-16 4-8 16z" fill={cor} />
  };
  return <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke={cor} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round">{p[n]}</svg>;
};

/* camada de segurança: código de verificação MFA semitransparente */
const MFA: React.FC<{ de: number; ate: number }> = ({ de, ate }) => {
  const f = useCurrentFrame(); const { V, W, H } = useLayout(); const { fps } = useVideoConfig();
  if (f < de || f > ate) return null;
  const k = pop(f, fps, de), o = Math.min(fadeIn(f, de, 8), fadeOut(f, ate, 8));
  const left = 30 - ((f - de) / (ate - de)) * 30;
  const code = ["482", "917"];
  return (
    <div style={{ position: "absolute", right: V ? W / 2 - 230 : 70, top: V ? H * 0.06 : 70, width: 460, opacity: o * 0.92, transform: `scale(${0.8 + 0.2 * k})`, transformOrigin: "top right" }}>
      <div style={{ background: "rgba(30,30,47,.8)", border: `2px solid ${C.azulClaro}`, borderRadius: 24, padding: "20px 26px", color: "#fff", fontFamily: CORPO, display: "flex", alignItems: "center", gap: 20 }}>
        <svg width="70" height="70" viewBox="0 0 70 70"><circle cx="35" cy="35" r="30" stroke="rgba(255,255,255,.2)" strokeWidth="6" fill="none" /><circle cx="35" cy="35" r="30" stroke={C.laranja} strokeWidth="6" fill="none" strokeDasharray={188} strokeDashoffset={188 * (1 - left / 30)} transform="rotate(-90 35 35)" strokeLinecap="round" /><text x="35" y="42" textAnchor="middle" fill="#fff" fontSize="20" fontFamily={TIT} fontWeight="700">{Math.ceil(left)}s</text></svg>
        <div><div style={{ fontSize: 20, opacity: 0.8 }}>Código de verificação (MFA)</div><div style={{ fontFamily: TIT, fontWeight: 800, fontSize: 46, letterSpacing: 6 }}>{code.join(" ")}</div></div>
      </div>
    </div>
  );
};

/* legendas em português (Open Sans, branco com sombra), dentro da área segura */
const Legendas: React.FC = () => {
  const f = useCurrentFrame(); const { V, W, H } = useLayout(); const t = f / FPS;
  const l = NARRACAO.find((x) => t >= x.de && t <= x.ate);
  if (!l) return null;
  const o = Math.min(interpolate(t, [l.de, l.de + 0.25], [0, 1], clamp), interpolate(t, [l.ate - 0.25, l.ate], [1, 0], clamp));
  return (
    <div style={{ position: "absolute", left: V ? 60 : 160, right: V ? 60 : 160, bottom: V ? 170 : 60, textAlign: "center", opacity: o }}>
      <span style={{ fontFamily: CORPO, fontWeight: 600, fontSize: V ? 40 : 38, lineHeight: 1.35, color: "#fff", textShadow: "0 2px 6px rgba(0,0,0,.9), 0 0 18px rgba(0,0,0,.6)", background: "rgba(0,0,0,.28)", padding: "6px 18px", borderRadius: 12, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{l.texto}</span>
    </div>
  );
};

/* ------------------------------------------------------------------ cena 1: logotipo 3D (0-5 s) */
const CenaLogo: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const { V } = useLayout();
  const rot = interpolate(f, [0, 70], [-540, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const k = pop(f, fps, 0), b = useBeat(f);
  const word = fadeIn(f, 55, 18), y = slide(f, 55, 40, 18);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 1600 }}>
      <Particulas n={90} intens={interpolate(f, [0, 30, 150], [0, 1, 0.6], clamp)} />
      <div style={{ transform: `rotateY(${rot}deg) rotateX(${Math.sin(f / 20) * 6}deg) scale(${0.4 + 0.6 * k + (f > 70 ? b * 0.03 : 0)})`, transformStyle: "preserve-3d" }}>
        <LogoIcon size={V ? 360 : 300} glow={30 + b * 30} />
      </div>
      <div style={{ marginTop: 50, opacity: word, transform: `translateY(${y}px)` }}><Wordmark size={V ? 110 : 120} /></div>
      <div style={{ marginTop: 22, opacity: fadeIn(f, 80, 15), fontFamily: CORPO, fontSize: V ? 34 : 34, color: "rgba(255,255,255,.75)", letterSpacing: 6, textTransform: "uppercase" }}>Lançamento oficial</div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ cena 2: desafios (5-10 s) */
const CenaDesafios: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const { V, W, H } = useLayout();
  const lock = pop(f, fps, 40), shake = f > 55 ? Math.sin(f * 1.8) * Math.max(0, 1 - (f - 55) / 25) * 14 : 0;
  const sala = (
    <svg width={V ? 900 : 860} viewBox="0 0 860 520" style={{ opacity: fadeIn(f, 0, 15), transform: `translateX(${-slide(f, 0, 60)}px)` }}>
      <rect x="0" y="0" width="860" height="520" rx="30" fill="#2B2B44" />
      <rect x="150" y="50" width="560" height="220" rx="10" fill="#2F5D50" stroke="#8B6B4A" strokeWidth="14" />
      <path d="M200 110h220M200 150h300M200 190h180" stroke="rgba(255,255,255,.55)" strokeWidth="8" strokeLinecap="round" strokeDasharray="22 14" />
      {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <g key={r + "-" + c}><rect x={110 + c * 170} y={320 + r * 62} width="120" height="18" rx="4" fill="#8B6B4A" /><rect x={125 + c * 170} y={338 + r * 62} width="10" height="30" fill="#6B4F35" /><rect x={215 + c * 170} y={338 + r * 62} width="10" height="30" fill="#6B4F35" /></g>))}
      {[0, 1, 2, 3, 4, 5].map((i) => { const fl = interpolate(f, [10 + i * 5, 50 + i * 5], [0, 1], clamp); return <rect key={i} x={120 + i * 110 + fl * (i % 2 ? 30 : -30)} y={300 - fl * (60 + i * 12)} width="70" height="90" rx="6" fill="#F5F7FA" opacity={0.85} transform={`rotate(${(i % 2 ? 1 : -1) * fl * (15 + i * 6)} ${155 + i * 110} 345)`} />; })}
    </svg>
  );
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: V ? "column" : "row", gap: V ? 60 : 80, padding: V ? "0 60px" : "0 140px" }}>
      <div style={{ position: "relative" }}>
        {sala}
        <div style={{ position: "absolute", right: -30, bottom: -40, transform: `scale(${lock}) translateX(${shake}px)` }}>
          <div style={{ background: C.vermelho, borderRadius: 40, padding: 30, boxShadow: `0 0 60px ${C.vermelho}` }}><Ico n="cadeado" size={130} /></div>
        </div>
      </div>
      <div style={{ maxWidth: V ? 900 : 700, textAlign: V ? "center" : "left" }}>
        <div style={{ fontFamily: TIT, fontWeight: 800, fontSize: V ? 76 : 68, color: "#fff", lineHeight: 1.1, opacity: fadeIn(f, 8), transform: `translateX(${slide(f, 8)}px)` }}>Desafios da educação atual</div>
        {["Recursos fragmentados", "Segurança frágil"].map((t, i) => (
          <div key={t} style={{ marginTop: 26, display: "flex", alignItems: "center", gap: 18, justifyContent: V ? "center" : "flex-start", opacity: fadeIn(f, 25 + i * 15), transform: `translateX(${slide(f, 25 + i * 15)}px)` }}>
            <span style={{ width: 22, height: 22, borderRadius: 6, background: C.vermelho, display: "inline-block" }} />
            <span style={{ fontFamily: CORPO, fontSize: V ? 52 : 46, color: "rgba(255,255,255,.88)" }}>{t}</span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ cena 3: a solução (10-15 s) */
const CenaSolucao: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const { V } = useLayout();
  const k = pop(f, fps, 4), sweep = interpolate(f, [10, 60], [-120, 220], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center", padding: 80 }}>
      <div style={{ transform: `scale(${k})` }}><LogoIcon size={V ? 220 : 180} glow={25} /></div>
      <div style={{ marginTop: 36, position: "relative", overflow: "hidden", opacity: fadeIn(f, 10) }}>
        <Wordmark size={V ? 96 : 110} />
        <div style={{ position: "absolute", top: 0, bottom: 0, left: sweep + "%", width: "30%", background: "linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent)", transform: "skewX(-20deg)" }} />
      </div>
      <div style={{ marginTop: 30, fontFamily: CORPO, fontSize: V ? 46 : 44, color: "rgba(255,255,255,.85)", maxWidth: 1200, opacity: fadeIn(f, 28), transform: `translateY(${slide(f, 28, 30)}px)` }}>Tudo o que a sua escola precisa, em um só lugar.</div>
      <div style={{ marginTop: 40, display: "flex", gap: 18, flexWrap: "wrap", justifyContent: "center" }}>
        {["Professores", "Gestores", "Alunos"].map((t, i) => <Chip key={t} cor={i === 1 ? C.laranja : C.azul} style={{ fontSize: V ? 32 : 28, padding: "12px 28px", transform: `scale(${pop(f, fps, 40 + i * 8)})` }}>{t}</Chip>)}
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ cena 4: recursos (15-35 s) */
const RECURSOS = [
  { ico: "plano", tit: "Planejamento BNCC e DC-GO", txt: "Planos alinhados à BNCC e ao Documento Curricular para Goiás." },
  { ico: "jogo", tit: "Metodologias ativas", txt: "Quizzes, jogos e projetos colaborativos." },
  { ico: "teste", tit: "Testes digitais reais", txt: "Correção automática e feedback imediato." },
  { ico: "tema", tit: "Tema claro e escuro", txt: "Troca em um clique." },
  { ico: "escudo", tit: "Segurança empresarial", txt: "Criptografia AES-256, MFA e backups diários." },
  { ico: "acesso", tit: "Acessibilidade total", txt: "Leitores de tela, contraste ajustável e legendas automáticas." },
  { ico: "grafico", tit: "Relatórios analíticos", txt: "Para gestores e famílias." }
];
const POR = 600 / RECURSOS.length; // ~2,86 s por recurso

const MiniUI: React.FC<{ i: number; f: number }> = ({ i, f }) => {
  const { fps } = useVideoConfig();
  if (i === 0) return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ fontFamily: TIT, fontWeight: 700, fontSize: 30 }}>Plano de aula · 5º ano · Matemática</div>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>{["EF05MA08", "EF05MA09", "DC-GO"].map((c, k) => <Chip key={c} cor={k === 2 ? C.laranja : C.azul} style={{ transform: `scale(${pop(f, fps, 8 + k * 6)})` }}>{c}</Chip>)}</div>
      {["Objetivos", "Metodologia", "Recursos", "Avaliação"].map((t, k) => <div key={t} style={{ display: "flex", alignItems: "center", gap: 14, opacity: fadeIn(f, 20 + k * 6) }}><span style={{ width: 26, height: 26, borderRadius: 8, background: C.verde }} /><span style={{ fontSize: 26 }}>{t}</span><span style={{ flex: 1, height: 12, borderRadius: 6, background: "rgba(255,255,255,.12)" }} /></div>)}
    </div>
  );
  if (i === 1) return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ fontFamily: TIT, fontWeight: 700, fontSize: 30 }}>Quiz: frações equivalentes</div>
      {["1/2 = 2/4", "1/3 = 2/5", "3/4 = 6/8"].map((o, k) => { const ok = k !== 1, on = f > 40 + k * 8; return <div key={o} style={{ padding: "14px 20px", borderRadius: 16, fontSize: 28, background: on ? (ok ? "rgba(24,180,123,.25)" : "rgba(229,72,77,.25)") : "rgba(255,255,255,.08)", border: `2px solid ${on ? (ok ? C.verde : C.vermelho) : "transparent"}`, transform: `translateX(${slide(f, 6 + k * 6, 60)}px)`, opacity: fadeIn(f, 6 + k * 6) }}>{o}</div>; })}
      <div style={{ display: "flex", gap: 12 }}><Chip cor={C.laranja} style={{ transform: `scale(${pop(f, fps, 60)})` }}>+30 pontos</Chip><Chip style={{ transform: `scale(${pop(f, fps, 66)})` }}>Equipe Azul</Chip></div>
    </div>
  );
  if (i === 2) { const n = Math.min(10, Math.floor(interpolate(f, [20, 70], [0, 10], clamp))); return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ fontFamily: TIT, fontWeight: 700, fontSize: 30 }}>Avaliação corrigida</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 12 }}>{Array.from({ length: 10 }).map((_, k) => <div key={k} style={{ height: 56, borderRadius: 14, background: k < n ? (k === 6 ? C.vermelho : C.verde) : "rgba(255,255,255,.08)", display: "grid", placeItems: "center", fontFamily: TIT, fontWeight: 700, fontSize: 24 }}>{k < n ? (k === 6 ? "✗" : "✓") : k + 1}</div>)}</div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}><span style={{ fontFamily: TIT, fontWeight: 800, fontSize: 80, color: C.verde }}>{(n * 0.9 + (n >= 10 ? 0.0 : 0)).toFixed(1)}</span><span style={{ fontSize: 26, opacity: 0.8 }}>Feedback: revise a questão 7 (frações).</span></div>
    </div>
  ); }
  if (i === 3) { const t = interpolate(f, [30, 45], [0, 1], clamp); /* 0,5 s de transição */ const bg = mix("#FFFFFF", C.escuro, t), fg = mix(C.escuro, "#FFFFFF", t); return (
    <div style={{ background: bg, color: fg, borderRadius: 20, padding: 24, display: "grid", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}><span style={{ fontFamily: TIT, fontWeight: 700, fontSize: 30 }}>Minhas aulas</span>
        <div style={{ width: 110, height: 56, borderRadius: 30, background: t > 0.5 ? C.azul : "#D9DEE7", position: "relative" }}><div style={{ position: "absolute", top: 6, left: 6 + 54 * t, width: 44, height: 44, borderRadius: "50%", background: "#fff", boxShadow: "0 2px 6px rgba(0,0,0,.3)" }} /></div></div>
      {[0, 1, 2].map((k) => <div key={k} style={{ height: 52, borderRadius: 12, background: mix("#EEF1F6", "#33334D", t), display: "flex", alignItems: "center", padding: "0 16px", gap: 12 }}><span style={{ width: 28, height: 28, borderRadius: 8, background: k === 1 ? C.laranja : C.azul }} /><span style={{ height: 12, width: 180 + k * 60, borderRadius: 6, background: mix("#C7CEDA", "#55557A", t) }} /></div>)}
    </div>
  ); }
  if (i === 4) return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ fontFamily: TIT, fontWeight: 700, fontSize: 30 }}>Painel de segurança</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        {[["AES-256", "Criptografia"], ["MFA", "2 etapas ativas"], ["RLS", "Acesso por pessoa"], ["Backup", "Diário · 03:00"]].map(([a, b], k) => <div key={a} style={{ background: "rgba(255,255,255,.07)", borderRadius: 16, padding: 18, transform: `scale(${pop(f, fps, 6 + k * 6)})` }}><div style={{ fontFamily: TIT, fontWeight: 800, fontSize: 32, color: k % 2 ? C.laranja : C.azulClaro }}>{a}</div><div style={{ fontSize: 22, opacity: 0.8 }}>{b}</div></div>)}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 24, color: C.verde, opacity: fadeIn(f, 40) }}>● Nenhuma ameaça detectada</div>
    </div>
  );
  if (i === 5) { const c = interpolate(f, [15, 60], [0.3, 1], clamp); return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ fontFamily: TIT, fontWeight: 700, fontSize: 30 }}>Acessibilidade</div>
      <div style={{ display: "flex", gap: 14, alignItems: "center" }}><span style={{ fontSize: 24, width: 150 }}>Contraste</span><div style={{ flex: 1, height: 14, borderRadius: 7, background: "rgba(255,255,255,.12)" }}><div style={{ width: c * 100 + "%", height: "100%", borderRadius: 7, background: C.laranja }} /></div></div>
      <div style={{ display: "flex", gap: 14, alignItems: "center" }}><span style={{ fontSize: 24, width: 150 }}>Fonte</span><span style={{ fontFamily: TIT, fontWeight: 700, fontSize: 24 + c * 24 }}>Aa</span></div>
      <div style={{ background: "rgba(0,0,0,.45)", borderRadius: 12, padding: "10px 16px", fontSize: 24, opacity: fadeIn(f, 35) }}>[legenda] A fotossíntese transforma luz em energia.</div>
      <div style={{ fontSize: 22, opacity: 0.8 }}>Compatível com leitores de tela</div>
    </div>
  ); }
  const bars = [0.45, 0.62, 0.55, 0.78, 0.9];
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ fontFamily: TIT, fontWeight: 700, fontSize: 30 }}>Desempenho da turma</div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 18, height: 220, borderBottom: "2px solid rgba(255,255,255,.2)" }}>{bars.map((v, k) => <div key={k} style={{ flex: 1, height: v * 220 * interpolate(f, [8 + k * 5, 30 + k * 5], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.4)) }), borderRadius: "10px 10px 0 0", background: k === 4 ? C.laranja : C.azul }} />)}</div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, opacity: 0.8 }}>{["Fev", "Mar", "Abr", "Mai", "Jun"].map((m) => <span key={m}>{m}</span>)}</div>
      <div style={{ display: "flex", gap: 12 }}><Chip cor={C.verde}>+23% no bimestre</Chip><Chip>Gestão · Famílias</Chip></div>
    </div>
  );
};

const CenaRecursos: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const { V } = useLayout();
  const idx = Math.min(RECURSOS.length - 1, Math.floor(f / POR)), lf = f - idx * POR, r = RECURSOS[idx], b = useBeat(f);
  const enter = fadeIn(lf, 0, 10), out = lf > POR - 8 ? fadeOut(lf, POR, 8) : 1;
  const big = (
    <Card style={{ width: V ? 920 : 860, minHeight: V ? 620 : 560, opacity: enter * out, transform: `translateX(${(idx % 2 ? -1 : 1) * slide(lf, 0, 90, 14)}px)` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22, marginBottom: 24 }}>
        <div style={{ width: 96, height: 96, borderRadius: 26, background: idx % 2 ? C.laranja : C.azul, display: "grid", placeItems: "center", transform: `scale(${pop(lf, fps, 0) * (1 + b * 0.05)})` }}><Ico n={r.ico} size={58} /></div>
        <div><div style={{ fontFamily: TIT, fontWeight: 800, fontSize: 40, color: "#fff" }}>{r.tit}</div><div style={{ fontSize: 26, opacity: 0.8 }}>{r.txt}</div></div>
      </div>
      <MiniUI i={idx} f={lf} />
    </Card>
  );
  const lista = (
    <div style={{ display: "grid", gap: V ? 0 : 18, width: V ? "auto" : 640 }}>
      <div style={{ fontFamily: TIT, fontWeight: 800, fontSize: V ? 64 : 58, color: "#fff", marginBottom: V ? 24 : 10, textAlign: V ? "center" : "left" }}>Uma plataforma <span style={{ color: C.laranja }}>completa</span></div>
      {V ? (
        <div style={{ display: "flex", gap: 14, justifyContent: "center" }}>{RECURSOS.map((x, k) => <div key={k} style={{ width: k === idx ? 70 : 22, height: 22, borderRadius: 11, background: k <= idx ? (k === idx ? C.laranja : C.azul) : "rgba(255,255,255,.2)" }} />)}</div>
      ) : RECURSOS.map((x, k) => {
        const on = k === idx, done = k < idx, o = fadeIn(f, k * 6, 12);
        return <div key={k} style={{ display: "flex", alignItems: "center", gap: 18, opacity: o * (on ? 1 : done ? 0.85 : 0.45), transform: `translateX(${slide(f, k * 6, 50)}px) scale(${on ? 1.04 : 1})`, transformOrigin: "left center" }}>
          <span style={{ width: 46, height: 46, borderRadius: 14, display: "grid", placeItems: "center", background: on ? C.laranja : done ? C.azul : "rgba(255,255,255,.12)", fontFamily: TIT, fontWeight: 800, color: "#fff", fontSize: 22 }}>{done ? "✓" : String.fromCharCode(97 + k)}</span>
          <span style={{ fontFamily: on ? TIT : CORPO, fontWeight: on ? 700 : 400, fontSize: 32, color: "#fff" }}>{x.tit}</span>
        </div>;
      })}
    </div>
  );
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: V ? "column" : "row", gap: V ? 50 : 90, padding: V ? "0 80px" : "0 120px" }}>
      {lista}{big}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ cena 5: tour pela plataforma (35-45 s) */
const TelaApp: React.FC<{ passo: number; lf: number; mobile: boolean }> = ({ passo, lf, mobile }) => {
  const { fps } = useVideoConfig(); const { V } = useLayout(); const fs = mobile ? (V ? 1.25 : 0.85) : 1;
  const head = <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 18px", background: C.azul, color: "#fff" }}><LogoIcon size={34 * fs} /><span style={{ fontFamily: TIT, fontWeight: 800, fontSize: 22 * fs }}>AulaViva Studio</span><span style={{ flex: 1 }} /><span style={{ fontSize: 18 * fs, opacity: 0.9 }}>{["Criar plano", "Lançar teste", "Resultados"][passo]}</span></div>;
  let body: React.ReactNode;
  if (passo === 0) body = (<div style={{ display: "grid", gap: 14 * fs }}>
    <div style={{ fontFamily: TIT, fontWeight: 700, fontSize: 26 * fs, color: C.escuro }}>Novo plano de aula</div>
    {[["Ano", "5º ano"], ["Componente", "Ciências"], ["Habilidade", "EF05CI02 · Ciclo da água"]].map(([a, v], k) => <div key={a} style={{ display: "grid", gap: 6 }}><span style={{ fontSize: 16 * fs, color: "#5B6475" }}>{a}</span><div style={{ border: "2px solid #D9DEE7", borderRadius: 12, padding: "10px 14px", fontSize: 20 * fs, color: C.escuro, background: "#fff" }}>{v.slice(0, Math.floor(interpolate(lf, [4 + k * 8, 14 + k * 8], [0, v.length], clamp)))}</div></div>)}
    <div style={{ alignSelf: "start", background: C.laranja, color: "#fff", borderRadius: 14, padding: "12px 20px", fontFamily: TIT, fontWeight: 700, fontSize: 20 * fs, textAlign: "center", transform: `scale(${lf > 36 ? 0.94 + 0.06 * pop(lf, fps, 36) : 1})` }}>Criar com IA</div>
  </div>);
  else if (passo === 1) body = (<div style={{ display: "grid", gap: 12 * fs }}>
    <div style={{ fontFamily: TIT, fontWeight: 700, fontSize: 26 * fs, color: C.escuro }}>Teste: ciclo da água</div>
    {["Evaporação", "Condensação", "Precipitação"].map((q, k) => <div key={q} style={{ background: "#fff", border: "2px solid #E3E7EF", borderRadius: 12, padding: "10px 14px", fontSize: 19 * fs, color: C.escuro, opacity: fadeIn(lf, k * 5), transform: `translateY(${slide(lf, k * 5, 20)}px)` }}>{k + 1}. O que acontece na {q.toLowerCase()}?</div>)}
    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}><div style={{ background: C.azul, color: "#fff", borderRadius: 14, padding: "12px 20px", fontFamily: TIT, fontWeight: 700, fontSize: 20 * fs, transform: `scale(${lf > 30 ? 0.94 + 0.06 * pop(lf, fps, 30) : 1})` }}>Lançar para a turma</div>{lf > 34 && <span style={{ color: C.verde, fontWeight: 600, fontSize: 18 * fs, opacity: fadeIn(lf, 34, 6) }}>✓ Enviado para 28 alunos</span>}</div>
  </div>);
  else body = (<div style={{ display: "grid", gap: 12 * fs }}>
    <div style={{ fontFamily: TIT, fontWeight: 700, fontSize: 26 * fs, color: C.escuro }}>Resultados da turma</div>
    <div style={{ display: "flex", gap: 12 }}>{[["Média", "8,4"], ["Entregas", "28/28"], ["Acertos", "84%"]].map(([a, v], k) => <div key={a} style={{ flex: 1, background: "#fff", borderRadius: 14, padding: 12, border: "2px solid #E3E7EF", transform: `scale(${pop(lf, fps, k * 4)})` }}><div style={{ fontSize: 15 * fs, color: "#5B6475" }}>{a}</div><div style={{ fontFamily: TIT, fontWeight: 800, fontSize: 30 * fs, color: k === 2 ? C.verde : C.azul }}>{v}</div></div>)}</div>
    <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 120 * fs }}>{[0.5, 0.8, 0.65, 0.9, 0.72, 0.95].map((v, k) => <div key={k} style={{ flex: 1, height: v * 120 * fs * interpolate(lf, [10 + k * 3, 26 + k * 3], [0, 1], clamp), background: k % 2 ? C.laranja : C.azul, borderRadius: "8px 8px 0 0" }} />)}</div>
  </div>);
  return <div style={{ background: C.cinza, width: "100%", height: "100%", fontFamily: CORPO, overflow: "hidden" }}>{head}<div style={{ padding: 22 * fs }}>{body}</div></div>;
};
const Cursor: React.FC<{ x: number; y: number; click: boolean }> = ({ x, y, click }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `scale(${click ? 0.85 : 1})` }}><Ico n="cursor" size={44} cor={C.escuro} />{click && <div style={{ position: "absolute", left: -18, top: -18, width: 60, height: 60, borderRadius: "50%", border: `4px solid ${C.laranja}` }} />}</div>
);
const CenaTour: React.FC = () => {
  const f = useCurrentFrame(); const { V } = useLayout();
  const fase = f < 150 ? 0 : 1, lf = f % 150, passo = Math.min(2, Math.floor(lf / 50)), pf = lf % 50;
  const t = interpolate(f, [140, 165], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) }); // computador -> celular
  const lap = { w: V ? 900 : 1040, h: V ? 580 : 650 }, ph = { w: V ? 560 : 330, h: V ? 1100 : 640 };
  const w = lap.w + (ph.w - lap.w) * t, h = lap.h + (ph.h - lap.h) * t, rad = 22 + 40 * t, bezel = 18 + 8 * t;
  const clickAt = passo === 0 ? 36 : passo === 1 ? 30 : -1;
  const cur = { x: w * (passo === 0 ? 0.2 : 0.3) + (pf < clickAt ? (1 - pf / Math.max(1, clickAt)) * 120 : 0), y: h * (fase ? 0.55 : 0.62) };
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: V ? 36 : 26, paddingBottom: V ? 200 : 120 }}>
      <div style={{ fontFamily: TIT, fontWeight: 800, fontSize: V ? 60 : 54, color: "#fff", textAlign: "center", opacity: fadeIn(f, 0) }}>{fase ? "No celular, a mesma facilidade" : "Do plano ao resultado em minutos"}</div>
      <div style={{ position: "relative" }}>
        <div style={{ width: w, height: h, borderRadius: rad, background: "#0F0F1A", padding: bezel, boxShadow: "0 40px 120px rgba(0,0,0,.5)" }}>
          <div style={{ width: "100%", height: "100%", borderRadius: rad - 10, overflow: "hidden", position: "relative" }}>
            <div style={{ opacity: f > 140 && f < 165 ? Math.abs(t - 0.5) * 2 : 1, width: "100%", height: "100%" }}><TelaApp passo={passo} lf={pf} mobile={fase === 1} /></div>
            {pf < 46 && f % 150 > 4 && !(f > 135 && f < 170) && <Cursor x={cur.x} y={cur.y} click={clickAt > 0 && pf >= clickAt && pf < clickAt + 6} />}
          </div>
        </div>
        {fase === 0 && t < 0.3 && <div style={{ width: w * 1.12, height: 26, marginLeft: -w * 0.06, background: "#2C2C40", borderRadius: "0 0 30px 30px", opacity: 1 - t * 3 }} />}
      </div>
      <div style={{ display: "flex", gap: 16 }}>{["Criar plano", "Lançar teste", "Ver resultados"].map((s2, k) => <Chip key={s2} cor={k === passo ? C.laranja : "rgba(255,255,255,.14)"} style={{ fontSize: V ? 26 : 24 }}>{k + 1}. {s2}</Chip>)}</div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ cena 6: depoimentos (45-55 s) */
const DEPO = [
  { q: "O AulaViva Studio mudou a forma como organizo minhas aulas.", n: "Prof.ª Ana", c: "Professora do 5º ano", cor: C.laranja },
  { q: "A segurança dos dados dos nossos alunos nunca foi tão confiável.", n: "Diretora Carla", c: "Escola Municipal", cor: C.azul }
];
const Avatar: React.FC<{ cor: string; i: number }> = ({ cor, i }) => (
  <svg width="220" height="220" viewBox="0 0 220 220"><circle cx="110" cy="110" r="110" fill={cor} /><circle cx="110" cy="92" r="42" fill="#F2C9A5" />
    <path d={i ? "M58 86c0-40 104-40 104 0v-8c0-36-104-36-104 0z" : "M60 100c-6-60 106-62 100 0 6-34-10-58-50-58S54 66 60 100z"} fill={i ? "#3B2A20" : "#5A3825"} />
    <path d="M40 200c10-44 130-44 140 0" fill="#fff" opacity=".9" /><circle cx="95" cy="92" r="5" fill="#333" /><circle cx="125" cy="92" r="5" fill="#333" /><path d="M96 110c8 8 20 8 28 0" stroke="#333" strokeWidth="4" fill="none" strokeLinecap="round" /></svg>
);
const CenaDepoimentos: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const { V } = useLayout();
  const i = f < 150 ? 0 : 1, lf = f % 150, d = DEPO[i];
  const chars = Math.floor(interpolate(lf, [14, 80], [0, d.q.length], clamp));
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: V ? "0 70px" : "0 200px" }}>
      <Card style={{ display: "flex", flexDirection: V ? "column" : "row", alignItems: "center", gap: 50, padding: 60, maxWidth: 1500, opacity: Math.min(fadeIn(lf, 0, 10), fadeOut(lf, 150, 10)), transform: `translateX(${(i ? -1 : 1) * slide(lf, 0, 100, 16)}px)`, textAlign: V ? "center" : "left" }}>
        <div style={{ transform: `scale(${pop(lf, fps, 4)})`, flexShrink: 0 }}><Avatar cor={d.cor} i={i} /></div>
        <div>
          <div style={{ fontFamily: TIT, fontWeight: 800, fontSize: 120, lineHeight: 0.6, color: d.cor }}>“</div>
          <div style={{ fontFamily: CORPO, fontWeight: 600, fontSize: V ? 52 : 50, color: "#fff", lineHeight: 1.3, minHeight: V ? 270 : 200 }}>{d.q.slice(0, chars)}<span style={{ opacity: lf % 16 < 8 && chars < d.q.length ? 1 : 0 }}>|</span></div>
          <div style={{ marginTop: 24, opacity: fadeIn(lf, 70) }}><span style={{ fontFamily: TIT, fontWeight: 700, fontSize: 34, color: d.cor }}>{d.n}</span><span style={{ fontFamily: CORPO, fontSize: 30, color: "rgba(255,255,255,.75)" }}> · {d.c}</span></div>
          <div style={{ marginTop: 14, fontFamily: CORPO, fontSize: 20, color: "rgba(255,255,255,.5)", opacity: fadeIn(lf, 70) }}>Depoimento ilustrativo</div>
        </div>
      </Card>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ cena 7: chamada para ação (55-60 s) */
const CenaCTA: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const { V } = useLayout(); const b = useBeat(f);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: V ? "column" : "row", gap: V ? 60 : 120, padding: V ? "0 70px" : "0 160px" }}>
      <div style={{ maxWidth: 900, textAlign: V ? "center" : "left" }}>
        <div style={{ fontFamily: TIT, fontWeight: 800, fontSize: V ? 92 : 88, color: "#fff", lineHeight: 1.05, opacity: fadeIn(f, 0), transform: `translateX(${slide(f, 0)}px)` }}>Comece agora</div>
        <div style={{ marginTop: 24, display: "inline-block", background: C.laranja, color: "#fff", fontFamily: TIT, fontWeight: 800, fontSize: V ? 54 : 50, padding: "18px 36px", borderRadius: 24, transform: `scale(${pop(f, fps, 10) * (1 + b * 0.04)})`, boxShadow: `0 0 ${40 + b * 40}px rgba(255,111,0,.6)` }}>Teste grátis por 30 dias</div>
        <div style={{ marginTop: 30, fontFamily: CORPO, fontSize: V ? 40 : 38, color: "rgba(255,255,255,.9)", opacity: fadeIn(f, 24) }}>aulavivastudio.vercel.app</div>
        <div style={{ marginTop: 12, fontFamily: CORPO, fontSize: V ? 32 : 30, color: "rgba(255,255,255,.7)", opacity: fadeIn(f, 32) }}>Escaneie o QR Code ou clique no link.</div>
      </div>
      <div style={{ position: "relative", transform: `scale(${pop(f, fps, 16) * (1 + b * 0.05)})` }}>
        <div style={{ position: "absolute", inset: -30 - b * 30, borderRadius: 60, border: `6px solid ${C.laranja}`, opacity: 0.25 + b * 0.5 }} />
        <div style={{ background: "#fff", borderRadius: 40, padding: 30, boxShadow: `0 0 ${60 + b * 60}px rgba(61,139,255,.6)` }}>
          <Img src={staticFile("qr.svg")} style={{ width: V ? 560 : 480, height: V ? 560 : 480, display: "block" }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ cena 8: encerramento (60-65 s) */
const CenaFim: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const { V } = useLayout();
  const flare = interpolate(f, [100, 135, 150], [0, 1, 0], clamp), out = interpolate(f, [125, 150], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center", padding: 80 }}>
      <Particulas n={70} intens={0.8 * out} />
      <div style={{ opacity: out, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ transform: `scale(${pop(f, fps, 0)})` }}><LogoIcon size={V ? 300 : 240} glow={40} /></div>
        <div style={{ marginTop: 40, opacity: fadeIn(f, 10) }}><Wordmark size={V ? 110 : 120} /></div>
        <div style={{ marginTop: 30, fontFamily: CORPO, fontWeight: 600, fontSize: V ? 48 : 46, color: "rgba(255,255,255,.9)", opacity: fadeIn(f, 24), transform: `translateY(${slide(f, 24, 30)}px)` }}>Educação que transforma, <span style={{ color: C.laranja }}>com segurança.</span></div>
      </div>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 45%, rgba(255,255,255,${flare}) 0%, rgba(61,139,255,${flare * 0.5}) 25%, transparent 60%)` }} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ montagem */
const CENAS: { de: number; ate: number; C: React.FC }[] = [
  { de: 0, ate: 5, C: CenaLogo }, { de: 5, ate: 10, C: CenaDesafios }, { de: 10, ate: 15, C: CenaSolucao }, { de: 15, ate: 35, C: CenaRecursos },
  { de: 35, ate: 45, C: CenaTour }, { de: 45, ate: 55, C: CenaDepoimentos }, { de: 55, ate: 60, C: CenaCTA }, { de: 60, ate: 65, C: CenaFim }
];
/* efeitos sonoros: whoosh nas transições, clique nas interações, rise & shine nos últimos 5 s */
const WHOOSH = [5, 10, 15, 35, 40, 45, 50, 55].map((t) => t * FPS - 6).concat(Array.from({ length: 6 }, (_, k) => Math.round(15 * FPS + (k + 1) * POR) - 4));
const CLICKS = [35 * FPS + 36, 35 * FPS + 80, 40 * FPS + 36, 40 * FPS + 80, 15 * FPS + 3 * POR + 30];

export const Lancamento: React.FC<P> = ({ vertical }) => {
  const f = useCurrentFrame();
  const W = vertical ? 1080 : 1920, H = vertical ? 1920 : 1080;
  const claro = f >= 15 * FPS + 3 * POR + 30 && f < 15 * FPS + 4 * POR ? 0 : 0; // fundo segue escuro; a troca de tema aparece no cartão
  return (
    <AbsoluteFill style={{ background: C.escuro }}>
      <Ctx.Provider value={{ V: vertical, W, H }}>
        <div style={{ width: W, height: H, transform: "scale(2)", transformOrigin: "top left", position: "relative", overflow: "hidden" }}>
          <Fundo claro={claro} />
          {CENAS.map(({ de, ate, C: Cena }, i) => (
            <Sequence key={i} from={de * FPS} durationInFrames={(ate - de) * FPS} layout="none">
              <AbsoluteFill style={{ opacity: i ? interpolate(f - de * FPS, [0, 8], [0, 1], clamp) : 1 }}><Cena /></AbsoluteFill>
            </Sequence>
          ))}
          <MFA de={7.6 * FPS} ate={9.9 * FPS} />
          <MFA de={15 * FPS + 4 * POR + 6} ate={15 * FPS + 5 * POR - 4} />
          <MFA de={50 * FPS + 10} ate={54.6 * FPS} />
          <Legendas />
        </div>
      </Ctx.Provider>
      <Audio src={staticFile("audio/trilha.wav")} volume={0.85} />
      {WHOOSH.map((at, i) => <Sequence key={"w" + i} from={Math.max(0, at)} durationInFrames={24} layout="none"><Audio src={staticFile("audio/whoosh.wav")} volume={0.45} /></Sequence>)}
      {CLICKS.map((at, i) => <Sequence key={"c" + i} from={at} durationInFrames={6} layout="none"><Audio src={staticFile("audio/click.wav")} volume={0.6} /></Sequence>)}
      <Sequence from={60 * FPS} durationInFrames={5 * FPS} layout="none"><Audio src={staticFile("audio/rise-shine.wav")} volume={0.7} /></Sequence>
      {/* narração gravada (opcional): coloque public/audio/narracao.wav e ela entra automaticamente */}
      {NARRACAO_ARQUIVO ? <Audio src={staticFile(NARRACAO_ARQUIVO)} volume={1} /> : null}
    </AbsoluteFill>
  );
};
export const NARRACAO_ARQUIVO: string | null = null;
