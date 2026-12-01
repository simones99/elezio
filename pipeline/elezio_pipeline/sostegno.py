"""Controlli sulle bozze oltre la verifica delle citazioni (#92, docs/pipeline.md).

- Sintesi senza citazione: numeri, sigle e nomi propri della sintesi e del titolo
  che nessuna citazione valida contiene. È un controllo grezzo: vede la parola, non
  il senso, quindi una parafrasi che cambia il senso passa.
- Passaggi in più temi: citazioni di due schede dello stesso partito che hanno in
  comune almeno `PAROLE_DI_FILA` parole di fila.
"""

import re

from .citazioni import TRATTINI, VIRGOLETTE, normalizza

# Una parola: un numero con le cifre separate da punto o virgola, che può portarsi dietro
# lettere ("5G") o il segno di percentuale ("3%", "3 %"); oppure lettere e cifre.
PAROLA = re.compile(r"\d+(?:[.,]\d+)*(?:[^\W_]+|\s?%)?|[^\W\d_][^\W_]*")
# Cosa può stare tra la fine di una frase e la parola che la comincia.
APERTURE = " \t\r\n«»\"'“”‘’([-–—•*"
FINE_FRASE = ".!?:;\n"
SEPARATORE_MIGLIAIA = re.compile(r"(?<=\d)\.(?=\d{3}(?!\d))")

# Parole con la maiuscola che nelle sintesi non portano un'informazione da sostenere:
# il soggetto delle frasi («il Paese», «lo Stato») e i riferimenti al documento.
# Tarate sulle schede 2022 (misura in docs/pipeline.md).
COMUNI = {"italia", "paese", "stato", "governo", "documento", "programma"}


def _chiave(parola):
    """La forma con cui si confrontano le parole: minuscola, numeri senza separatore
    delle migliaia né segno di percentuale."""
    if parola[0].isdigit():
        parola = SEPARATORE_MIGLIAIA.sub("", parola.replace("%", "").replace(" ", ""))
    return parola.casefold()


def chiavi(testo):
    """Le parole di un testo, nella forma del confronto."""
    return {_chiave(m[0]) for m in PAROLA.finditer(normalizza(testo))}


def _inizio_frase(testo, inizio):
    """True all'inizio del testo, di una frase o di una riga (voce di elenco)."""
    prima = testo[:inizio].rstrip(APERTURE)
    return not prima or prima[-1] in FINE_FRASE or "\n" in testo[len(prima):inizio]


def termini(testo):
    """Numeri, sigle e nomi propri del testo, nell'ordine in cui compaiono.

    Un numero è una parola con una cifra; una sigla ha almeno due lettere, tutte
    maiuscole; un nome proprio comincia con la maiuscola fuori dall'inizio di una frase
    o di una voce di elenco. Gli a capo restano: dicono dove comincia una voce."""
    testo = testo.translate(VIRGOLETTE).translate(TRATTINI)
    trovati = []
    for m in PAROLA.finditer(testo):
        p = m[0]
        if any(c.isdigit() for c in p) or _e_sigla(p):
            trovati.append(p)
        elif p[0].isupper() and not _inizio_frase(testo, m.start()):
            trovati.append(p)
    return trovati


def esclusi(tema, partiti):
    """Le parole che non contano: nomi del tema e delle sue sotto-questioni, nomi e sigle
    dei partiti (`partiti` sono i dict di contenuti/partiti), più `COMUNI`."""
    testi = [tema["nome"], *tema["sotto_questioni"]]
    for p in partiti:
        testi += [str(p.get(k) or "") for k in ("id", "nome", "sigla")]
    return set().union(*(chiavi(t) for t in testi)) | COMUNI


# Parole che una sigla salta quando si scioglie: «PIL» è «prodotto interno lordo»,
# «MEF» è «ministero dell'economia e delle finanze».
LEGAMI = {"di", "del", "dello", "della", "dei", "degli", "delle", "dell", "d", "e", "ed", "per",
          "il", "lo", "la", "i", "gli", "le", "l", "a", "al", "alla", "ai", "alle", "in", "nel",
          "nello", "nella", "nei", "negli", "nelle", "su", "sul", "sulla", "con", "da", "dal", "dalla"}


def _iniziali(testo):
    """Le iniziali delle parole di un testo, senza i legami: per cercare le sigle sciolte."""
    parole = [m[0].casefold() for m in PAROLA.finditer(normalizza(testo))]
    return "".join(p[0] for p in parole if p not in LEGAMI and not p[0].isdigit())


def _sigla_sciolta(sigla, citazioni):
    """True se una citazione scrive per esteso la sigla: parole di fila con le sue iniziali."""
    s = sigla.casefold()
    return any(s in _iniziali(c) for c in citazioni)


def _e_sigla(parola):
    lettere = [c for c in parola if c.isalpha()]
    return len(lettere) >= 2 and all(c.isupper() for c in lettere) and not any(c.isdigit() for c in parola)


def non_sostenuti(testi, citazioni, da_escludere=frozenset()):
    """Numeri, sigle e nomi propri dei `testi` (titolo, sintesi) che nessuna delle
    `citazioni` contiene, una volta sola e nell'ordine in cui compaiono. Una sigla vale
    anche scritta per esteso («PA» per «pubblica amministrazione»)."""
    sostenute = set().union(*(chiavi(c) for c in citazioni)) if citazioni else set()
    mancanti = []
    for testo in testi:
        for t in termini(testo):
            k = _chiave(t)
            if k in sostenute or k in da_escludere or t in mancanti:
                continue
            if _e_sigla(t) and _sigla_sciolta(t, citazioni):
                continue
            mancanti.append(t)
    return mancanti


PAROLE_DI_FILA = 8


def sequenze(testo, n=PAROLE_DI_FILA):
    """Le sequenze di `n` parole di fila del testo, dopo la normalizzazione della verifica,
    senza punteggiatura né maiuscole."""
    parole = [m[0].casefold() for m in PAROLA.finditer(normalizza(testo))]
    return {tuple(parole[i:i + n]) for i in range(len(parole) - n + 1)}


def in_comune(a, b, n=PAROLE_DI_FILA):
    """True se i due testi hanno almeno `n` parole di fila in comune (vedi `sequenze`)."""
    return bool(sequenze(a, n) & sequenze(b, n))
