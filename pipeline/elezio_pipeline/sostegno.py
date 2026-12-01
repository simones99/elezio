"""Controlli sulle bozze oltre la verifica delle citazioni (#92, docs/pipeline.md).

- Sintesi senza citazione: numeri, sigle e nomi propri della sintesi e del titolo
  che nessuna citazione valida contiene. È un controllo grezzo: vede la parola, non
  il senso, quindi una parafrasi che cambia il senso passa.
- Citazioni sovrapposte: citazioni che hanno in comune almeno `PAROLE_DI_FILA`
  parole di fila, per l'avviso di `pipeline verifica` sullo stesso testo citato in
  più temi di un partito.
"""

import re
from dataclasses import dataclass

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
COMUNI = frozenset({"italia", "paese", "stato", "governo", "documento", "programma"})

# Parole che una sigla salta quando si scioglie: «PIL» è «prodotto interno lordo»,
# «MEF» è «ministero dell'economia e delle finanze».
LEGAMI = {"di", "del", "dello", "della", "dei", "degli", "delle", "dell", "d", "e", "ed", "per",
          "il", "lo", "la", "i", "gli", "le", "l", "a", "al", "alla", "ai", "alle", "in", "nel",
          "nello", "nella", "nei", "negli", "nelle", "su", "sul", "sulla", "con", "da", "dal", "dalla"}

PAROLE_DI_FILA = 8


def _parole(testo):
    """Le parole del testo dopo la normalizzazione della verifica, senza punteggiatura."""
    return [m[0] for m in PAROLA.finditer(normalizza(testo))]


def _chiave(parola):
    """La forma con cui si confrontano le parole: minuscola, numeri senza separatore
    delle migliaia né segno di percentuale."""
    if parola[0].isdigit():
        parola = SEPARATORE_MIGLIAIA.sub("", parola.replace("%", "").replace(" ", ""))
    return parola.casefold()


def chiavi(testo):
    """Le parole di un testo, nella forma del confronto."""
    return {_chiave(p) for p in _parole(testo)}


def _e_numero(parola):
    return any(c.isdigit() for c in parola)


def _e_sigla(parola):
    lettere = [c for c in parola if c.isalpha()]
    return len(lettere) >= 2 and all(c.isupper() for c in lettere) and not _e_numero(parola)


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
        if _e_numero(p) or _e_sigla(p):
            trovati.append(p)
        elif p[0].isupper() and not _inizio_frase(testo, m.start()):
            trovati.append(p)
    return trovati


@dataclass(frozen=True)
class Esclusi:
    """Ciò che il controllo della sintesi non conta.

    I nomi dei partiti si tolgono dal testo per intero: le loro parole da sole contano,
    così il «5» di «Movimento 5 Stelle» non nasconde i «5 miliardi» (#92). Le parole del
    tema e delle sue sotto-questioni contano invece una per una («Mezzogiorno» da solo).
    """
    nomi: tuple = ()
    parole: frozenset = frozenset()

    def togli_nomi(self, testo):
        if not self.nomi:
            return testo
        testo = testo.translate(VIRGOLETTE).translate(TRATTINI)
        frasi = (r"\s+".join(map(re.escape, n.translate(VIRGOLETTE).translate(TRATTINI).split()))
                 for n in sorted(self.nomi, key=len, reverse=True))
        return re.sub(r"(?<!\w)(?:" + "|".join(frasi) + r")(?!\w)", " ", testo, flags=re.IGNORECASE)


def esclusi(tema, partiti):
    """Le esclusioni per un tema: nomi e sigle dei partiti (`partiti` sono i dict di
    contenuti/partiti), parole del nome del tema e delle sue sotto-questioni, `COMUNI`."""
    nomi = {str(p.get(k) or "").strip() for p in partiti for k in ("id", "nome", "sigla")}
    del_tema = set().union(*(chiavi(t) for t in [tema["nome"], *tema["sotto_questioni"]]))
    return Esclusi(tuple(sorted(n for n in nomi if n)),
                   frozenset(p for p in del_tema if not _e_numero(p)) | COMUNI)


def _iniziali(testo):
    """Le iniziali delle parole di un testo, senza i legami: per cercare le sigle sciolte."""
    parole = [p.casefold() for p in _parole(testo)]
    return "".join(p[0] for p in parole if p not in LEGAMI and not p[0].isdigit())


def _sigla_sciolta(sigla, citazioni):
    """True se una citazione scrive per esteso la sigla: parole di fila con le sue iniziali."""
    s = sigla.casefold()
    return any(s in _iniziali(c) for c in citazioni)


def non_sostenuti(testi, citazioni, da_escludere=Esclusi()):
    """Numeri, sigle e nomi propri dei `testi` (titolo, sintesi) che nessuna delle
    `citazioni` contiene, una volta sola e nell'ordine in cui compaiono. Una sigla vale
    anche scritta per esteso («PA» per «pubblica amministrazione»)."""
    sostenute = set().union(*(chiavi(c) for c in citazioni)) if citazioni else set()
    mancanti = []
    for testo in testi:
        for t in termini(da_escludere.togli_nomi(testo)):
            k = _chiave(t)
            if k in sostenute or k in da_escludere.parole or t in mancanti:
                continue
            if _e_sigla(t) and _sigla_sciolta(t, citazioni):
                continue
            mancanti.append(t)
    return mancanti


def sequenze(testo):
    """Le sequenze di `PAROLE_DI_FILA` parole di fila del testo, senza maiuscole: due
    citazioni sono sovrapposte quando ne hanno almeno una in comune."""
    parole = [p.casefold() for p in _parole(testo)]
    n = PAROLE_DI_FILA
    return {tuple(parole[i:i + n]) for i in range(len(parole) - n + 1)}
