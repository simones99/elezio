"""Verifica delle citazioni: deterministica, indipendente dal modello (ADR 0005).

Una citazione deve esistere come sottostringa contigua del testo estratto, dopo
una normalizzazione fissa di entrambi i lati, nella pagina indicata o in quella
adiacente. Maiuscole e accenti restano come sono. Regole in docs/pipeline.md.
"""

import re
from dataclasses import dataclass
from difflib import SequenceMatcher

MARCATORE_PAGINA = re.compile(r"^=== pagina (\d+) ===$", re.M)
INTERVALLO = re.compile(r"^(\d+)-(\d+)$")
# Stessa regola di estrai._unisci: si toglie solo se la riga dopo è minuscola.
SILLABAZIONE = re.compile(r"[-­][ \t]*\r?\n\s*(?=[^\W\d_])")
VIRGOLETTE = str.maketrans({c: '"' for c in "«»“”„‟"} | {c: "'" for c in "‘’‚‛"})
TRATTINI = str.maketrans({c: "-" for c in "‐‑‒–—―−"})
# Una parola, per il dettaglio di una citazione non trovata: lettere e cifre di fila (#101).
PAROLA = re.compile(r"[^\W_]+")
# Quante parole mostrare per parte quando la citazione si stacca dal testo.
PAROLE_DETTAGLIO = 8


@dataclass
class Esito:
    ok: bool
    pagina: int | str | None = None
    motivo: str = ""
    # Solo per una citazione non trovata: dove si stacca dal testo (#101). La generazione
    # delle bozze lo dà al modello e al revisore; `pipeline verifica` stampa solo il motivo.
    dettaglio: str = ""


def pagine_del_testo(testo):
    """{numero di pagina: testo} da un testo estratto con i marcatori di pagina."""
    pezzi = MARCATORE_PAGINA.split(testo)
    return {int(n): corpo for n, corpo in zip(pezzi[1::2], pezzi[2::2])}


def _togli_sillabazione(testo):
    def sostituisci(m):
        return "" if testo[m.end()].islower() else m.group(0)
    return SILLABAZIONE.sub(sostituisci, testo)


def normalizza(testo):
    testo = _togli_sillabazione(testo)
    testo = testo.translate(VIRGOLETTE).translate(TRATTINI)
    return " ".join(testo.split())


def _estremi(pagina):
    """(prima, ultima) da un intero o da un intervallo `12-13`; None se non è valida."""
    if isinstance(pagina, bool):
        return None
    if isinstance(pagina, int):
        return pagina, pagina
    m = INTERVALLO.match(str(pagina))
    if m and int(m[1]) <= int(m[2]):
        return int(m[1]), int(m[2])
    return None


def _come_pagina(prima, ultima):
    return prima if prima == ultima else f"{prima}-{ultima}"


def verifica_citazione(pagine, pagina, testo):
    """Esito con la pagina dove la citazione si trova davvero, che può correggere quella data."""
    estremi = _estremi(pagina)
    if estremi is None:
        return Esito(False, motivo=f"pagina {pagina!r} non valida")
    cercata = normalizza(testo)
    if not cercata:
        return Esito(False, motivo="citazione vuota")
    prima, ultima = estremi
    # nell'ordine: la finestra indicata, la stessa spostata di una pagina indietro e avanti,
    # poi allargata di una pagina, prima alla successiva e poi alla precedente (#90)
    finestre = [(prima, ultima), (prima - 1, ultima - 1), (prima + 1, ultima + 1),
                (prima, ultima + 1), (prima - 1, ultima)]
    provate = []
    for a, b in finestre:
        if not all(n in pagine for n in range(a, b + 1)):
            continue
        testo_finestra = normalizza("\n".join(pagine[n] for n in range(a, b + 1)))
        if cercata in testo_finestra:
            return Esito(True, _come_pagina(a, b))
        provate.append((a, b, testo_finestra))
    return Esito(False, motivo=f"non trovata a pagina {pagina} né nelle adiacenti",
                 dettaglio=_dove_si_stacca(cercata, provate))


def _dentro_una_parola(testo, i):
    """Se in `testo[i]` una parola continua: lettera o cifra, non spazio né punteggiatura."""
    return i < len(testo) and PAROLA.match(testo, i) is not None


def _punto_di_distacco(parole, provate):
    """(parole iniziali in comune, testo della finestra, dove riprende il testo).

    La parte iniziale più lunga della citazione che sta di fila in una finestra può
    comparire in più punti, specie se è corta: «fino a» del PD sta sia in «fino a quando»
    sia in «fino ad un massimo», quello giusto. Si prende il punto dove il testo, da lì in
    avanti, ha più parole in comune con la citazione, nello stesso ordine; a parità, quello
    dove la parte in comune finisce con una parola intera del testo (review della PR #103).
    Se nel punto scelto la citazione finisce a metà di una parola del testo, come «a» in
    «ad», si torna all'ultima parola intera (#101).
    """
    k = 0
    for *_, t in provate:
        while k < len(parole) and " ".join(parole[:k + 1]) in t:
            k += 1
    if k == 0:
        return 0, "", 0
    inizio = " ".join(parole[:k])
    lunghezza = len(" ".join(parole))
    migliore = None
    for *_, t in provate:
        i = t.find(inizio)
        while i >= 0:
            fine = i + len(inizio)
            seguito = t[i:i + 2 * lunghezza].split()[:len(parole)]
            chiave = (SequenceMatcher(None, parole, seguito, autojunk=False).ratio(),
                      not _dentro_una_parola(t, fine))
            if migliore is None or chiave > migliore[0]:
                migliore = (chiave, t, fine)
            i = t.find(inizio, i + 1)
    _, t, fine = migliore
    if _dentro_una_parola(t, fine):
        k -= 1
        fine = t.rfind(" ", 0, fine)
    return k, t, fine


def _nomi_pagine(numeri):
    """«di pagina 6», «delle pagine 14-16», «delle pagine 4 e 6»: solo le pagine provate."""
    serie = []
    for n in numeri:
        if serie and n == serie[-1][1] + 1:
            serie[-1][1] = n
        else:
            serie.append([n, n])
    nomi = [str(a) if a == b else f"{a}-{b}" for a, b in serie]
    if len(numeri) == 1:
        return f"di pagina {nomi[0]}"
    return "delle pagine " + (nomi[0] if len(nomi) == 1 else ", ".join(nomi[:-1]) + " e " + nomi[-1])


def _dove_si_stacca(cercata, provate):
    """Perché la citazione normalizzata non è in nessuna delle finestre provate (#101).

    Se ha parole che in quelle pagine non ci sono, le nomina. Altrimenti dice fino a dove
    la citazione coincide con il testo e come prosegue il testo da quel punto.
    """
    if not provate:
        return ""
    dove = _nomi_pagine(sorted({n for a, b, _ in provate for n in range(a, b + 1)}))
    nel_testo = {p for *_, t in provate for p in PAROLA.findall(t)}
    mancanti = list(dict.fromkeys(p for p in PAROLA.findall(cercata) if p not in nel_testo))
    if len(mancanti) == 1:
        return f"la parola «{mancanti[0]}» non c'è nel testo {dove}"
    if mancanti:
        elenco = ", ".join(f"«{p}»" for p in mancanti[:PAROLE_DETTAGLIO])
        if len(mancanti) > PAROLE_DETTAGLIO:
            elenco += f" e altre {len(mancanti) - PAROLE_DETTAGLIO}"
        return f"le parole {elenco} non ci sono nel testo {dove}"
    parole = cercata.split(" ")
    k, testo, fine = _punto_di_distacco(parole, provate)
    if k == 0:
        return f"la citazione non coincide con il testo {dove} già dalla prima parola, «{parole[0]}»"
    coincide = " ".join(parole[max(0, k - PAROLE_DETTAGLIO):k])
    if k > PAROLE_DETTAGLIO:
        coincide = "… " + coincide
    segue = testo[fine:].split()
    if not segue:
        return f"la citazione coincide con il testo fino a «{coincide}», poi il testo {dove} finisce"
    prosegue = " ".join(segue[:PAROLE_DETTAGLIO]) + (" …" if len(segue) > PAROLE_DETTAGLIO else "")
    return f"la citazione coincide con il testo fino a «{coincide}», poi il testo dice «{prosegue}»"
