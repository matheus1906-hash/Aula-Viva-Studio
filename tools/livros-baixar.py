"""Baixa do Internet Archive o texto integral (domínio público, Project Gutenberg) dos livros que ainda não têm
texto hospedado no site, grava em data/textos/<id>.txt.gz e registra a edição em data/edicoes.json.
Uso: python3 tools/livros-baixar.py .   (roda no GitHub Actions: .github/workflows/livros.yml)"""
import json, sys, gzip, re, ssl, urllib.request, concurrent.futures as cf, os, time
repo = sys.argv[1]; out_log = sys.argv[2] if len(sys.argv) > 2 else "/tmp/livros-res.json"
L = json.load(open(repo + "/data/livros.json")); E = json.load(open(repo + "/data/edicoes.json"))
ed = E["edicoes"]; books = [b for b in L + E["extras"] if b["id"] not in ed and b.get("gutenberg")]
ca = "/root/.ccr/ca-bundle.crt"
ctx = ssl.create_default_context(cafile=ca) if os.path.exists(ca) else ssl.create_default_context()
def get(url, tries=3):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "AulaVivaStudio/5 (educational; public-domain books)"})
            with urllib.request.urlopen(req, timeout=60, context=ctx) as r: return r.read()
        except Exception as e:
            if k == tries - 1: raise
            time.sleep(2 + 3 * k)
def pick(files, n):
    names = [f["name"] for f in files if f["name"].endswith(".txt") and "_meta" not in f["name"] and "_djvu" not in f["name"]]
    for pref in (f"{n}-0.txt", f"pg{n}.txt", f"{n}.txt", f"{n}-8.txt"):
        if pref in names: return pref
    return sorted(names, key=lambda x: (not x.endswith("-0.txt"), x))[0] if names else None
START = re.compile(r"^\*{3}\s*START OF (?:THE|THIS) PROJECT GUTENBERG.*$", re.I | re.M)
END = re.compile(r"^\*{3}\s*END OF (?:THE|THIS) PROJECT GUTENBERG.*$|^End of (?:the )?Project Gutenberg.*$", re.I | re.M)
def clean(t):
    t = t.replace("\r\n", "\n").replace("\r", "\n")
    m = START.search(t)
    if m: t = t[m.end():]
    m = END.search(t)
    if m: t = t[:m.start()]
    t = re.sub(r"^\s*(?:Produced by|This e-?book was produced by|E-?text prepared by)[^\n]*(?:\n[^\n]+)*\n", "", t.lstrip("\n"), count=1, flags=re.I)
    return t.strip() + "\n"
def one(b):
    ia = b["read"].rstrip("/").split("/")[-1]
    try:
        meta = json.loads(get("https://archive.org/metadata/" + ia))
        f = pick(meta.get("files", []), b["gutenberg"])
        if not f: return (b["id"], "sem txt", 0)
        raw = get(f"https://archive.org/download/{ia}/{urllib.parse.quote(f)}")
        if f.endswith("-8.txt"): txt = raw.decode("latin-1")
        else:
            try: txt = raw.decode("utf-8")
            except UnicodeDecodeError: txt = raw.decode("cp1252", errors="replace")
        txt = clean(txt)
        if len(txt) < 4000: return (b["id"], "curto", len(txt))
        if len(txt) > 3_500_000: return (b["id"], "grande demais", len(txt))
        with open(repo + "/data/textos/" + b["id"] + ".txt.gz", "wb") as fh: fh.write(gzip.compress(txt.encode("utf-8"), 9))
        return (b["id"], "ok", len(txt.encode("utf-8")))  # o build confere o tamanho em bytes
    except Exception as e:
        return (b["id"], "erro " + str(e)[:80], 0)
import urllib.parse
res = []
with cf.ThreadPoolExecutor(6) as ex:
    for i, r in enumerate(ex.map(one, books)):
        res.append(r)
        if i % 25 == 0: print(i, r, flush=True)
json.dump(res, open(out_log, "w"))
# registra as edições baixadas (o build confere o tamanho de cada texto)
byid = {b["id"]: b for b in books}
for bid, status, n in res:
    if status == "ok":
        ed[bid] = {"bytes": n, "read": "https://www.gutenberg.org/ebooks/" + str(byid[bid]["gutenberg"]), "inline": False}
json.dump(E, open(repo + "/data/edicoes.json", "w"), ensure_ascii=False, separators=(",", ":"))
from collections import Counter
print(Counter(r[1].split(" ")[0] for r in res))
