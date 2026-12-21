#!/usr/bin/env python3
"""Gera a migração SQL com os municípios e as escolas do Censo Escolar (INEP).

Uso (rode com `python3 -I`, porque o arquivo baixado é dado não confiável):

    python3 -I scripts/escolas/gerar_sql.py \
        --entrada /caminho/microdados_censo_escolar_2025.zip \
        --ano 2025 \
        --saida drizzle/migrations/0005_escolas_inep_dados.sql \
        --estatisticas /tmp/estatisticas.json

--entrada aceita o .zip oficial (lido direto, sem extrair: economiza disco) ou o CSV
de escolas já extraído (microdados_ed_basica_<ano>.csv, separador ';', latin-1).

O SQL gerado depende da 0003 (colunas dependency, neighborhood, active, source,
inep_year e o índice único de cities.ibge_code). Ele:
  1. preenche o ibge_code das cidades que já existiam (capitais da 0000), casando
     nome + UF sem acento, e insere os demais municípios (sem duplicar);
  2. insere/atualiza as escolas (on conflict (inep_code) do update), em lotes;
  3. marca como inativas as escolas do INEP que não aparecem mais no Censo;
  4. apaga as escolas falsas "Escola Estadual Exemplo ..." que não têm ninguém
     ligado a elas e esconde (inativa) as que têm.
Se o arquivo passar de --max-mb, ele é dividido em partes (_parte1, _parte2...).
"""
from __future__ import annotations

import argparse
import csv
import io
import json
import re
import sys
import unicodedata
import zipfile
from collections import Counter
from pathlib import Path

UFS = (
    "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split()
)

# Etapas que atendem o público do ClassWars (13 anos ou mais). Colunas ausentes no
# ano lido são ignoradas; pelo menos uma precisa existir.
COLUNAS_ETAPAS = (
    "IN_FUND_AF",  # anos finais do fundamental (6º ao 9º ano)
    "IN_MED",  # ensino médio
    "IN_PROF",  # educação profissional
    "IN_PROF_TEC",  # técnico de nível médio
    "IN_EJA_FUND",  # EJA (15 anos ou mais) no fundamental
    "IN_EJA_MED",  # EJA no médio
)
COLUNAS_OBRIGATORIAS = (
    "CO_ENTIDADE",
    "NO_ENTIDADE",
    "CO_MUNICIPIO",
    "NO_MUNICIPIO",
    "SG_UF",
    "TP_DEPENDENCIA",
    "TP_SITUACAO_FUNCIONAMENTO",
)
DEPENDENCIA = {"1": "federal", "2": "estadual", "3": "municipal", "4": "privada"}

PARTICULAS = {
    "a", "à", "ao", "aos", "as", "às", "com", "da", "das", "de", "do", "dos", "e",
    "em", "na", "nas", "no", "nos", "o", "os", "para", "pela", "pelo", "por", "sob",
}
# Siglas que ficam em maiúsculas. Siglas sem vogal (CMPM, CNEC...) também ficam.
SIGLAS = {
    "EE", "EEF", "EEEF", "EEEFM", "EEEM", "EEFM", "EEM", "EEB", "EEEB", "EEIEF",
    "EM", "EMEF", "EMEI", "EMEIF", "EMEIEF", "EMEB", "EMEFM", "EMEM", "EMTI", "EEMTI",
    "CE", "CEU", "CEI", "CEJA", "CEEJA", "CEFET", "CEM", "CEF", "CED", "CEEP", "CEPI",
    "CIEP", "CMEI", "CMEF", "CETI", "CEPMG", "CMDP", "CAIC", "CIAC", "CAP", "CPM",
    "ETEC", "ETE", "EREM", "ECI", "ECIT", "ECIM", "ETI", "EBM", "EJA", "APAE",
    "UE", "UEB", "UI", "SESI", "SENAI", "SESC", "SENAC", "SEBRAE", "CNEC", "IF",
    "IFB", "IFG", "IFF", "IFC", "IFSUL", "IFNMG", "IFTM", "IFSULDEMINAS", "IFAM",
    "UFRJ", "UFMG", "UFPE", "UFBA", "UFC", "UFPR", "UFSC", "UFRGS", "USP", "UNESP",
    "UNICAMP", "UFU", "UFV", "UFJF", "UFSM", "UFPEL", "UNB", "UTFPR", "COLTEC",
    "CEDUP", "CTI", "CTU", "EAJ", "ESA", "PM", "PMMG", "PMDF", "CBM", "EMESP",
} | {"IF" + uf for uf in UFS}
ROMANOS = re.compile(r"^(X{0,3})(IX|IV|V?I{0,3})$")
# Abreviações de títulos que ganham ponto: PROF -> Prof.
TITULOS = {
    "PROF": "Prof.", "PROFA": "Profa.", "PROFª": "Profª", "DR": "Dr.", "DRA": "Dra.",
    "STA": "Sta.", "STO": "Sto.", "SR": "Sr.", "SRA": "Sra.", "GOV": "Gov.",
    "DEP": "Dep.", "CEL": "Cel.", "ENG": "Eng.", "DES": "Des.", "MONS": "Mons.",
    "PRES": "Pres.", "SEN": "Sen.", "TEN": "Ten.", "SGT": "Sgt.", "MAL": "Mal.",
    "VISC": "Visc.", "CONS": "Cons.",
}
VOGAIS = set("AEIOUÁÉÍÓÚÂÊÔÃÕÀÜaeiouáéíóúâêôãõàü")

# Abreviações do nome curto (aplicadas no começo do nome já normalizado).
PREFIXOS_CURTOS = (
    ("Escola Estadual de Ensino Fundamental e Médio ", "EEEFM "),
    ("Escola Estadual de Ensino Fundamental ", "EEEF "),
    ("Escola Estadual de Ensino Médio ", "EEEM "),
    ("Escola Estadual de Educação Básica ", "EEEB "),
    ("Escola Municipal de Educação Infantil e Ensino Fundamental ", "EMEIEF "),
    ("Escola Municipal de Ensino Fundamental ", "EMEF "),
    ("Escola Municipal de Educação Básica ", "EMEB "),
    ("Escola de Educação Básica ", "EEB "),
    ("Escola Técnica Estadual ", "ETE "),
    ("Escola Estadual ", "E.E. "),
    ("Escola Municipal ", "E.M. "),
    ("Colégio Estadual ", "C.E. "),
    ("Colégio Municipal ", "C.M. "),
    ("Centro Estadual de Educação de Jovens e Adultos ", "CEEJA "),
    ("Centro de Educação de Jovens e Adultos ", "CEJA "),
    ("Centro de Ensino Médio ", "CEM "),
    ("Centro de Ensino Fundamental ", "CEF "),
    ("Centro Educacional ", "C.Ed. "),
    ("Instituto Federal de Educação, Ciência e Tecnologia ", "IF "),
    ("Instituto Federal de Educação Ciência e Tecnologia ", "IF "),
    ("Instituto Federal ", "IF "),
)
TITULOS_CURTOS = (
    ("Professora ", "Profa. "), ("Professor ", "Prof. "), ("Doutora ", "Dra. "),
    ("Doutor ", "Dr. "), ("Governador ", "Gov. "), ("Deputado ", "Dep. "),
    ("Deputada ", "Dep. "), ("Senador ", "Sen. "), ("Presidente ", "Pres. "),
    ("Monsenhor ", "Mons. "), ("Padre ", "Pe. "), ("Coronel ", "Cel. "),
    ("Marechal ", "Mal. "), ("Engenheiro ", "Eng. "), ("Nossa Senhora ", "N. Sra. "),
)


def limpar(texto: str | None) -> str:
    """Remove caracteres de controle e espaços repetidos."""
    if not texto:
        return ""
    texto = "".join(ch for ch in texto if unicodedata.category(ch)[0] != "C" or ch == " ")
    return re.sub(r"\s+", " ", texto).strip()


def _capitalizar(parte: str) -> str:
    return parte[:1].upper() + parte[1:].lower() if parte else parte


def _palavra(token: str, primeira: bool) -> str:
    nucleo = token.strip("()[]\"'“”,;:")
    if not nucleo:
        return token
    sem_ponto = nucleo.rstrip(".")
    maiusc = sem_ponto.upper()
    if any(ch.isdigit() for ch in nucleo):
        novo = nucleo.upper()
    elif "." in nucleo.strip(".") or (nucleo.endswith(".") and len(sem_ponto) == 1):
        novo = nucleo.upper()  # E.E., C.E., S.
    elif maiusc in TITULOS and not nucleo.endswith("."):
        novo = TITULOS[maiusc]
    elif not primeira and nucleo.lower() in PARTICULAS:
        novo = nucleo.lower()  # "EM" no meio do nome é a preposição, não a sigla
    elif maiusc in SIGLAS:
        novo = maiusc + nucleo[len(sem_ponto):]
    elif ROMANOS.match(maiusc) and maiusc:
        novo = maiusc + nucleo[len(sem_ponto):]
    elif len(sem_ponto) >= 2 and not (set(sem_ponto) & VOGAIS) and sem_ponto.isalpha():
        novo = nucleo.upper()  # sigla sem vogal
    else:
        # D'ÁVILA -> D'Ávila, SANTA-RITA -> Santa-Rita
        partes = re.split(r"([\-'’])", nucleo)
        novo = "".join(p if p in "-'’" else _capitalizar(p) for p in partes)
        if re.match(r"^[Dd]['’]", nucleo):
            novo = "D" + novo[1:]
    return token.replace(nucleo, novo, 1)


def normalizar_nome(nome: str) -> str:
    """'ESCOLA ESTADUAL JOÃO DA SILVA' -> 'Escola Estadual João da Silva'."""
    nome = limpar(nome)
    if not nome:
        return nome
    tokens = nome.split(" ")
    return " ".join(_palavra(t, i == 0) for i, t in enumerate(tokens))


def nome_curto(nome: str) -> str:
    curto = nome
    for longo, abrev in PREFIXOS_CURTOS:
        if curto.lower().startswith(longo.lower()):
            curto = abrev + curto[len(longo):]
            break
    for longo, abrev in TITULOS_CURTOS:
        curto = curto.replace(longo, abrev)
    return curto


def sql_texto(valor: str | None) -> str:
    if valor is None or valor == "":
        return "null"
    return "'" + valor.replace("'", "''") + "'"


def abrir_csv(entrada: Path):
    """Devolve (arquivo de texto, nome) do CSV de escolas, lendo do zip se preciso."""
    if zipfile.is_zipfile(entrada):
        zf = zipfile.ZipFile(entrada)
        candidatos = [
            n for n in zf.namelist()
            if n.lower().endswith(".csv")
            and re.search(r"(microdados_ed_basica_\d{4}|escolas?)\.csv$", n.lower())
        ]
        if not candidatos:
            raise SystemExit("CSV de escolas não encontrado no zip: " + ", ".join(zf.namelist()[:20]))
        candidatos.sort(key=lambda n: ("ed_basica" not in n.lower(), len(n)))
        nome = candidatos[0]
        return io.TextIOWrapper(zf.open(nome), encoding="latin-1", newline=""), nome
    return open(entrada, encoding="latin-1", newline=""), entrada.name


def ler(entrada: Path):
    arquivo, nome = abrir_csv(entrada)
    with arquivo:
        leitor = csv.DictReader(arquivo, delimiter=";")
        campos = set(leitor.fieldnames or [])
        faltando = [c for c in COLUNAS_OBRIGATORIAS if c not in campos]
        if faltando:
            raise SystemExit(f"Colunas ausentes em {nome}: {faltando}")
        etapas = [c for c in COLUNAS_ETAPAS if c in campos]
        if not etapas:
            raise SystemExit(f"Nenhuma coluna de etapa encontrada em {nome}")
        tem_bairro = "NO_BAIRRO" in campos
        municipios: dict[str, tuple[str, str]] = {}
        escolas: dict[str, dict[str, str | None]] = {}
        total = 0
        for linha in leitor:
            total += 1
            uf = (linha["SG_UF"] or "").strip().upper()
            ibge = (linha["CO_MUNICIPIO"] or "").strip()
            if uf not in UFS or not re.fullmatch(r"\d{7}", ibge):
                continue
            municipios.setdefault(ibge, (limpar(linha["NO_MUNICIPIO"]), uf))
            if (linha["TP_SITUACAO_FUNCIONAMENTO"] or "").strip() != "1":
                continue
            if not any((linha.get(c) or "").strip() == "1" for c in etapas):
                continue
            codigo = (linha["CO_ENTIDADE"] or "").strip()
            dependencia = DEPENDENCIA.get((linha["TP_DEPENDENCIA"] or "").strip())
            nome_escola = normalizar_nome(linha["NO_ENTIDADE"])
            if not re.fullmatch(r"\d{8}", codigo) or not dependencia or len(nome_escola) < 3:
                continue
            bairro = normalizar_nome(linha["NO_BAIRRO"]) if tem_bairro else ""
            escolas[codigo] = {
                "inep_code": codigo,
                "name": nome_escola[:160],
                "short_name": nome_curto(nome_escola)[:160],
                "ibge_code": ibge,
                "state_code": uf,
                "network": "particular" if dependencia == "privada" else "publica",
                "dependency": dependencia,
                "neighborhood": (bairro or None) and bairro[:120],
            }
    return nome, total, etapas, municipios, escolas


def blocos_sql(ano: int, municipios, escolas, lote: int):
    """Gera os comandos SQL, um por string (cada um termina com ';')."""
    cidades = sorted(municipios.items())
    yield (
        "-- 1) Municípios: completa o código IBGE das cidades que já existiam (mesmo nome e UF)\n"
        "with ibge(ibge_code, name, state_code) as (values\n"
        + ",\n".join(f"({sql_texto(c)},{sql_texto(n)},{sql_texto(uf)})" for c, (n, uf) in cidades)
        + ")\nupdate public.cities c set ibge_code = i.ibge_code, name = i.name\n"
        "from ibge i\nwhere c.ibge_code is null and c.state_code = i.state_code\n"
        "  and public.normalize_search(c.name) = public.normalize_search(i.name)\n"
        "  and not exists (select 1 from public.cities o where o.ibge_code = i.ibge_code);"
    )
    for i in range(0, len(cidades), lote):
        parte = cidades[i : i + lote]
        yield (
            "insert into public.cities (ibge_code, name, state_code, country_code) values\n"
            + ",\n".join(f"({sql_texto(c)},{sql_texto(n)},{sql_texto(uf)},'BR')" for c, (n, uf) in parte)
            + "\non conflict (ibge_code) do update set name = excluded.name, state_code = excluded.state_code;"
        )
    lista = sorted(escolas.values(), key=lambda e: e["inep_code"])
    colunas = ("inep_code", "name", "short_name", "ibge_code", "state_code", "network", "dependency", "neighborhood")
    for i in range(0, len(lista), lote):
        parte = lista[i : i + lote]
        valores = ",\n".join("(" + ",".join(sql_texto(e[c]) for c in colunas) + ")" for e in parte)
        yield (
            "insert into public.schools (inep_code, name, short_name, city_id, state_code, country_code,"
            " network, dependency, neighborhood, approved, active, source, inep_year, crest_seed)\n"
            "select v.inep_code, v.name, v.short_name, c.id, v.state_code, 'BR', v.network, v.dependency,"
            f" v.neighborhood, true, true, 'inep', {ano}, v.inep_code\n"
            f"from (values\n{valores}\n) as v ({', '.join(colunas)})\n"
            "join public.cities c on c.ibge_code = v.ibge_code\n"
            "on conflict (inep_code) do update set name = excluded.name, short_name = excluded.short_name,"
            " city_id = excluded.city_id, state_code = excluded.state_code, network = excluded.network,"
            " dependency = excluded.dependency, neighborhood = excluded.neighborhood, active = true,"
            " source = 'inep', inep_year = excluded.inep_year, updated_at = now();"
        )
    yield (
        "-- 3) Escolas do INEP que não aparecem mais neste Censo: somem da busca (quem já\n"
        "-- estava ligado a elas continua ligado).\n"
        f"update public.schools set active = false, updated_at = now() where source = 'inep' and inep_year < {ano};"
    )
    yield (
        "-- 4) Escolas falsas da semente (\"Escola Estadual Exemplo ...\"): apaga as que ninguém usa\n"
        "delete from public.schools s where s.source = 'seed'\n"
        "  and not exists (select 1 from public.profiles p where p.school_id = s.id)\n"
        "  and not exists (select 1 from public.matches m where s.id in (m.p1_school_id, m.p2_school_id))\n"
        "  and not exists (select 1 from public.titles t where t.school_id = s.id)\n"
        "  and not exists (select 1 from public.school_change_requests r where s.id in (r.from_school_id, r.to_school_id))\n"
        "  and not exists (select 1 from public.school_suggestions g where g.created_school_id = s.id);"
    )
    yield (
        "-- ... e esconde as que têm alguém ligado (não aparecem na busca nem podem ser escolhidas)\n"
        "update public.schools set active = false, approved = false, updated_at = now() where source = 'seed';"
    )


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--entrada", required=True, type=Path)
    ap.add_argument("--ano", required=True, type=int)
    ap.add_argument("--saida", required=True, type=Path)
    ap.add_argument("--estatisticas", type=Path)
    ap.add_argument("--lote", type=int, default=1000)
    ap.add_argument("--max-mb", type=float, default=20.0)
    args = ap.parse_args()

    nome, total, etapas, municipios, escolas = ler(args.entrada)
    if len(municipios) != 5570:
        print(f"AVISO: {len(municipios)} municípios encontrados (o Brasil tem 5.570).", file=sys.stderr)

    cabecalho = (
        f"-- GERADO por scripts/escolas/gerar_sql.py — não edite à mão.\n"
        f"-- Fonte: Microdados do Censo Escolar {args.ano} (INEP), arquivo {nome}.\n"
        f"-- Filtro: escolas em atividade com {', '.join(etapas)}.\n"
        f"-- Municípios: {len(municipios)}; escolas: {len(escolas)}. Depende da 0003_escolas_inep_busca.\n"
    )
    limite = int(args.max_mb * 1024 * 1024)
    partes: list[list[str]] = [[]]
    tamanho = 0
    for bloco in blocos_sql(args.ano, municipios, escolas, args.lote):
        if tamanho + len(bloco.encode()) > limite and partes[-1]:
            partes.append([])
            tamanho = 0
        partes[-1].append(bloco)
        tamanho += len(bloco.encode()) + 2

    arquivos = []
    for i, blocos in enumerate(partes, 1):
        destino = args.saida
        if len(partes) > 1:
            destino = args.saida.with_name(f"{args.saida.stem}_parte{i}{args.saida.suffix}")
        texto = cabecalho + (f"-- Parte {i} de {len(partes)}.\n" if len(partes) > 1 else "") + "\n\n".join(blocos) + "\n"
        destino.write_text(texto, encoding="utf-8")
        arquivos.append((destino, len(texto.encode())))

    por_uf = Counter(e["state_code"] for e in escolas.values())
    por_rede = Counter(e["dependency"] for e in escolas.values())
    municipios_uf = Counter(uf for _, uf in municipios.values())
    estat = {
        "ano": args.ano,
        "arquivo": nome,
        "linhas_lidas": total,
        "colunas_de_etapa": etapas,
        "municipios": len(municipios),
        "municipios_por_uf": dict(sorted(municipios_uf.items())),
        "escolas": len(escolas),
        "escolas_por_uf": dict(sorted(por_uf.items())),
        "escolas_por_rede": dict(sorted(por_rede.items())),
        "arquivos": [{"arquivo": str(a), "bytes": b} for a, b in arquivos],
    }
    if args.estatisticas:
        args.estatisticas.write_text(json.dumps(estat, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({k: estat[k] for k in ("ano", "municipios", "escolas", "arquivos")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
