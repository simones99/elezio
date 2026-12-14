"""Matrice di fattibilità del quiz: sotto-questioni per righe del quiz (#65, docs/quiz.md).

Ogni riga che risponde a un'affermazione lo fa con una citazione (ADR 0007); una riga
può anche tacere, ma a ogni affermazione ne devono rispondere almeno 3 (ADR 0008).
La matrice dice, per ogni sotto-questione, quante citazioni delle schede di una riga
portano quella `sotto_questione`. Si calcola anche sulle bozze: è un segnale
di dove cercare le affermazioni, non una verifica.
"""

from collections import Counter

import yaml

from . import fonti, schede

# le fonti che fanno di un partito un partito del quiz (docs/quiz.md)
TIPI_QUIZ = {"programma", "programma_esteso", "accordo_coalizione"}
AFFERMAZIONI_PER_TEMA = 2
VUOTA = "–"


def righe_del_quiz(elezione):
    """Le righe del quiz di un'elezione, ognuna con i suoi partiti in ordine alfabetico.

    Stanno nella stessa riga i partiti che hanno le stesse fonti: senza affermazioni è
    quanto si può dire dei raggruppamenti, che docs/quiz.md deriva dalle risposte.
    """
    fonti_del_partito = {}
    for p in sorted(fonti.contenuti_fonti().glob("*.yaml")):
        y = yaml.safe_load(p.read_text(encoding="utf-8"))
        if y["elezione"] == elezione and y["tipo"] in TIPI_QUIZ:
            for partito in y["partiti"]:
                fonti_del_partito.setdefault(partito, set()).add(y["id"])
    per_fonti = {}
    for partito, sue in sorted(fonti_del_partito.items()):
        per_fonti.setdefault(frozenset(sue), []).append(partito)
    return sorted(per_fonti.values())


def _citazioni(elezione, partito, tema):
    """Quante citazioni della scheda portano ogni sotto-questione; vuoto se la scheda non c'è."""
    p = schede.percorso(elezione, partito, tema)
    if not p.exists():
        return Counter()
    fronte, _ = schede.leggi(p)
    return Counter(c["sotto_questione"] for c in fronte.get("citazioni") or [] if c.get("sotto_questione"))


def calcola(temi, elezione):
    """(righe del quiz, {id del tema: {sotto-questione: [citazioni per riga]}}).

    I partiti di una riga hanno schede dalla stessa fonte: della riga conta la scheda
    che ha più citazioni, non la somma.
    """
    righe = righe_del_quiz(elezione)
    celle = {}
    for t in temi:
        conti = [[_citazioni(elezione, partito, t["id"]) for partito in riga] for riga in righe]
        celle[t["id"]] = {sq: [max(c[sq] for c in riga) for riga in conti] for sq in t["sotto_questioni"]}
    return righe, celle


def _tabella(intestazione, righe):
    return ["| " + " | ".join(r) + " |" for r in (intestazione, ["---"] * len(intestazione), *righe)]


def markdown(temi, elezione, righe, celle):
    """La matrice tema per tema e i conteggi, come testo da riportare in docs/quiz.md."""
    testo = []
    coperte = {}
    for t in temi:
        corpo = []
        for sq, conti in celle[t["id"]].items():
            tutte = all(conti)
            coperte[t["id"]] = coperte.get(t["id"], 0) + tutte
            corpo.append([sq, *(str(n) if n else VUOTA for n in conti), "sì" if tutte else "no"])
        testo += [f"### {t['nome']}", "",
                  *_tabella(["Sotto-questione", *(", ".join(r) for r in righe), "Tutte"], corpo), ""]
    testo += [f"### Conteggi {elezione}", "",
              *_tabella(["Tema", "Sotto-questioni", "Coperte da tutte le righe"],
                        [[t["nome"], str(len(t["sotto_questioni"])), str(coperte.get(t["id"], 0))] for t in temi]),
              ""]
    n = list(coperte.get(t["id"], 0) for t in temi)
    possibili = sum(min(c, AFFERMAZIONI_PER_TEMA) for c in n)
    testo += [
        f"Temi con almeno {AFFERMAZIONI_PER_TEMA} sotto-questioni coperte da tutte le righe: "
        f"{sum(c >= AFFERMAZIONI_PER_TEMA for c in n)} su {len(temi)}.",
        f"Temi con 1: {sum(c == 1 for c in n)}.",
        f"Temi con 0: {sum(c == 0 for c in n)}.",
        f"Affermazioni possibili, al massimo {AFFERMAZIONI_PER_TEMA} per tema: "
        f"{possibili} su {AFFERMAZIONI_PER_TEMA * len(temi)}.",
    ]
    return "\n".join(testo)
