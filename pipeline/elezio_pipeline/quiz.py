"""Controlli incrociati sulle affermazioni del quiz (docs/quiz.md, «Controlli»).

Percorso: `contenuti/quiz/<elezione>/<affermazione>.yaml`. Forma e campi del singolo
file li controlla lo schema zod del sito; qui stanno gli incroci con temi, fonti e
schede e i controlli sull'insieme delle affermazioni di un'elezione. Le regole di
pubblicazione (stato verificato, risposta di tutti i partiti, almeno 20 affermazioni)
le applica il sito in build, in `sito/src/lib/quiz/regole.ts`.
"""

import yaml

from . import config, schede
from .matrice import TIPI_QUIZ

# Criteri di formulazione 3 e 4 di docs/quiz.md: ogni riga del quiz ha almeno 6 accordi e
# 6 disaccordi (con 24 affermazioni, tra 6 e 18 accordi), e nessuna affermazione è unanime.
# Unico punto dove cambiarli.
MINIMO_ACCORDI_PER_RIGA = 6
MINIMO_DISACCORDI_PER_RIGA = 6
AFFERMAZIONI_UNANIMI_AMMESSE = False


def cartella():
    return config.contenuti() / "quiz"


def partiti_del_quiz(fonti_yaml, elezione):
    """I partiti con un programma, un programma esteso o un accordo di coalizione per l'elezione."""
    return {p for y in fonti_yaml.values()
            if y.get("elezione") == elezione and y.get("tipo") in TIPI_QUIZ for p in y.get("partiti") or []}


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
        if tema not in temi or not isinstance(r, dict):
            continue
        scheda = f"schede/{elezione}/{partito}/{tema}.md"
        citazioni = _id_delle_citazioni(elezione, partito, tema)
        if citazioni is None:
            e.append(f"{partito}: manca la scheda {scheda}")
        elif r.get("citazione") not in citazioni:
            e.append(f"{partito}: la citazione {r.get('citazione')} non è in {scheda}")
    date = {r.get("risposta") for r in risposte.values() if isinstance(r, dict)}
    if not AFFERMAZIONI_UNANIMI_AMMESSE and len(date) == 1 and len(risposte) > 1:
        e.append(f"unanime, tutti i partiti rispondono {date.pop()}")
    return e


def _errori_insieme(affermazioni, partiti):
    """Ordine, alternanza dei temi, sotto-questioni e accordi per riga, su tutte le affermazioni."""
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

    per_questione = {}
    for slug, a in affermazioni.items():
        per_questione.setdefault((a.get("tema"), a.get("sotto_questione")), []).append(slug)
    for (_, questione), slug in sorted(per_questione.items(), key=str):
        if len(slug) > 1:
            e.append(f"due affermazioni su «{questione}» ({', '.join(sorted(slug))})")

    # I partiti di un raggruppamento danno le stesse risposte, quindi contare per partito
    # dà lo stesso esito che contare per riga del quiz.
    for partito in sorted(partiti):
        date = [(a.get("risposte") or {}).get(partito) for a in affermazioni.values()]
        date = [r.get("risposta") for r in date if isinstance(r, dict)]
        accordi, disaccordi = date.count("accordo"), date.count("disaccordo")
        if accordi < MINIMO_ACCORDI_PER_RIGA or disaccordi < MINIMO_DISACCORDI_PER_RIGA:
            e.append(f"{partito} ha {accordi} accordi e {disaccordi} disaccordi, ne servono almeno "
                     f"{MINIMO_ACCORDI_PER_RIGA} e {MINIMO_DISACCORDI_PER_RIGA}")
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
        affermazioni = {}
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
            e = _errori_affermazione(a, elezione, temi, partiti)
            if e:
                esito[nome] = e
        e = _errori_insieme(affermazioni, partiti) if affermazioni else []
        if e:
            esito[f"quiz/{c.name}"] = e
    return esito
