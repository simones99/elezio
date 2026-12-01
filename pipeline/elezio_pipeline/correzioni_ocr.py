"""Correzioni OCR di una fonte (#91, docs/pipeline.md).

Un errore OCR dentro una citazione si corregge nel testo estratto, non nella
citazione, così la verifica resta una sottostringa esatta. Ogni correzione sta
in un file accanto al testo estratto, che `pipeline correggi-ocr` applica e
`pipeline estrai` riapplica dopo una nuova estrazione. Da non confondere con il
registro delle correzioni, che è pubblico e riguarda le schede (GLOSSARY.md).
"""

import datetime
from pathlib import Path

import yaml

from .citazioni import MARCATORE_PAGINA


class CorrezioneImpossibile(ValueError):
    """Una correzione OCR che non si può applicare: non si scrive nulla."""


def percorso(fonti_dir, y):
    """`testo/<fonte>.correzioni-ocr.yaml` accanto al testo estratto della fonte."""
    testo = Path(y["testo_estratto"])
    return fonti_dir / testo.with_name(f"{testo.stem}.correzioni-ocr.yaml")


CAMPI = ("pagina", "ocr", "corretto", "revisore", "data")


def _errori_voce(v):
    if not isinstance(v, dict):
        return ["non è una voce con pagina, ocr, corretto, revisore e data"]
    e = [f"manca {k}" for k in CAMPI if k not in v]
    e += [f"campo sconosciuto {k}" for k in v if k not in CAMPI]
    if e:
        return e
    if isinstance(v["pagina"], bool) or not isinstance(v["pagina"], int) or v["pagina"] < 1:
        e.append("pagina non è un numero")
    for k in ("ocr", "corretto", "revisore"):
        if not isinstance(v[k], str) or not v[k].strip():
            e.append(f"{k} vuoto")
    if v["ocr"] == v["corretto"]:
        e.append("ocr e corretto sono uguali")
    if not isinstance(v["data"], datetime.date):
        e.append("data non è una data")
    return e


def leggi(file):
    """Le correzioni del file, [] se non c'è; CorrezioneImpossibile se una voce non è valida."""
    if not file.exists():
        return []
    try:
        voci = yaml.safe_load(file.read_text(encoding="utf-8")) or []
    except yaml.YAMLError as e:
        raise CorrezioneImpossibile(f"{file.name} illeggibile: {e}") from e
    if not isinstance(voci, list):
        raise CorrezioneImpossibile(f"{file.name} non è un elenco di voci")
    errori = [f"voce {n}: {e}" for n, v in enumerate(voci, 1) for e in _errori_voce(v)]
    if errori:
        raise CorrezioneImpossibile("; ".join(errori))
    return voci


def _occorrenze(s, cercata):
    i = s.find(cercata)
    while i >= 0:
        yield i
        i = s.find(cercata, i + 1)


def _da_correggere(s, ocr, corretto):
    """Inizi delle occorrenze di `ocr` che non stanno già dentro un `corretto`.

    Se `ocr` è contenuto in `corretto` («legge» → «leggere»), dopo la correzione
    `ocr` si trova ancora: senza questa regola un secondo giro la rifarebbe.
    """
    coperte = [(j, j + len(corretto)) for j in _occorrenze(s, corretto)]
    return [i for i in _occorrenze(s, ocr)
            if not any(a <= i and i + len(ocr) <= b for a, b in coperte)]


def _sostituisci(s, ocr, corretto):
    for i in reversed(_da_correggere(s, ocr, corretto)):
        s = s[:i] + corretto + s[i + len(ocr):]
    return s


def _della_pagina(p, pagina):
    return p["pagina"] <= pagina <= (p.get("pagina_fine") or p["pagina"])


def _correggi_passaggi(passaggi, c):
    """Corregge i passaggi che toccano la pagina di `c`; un avviso se il testo `ocr` non c'è.

    Un passaggio su due pagine contiene anche il testo dell'altra, dove `ocr` può
    ricomparire: lì non si sa quale occorrenza è della pagina, e ci si ferma.
    """
    della_pagina = [p for p in passaggi if _della_pagina(p, c["pagina"])]
    n = sum(len(_da_correggere(p["testo"], c["ocr"], c["corretto"])) for p in della_pagina)
    if n > 1:
        raise CorrezioneImpossibile(f"pagina {c['pagina']}: «{c['ocr']}» si trova {n} volte nei passaggi "
                                    "della pagina, allunga il testo ocr della correzione finché è unico")
    if n == 0 and not any(c["corretto"] in p["testo"] for p in della_pagina):
        # di solito un a capo o una sillabazione che i passaggi uniscono e il testo estratto no
        return [f"pagina {c['pagina']}: «{c['ocr']}» corretto nel testo estratto ma non trovato nei passaggi, "
                "che restano come sono"]
    for p in della_pagina:
        p["testo"] = _sostituisci(p["testo"], c["ocr"], c["corretto"])
    return []


def applica(testo, passaggi, correzioni):
    """(testo, passaggi, avvisi) con le correzioni applicate; i passaggi cambiano solo nel testo."""
    pezzi = MARCATORE_PAGINA.split(testo)
    corpo_di = {int(n): i + 1 for i, n in enumerate(pezzi) if i % 2}  # pagina -> indice del suo testo
    passaggi = [dict(p) for p in passaggi]
    avvisi = []
    for c in correzioni:
        if c["pagina"] not in corpo_di:
            raise CorrezioneImpossibile(f"pagina {c['pagina']}: non esiste nel testo estratto")
        i = corpo_di[c["pagina"]]
        n = len(_da_correggere(pezzi[i], c["ocr"], c["corretto"]))
        if n > 1:
            raise CorrezioneImpossibile(f"pagina {c['pagina']}: «{c['ocr']}» si trova {n} volte, "
                                        "allunga il testo ocr della correzione finché è unico nella pagina")
        if n == 0 and c["corretto"] not in pezzi[i]:
            raise CorrezioneImpossibile(f"pagina {c['pagina']}: «{c['ocr']}» non si trova, "
                                        f"e nemmeno «{c['corretto']}» già corretto")
        pezzi[i] = _sostituisci(pezzi[i], c["ocr"], c["corretto"])
        avvisi += _correggi_passaggi(passaggi, c)
    testo = pezzi[0] + "".join(f"=== pagina {n} ===" + corpo for n, corpo in zip(pezzi[1::2], pezzi[2::2]))
    return testo, passaggi, avvisi
