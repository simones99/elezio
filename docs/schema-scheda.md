# Schema dati: schede, partiti, documenti fonte, temi

Ultimo aggiornamento: 18 dicembre 2026 (`anche_in` della citazione, #132). Prima: 17 dicembre 2026 (livello "lista comune", cerchio vuoto della mappa, citazioni illeggibili, #42), 7 dicembre 2026 (registro delle correzioni, #54), 13 novembre 2026 (contrassegno di un partito senza deposito, `fonte` dell'inclusione per parlamentari) e 27 ottobre 2026 (temi, campi della fonte per la pipeline, `id` delle citazioni e `sigla` dei partiti per il quiz). Decisioni di fondo in [ADR 0004](adr/0004-schema-dati-della-scheda.md); termini in [GLOSSARY.md](../GLOSSARY.md). Questo file è la vista campo per campo e cambia più spesso dell'ADR.

## Layout dei file

```
contenuti/
├── temi.yaml                         # i 12 temi, ordine di presentazione
├── partiti/<partito>.yaml            # un file per partito
├── fonti/<fonte>.yaml                # un file per documento fonte
├── schede/<elezione>/<partito>/<tema>.md   # una scheda per file
└── correzioni.yaml                   # registro delle correzioni, una lista
```

Esempio: `contenuti/schede/2022/pd/sanita.md`. Gli identificatori nei percorsi sono gli slug stabili definiti nei file dei partiti, delle fonti e dei temi. Niente accenti né spazi negli slug.

## Scheda (`schede/<elezione>/<partito>/<tema>.md`)

Markdown con frontmatter YAML. Il frontmatter porta i campi strutturati, il corpo è la sintesi.

| Campo | Obbligatorio | Tipo | Note |
| --- | --- | --- | --- |
| `partito` | sì | slug | Deve coincidere con la cartella. |
| `tema` | sì | slug | Deve coincidere con il nome del file. |
| `elezione` | sì | intero (2022, 2027) | Deve coincidere con la cartella. |
| `posizione` | sì | `dichiarata` \| `assente` | Nessun altro valore. |
| `titolo` | se dichiarata | stringa, una riga | Cosa propone il partito, in parole semplici. Vuoto se assente. |
| `citazioni` | se dichiarata, almeno 1 | lista | Vedi sotto. Vuota se assente. Totale parole di tutte le citazioni: massimo 300. |
| `stato` | sì | `bozza` \| `verificata` \| `contestata` | Si pubblicano solo `verificata` e `contestata` (con avviso). |
| `verificata_il` | se stato ≠ bozza | data ISO | Data dell'ultima verifica del revisore. |
| `revisore` | se stato ≠ bozza | stringa | Handle GitHub del revisore. |
| `aggiornata_il` | sì | data ISO | Ultima modifica al contenuto. |
| `bozza_da` | no | oggetto `{modello, prompt}` | Modello LLM e versione del prompt che ha generato la bozza. Pubblicato nella pagina metodologia. Assente se scritta a mano. Non dice chi ha modificato la scheda dopo la bozza: lo dicono le `note`. |
| `note` | no | stringa | Note interne del revisore e della pipeline. Non pubblicate. Sono frasi, con iniziale maiuscola e punto finale, separate da uno spazio; ognuna comincia con un'etichetta: «Da controllare:» per un problema aperto, con il numero del ticket se c'è («Da controllare (#46):»), «Sintesi modificata con IA (Claude), approvata dal revisore (#47):» e simili per una correzione. L'etichetta dice chi ha scritto il testo, non solo chi lo ha approvato: vedi [Chi ha scritto una correzione](#chi-ha-scritto-una-correzione). La pipeline scrive sempre «Da controllare:», senza numero. `pipeline verifica` controlla maiuscola e punto finale (#93). |

Corpo del file: la sintesi, da 2 a 5 frasi in prosa semplice. Se la posizione è assente, il corpo dice che il documento fonte del partito non tratta il tema; il sito mostra lo stesso testo per tutte le schede assenti.

### Chi ha scritto una correzione

Una correzione dopo la bozza ha due ruoli, e la nota li nomina tutti e due: chi ha scritto il testo e chi lo ha approvato.

- **Scritta da un modello:** «Sintesi modificata con IA (Claude), approvata dal revisore (#47):». Vale anche se il revisore ha chiesto la modifica e ha controllato ogni frase. Per altre parti cambia solo l'inizio: «Titolo e sintesi modificati con IA (Claude), approvati dal revisore (#47):», «Citazione di pagina 6 rimessa con IA (Claude) dal testo estratto (#46):».
- **Scritta da un modello, senza un'approvazione registrata del testo:** «Titolo e sintesi modificati con IA (Claude) su richiesta del revisore (#47):». Quando il revisore ha riletto e approvato il testo, l'etichetta diventa quella sopra.
- **Scritta dal revisore:** «Sintesi corretta a mano (#46):». «A mano» si usa solo quando il testo lo ha scritto una persona.

Le note del 2022 dicevano «a mano» anche per i testi scritti da Claude. Sono state corrette il 21 dicembre 2026, cercando nelle sessioni di lavoro chi aveva scritto ogni testo. Di alcuni testi la sessione non è stata trovata, e la nota non dice che li ha scritti Claude: le correzioni del 7 dicembre a Fisco del centrodestra e a Sanità del M5S, che dicono ancora «a mano», la Legge 40 in Famiglia di +Europa (17 dicembre) e le aggiunte per il quiz del 21 dicembre (#51).

### Citazione

| Campo | Obbligatorio | Note |
| --- | --- | --- |
| `id` | se citata dal quiz | Slug stabile, unico nella scheda. Le risposte del partito nel quiz puntano a questo `id` (vedi `docs/quiz.md`). |
| `fonte` | sì | Slug di un documento fonte che elenca questo partito tra i `partiti` e ha la stessa `elezione` della scheda. |
| `pagina` | sì | Numero di pagina del PDF ufficiale (intero, oppure intervallo `12-13`). |
| `sotto_questione` | no | Una delle `sotto_questioni` del tema della scheda in `contenuti/temi.yaml`, scritta identica. Una sola per citazione: un pezzo che ne tocca due si divide in due citazioni se ognuna si capisce da sola, altrimenti resta intero con la sotto-questione della proposta raccontata nella sintesi (#102). Assente se la citazione appartiene al tema ma a nessuna sotto-questione: il sito la mette nella riga "Altro nel tema" della mappa. La propone la pipeline, la conferma il revisore. `pipeline verifica` controlla che il valore sia del tema (#42). |
| `anche_in` | no | Il tema di un'altra scheda dello stesso partito che cita lo stesso testo, quando la proposta è davvero di tutti e due i temi (#132). Va su tutte e due le citazioni, ciascuna con il tema dell'altra. Senza, due citazioni con 8 parole di fila in comune in temi diversi fanno fallire `pipeline verifica` ([pipeline.md](pipeline.md#citazioni-sovrapposte-in-più-temi)). Lo decide il revisore. |
| `testo` | sì | Testo alla lettera dal documento. La pipeline verifica che esista nel testo estratto della fonte. |

Non esiste uno stato per una citazione in attesa di verifica (#42). Se l'OCR ha reso illeggibile un passaggio, il dubbio si risolve prima di verificare la scheda, e finché resta aperto la scheda è una `bozza` ([pipeline.md](pipeline.md#correzioni-ocr)).

Regola sulle fonti multiple: se il partito ha un programma depositato che copre il tema, si cita quello. Il programma esteso e il documento programmatico si citano solo per i temi che il depositato non copre.

### Campi derivati in build, mai scritti nei file

- **Livello della posizione**: dipende da quanti partiti elenca la fonte citata e dal suo `tipo` (#42). Il sito lo mostra al lettore.
  - un solo partito: "Partito";
  - più partiti e `tipo: accordo_coalizione`: "Coalizione" (centrodestra 2022);
  - più partiti e qualsiasi altro tipo: "Lista comune con" e il nome degli altri partiti, per esempio "Lista comune con Italia Viva" sulle schede di Azione.

  Se partiti di liste diverse depositano lo stesso testo, la fonte si registra come `accordo_coalizione`.
- **Tipo di documento della posizione**: il `tipo` della fonte citata (programma, programma esteso, accordo di coalizione, documento programmatico). Il sito lo mostra al lettore.
- **Superata**: vera se esiste una scheda dello stesso partito e tema per una elezione successiva. Il sito la mostra con il link alla scheda più recente.
- **Punto della mappa "chi parla di cosa"**: pieno per un partito e una sotto-questione se almeno una citazione della scheda ha quella `sotto_questione`, altrimenti vuoto. Il cerchio vuoto dice "nessuna proposta", e prima di verificare la scheda il revisore lo controlla nel testo estratto ([pipeline.md](pipeline.md#revisione), #42).

## Partito (`partiti/<partito>.yaml`)

| Campo | Obbligatorio | Note |
| --- | --- | --- |
| `id` | sì | Slug stabile, mai cambiato dopo la creazione (es. `fdi`, `pd`, `m5s`, `lega`, `fi`, `avs`, `azione`, `iv`, `piu-europa`, `futuro-nazionale`). |
| `nome` | sì | Nome corrente. |
| `sigla` | sì | Sigla corrente (es. FdI, PD, M5S), usata nel quiz e nei confronti. |
| `nomi_precedenti` | no | Lista di `{nome, fino_al}`. |
| `alias` | no | Lista di nomi alternativi e sigle usati per riconoscere il partito nei documenti. |
| `logo` | sì | Percorso del contrassegno preso dalla sezione Elezioni trasparenti del Ministero. Un partito senza deposito (Futuro Nazionale) usa quello del suo sito ufficiale, con la provenienza in `contenuti/partiti/loghi/README.md`. Non coperto dalla licenza dei dati. |
| `sito` | sì | URL ufficiale. |
| `inclusione` | sì | Oggetto `{via, verificata_il, fonte}`. `via` è `percentuale` (più del 2 percento alle ultime politiche) oppure `parlamentari` (almeno 5 in carica che dichiarano l'appartenenza). `fonte` è l'URL della pagina usata per la verifica: i risultati ufficiali per `percentuale`; per `parlamentari` la pagina del partito che elenca i suoi parlamentari, incrociata con l'elenco di Camera o Senato, citato nel commento del file. |

## Documento fonte (`fonti/<fonte>.yaml`)

| Campo | Obbligatorio | Note |
| --- | --- | --- |
| `id` | sì | Slug, es. `2022-pd-programma`, `2022-cdx-accordo`, `2026-futuro-nazionale-programmatico`. |
| `titolo` | sì | Titolo del documento come appare sul frontespizio. |
| `tipo` | sì | `programma` \| `programma_esteso` \| `accordo_coalizione` \| `documento_programmatico`. |
| `elezione` | sì | Elezione di riferimento. Un documento si usa solo per l'elezione per cui è scritto (#42): il documento programmatico di Futuro Nazionale del 24 agosto 2026 è del 2027, non della beta 2022. |
| `partiti` | sì | Lista di slug dei partiti che condividono il documento. Un solo elemento per un programma di partito, tre per l'accordo di centrodestra 2022. |
| `url` | sì | URL della copia ufficiale (Ministero per i depositati, sito del partito per gli estesi). Il PDF non viene ridistribuito. |
| `hash` | sì | SHA-256 del PDF al momento dell'acquisizione. |
| `acquisito_il` | sì | Data dell'acquisizione. |
| `archivio` | no | URL della copia su Wayback Machine o archivio equivalente. |
| `pagine` | sì | Numero di pagine del PDF. |
| `testo_estratto` | sì | Percorso del testo estratto (OCR se la copia depositata è una scansione), usato dalla pipeline per verificare le citazioni. Non pubblicato. |
| `data_documento` | no | Data riportata sul documento, se presente. |
| `copie_equivalenti` | no | Lista di `{url, hash, partito}` per le altre copie depositate dello stesso documento (es. le copie Lega e FI dell'accordo di centrodestra 2022). Prova di deposito; la numerazione di pagina valida è solo quella della copia canonica in `url`. |
| `ocr` | se scansione | `mistral-ocr` \| `tesseract`. Come è stato prodotto il testo estratto quando la copia canonica è una scansione. Conta come scansione anche un PDF con uno strato OCR incorporato: lo strato non si usa come testo estratto. Nessun OCR con modello generativo (ADR 0005). |
| `ocr_versione` | no | Versione del motore OCR, quando è nota: per Tesseract versione e lingua (es. `tesseract 5.3.0 ita`), per Mistral OCR l'id del modello se l'API lo restituisce. |

## Tema (`temi.yaml`)

Lista ordinata di 12 oggetti `{id, nome, definizione, sotto_questioni, dentro, altrove}`. L'ordine nel file è l'ordine di presentazione sul sito. `sotto_questioni` è la lista fissa (3-6 voci) che guida sintesi, titolo e quiz; `dentro` e `altrove` sono esempi di proposte che rientrano nel tema e di proposte simili che stanno in un altro tema, usati come precedenti per la regola "decide lo strumento che cambia". Nomi, definizioni e confini sono decisi dal ticket [I 12 temi di v1](https://github.com/simones99/elezio/issues/5); il file è [`contenuti/temi.yaml`](../contenuti/temi.yaml).

## Registro delle correzioni (`correzioni.yaml`)

Deciso in [#54](https://github.com/simones99/elezio/issues/54). Una lista YAML, una voce per ogni modifica fatta a una scheda dopo la pubblicazione; si aggiunge in fondo, nella stessa PR della correzione. Il sito la pubblica in `/correzioni/`, dalla voce più recente. Finché non c'è nessuna correzione il file contiene la lista vuota `[]`, e la pagina dice che nessuna scheda è stata corretta.

| Campo | Obbligatorio | Note |
| --- | --- | --- |
| `data` | sì | Data ISO (`2027-01-20`) del giorno in cui la scheda corretta è pubblicata. Deve esistere: `2027-02-30` non passa. |
| `scheda` | sì | `<elezione>/<partito>/<tema>`, come il percorso in `schede/`. La scheda deve esistere. |
| `motivo` | sì | Cosa era sbagliato e cosa è cambiato, in una o due frasi. Pubblicato. |
| `segnalazione` | no | URL della segnalazione da cui nasce la correzione, di solito una issue. |

```yaml
- data: 2027-01-20
  scheda: 2022/pd/sanita
  motivo: >-
    La sintesi presentava come proposta un aumento del Fondo sanitario già fatto
    dal partito al governo; ora dice solo ciò che la citazione sostiene.
  segnalazione: https://github.com/simones99/elezio/issues/123
```

Il registro non è una collezione di Astro: lo legge `astro.config.mjs` (`sito/src/lib/correzioni.mjs`) e lo passa alla pagina, perché il loader di Astro su un YAML scritto male darebbe un registro vuoto invece di fermarsi. La build si ferma se il file manca o non è una lista, se una voce ha un campo mancante, in più o scritto male, una data inesistente o una scheda che non esiste. Riguarda solo le schede: non va confuso con il registro della classificazione e con le correzioni OCR, che sono documenti di lavoro della pipeline (GLOSSARY.md).

## Vincoli verificati in build

- Per ogni partito, tema ed elezione esiste al massimo una scheda; per un'elezione sono i partiti con almeno una fonte di quell'elezione per 12 temi (beta 2022: 9 partiti, 108 schede).
- Ogni scheda `dichiarata` ha almeno una citazione; ogni scheda `assente` ne ha zero e non ha titolo.
- Ogni citazione punta a una fonte che include il partito della scheda e ha la stessa elezione.
- Ogni testo di citazione esiste nel testo estratto della fonte indicata.
- Le citazioni di una scheda non superano le 300 parole in totale.
- Lo stesso testo citato in due temi dello stesso partito porta `anche_in` in tutte e due le citazioni (`pipeline verifica`, #132).
- Ogni partito in `partiti/` ha `inclusione` compilata; non si pubblicano schede di partiti senza inclusione.
- Non si pubblicano schede in stato `bozza`.
- Ogni voce del registro delle correzioni ha data valida, scheda esistente e motivo.
