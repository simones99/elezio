# elezio

I programmi elettorali dei partiti italiani, per tema, in linguaggio semplice e sempre con la citazione testuale e la pagina del documento depositato. Con un confronto tra partiti e, più avanti, un quiz di orientamento.

**Sito: [elezio.pages.dev](https://elezio.pages.dev)** · [In English](#in-english)

## Stato

Online con i programmi delle politiche 2022:

- 108 schede verificate, 9 partiti per 12 temi, ognuna con le sue citazioni;
- [confronto](https://elezio.pages.dev/confronto/sanita/) tra due o tre partiti sullo stesso tema;
- una [pagina per partito](https://elezio.pages.dev/partiti/), con il documento fonte e il criterio di inclusione;
- [metodologia](https://elezio.pages.dev/metodologia/) e [registro delle correzioni](https://elezio.pages.dev/correzioni/) pubblici.

Il quiz non è ancora attivo: si accende con almeno 10 affermazioni verificate, e i testi sono da scrivere. I programmi 2027 entrano appena il Ministero dell'Interno li pubblica. Tempi e fasi in [docs/ROADMAP.md](docs/ROADMAP.md), decisioni aperte e chiuse nella [Mappa: elezio v1](https://github.com/simones99/elezio/issues/1).

## Come funziona

- **Fonte**: la copia del programma depositata al Ministero dell'Interno (sezione Elezioni trasparenti), registrata con URL e hash.
- **Nessuna posizione senza citazione**: ogni posizione attribuita a un partito ha almeno una citazione testuale con pagina, e la build verifica che il testo esista davvero nel documento ([ADR 0003](docs/adr/0003-nessuna-posizione-senza-citazione.md)).
- **Revisione umana**: un modello linguistico prepara le bozze, il maintainer le verifica una per una prima della pubblicazione. Modelli e prompt sono versionati e pubblici ([docs/pipeline.md](docs/pipeline.md)).
- **Sito statico**: nessun backend, nessun account; il quiz, quando sarà attivo, si calcola nel browser e le risposte non lasciano il dispositivo ([ADR 0001](docs/adr/0001-sito-statico-senza-backend.md)).

## Documenti

- [docs/VISION.md](docs/VISION.md): perché, per chi, cosa c'è in v1.
- [GLOSSARY.md](GLOSSARY.md): i termini del dominio (scheda, posizione, citazione, tema...).
- [docs/schema-scheda.md](docs/schema-scheda.md), [docs/quiz.md](docs/quiz.md), [docs/stack.md](docs/stack.md), [docs/playbook-fase-2.md](docs/playbook-fase-2.md).
- [docs/adr/](docs/adr/): le scelte difficili e il loro perché.
- [PRODUCT.md](PRODUCT.md) e [DESIGN.md](DESIGN.md): prodotto e sistema visivo.

## Segnalazioni e contributi

Hai trovato un errore in una scheda? Apri una [segnalazione](https://github.com/simones99/elezio/issues/new?template=segnalazione.yml) o, senza account GitHub, [scrivi una email](https://elezio.pages.dev/segnala/). Per contribuire leggi [CONTRIBUTING.md](CONTRIBUTING.md) e il [codice di condotta](CODE_OF_CONDUCT.md).

## Licenze

Codice sotto [AGPL-3.0](LICENSE). Contenuti editoriali in `contenuti/` sotto [CC BY-SA 4.0](contenuti/LICENSE), esclusi le citazioni dei documenti fonte e i contrassegni dei partiti. Componenti di terze parti in [CREDITS.md](CREDITS.md), avvisi in [NOTICE](NOTICE).

## In English

elezio makes Italian party manifestos readable: by topic, in plain language, always with the verbatim quote and the page of the document each party filed with the Ministry of the Interior. The site is in Italian.

- **Live now:** the 2022 general election, with 108 human-reviewed entries (9 parties, 12 topics) and a side-by-side comparison of two or three parties.
- **No position without a quote:** the CI checks that every quote exists word for word, on the stated page, in the text extracted from the filed document.
- **Human review:** a language model drafts, the maintainer checks every entry before publication. Prompts and models are versioned in this repository.
- **Not live yet:** the voting advice quiz. The 2027 manifestos will be added once the Ministry publishes them.
- **Built with:** a static Astro site, a Python pipeline and Playwright tests, with no backend and no accounts.

Code is under AGPL-3.0, editorial content under CC BY-SA 4.0 (party quotes and logos excluded).
