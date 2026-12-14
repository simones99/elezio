"""Controlli incrociati sulle affermazioni del quiz (docs/quiz.md, «Controlli»).

Percorso: `contenuti/quiz/<elezione>/<affermazione>.yaml`. Forma e campi del singolo
file li controlla lo schema zod del sito; qui stanno gli incroci con temi, fonti e
schede e i controlli sull'insieme delle affermazioni di un'elezione. Le regole di
pubblicazione (stato verificato, una voce per ogni partito del quiz, almeno 10
affermazioni) le applica il sito in build, in `sito/src/lib/quiz/regole.ts`.

Una riga del quiz può tacere (ADR 0008): il partito risponde `assente`, senza citazione.
Una chiave che manca non è silenzio e non è un errore qui: l'affermazione resta fuori
dal quiz finché la voce non c'è (docs/quiz.md, «Regole di pubblicazione»).
"""

import yaml

from . import config, schede
from .matrice import AFFERMAZIONI_PER_TEMA, TIPI_QUIZ

# Regole di ADR 0008 e criteri di formulazione 3 e 4 di docs/quiz.md. Unico punto dove
# cambiarli.
# - Almeno 3 righe su 6 (metà delle righe del 2022) rispondono a ogni affermazione.
MINIMO_RIGHE_CHE_RISPONDONO = 3
# - Tra chi risponde c'è almeno un accordo e un disaccordo.
AFFERMAZIONI_UNANIMI_AMMESSE = False
# - Ogni riga risponde a più di un quarto delle affermazioni verificate e ad almeno 3, con
#   almeno un accordo e un disaccordo. «Più di» e non «almeno» (#108): chi fa il quiz può
#   saltare fino a un quarto delle affermazioni, e non deve poter saltare tutte quelle di
#   una riga. Solo le verificate (#109), perché il quiz pubblica solo quelle: contare anche
#   le bozze lascerebbe passare una riga che sul quiz pubblicato ne ha un quarto o meno.
DIVISORE_DEL_QUARTO = 4  # ogni riga risponde a più di N // 4 affermazioni verificate
MINIMO_RISPOSTE_PER_RIGA = 3
ASSENTE = "assente"


def cartella():
    return config.contenuti() / "quiz"


def partiti_del_quiz(fonti_yaml, elezione):
    """I partiti con un programma, un programma esteso o un accordo di coalizione per l'elezione."""
    return {p for y in fonti_yaml.values()
            if y.get("elezione") == elezione and y.get("tipo") in TIPI_QUIZ for p in y.get("partiti") or []}


def righe(affermazioni, partiti, fonti_yaml, elezione):
    """Le righe del quiz, ognuna con i suoi partiti in ordine alfabetico.

    Come nel sito (`sito/src/lib/quiz/genera.ts`), stanno nella stessa riga i partiti
    con le stesse fonti del quiz e la stessa risposta su ogni affermazione; `assente` su
    entrambi conta come risposta uguale. Come il sito, si guardano solo le affermazioni
    che possono entrare nel quiz: verificate e con una voce per ogni partito. Una bozza,
    o un partito ritardatario senza ancora la voce, non spezza una riga.
    """
    pubblicabili = sorted((slug, a) for slug, a in affermazioni.items() if a.get("stato") == "verificata"
                          and all(_risposta(a, p) is not None for p in partiti))

    def fonti(partito):
        return tuple(sorted(i for i, y in fonti_yaml.items() if y.get("elezione") == elezione
                            and y.get("tipo") in TIPI_QUIZ and partito in (y.get("partiti") or [])))

    def firma(partito):
        return fonti(partito), tuple(_risposta(a, partito) for _, a in pubblicabili)

    per_firma = {}
    for partito in sorted(partiti):
        per_firma.setdefault(firma(partito), []).append(partito)
    return sorted(per_firma.values())


def _risposta(a, partito):
    """`accordo`, `disaccordo`, `assente`, oppure None se la chiave manca o non è una mappa."""
    r = (a.get("risposte") or {}).get(partito)
    return r.get("risposta") if isinstance(r, dict) else None


def _id_delle_citazioni(elezione, partito, tema):
    """Gli `id` delle citazioni della scheda, oppure None se la scheda non c'è o non si legge."""
    p = schede.percorso(elezione, partito, tema)
    if not p.exists():
        return None
    try:
        fronte, _ = schede.leggi(p)
    except (ValueError, yaml.YAMLError):
        return None  # lo dice già la verifica delle schede
    return {c.get("id") for c in fronte.get("citazioni") or [] if isinstance(c, dict)}


def _errori_affermazione(a, elezione, temi, partiti):
    """Gli incroci di un'affermazione con temi, partiti del quiz e schede."""
    e = []
    if a.get("elezione") != elezione:
        e.append(f"elezione {a.get('elezione')} diversa dalla cartella {elezione}")
    tema = a.get("tema")
    if tema not in temi:
        e.append(f"tema {tema} inesistente")
    elif a.get("sotto_questione") not in temi[tema]:
        e.append(f"sotto-questione «{a.get('sotto_questione')}» non è del tema {tema}")
    risposte = a.get("risposte") or {}
    for partito, r in sorted(risposte.items()):
        if partito not in partiti:
            e.append(f"{partito} non è un partito del quiz {elezione}: nessun programma, "
                     "programma esteso o accordo di coalizione")
            continue
        if tema not in temi or not isinstance(r, dict) or r.get("risposta") == ASSENTE:
            continue
        scheda = f"schede/{elezione}/{partito}/{tema}.md"
        citazioni = _id_delle_citazioni(elezione, partito, tema)
        if citazioni is None:
            e.append(f"{partito}: manca la scheda {scheda}")
        elif r.get("citazione") not in citazioni:
            e.append(f"{partito}: la citazione {r.get('citazione')} non è in {scheda}")
    date = {r.get("risposta") for r in risposte.values() if isinstance(r, dict)} - {ASSENTE}
    if not AFFERMAZIONI_UNANIMI_AMMESSE and len(date) == 1:
        e.append(f"unanime, chi risponde dice {date.pop()}: serve almeno un accordo e un disaccordo")
    return e


def _nome(riga):
    return ", ".join(riga)


def _errori_righe_che_rispondono(a, righe_del_quiz):
    """Almeno MINIMO_RIGHE_CHE_RISPONDONO righe rispondono accordo o disaccordo."""
    rispondono = [r for r in righe_del_quiz if _risposta(a, r[0]) in ("accordo", "disaccordo")]
    if len(rispondono) >= MINIMO_RIGHE_CHE_RISPONDONO:
        return []
    return [f"rispondono {len(rispondono)} righe del quiz su {len(righe_del_quiz)}, ne servono almeno "
            f"{MINIMO_RIGHE_CHE_RISPONDONO}"]


def _errori_insieme(affermazioni, righe_del_quiz):
    """Ordine, alternanza dei temi, affermazioni per tema e risposte per riga, su tutte le affermazioni."""
    e = []
    per_ordine = {}
    for slug, a in affermazioni.items():
        per_ordine.setdefault(a.get("ordine"), []).append(slug)
    for ordine, slug in sorted(per_ordine.items(), key=lambda x: str(x[0])):
        if len(slug) > 1:
            e.append(f"ordine {ordine} ripetuto ({', '.join(sorted(slug))})")
    mancanti = [n for n in range(1, len(affermazioni) + 1) if n not in per_ordine]
    if mancanti:
        e.append(f"ordine senza {', '.join(map(str, mancanti))}: deve andare da 1 a {len(affermazioni)}")

    in_ordine = sorted(((a.get("ordine"), a.get("tema")) for a in affermazioni.values()
                        if isinstance(a.get("ordine"), int)))
    for (o1, t1), (o2, t2) in zip(in_ordine, in_ordine[1:]):
        if t1 == t2:
            e.append(f"due affermazioni di {t1} di seguito (ordine {o1} e {o2})")

    # Copertura per tema ed equilibrio per riga si contano sulle affermazioni verificate,
    # le sole che il quiz pubblica: una bozza è ancora una candidata.
    verificate = {slug: a for slug, a in affermazioni.items() if a.get("stato") == "verificata"}
    per_tema = {}
    for slug, a in verificate.items():
        per_tema.setdefault(a.get("tema"), []).append(slug)
    for tema, slug in sorted(per_tema.items(), key=str):
        if len(slug) > AFFERMAZIONI_PER_TEMA:
            e.append(f"{len(slug)} affermazioni verificate di {tema} ({', '.join(sorted(slug))}), "
                     f"al massimo {AFFERMAZIONI_PER_TEMA} per tema")

    # Finché non c'è nessuna affermazione verificata, la regola per riga non si applica.
    n = len(verificate)
    minimo = max(n // DIVISORE_DEL_QUARTO + 1, MINIMO_RISPOSTE_PER_RIGA)
    for riga in righe_del_quiz if verificate else []:
        date = [_risposta(a, riga[0]) for a in verificate.values()]
        accordi, disaccordi = date.count("accordo"), date.count("disaccordo")
        if accordi + disaccordi < minimo:
            e.append(f"{_nome(riga)} risponde a {accordi + disaccordi} affermazioni verificate su {n}, ne "
                     f"servono almeno {minimo}: più di un quarto e almeno {MINIMO_RISPOSTE_PER_RIGA}")
        if accordi == 0 or disaccordi == 0:
            e.append(f"{_nome(riga)} ha {accordi} accordi e {disaccordi} disaccordi, "
                     "serve almeno uno di ciascuno")
    return e


def verifica(temi, fonti_yaml):
    """Errori delle affermazioni, {percorso relativo: [errori]}; vuoto se va tutto bene.

    `temi` è {id del tema: sotto-questioni}. Gli errori sull'insieme di un'elezione
    stanno sotto `quiz/<elezione>`. Un'elezione senza affermazioni non ha errori.
    """
    base = cartella()
    esito = {}
    for c in sorted(p for p in base.glob("*") if p.is_dir()) if base.exists() else []:
        try:
            elezione = int(c.name)
        except ValueError:
            esito[f"quiz/{c.name}"] = ["la cartella deve essere l'anno dell'elezione"]
            continue
        partiti = partiti_del_quiz(fonti_yaml, elezione)
        affermazioni, errori = {}, {}
        for p in sorted(c.glob("*.yaml")):
            nome = f"quiz/{c.name}/{p.name}"
            try:
                a = yaml.safe_load(p.read_text(encoding="utf-8"))
            except yaml.YAMLError as ex:
                esito[nome] = [f"YAML non valido: {ex}"]
                continue
            if not isinstance(a, dict):
                esito[nome] = ["file vuoto o senza campi"]
                continue
            affermazioni[p.stem] = a
            errori[nome] = _errori_affermazione(a, elezione, temi, partiti)
        righe_del_quiz = righe(affermazioni, partiti, fonti_yaml, elezione)
        for slug, a in affermazioni.items():
            nome = f"quiz/{c.name}/{slug}.yaml"
            errori[nome] = errori[nome] + _errori_righe_che_rispondono(a, righe_del_quiz)
        esito |= {nome: e for nome, e in errori.items() if e}
        e = _errori_insieme(affermazioni, righe_del_quiz) if affermazioni else []
        if e:
            esito[f"quiz/{c.name}"] = e
    return esito
