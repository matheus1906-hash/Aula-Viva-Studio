"""Baixa o texto integral dos documentos oficiais (leis, BNCC, diretrizes do MEC) e de clássicos em domínio público
listados em data/documentos.json, grava em data/textos/<id>.txt.gz e registra em data/edicoes.json (extras + edições),
para serem lidos no leitor da plataforma. Itens que falharem ficam de fora (o acervo mostra a ficha de estudo).
Uso: python3 tools/docs-baixar.py .   (roda também no GitHub Actions: .github/workflows/livros.yml)"""
import json, sys, gzip, re, ssl, os, time, html, subprocess, tempfile, urllib.request
repo = sys.argv[1]
D = json.load(open(repo + "/data/documentos.json")); E = json.load(open(repo + "/data/edicoes.json"))
ca = "/root/.ccr/ca-bundle.crt"
ctx = ssl.create_default_context(cafile=ca) if os.path.exists(ca) else ssl.create_default_context()
def get(url, tries=3):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (AulaVivaStudio; educational)"})
            with urllib.request.urlopen(req, timeout=120, context=ctx) as r: return r.read()
        except Exception:
            if k == tries - 1: raise
            time.sleep(3 + 4 * k)
def from_html(raw):
    m = re.search(rb'charset=["\']?([\w-]+)', raw[:3000], re.I)
    enc = (m.group(1).decode() if m else "windows-1252").lower()
    try: t = raw.decode("windows-1252" if enc in ("iso-8859-1", "latin1") else enc)
    except Exception: t = raw.decode("windows-1252", errors="replace")
    t = re.sub(r"(?is)<(script|style|head)[^>]*>.*?</\1>", "", t)
    t = re.sub(r"\s*\n\s*", " ", t)                          # quebras do código-fonte não são parágrafos
    t = re.sub(r"(?is)<strike>.*?</strike>", "", t)          # dispositivos revogados (riscados) ficam de fora
    t = re.sub(r"(?i)<br\s*/?>|</p>|</div>|</h\d>|</tr>|</li>", "\n", t)
    t = html.unescape(re.sub(r"<[^>]+>", "", t)).replace("\xa0", " ")
    t = "\n".join(re.sub(r"[ \t]+", " ", l).strip() for l in t.split("\n"))
    t = re.sub(r"\n{3,}", "\n\n", t)
    t = re.sub(r"(?m)^\s*(Este texto não substitui o publicado.*|Presidência da República|Casa Civil|Subchefia para Assuntos Jurídicos|Secretaria-Geral)\s*$", "", t)
    return t.strip()
def from_pdf(raw):
    with tempfile.TemporaryDirectory() as d:
        p = d + "/a.pdf"; open(p, "wb").write(raw)
        subprocess.run(["pdftotext", "-layout", "-enc", "UTF-8", p, d + "/a.txt"], check=True)
        t = open(d + "/a.txt", encoding="utf-8", errors="replace").read()
    t = t.replace("\f", "\n\n")
    lines = [re.sub(r"\s{2,}", " ", l).strip() for l in t.split("\n")]
    lines = [l for l in lines if not re.fullmatch(r"\d{1,4}", l)]      # números de página soltos
    out, buf = [], ""
    for l in lines:                                                   # junta as linhas quebradas do PDF em parágrafos
        if not l: 
            if buf: out.append(buf); buf = ""
            continue
        buf = (buf[:-1] + l if buf.endswith("-") else (buf + " " + l if buf else l))
        if re.search(r"[.:;!?]$", l) and len(l) < 60: out.append(buf); buf = ""
    if buf: out.append(buf)
    return "\n\n".join(out)
START = re.compile(r"^\*{3}\s*START OF (?:THE|THIS) PROJECT GUTENBERG.*$", re.I | re.M)
END = re.compile(r"^\*{3}\s*END OF (?:THE|THIS) PROJECT GUTENBERG.*$", re.I | re.M)
def from_gut(raw):
    t = raw.decode("utf-8", errors="replace").replace("\r\n", "\n")
    m = START.search(t); t = t[m.end():] if m else t
    m = END.search(t); t = t[:m.start()] if m else t
    return t.strip()
extras = {b["id"]: b for b in E["extras"]}
res = {}
ONLY = os.environ.get("ONLY")
for x in D:
    if ONLY and x["kind"] != ONLY: continue
    if E["edicoes"].get(x["id"], {}).get("v") == 2 and os.path.exists(repo + "/data/textos/" + x["id"] + ".txt.gz"): res[x["id"]] = "já tinha"; continue
    try:
        raw = get(x["src"])
        txt = {"htm": from_html, "pdf": from_pdf, "gutenberg": from_gut}[x["kind"]](raw)
        if len(txt) < 1500: res[x["id"]] = "curto %d" % len(txt); continue
        txt = txt.strip() + "\n"
        open(repo + "/data/textos/" + x["id"] + ".txt.gz", "wb").write(gzip.compress(txt.encode("utf-8"), 9))
        item = {k: v for k, v in x.items() if k not in ("src", "kind", "obra") and v is not None}
        item["read"] = x["src"]; item["doc"] = x["kind"] != "gutenberg"
        if x.get("obra"): item["obra"] = x["obra"]
        extras[x["id"]] = item
        E["edicoes"][x["id"]] = {"bytes": len(txt.encode("utf-8")), "inline": False, "v": 2}
        res[x["id"]] = "ok %d" % len(txt)
    except Exception as e:
        res[x["id"]] = "erro " + str(e)[:90]
    print(x["id"], res[x["id"]], flush=True)
E["extras"] = list(extras.values())
json.dump(E, open(repo + "/data/edicoes.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(json.dumps(res, ensure_ascii=False, indent=1))
