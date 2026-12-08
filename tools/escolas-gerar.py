"""Gera data/escolas/<UF>.json com todas as instituições de ensino do Brasil, por estado e cidade.

Fontes oficiais (dados abertos do INEP):
  * Censo Escolar (microdados_ed_basica_<ano>.csv): escolas de educação básica em atividade e paralisadas;
  * Censo da Educação Superior (microdados_censo_da_educacao_superior_<ano>.zip): universidades, centros
    universitários, faculdades, institutos federais e CEFETs, em cada cidade onde têm sede ou curso presencial.

Uso: python3 -I tools/escolas-gerar.py <microdados_ed_basica.csv> <censo_superior.zip> <pasta_saida>
Formato de cada escola: [codigo, nome, municipio_ibge, rede, complemento, paralisada?]
  rede 1-4 = federal, estadual, municipal, privada (educação básica)
  rede 5-9 = superior pública federal, estadual, municipal, privada, especial (código = 90000000 + código e-MEC)
"""
import csv, io, json, os, sys, zipfile, collections

basica, superior, out = sys.argv[1], sys.argv[2], sys.argv[3]
csv.field_size_limit(10**9)
municipios = collections.defaultdict(dict)
escolas = collections.defaultdict(list)

with open(basica, encoding="latin-1", newline="") as f:
    for r in csv.DictReader(f, delimiter=";"):
        sit = r["TP_SITUACAO_FUNCIONAMENTO"]
        if sit not in ("1", "2"):
            continue  # 3 = extinta
        uf, mun = r["SG_UF"], int(r["CO_MUNICIPIO"])
        municipios[uf][str(mun)] = r["NO_MUNICIPIO"]
        comp = (r.get("NO_BAIRRO") or "").strip().title()
        if r["TP_LOCALIZACAO"] == "2" and not comp:
            comp = "Zona Rural"
        item = [int(r["CO_ENTIDADE"]), r["NO_ENTIDADE"].strip(), mun, int(r["TP_DEPENDENCIA"]), comp]
        if sit == "2":
            item.append(1)
        escolas[uf].append(item)

z = zipfile.ZipFile(superior)
def membro(parte):
    nomes = [n for n in z.namelist() if parte in n.upper() and n.upper().endswith(".CSV")]
    if not nomes:
        raise SystemExit("arquivo não encontrado no zip: " + parte)
    return io.TextIOWrapper(z.open(nomes[0]), encoding="latin-1", newline="")

CAT = {"1": 5, "2": 6, "3": 7, "7": 9}  # demais categorias = privadas (8)
ORG = {"1": "Universidade", "2": "Centro Universitário", "3": "Faculdade", "4": "Instituto Federal", "5": "CEFET"}
ies, ufmun = {}, {}
for r in csv.DictReader(membro("_IES_"), delimiter=";"):
    cod = int(r["CO_IES"])
    nome = r["NO_IES"].strip()
    sigla = (r.get("SG_IES") or "").strip()
    if sigla and sigla.upper() not in nome.upper():
        nome += " (" + sigla + ")"
    ies[cod] = [90000000 + cod, nome, None, CAT.get(r["TP_CATEGORIA_ADMINISTRATIVA"], 8), ORG.get(r["TP_ORGANIZACAO_ACADEMICA"], "")]
    if r.get("CO_MUNICIPIO_IES"):
        mun = int(float(r["CO_MUNICIPIO_IES"]))
        ufmun[cod] = {(r["SG_UF_IES"], mun, r.get("NO_MUNICIPIO_IES", ""))}
for r in csv.DictReader(membro("CADASTRO_CURSOS"), delimiter=";"):
    if not r.get("CO_MUNICIPIO") or r.get("TP_MODALIDADE_ENSINO") != "1":
        continue
    cod = int(r["CO_IES"])
    if cod in ies:
        ufmun.setdefault(cod, set()).add((r["SG_UF"], int(float(r["CO_MUNICIPIO"])), r.get("NO_MUNICIPIO", "")))
n_sup = 0
for cod, locais in ufmun.items():
    for uf, mun, nome_mun in locais:
        if not uf:
            continue
        municipios[uf].setdefault(str(mun), nome_mun)
        item = list(ies[cod]); item[2] = mun
        escolas[uf].append(item); n_sup += 1

os.makedirs(out, exist_ok=True)
total = 0
for uf in sorted(escolas):
    lista = sorted(escolas[uf], key=lambda e: (e[2], e[1]))
    total += len(lista)
    with open(os.path.join(out, uf + ".json"), "w", encoding="utf-8") as f:
        json.dump({"municipios": dict(sorted(municipios[uf].items())), "escolas": lista}, f, ensure_ascii=False, separators=(",", ":"))
print("estados", len(escolas), "municipios", sum(len(m) for m in municipios.values()), "instituicoes", total, "superior (por cidade)", n_sup)
