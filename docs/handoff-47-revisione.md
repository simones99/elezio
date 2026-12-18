# Handoff: revisione delle schede 2022 (#47)

Ricostruito il 18 dicembre 2026 da git log, issue #47 e stato delle schede, dopo la perdita dell'handoff originale (era solo in chat). Non contiene ragionamenti della sessione di ieri che non lascino traccia nel repo.

## Dove siamo

Il ticket #47 porta a verificata le 108 schede della beta 2022, una PR per documento fonte.

| Fonte | Schede | Stato |
|---|---|---|
| `2022-cdx-accordo` (FdI, Lega, FI) | 36 | verificata, unita (PR #123) |
| `2022-m5s-programma` | 12 | verificata, unita (PR #125) |
| `2022-piu-europa-programma` | 12 | verificata, in PR (`task/47-revisione-piu-europa`, dopo simones99/elezio-fonti#3) |
| `2022-azione-iv-programma` | 24 | solo Sanità verificata (#114), 11 per partito in bozza |
| `2022-pd-programma` | 12 | verificata, in PR (`task/47-revisione-pd`, dopo simones99/elezio-fonti#2) |
| `2022-avs-programma` | 12 | 11 verificate, in PR (`task/47-revisione-avs`); Casa in bozza, citazioni oltre le 300 parole |

Le verifiche di Sanità vengono dalla cronometrata di #38/#61, fatta l'11 dicembre.

## Lavoro in corso, non unito

Due branch, pushati ma senza PR. Vanno uniti **in quest'ordine**:

1. `elezio-fonti`, branch `task/47-correzioni-ocr-piu-europa`
   - `1ee9dfa`: +Europa, corretti gli errori OCR «Farmaco di comunità» ed «eminenti» (`testo/2022-piu-europa-programma.txt`, `.correzioni-ocr.yaml`, `lavoro/.../passaggi.jsonl`).
   - `db3c514`: strumenti di revisione in `lavoro/revisione/`: `affianco.py` (server locale con scansione e citazione evidenziata), `posizioni.py` (seconda lettura OCR di macOS via `righe.swift`), `genera.py`, test.
2. `elezio`, branch `task/47-revisione-piu-europa`
   - `772227f`: +Europa, Immigrazione e Famiglia verificate, senza i frammenti sul voto UE e con la riforma della Legge 40. Dipende dalle correzioni OCR del punto 1: nel messaggio di commit si legge «Farmacie di comunità» ed «embrioni».
   - Questo file di handoff.

Nota: i due messaggi di commit sono coerenti. In `testo/2022-piu-europa-programma.correzioni-ocr.yaml` l'OCR dava «eminenti» (p. 13) e la correzione è «embrioni»; per p. 12 «Farmaco di comunità» diventa «Farmacie di comunità».

## Come si lavora

Checklist in `docs/pipeline.md`. Per ogni coppia fonte-tema:

- classificazione dei passaggi (assegnati e scartati) e verifica delle citazioni contro il PDF;
- titolo e sintesi frase per frase: devono dire solo ciò che dicono le citazioni;
- cronometro con tempi separati di classificazione e scheda (budget 10 minuti per scheda, #61);
- commento sul ticket #47 con tempi, falsi positivi, proposte perse, correzioni.

Strumento attuale, dal repo `elezio-fonti`:

```
../elezio/pipeline/.venv/bin/python lavoro/revisione/affianco.py ../elezio 2022-piu-europa-programma
```

Poi `http://127.0.0.1:4747/`. Serve un Mac con `swiftc`. Le pipeline sono in `elezio/pipeline/` (venv `.venv`; va ricreato sull'altro pc).

## Cose che non passano da git

- **Risposte di revisione**: `~/.elezio-revisione/2022-piu-europa-programma/risposte/` contiene `famiglia.json` e `immigrazione.json`, più `righe-cb12a1adaeb2.json` (cache della seconda lettura OCR). Restano sul pc di ieri. Le due schede sono già verificate e nel commit `772227f`, quindi serve copiarle solo per consultare il riepilogo.
- **PDF**: `elezio-fonti/pdf` pesa 58 MB ed è nel repo privato; sull'altro pc basta clonare `elezio-fonti`.
- `__pycache__` in `elezio-fonti/lavoro/revisione/` non è tracciato: lasciarlo fuori.

## Prossimi passi

1. Unire `elezio-fonti` (OCR e strumenti), poi `elezio`.
2. Spuntare +Europa in #47 solo quando le 12 schede sono verificate. Restano 9 temi in bozza (`grep -l 'stato: bozza' contenuti/schede/2022/piu-europa/*.md`).
3. Poi Azione-IV, PD, AVS, nell'ordine che si preferisce.
4. Portare nei prompt delle bozze (#102) le osservazioni raccolte in revisione, sono nei commenti di #47:
   - citare la proposta insieme al titolo del gruppo («in merito a …») quando senza il titolo non si capisce, mai il titolo da solo (+Europa);
   - le sezioni sbagliate nei passaggi di Azione-IV («ECONOMIA CIRCOLARE» al posto di «SANITÀ», passaggi 0119-0131 e 0117-0118) arrivano al prompt di sintesi.
5. Da ricontrollare, segnato nei commenti: il passaggio 0160 di M5S (p. 19, senza temi) parla del sistema museale, non di sanità.
6. Scrivere in `docs/pipeline.md` il tempo medio per scheda e confrontarlo col budget di 10 minuti (criterio di #61).

## Regole del progetto

- Nessuna posizione senza citazione (ADR 0003).
- Controllare i commenti su PR e issue prima di unire; se ci sono, discuterli prima.
- Skill del progetto: Matt Pocock; issue tracker su GitHub (`docs/agents/issue-tracker.md`), label `ready-for-coding` e `needs-action`.
