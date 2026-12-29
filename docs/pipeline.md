# Pipeline: dal documento fonte alle schede verificate

Ultimo aggiornamento: 26 dicembre 2026 (la lettura del maintainer nel secondo giro di #102 non era cieca; prima, lo stesso giorno: prompt `bozza-v4.md` adottato dopo la misura, secondo caso di risposta troncata al secondo tentativo, #102 e #169; prima, 18 dicembre 2026: citazioni sovrapposte ammesse solo con `anche_in`, errore della verifica, prompt `bozza-v3.md`, #132; prima, 17 dicembre 2026: passaggi illeggibili e sotto-questioni senza proposta nella revisione, #42; prima, 11 dicembre 2026: titoli maiuscoli di una sola parola nei PDF con testo nativo, #115; prima, 7 dicembre 2026: costo dell'OCR 2022 sommato dai log, #54; prima, 1 dicembre 2026: il difetto della citazione non trovata dice dove si stacca dal testo, #101; prima, controlli sulla sintesi e sulle citazioni sovrapposte in più temi, #92). Decisioni di fondo in [ADR 0005](adr/0005-pipeline-da-programma-a-schede.md); termini in [GLOSSARY.md](../GLOSSARY.md); schema dei file in [schema-scheda.md](schema-scheda.md). Questo file è la vista operativa e cambia a ogni run: modelli, prompt, comandi, costi, checklist. Deciso nel ticket [Pipeline da programma a schede verificate](https://github.com/simones99/elezio/issues/9).

## Passi

| # | Passo | Input | Output | Serve un LLM |
| --- | --- | --- | --- | --- |
| 1 | Acquisizione | URL ufficiale | PDF nel repo privato, SHA-256, copia Wayback, YAML fonte in bozza | no |
| 2 | Estrazione testo | PDF | testo estratto con marcatori di pagina (`pdfplumber` o `pypdf`) | no |
| 3 | OCR | PDF scansionato, anche con strato OCR incorporato | testo estratto (Mistral OCR, una pagina per chiamata; ripiego senza chiave: Tesseract `ita` in Docker) | no (Mistral OCR vuole la chiave, Tesseract no) |
| 4 | Segmentazione | testo estratto | passaggi (paragrafo, pagina, massimo circa 200 parole) | no |
| 5 | Classificazione | passaggi, `temi.yaml` | per ogni passaggio 0..n temi con punteggio | sì (backend `llm` o `jev`) |
| 6 | Bozza | passaggi di un tema, sotto-questioni, dentro/altrove | JSON: posizione, titolo, sintesi, citazioni con pagina | sì |
| 7 | Verifica e rendering | JSON | file scheda `stato: bozza` con `bozza_da`, oppure scarto con nota | no |
| 8 | Revisione | PR per fonte | `stato: verificata` o bozza con nota | no |
| 9 | Verifica in CI | tutte le schede | build bloccata se una citazione non esiste nel testo estratto | no |

Senza endpoint LLM configurato i passi 5 e 6 non partono e le schede si scrivono a mano (`bozza_da` assente). Tutto il resto funziona.

## Comandi

```
pipeline acquisisci --elezione 2027          # legge il JSON di Elezioni trasparenti, scarica i programmi dei partiti in perimetro
pipeline acquisisci --url <url> --fonte <id> --partiti <slug,...> --elezione <anno> [--tipo <tipo>] [--copia-di <fonte>]
pipeline estrai --fonte <id>                 # passi 2-4: testo nativo oppure OCR, poi passaggi; riapplica le correzioni OCR
pipeline classifica --fonte <id>             # passo 5
pipeline passaggi --fonte <id> --tema <slug> # per il revisore: passaggi assegnati al tema e possibili perdite
pipeline correggi-ocr --fonte <id>           # per il revisore: applica le correzioni OCR a testo estratto e passaggi
pipeline bozze --fonte <id,...|tutte> --tema <slug,...|tutti> [--rigenera]   # passi 6-7
pipeline verifica                            # passo 9: YAML delle fonti, schede e citazioni, più gli avvisi; in CI con #41
pipeline matrice --elezione 2022             # fattibilità del quiz: sotto-questioni per righe del quiz, dalle schede (quiz.md)
pipeline valuta-classificatore               # precisione e richiamo sul campione d'oro
```

`pipeline acquisisci --elezione 2027` non c'è ancora: arriva con la preparazione della Fase 2.

`pipeline bozze` accetta più fonti e più temi separati da virgola, oppure `tutte` e `tutti`: tutte le fonti in `contenuti/fonti/`, in ordine alfabetico, e tutti i temi nell'ordine di `temi.yaml`. Genera una coppia fonte-tema alla volta, nell'ordine fonte per fonte, e si comporta come descritto in [Bozza](#bozza). Per le 84 coppie del 2022 basta `pipeline bozze --fonte tutte --tema tutti` (`tutte` comprende anche le fonti di altre elezioni, quando ci saranno).

Python standalone in `pipeline/`, indipendente dallo stack del sito. Si installa in due passi: le dipendenze bloccate con `pip install --require-hashes -r pipeline/requirements.lock`, poi il pacchetto con `pip install --no-deps -e ./pipeline`, in modalità modificabile perché prompt e `pipeline.toml` si leggono dalla cartella. `pyproject.toml` dichiara gli intervalli ammessi, `requirements.lock` fissa versioni e hash per Python 3.12 e successivi su tutti i sistemi. Dopo una modifica alle dipendenze il lockfile si rigenera con il comando scritto in testa al file (serve `uv`, solo per questo passo). I test si lanciano con `python -m pytest` da `pipeline/`. L'umano interviene due volte: conferma il YAML della fonte dopo l'acquisizione (titolo, tipo, partiti condivisi, copia canonica) e revisiona le schede.

## Configurazione

`pipeline.toml` versionato nel repo pubblico; ogni valore è sovrascrivibile dalla variabile d'ambiente indicata. Le chiavi stanno solo nelle variabili d'ambiente.

| Chiave | Variabile | Default |
| --- | --- | --- |
| `base_url` | `ELEZIO_LLM_BASE_URL` | `https://openrouter.ai/api/v1` (alternativa UE stretta: `https://api.mistral.ai/v1`) |
| chiave | `ELEZIO_LLM_API_KEY` | nessuna (passi 5 e 6 disattivati) |
| `modello_sintesi` | `ELEZIO_MODELLO_SINTESI` | `mistralai/mistral-large-4-0` |
| `modello_classificazione` | `ELEZIO_MODELLO_CLASSIFICAZIONE` | `mistralai/ministral-14b-2512` |
| `ocr` | `ELEZIO_OCR` | `mistral-ocr` (alternativa senza chiave: `tesseract`) |
| `provider` | `ELEZIO_LLM_PROVIDER` | `mistral` (su OpenRouter: `provider.order=["mistral"]`, `allow_fallbacks=false`) |
| `classificatore` | `ELEZIO_CLASSIFICATORE` | `llm` (alternativa: `jev`) |
| chiave JEV | `ELEZIO_JEV_API_KEY` | nessuna |
| `tetto_dollari_per_run` | `ELEZIO_TETTO_DOLLARI` | `30`. Funziona solo su OpenRouter, vedi sotto |
| `fonti` | `ELEZIO_FONTI` | `../elezio-fonti`, il clone locale del repo privato accanto al repo pubblico |
| `contenuti` | `ELEZIO_CONTENUTI` | `contenuti`, relativo alla radice del repo |
| `soglia_classificazione` | `ELEZIO_SOGLIA_CLASSIFICAZIONE` | `0.1` |

Client: SDK `openai` con `base_url`, così lo stesso codice gira su OpenRouter, Ollama (`http://localhost:11434/v1`), LM Studio, vLLM. Il backend `jev` usa l'API TypeSafe e vale solo per il passo 5.

Tetto di spesa: la pipeline somma il costo che l'endpoint restituisce in `usage.cost` e si ferma prima della chiamata successiva quando il tetto è raggiunto. Solo OpenRouter restituisce quel campo. Su `api.mistral.ai`, Ollama, LM Studio e vLLM il costo resta 0 e il tetto non scatta: alla prima risposta senza costo il comando stampa una volta `il tetto di spesa non è attivo`, e il costo che riporta alla fine è 0. Lì la spesa si limita dal pannello del fornitore. Si è scelto l'avviso e non una stima dai token perché i prezzi per modello in `pipeline.toml` invecchierebbero senza che nessuno se ne accorga (#68).

Default dei modelli: famiglia Mistral, perché il maintainer vuole l'inferenza in UE. Large 4 per la sintesi, Ministral 3 14B per la classificazione, Mistral OCR per le scansioni. Gli id sono verificati il 30 ottobre 2026 su OpenRouter e su `api.mistral.ai` (tabella sotto); il modello di sintesi è fissato in #44 provando due modelli su un documento ([misura](#modello-di-sintesi-misura-di-44)). Criterio: sintesi su un modello della fascia Large/Pro con contesto di almeno 32k; classificazione su un modello della fascia Small/Ministral o un 8-14B locale (Ministral 3 è Apache 2.0 e gira anche su Ollama). Mai usare alias come `mistral-large-latest` in `bozza_da`: l'id registrato deve restare risolvibile.

Residenza UE: i modelli Mistral su OpenRouter vanno bloccati sul provider `mistral` (`provider.order` più `allow_fallbacks=false`), altrimenti OpenRouter può instradare su un altro host. Il gateway OpenRouter stesso però processa la richiesta negli USA sul piano gratuito: la base URL regionale `https://eu.openrouter.ai` è solo sui piani Business ed Enterprise. Per una residenza UE stretta si punta `base_url` direttamente a `https://api.mistral.ai/v1` (endpoint compatibile OpenAI, stesso client) con gli id nativi di Mistral; la stessa API offre anche Mistral OCR in modo nativo.

| Uso | Id su OpenRouter | Id nativo su `api.mistral.ai` |
| --- | --- | --- |
| Sintesi (default) | `mistralai/mistral-large-4-0` | `mistral-large-4-0` |
| Classificazione (default) | `mistralai/ministral-14b-2512` | `ministral-14b-2512` |
| Classificazione, provato | `mistralai/ministral-8b-2512` | `ministral-8b-2512` |
| Classificazione, provato | `mistralai/mistral-small-2603` | `mistral-small-2603` |
| OCR (default) | plugin `file-parser`, `engine: mistral-ocr` | `mistral-ocr-4-1` (Mistral OCR 4.1) |

`mistralai/mistral-large-2512` esiste solo su OpenRouter, senza un id nativo corrispondente: non si usa. Sull'API nativa `mistral-ocr-2512` è Mistral OCR 3.0, non la 4.1, e `mistral-ocr-latest` è un alias da non registrare. Il plugin di OpenRouter non dice quale versione di Mistral OCR applica, per questo `ocr_versione` resta facoltativo. Elenco nativo letto da `GET /v1/models`, che non consuma token; le chiamate della pipeline passano da OpenRouter senza una chiave Mistral collegata, quindi si paga solo OpenRouter.

## OCR

Deciso nel ticket [#28](https://github.com/simones99/elezio/issues/28) misurando su 70 pagine di scansioni 2022: AVS, Lega e FI (accordo di centrodestra). Per ogni documento, 300 citazioni da 15 parole prese da un riferimento pulito con lo stesso contenuto (PDF nativo dell'accordo su ANSA, pagina web del programma AVS), cercate nel testo OCR con la normalizzazione della verifica. I valori sono limiti inferiori, perché il riferimento può differire un po' dal depositato.

| Documento | Strato incorporato | Tesseract | Mistral OCR | Medium 3.5 |
| --- | --- | --- | --- | --- |
| AVS | 60,3% | 72,3% | **86,0%** | 84,3% |
| Lega | n.d. | 74,3% | 91,0% | **94,0%** |
| FI | n.d. | 42,3% | **91,7%** | 91,0% |

- **Mistral OCR è il default.** Via OpenRouter: plugin `file-parser` con `engine: mistral-ocr`, un PDF di una pagina per chiamata, testo letto dalle `annotations` della risposta, provider bloccato su `mistral`. Il guardrail ZDR di OpenRouter non copre i plugin. Costo misurato: circa 0,002 dollari a pagina. Il Markdown dell'uscita si conserva per la segmentazione (`segmenta_markdown`) e si toglie nella normalizzazione.
- **Tesseract è il ripiego senza chiave.** Tesseract `ita` nell'immagine `pipeline/docker/tesseract`, pagine a 300 dpi in scala di grigi, `--psm 1`. Regge le scansioni pulite, non i timbri e le sigle a margine dell'accordo FI. L'immagine Docker si costruisce al primo uso e ogni pagina le passa da stdin, senza cartelle montate; la versione (es. `tesseract 5.3.0 ita`) va in `ocr_versione`. Senza chiave, `pipeline acquisisci` registra `ocr: tesseract`.
- **Il motore lo decide la fonte.** `pipeline estrai` usa il campo `ocr` del YAML, non `ELEZIO_OCR`, e lo scrive in `lavoro/<fonte>/ocr/motore.txt`: una fonte non mescola pagine di due motori, e per cambiarlo si cancella la cartella.
- **Nessun modello generativo come OCR.** Medium 3.5 legge quasi come Mistral OCR, ma sbaglia riscrivendo parole plausibili, che la verifica delle citazioni non vede (ADR 0005).
- **Lo strato OCR incorporato non si usa.** Un PDF depositato con strato di testo prodotto da OCR (AVS 2022) si tratta come una scansione: lo strato resta 12 punti sotto Tesseract.

Il YAML della fonte registra il motore in `ocr` e, se nota, la versione in `ocr_versione` ([schema-scheda.md](schema-scheda.md)).

## Passaggi e classificazione

Un passaggio è un paragrafo del testo estratto con la sua pagina, spezzato se supera circa 200 parole. Riceve 0..n temi perché può contenere più proposte: la regola "ogni proposta un solo tema" si applica alla sintesi, non al passaggio. I passaggi classificati vivono nel repo privato in `lavoro/<fonte>/passaggi.jsonl`.

Nei PDF con testo nativo `segmenta` toglie prima intestazioni e piè di pagina (righe identiche su almeno metà delle pagine). Se il documento ha titoli in un corpo maggiore del testo, come il programma M5S 2022, il titolo è la riga più grande: il maiuscolo a corpo testo è il nome di una proposta. In questo caso chiudono il paragrafo anche uno spazio verticale oltre 1,6 volte l'interlinea e il cambio pagina. Negli altri documenti (Azione-IV, Futuro Nazionale) il titolo è la riga in maiuscolo, con almeno due parole di tre lettere oppure una parola sola che occupa tutta la riga («SANITÀ», «GIUSTIZIA»). Una parola sola è un titolo solo se la riga prima chiude una frase o sta su un'altra pagina: così una sigla andata a capo («… previsti dal» e poi «PNRR») resta nel testo. Le voci del sommario, con i puntini («LAVORO ..... 12»), e i titoletti numerati («1. IRPEF») non sono titoli ([#115](https://github.com/simones99/elezio/issues/115)). Una riga maiuscola senza cifre né puntini che segue un titolo lo continua («…RINASCITA DELLE AREE» e «RURALI» in Futuro Nazionale). I test sono in `pipeline/tests/`: `python -m pytest tests` da `pipeline/` (#33).

Backend `llm`: 20 passaggi per chiamata, prompt con definizione, sotto-questioni, esempi dentro/altrove di ogni tema, output JSON strutturato con il punteggio di tutti i 12 temi per ogni passaggio, imposto dallo schema con una chiave obbligatoria per tema. Un endpoint che non rispetta lo schema può comunque saltare temi o passaggi, o dare risposte inservibili: un punteggio che non è un numero tra 0 e 1, una risposta rotta e una risposta senza contenuto (rifiuto, risposta troncata) valgono come mancanti. I passaggi incompleti si ripetono una volta in una chiamata a parte, e quelli che restano incompleti si salvano così come sono, con un avviso nel comando e una sezione apposita in `pipeline passaggi`. Backend `jev`: stato = un passaggio, 12 domande `Noul` "questo passaggio propone qualcosa su <tema>?", una per tema, con definizione ed esempi nella descrizione; probabilità sotto la soglia scartata.

Campione d'oro: 120 passaggi del programma AVS 2022 depositato etichettati a mano dal maintainer in `pipeline/campione/avs-2022.jsonl` nel repo pubblico (sono citazioni brevi con pagina, entro i limiti decisi nel ticket #4). La copia depositata è una scansione: il testo viene da Mistral OCR, segmentato con `segmenta_markdown`. Due lotti da 60, scelti da `pipeline/campione/seleziona.py`: il primo ha 48 passaggi stratificati per sezione e 12 casi limite, uno per confine di `temi.yaml` (seme 28); il secondo aggiunge un secondo caso limite per i confini che ne hanno un altro (9) e stratificati fino a 120 (seme 29). Ogni riga dice lotto e origine. Le etichette seguono la regola "ogni proposta un solo tema" degli esempi dentro/altrove. Comando: `python -m elezio_pipeline valuta-classificatore --modelli <id>,<id>` da `pipeline/`. `pipeline valuta-classificatore` stampa precisione e richiamo per tema per ogni backend. Il backend con il richiamo migliore diventa il default; sotto il 90 percento di richiamo nessun backend è accettato senza revisione umana della classificazione.

Misura del ticket [#28](https://github.com/simones99/elezio/issues/28) (29-30 ottobre 2026), backend `llm`, 120 passaggi, 121 temi veri, prompt v2, soglia 0,2:

| Modello | Precisione | Richiamo | Costo |
| --- | --- | --- | --- |
| `mistralai/ministral-14b-2512` | 61,9% | **86,0%** | 0,004 $ |
| `mistralai/ministral-8b-2512` | 67,4% | 80,2% | 0,003 $ |
| `mistralai/mistral-small-2603` | 73,7% | 71,9% | 0,005 $ |
| `mistralai/mistral-large-4-0` | 78,2% | 80,2% | 0,110 $ |

Large non fa meglio del 14B sul richiamo, quindi il limite non è la fascia Ministral: sono i confini tra temi (giustizia e ambiente sui reati ambientali, ambiente sul benessere animale) e la soggettività del campione. Con 120 passaggi l'incertezza sul richiamo è di circa ±6 punti. Il backend `jev` non è misurato: manca la chiave.

Misure dei ticket [#37](https://github.com/simones99/elezio/issues/37) e [#58](https://github.com/simones99/elezio/issues/58) (2 novembre 2026), stesso campione, solo sul modello di default. La soglia 0,1 è calcolata sulle stesse previsioni della riga sopra, senza una nuova chiamata:

| Prompt | Schema | Soglia | Temi assegnati | Precisione | Richiamo | Temi persi visibili tra gli scartati | Costo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `classificazione-v2.md` | lista | 0,2 | 168 | 61,9% | 86,0% | n.d. | 0,004 $ |
| `classificazione-v3.md` | lista | 0,2 | 314 | 36,9% | 95,9% | 5 su 5 | 0,009 $ |
| `classificazione-v3.md` | 12 chiavi | 0,2 | 182 | 58,2% | 87,6% | 12 su 15 | 0,006 $ |
| `classificazione-v3.md` | 12 chiavi | **0,1** | 296 | 38,9% | **95,0%** | 3 su 6 | 0,006 $ |

Default `ministral-14b-2512`, `classificazione-v3.md`, schema a 12 chiavi, soglia 0,1. La lista non è affidabile: su M5S 2022 una chiamata su 7 (passaggi 0101-0120) ha ignorato la regola dei 12 temi e ripetendola con la stessa lista è fallita di nuovo, mentre con le 12 chiavi è risultata completa in due prove su due, e nella run sull'intera fonte tutti i 124 passaggi hanno i 12 punteggi. Le chiavi obbligatorie però cambiano il comportamento del modello, che assegna meno temi: a soglia 0,2 il richiamo scenderebbe sotto il 90 percento. Sommando assegnati e scartati, il revisore controlla gli stessi passaggi a soglia 0,1 e a 0,2, ma quelli tra 0,1 e 0,2 arrivano da soli alla bozza invece di dover essere recuperati a mano.

Questa misura va letta con cautela. La soglia è scelta sugli stessi 120 passaggi su cui è misurata, quindi il richiamo è ottimistico. Il risultato è fragile: 108 voci stanno esattamente a 0,1, e a 0,15 il richiamo torna a 87,6%. Il prompt v3 chiama improbabile ciò che sta sotto 0,2, quindi un tema assegnato tra 0,1 e 0,2 è uno che il modello stesso ritiene improbabile. Il prezzo è la precisione: il tema riceve circa 1,8 volte i passaggi della v2, e la bozza può contenere più materiale fuori tema, da fermare in revisione. Gli altri modelli non sono rimisurati con questa configurazione.

La v3 chiede tutti i 12 temi per ogni passaggio perché un invito a elencare in più i temi improbabili non basta: due formulazioni di questo tipo, scartate prima dell'uso, hanno dato 1 e 8 voci sotto 0,2 e nessun tema perso visibile, con richiamo 86,8% e 85,1%.

Per la revisione della classificazione `pipeline passaggi` mostra i passaggi assegnati al tema, quelli scartati con punteggio sopra 0 e sotto la soglia, dal più alto, quelli senza temi e, se ce ne sono, quelli con punteggi incompleti, per cui gli scartati non sono affidabili. Sul campione gli scartati sono in media 10 per tema. I temi persi con punteggio 0 non compaiono tra gli scartati e nessuna vista li mostra: in quella run sono 3 su 6, le altre sono nella sezione qui sotto. Un passaggio con soli punteggi sotto la soglia compare sia tra gli scartati sia tra quelli senza temi.

Limite noto: avere tutti i 12 punteggi non vuol dire che il tema giusto abbia un punteggio sopra 0, quindi le perdite con punteggio 0 restano invisibili, e una posizione può risultare assente anche per questo. Per i passaggi senza il punteggio del tema `pipeline bozze` invece si ferma o mette una nota (sezione [Bozza](#bozza)). Il peso di queste perdite è misurato qui sotto.

### Temi persi e punteggio 0

Misura del ticket [#61](https://github.com/simones99/elezio/issues/61) (2 novembre 2026): `ministral-14b-2512`, `classificazione-v3.md`, schema a 12 chiavi, soglia 0,1. Sono le etichette del campione d'oro misurate in due modi: classificando il campione da solo, in ordine di id, quindi senza i passaggi che nel documento gli stanno accanto, e classificando AVS 2022 intero, come fa `pipeline classifica`. M5S 2022 ha una sola run e nessuna etichetta. I dati grezzi sono in `elezio-fonti`, in `lavoro/misure/61/`.

| Classificazione | Temi assegnati sui 120 passaggi | Precisione | Richiamo | Temi persi su 121 | Di cui a 0 |
| --- | --- | --- | --- | --- | --- |
| Campione da solo, run 1 | 345 | 33,9% | 96,7% | 4 | 3 |
| Campione da solo, run 2 | 312 | 37,5% | 96,7% | 4 | 4 |
| Campione da solo, run 3 | 367 | 31,9% | 96,7% | 4 | 4 |
| AVS intero, run 1 | 343 | 33,5% | 95,0% | 6 | 2 |
| AVS intero, run 2 | 402 | 28,6% | 95,0% | 6 | 3 |

- **Il risultato cambia da una run all'altra anche a temperatura 0.** Su AVS intero le due run assegnano 1357 e 1557 temi, e cambiano 370 decisioni su 5928 (494 passaggi per 12 temi). Il richiamo è stabile, la precisione va letta come un intervallo.
- **Il numero di temi persi varia poco, quali sono cambia.** Sono tra 4 e 6, contando anche la run di #58 che ne ha persi 6. Tra le due condizioni i punteggi si spostano: 0285 passa da 0 a 0,8, 0097 da 0,3-0,8 a 0. La spiegazione più probabile sono i passaggi vicini nella chiamata, ma non è provata.
- **Nessuna coppia resta a 0 in tutte le 5 run.** Solo 0393 si perde sempre, con 0 o 0,01. Tutti gli altri casi a 0 oscillano o sono a 0 in una sola condizione.
- **Il passaggio perso non sparisce dal documento.** Tranne 0285 sul campione da solo, ogni passaggio perso ha un altro tema da 0,5 in su. Non dice però se il tema perso conta: 0341 rispetta questa condizione ed è un errore vero.

Le 10 coppie perse in almeno una run, con il punteggio del tema perso in ogni run. Il giudizio sull'etichetta è una proposta che il maintainer deve confermare, e il campione resta com'è finché non lo fa:

| Passaggio | Etichette (persa in grassetto) | Campione 1, 2, 3 | AVS 1, 2 | Altri temi da 0,5 in su | Etichetta secondo `temi.yaml` |
| --- | --- | --- | --- | --- | --- |
| 0393, consultori familiari | `sanita`, **`giustizia`** | 0, 0, 0 | 0,01, 0 | `sanita`, `famiglia` | dubbia: nessun esempio di `giustizia` ne parla |
| 0285, moratoria delle spese della Difesa | **`europa`** | 0, 0, 0 | 0,8, 0,8 | nessuno | giusta: la spesa militare è in `europa`; errore vero, solo sul campione da solo |
| 0292, comunicazione nonviolenta a scuola | **`europa`** | 0, 0, 0 | 0,1, 0,1 | `scuola` | confine: lo strumento dice `scuola`, il precedente "Educazione civica sull'immigrazione" dice il tema trattato |
| 0390, valori del SSN e dignità della persona | `sanita`, **`giustizia`** | 0,1, 0, 0 | 0,01, 0,1 | `sanita` | dubbia: parla del servizio sanitario |
| 0097, professioni di frontiera delle donne | **`giustizia`** | 0,7, 0,8, 0,3 | 0, 0 | `lavoro` | confine: parità di genere o lavoro |
| 0341, edilizia scolastica | **`scuola`** | 0,8, 0,9, 0,7 | 0,05, 0,05 | `ambiente`, `casa`, `sanita` | giusta: è una sotto-questione di `scuola`; errore vero, visibile tra gli scartati |
| 0413, case popolari | **`famiglia`**, `casa` | 0,1, 0,1, 0,1 | 0, 0 | `casa`, `ambiente` | dubbia: lo strumento è la casa |
| 0472, anagrafe dei rifiuti | **`giustizia`** | 0,1, 0,1, 0,1 | 0,01, 0,01 | `ambiente`, `istituzioni` | confine: reati ambientali, già noto |
| 0476, banche dati ambientali | **`giustizia`** | 0,7, 0,1, 0,1 | 0,15, 0,01 | `ambiente`, `istituzioni` | confine: reati ambientali, già noto |
| 0222, privatizzazione dei beni comuni | **`ambiente`**, `casa` | 0,05, 0,1, 0,1 | 0,8, 0,8 | `casa`, `imprese` | incerta: nel campione la nota del maintainer dice "sono indeciso" |

Se il giudizio è confermato, gli errori veri sono 2 su 10, e nel documento intero uno solo: 0341, a 0,05, quindi visibile al revisore. Nessun tema perso a 0 su AVS intero sarebbe un errore vero. Sono però pochi casi.

Passaggi assegnati per fonte e tema, tra parentesi quelli da 0,5 in su:

| Tema | AVS 2022, run 1 | AVS 2022, run 2 | M5S 2022 |
| --- | --- | --- | --- |
| `fisco` | 66 (28) | 83 (30) | 15 (14) |
| `lavoro` | 152 (86) | 170 (94) | 26 (21) |
| `imprese` | 125 (43) | 164 (45) | 42 (29) |
| `sanita` | 63 (39) | 68 (42) | 9 (6) |
| `scuola` | 77 (62) | 89 (61) | 11 (10) |
| `famiglia` | 116 (46) | 143 (47) | 21 (9) |
| `immigrazione` | 39 (26) | 39 (26) | 4 (3) |
| `ambiente` | 212 (149) | 224 (146) | 33 (22) |
| `casa` | 76 (33) | 78 (32) | 18 (10) |
| `giustizia` | 112 (70) | 133 (80) | 16 (10) |
| `europa` | 96 (44) | 119 (48) | 9 (7) |
| `istituzioni` | 223 (34) | 247 (51) | 39 (17) |

Nessun tema resta senza passaggi, quindi non c'è nessuna assenza da cercare a mano nel testo estratto e il tempo di quel controllo non è misurato: il confronto con il budget di 10 minuti per scheda resta aperto. Con una precisione tra il 29 e il 38 percento questo risultato è quasi obbligato, e non dimostra che queste fonti non abbiano posizioni assenti false: le bozze non sono state generate.

Cosa questa misura non copre:

- **Documenti brevi.** Sono due fonti su sette, ed entrambe trattano tutti i temi. Una posizione assente falsa richiede di perdere tutti i passaggi di un tema in una fonte, quindi il rischio sta nei temi toccati una volta sola. Sul campione si perde tra il 3,3 e il 5 percento dei temi, ma con 21 casi limite su 120 il valore può essere sovrastimato, e non è una stima per quel caso.
- **Il modello di sintesi.** A soglia 0,1 il classificatore quasi non lascia temi vuoti, quindi è il modello di sintesi a dire `assente`, leggendo molti passaggi fuori tema. Non è misurato.
- **Il peso sulle bozze.** Su AVS intero i temi assegnati sono 2,75 e 3,15 per passaggio, contro 1,61 e 1,64 a soglia 0,2. `istituzioni` riceve 223 e 247 passaggi su 494, di cui 34 e 51 da 0,5 in su.

Raccomandazioni, confermate dal maintainer il 2 novembre 2026 e riportate nei criteri dei ticket citati e nella checklist di [Revisione](#revisione):

1. **Nessun intervento nella pipeline per ora.** Una seconda chiamata mirata sui temi rimasti vuoti, su queste due fonti, non partirebbe mai.
2. **Controllo a mano di ogni posizione assente in revisione (#47):** passaggi assegnati, scartati e ricerca nel testo estratto, cronometrando il tempo.
3. **Guardare per prime le assenze dei documenti brevi,** a partire dall'accordo di centrodestra, su Sanità in #44 e sugli altri temi in #46. Una sola posizione assente falsa riapre la decisione.
4. **Misurare le bozze sui temi con molti passaggi fuori tema in #46,** a partire da `istituzioni`, che #44 non tocca. Se portano a sintesi sbagliate o a un `assente` falso, la soglia 0,1 va rivista. Su AVS intero la soglia 0,2 dà richiamo 90,1% e 88,4%, precisione 50,9% e 50,2%.

## Bozza

Una chiamata per coppia fonte-tema. Input: i passaggi del tema con pagina, definizione e sotto-questioni del tema, esempi dentro/altrove, regole dello schema. Output JSON:

```json
{
  "posizione": "dichiarata",
  "titolo": "...",
  "sintesi": "...",
  "citazioni": [{"pagina": 12, "sotto_questione": "Personale sanitario", "testo": "..."}]
}
```

oppure `{"posizione": "assente"}` se nessun passaggio tratta il tema. Dal prompt `bozza-v3.md` (#132) il modello ha anche la regola «ogni proposta sta in un solo tema»: la stessa frase in due temi la decide il revisore, con `anche_in`. Il prompt in uso è `bozza-v4.md`, descritto [sotto](#il-prompt-v4). Dal prompt `bozza-v2.md` (#42) ogni citazione porta una `sotto_questione`: lo schema JSON ammette solo le sotto-questioni del tema, scritte come in `temi.yaml`, più `altro` per una citazione del tema che non ne tocca nessuna. Lo schema vuole il campo sempre, perché l'output strutturato richiede tutti i campi; nella scheda `altro` diventa campo assente. Un valore fuori dall'elenco, possibile con un endpoint che non applica lo schema, si toglie dalla citazione con una nota per il revisore, senza far ripetere la chiamata. Lo script valida contro lo schema, esegue la verifica delle citazioni e scrive `contenuti/schede/<elezione>/<partito>/<tema>.md` con `stato: bozza` e `bozza_da: {modello, prompt}`. Per una fonte condivisa (accordo di coalizione) la stessa bozza viene scritta per ogni partito che la condivide. Se una citazione non passa, lo script la scarta e ritenta una volta chiedendo la correzione, con il punto in cui la citazione si stacca dal testo ([Citazione non trovata](#citazione-non-trovata)); se fallisce ancora, la scheda resta bozza con il problema in `note`.

Casi limite. Se il classificatore non assegna al tema nessun passaggio, la scheda è assente senza chiamare il modello, senza `bozza_da` e con una nota per il revisore. Se però qualche passaggio non ha il punteggio del tema, l'assenza non è dimostrata: `pipeline bozze` esce con codice 1, elenca quei passaggi e non scrive nulla, lasciando intatta una scheda già esistente. Se invece al tema sono assegnati dei passaggi e altri non hanno il suo punteggio, la bozza si scrive con una nota che li elenca, anche quando il modello risponde assente. Un passaggio senza il punteggio di un altro tema non conta. Se dopo il nuovo tentativo non resta nessuna citazione valida, la posizione resta `dichiarata` senza citazioni e `pipeline verifica` fallisce: la scheda non diventa mai assente per un errore del modello, e un `assente` arrivato al secondo tentativo, dopo una risposta scartata di qualunque tipo, porta una nota. Le note della pipeline sono frasi che cominciano con «Da controllare:», nello stile delle note scritte in revisione ([schema-scheda.md](schema-scheda.md), voce `note`). Il testo dei difetti mandato al modello nel secondo tentativo resta senza etichetta ([#93](https://github.com/simones99/elezio/issues/93)). Il difetto di una citazione non trovata dice anche dove la citazione si stacca dal testo (vedi [Citazione non trovata](#citazione-non-trovata)). Una scheda già `verificata` o `contestata` non si sovrascrive: se lo sono tutte quelle della fonte, il comando esce con codice 0 senza guardare i punteggi. Una risposta inservibile anche al secondo tentativo non scrive nessun file.

### Il prompt v4

`bozza-v4.md` ([#102](https://github.com/simones99/elezio/issues/102)) parte da `bozza-v3.md` e aggiunge tre regole, per i difetti che la revisione delle schede 2022 ha corretto a mano e che nessun controllo vede:

1. **Una citazione si capisce da sola.** Niente pezzi di frase («alla politica migratoria») né titoli che introducono altre proposte. Se la proposta è in fondo a un elenco, la citazione comincia da dove comincia la frase. Un titolo si può citare solo se è nel testo del passaggio: quello di sezione arriva al modello accanto alla pagina e non fa parte del testo da copiare.
2. **La sintesi conserva i limiti della proposta:** destinatari, cifre massime, date, condizioni, sperimentazioni.
3. **Ogni proposta del tema citata compare nella sintesi.** Le proposte di altri temi, dentro una frase citata per intero, non si raccontano.

Il tetto delle 300 parole è un vincolo, scritto in testa alle regole sulle citazioni. Se le citazioni intere non ci stanno, il modello lascia fuori delle proposte, una citazione intera alla volta, cominciando dalle più generiche, e la sintesi non le racconta. Nella prima stesura la regola 3 diceva di non togliere una citazione per far tornare i conti: la misura del 26 dicembre ha mostrato che così le citazioni superavano il tetto in 3 coppie su 7.

Due regole di v3 cambiano, perché spingevano a citare pezzi di frase. «Scegli pezzi brevi» diventa «non citare premesse, motivazioni e ripetizioni». Un pezzo che tocca due sotto-questioni si divide in due citazioni solo se ognuna si capisce da sola: altrimenti resta intero, con la prima delle due nell'ordine del tema. In quel caso l'altra sotto-questione può risultare «nessuna proposta» sulla mappa: lo controlla il revisore, come per le altre sotto-questioni vuote. Schema della risposta e controlli non cambiano.

Il legame tra ogni frase della sintesi e le sue citazioni, proposto all'inizio in #102, non si fa: applicato alle bozze di +Europa Immigrazione, PD Scuola e PD Famiglia, il controllo frase per frase non trova i difetti per cui era nato.

**La misura.** Lo script è in `elezio-fonti`, in `lavoro/misure/102/misura.py`: genera le stesse 7 coppie 2022 con v3 e con v4, in una copia a parte, con un tetto di 0,50 dollari per prompt, e scrive una lettura cieca delle bozze come A e B. Il primo giro, del 26 dicembre 2026, è riassunto in un [commento a #102](https://github.com/simones99/elezio/issues/102#issuecomment-8096372229): la prima stesura di v4 toglieva i frammenti (da 6 a 0) e ritrovava più citazioni delle schede verificate (58 su 73 contro 49), ma superava le 300 parole in 3 coppie e lasciava 5 citazioni scartate, contro nessuna di v3. Il prompt è stato corretto come scritto sopra e rimisurato lo stesso giorno sulle stesse coppie ([commento](https://github.com/simones99/elezio/issues/102#issuecomment-8097353665) e [nota sul rilancio](https://github.com/simones99/elezio/issues/102#issuecomment-8097555138)). Le bozze v3 sono quelle del primo giro, non rigenerate.

| Misura, 7 coppie | v3 | v4, prima stesura | v4 adottato |
| --- | --- | --- | --- |
| Chiamate | 9 | 12 | 10 |
| Costo, in dollari | 0,23 | 0,36 | 0,35 |
| Citazioni scartate dopo il secondo tentativo | 0 | 5 | 0 |
| Coppie oltre le 300 parole di citazioni | 0 | 3 | 0 |
| Citazioni della scheda verificata ritrovate | 49 su 73 | 58 su 73 | 49 su 73 |
| Citazioni-frammento | 6 | 0 | 0 |
| Limiti della proposta persi | 8 e 6 | 5 | 3 |
| Proposte citate ma non dette | 4 | 5 | 5 |
| Sotto-questioni scoperte rispetto all'altra bozza | 0 e 1 | 5 | 2 |
| Parole medie della sintesi | 119 | 162 | 118 |

Le ultime cinque righe vengono dalla lettura cieca di un modello, come secondo lettore, su tutte le coppie. Le bozze v3 sono state lette due volte, una per giro: dove i due conteggi sono diversi la tabella li riporta entrambi, e lo scarto è del lettore. Il maintainer ha letto 4 coppie del secondo giro e ha contato le citazioni-frammento: 8 con v3, 2 con v4. La sua lettura non era cieca: la corrispondenza tra A, B e i prompt gli era stata scritta prima che compilasse la tabella ([correzione](https://github.com/simones99/elezio/issues/102#issuecomment-8098576407)). Vale come conferma, non come conteggio indipendente.

Nel secondo giro la prima generazione di AVS Imprese con v4 è fallita: al secondo tentativo la risposta è arrivata vuota, con 31.999 token di ragionamento su 32.000 (vedi [Lancio su più coppie](#lancio-su-più-coppie) e [#169](https://github.com/simones99/elezio/issues/169)). Rilanciata con lo stesso prompt, la coppia ha chiuso in una chiamata. Le 10 chiamate e i 0,35 dollari comprendono il lancio fallito, 2 chiamate e 0,12 dollari. Senza quello v4 usa 89.671 token di ragionamento sulle 7 coppie, v3 91.274: il fallimento non viene dal prompt.

**L'esito.** `bozza-v4.md` è il prompt in uso, per decisione del maintainer.

- **Adottato per i frammenti.** È l'unico effetto più grande dello scarto tra due letture: da 6 a 0 per il secondo lettore, che ha letto senza la chiave. Il maintainer, che la conosceva, ne conta 8 con v3 e 2 con v4. Chiamate, costo, lunghezza della sintesi e citazioni ritrovate sono quelli di v3.
- **Regola 2, effetto incerto.** I limiti persi scendono da 6 a 3, poco più dello scarto tra le due letture di v3.
- **Regola 3, nessun effetto misurato.** Le proposte citate ma non dette sono 5 con v4 e 4 con v3.
- **Proposte lasciate fuori.** Le citazioni intere usano più parole del tetto. In AVS Imprese v4 ha 8 citazioni contro le 11 di v3 e non cita il credito fiscale e la canapa. Le citazioni ritrovate sono pari, quindi non è un peggioramento misurato, ma va ricontrollato in [#165](https://github.com/simones99/elezio/issues/165) e al primo lancio sui programmi 2027.
- **Limiti.** Sette coppie e una generazione per prompt sono un controllo di sanità, non una stima. L'accordo tra i due lettori è basso: sulle 4 coppie comuni le celle coincidono in 15 casi su 32. Delle due letture del secondo giro solo quella del modello era cieca.

### Sintesi senza citazione

Prima di scrivere la scheda, `pipeline bozze` controlla che la sintesi e il titolo stiano nelle citazioni, almeno per le parole che si riconoscono senza capire il testo ([#92](https://github.com/simones99/elezio/issues/92)). Le citazioni contano solo se sono valide: una parola che compare solo in una citazione scartata resta senza appoggio, ed è proprio il caso della sintesi che racconta le citazioni scartate trovato in #46. Le parole controllate sono:

- **numeri**: ogni parola con una cifra, compreso quello che ha attaccato (`3%`, `5G`). Si confrontano senza il segno di percentuale e senza il punto delle migliaia, quindi «3%» è sostenuto da «3 per cento» e «1.000» da «1000»;
- **sigle**: almeno due lettere, tutte maiuscole (`PIL`, `PNRR`). Una sigla è sostenuta anche se una citazione la scrive per esteso: «PA» da «pubblica amministrazione», «PIL» da «prodotto interno lordo». Le iniziali si prendono saltando articoli e preposizioni;
- **nomi propri**: parole con la maiuscola che non stanno all'inizio di una frase (dopo `.`, `!`, `?`, `:` o `;`), di una riga o di una voce di elenco.

Il confronto usa la normalizzazione della [verifica delle citazioni](#verifica-delle-citazioni), più una differenza: le maiuscole non contano. Le citazioni copiano spesso titoli tutti in maiuscolo («AUMENTO DELLE RETRIBUZIONI»), e una sintesi che scrive «Reddito di Cittadinanza» dove la citazione scrive «reddito di cittadinanza» non aggiunge niente. Non contano neanche:

- i nomi e le sigle dei partiti in `contenuti/partiti/`, presi per intero: «Movimento 5 Stelle» e «M5S» si tolgono dal testo, ma un «5» o un «Fratelli» da soli contano. Escludere le parole dei nomi una per una, come faceva la prima versione del controllo, nascondeva ogni «5» della sintesi dietro «Movimento 5 Stelle»;
- le parole del nome del tema e delle sue sotto-questioni, una per una, perché la sintesi le usa anche da sole («Mezzogiorno», che apriva le frasi nella misura grezza di #46). Nei nomi dei temi non ci sono numeri;
- un piccolo elenco di parole che fanno da soggetto della frase: Italia, Paese, Stato, Governo, Documento, Programma.

Le parole che mancano diventano un difetto della risposta, come una citazione scartata. Al secondo tentativo il modello riceve l'elenco: «nella sintesi o nel titolo ci sono numeri, sigle o nomi che nessuna citazione contiene: «PIL», «Trattati»». Se mancano ancora, la scheda si scrive lo stesso, con la stessa frase nelle note dopo «Da controllare:». Se non resta nessuna citazione valida il controllo non si fa: la nota delle citazioni scartate basta, e questa elencherebbe tutta la sintesi.

Il controllo vede le parole, non il senso. Non prende le parafrasi che cambiano il senso: in #46 il congedo di maternità di PD Famiglia e la gratuità senza ISEE di PD Scuola. Non prende neanche le affermazioni fatte di parole comuni («abrogando le norme» in AVS Scuola), né un numero riferito alla cosa sbagliata: in AVS Scuola «3%» passa, perché la citazione ha il 3% degli investimenti in formazione e ricerca, e la scheda si segnala solo per «PIL». Dà invece falsi positivi sulle parafrasi giuste: «60 anni» per «sessantesimo anno», e un nome aggiunto a un contenuto citato, come la legge Severino per «la sospensione dalla carica con la sola condanna di primo grado». Una sigla di due lettere si scioglie per caso più facilmente, perché basta che due parole di fila abbiano quelle iniziali. Il revisore resta quello che controlla che la sintesi non aggiunga nulla. Il controllo è in `pipeline/elezio_pipeline/sostegno.py`.

### Citazione non trovata

Una citazione scartata perché non si trova nel testo diventa il difetto «citazione scartata, non trovata a pagina N né nelle adiacenti: «…»». Da [#101](https://github.com/simones99/elezio/issues/101) il difetto dice anche dove la citazione si stacca dal testo, perché prima il modello riscriveva al secondo tentativo la stessa citazione con lo stesso errore (vedi [Gli altri 11 temi 2022](#gli-altri-11-temi-2022-46)). La spiegazione si cerca nelle stesse pagine provate dalla [verifica delle citazioni](#verifica-delle-citazioni), con la sua normalizzazione, e può essere di due tipi:

- **parole che non ci sono**: se alcune parole della citazione non compaiono in quelle pagine, il difetto le nomina, al massimo otto e poi «e altre N»: «…; la parola «proposons» non c'è nel testo delle pagine 14-16». Una parola è una sequenza di lettere e cifre. Maiuscole e accenti contano come nella verifica, quindi «irá» non è «ira». Le pagine nominate sono solo quelle provate davvero: se la pagina indicata non ha testo, «delle pagine 4 e 6»;
- **parole tutte presenti, ma non in fila**: il difetto dice fino a dove la citazione coincide con il testo e come prosegue il testo da quel punto, con al massimo otto parole per parte: «…; la citazione coincide con il testo fino a «Uno psicologo», poi il testo dice «di base in ogni distretto.»». Il punto è la parte iniziale più lunga della citazione che si trova di fila in una delle finestre provate. Se quella parte compare in più punti, conta quello dove il testo che segue ha più parole in comune con la citazione, nello stesso ordine; a parità, quello dove finisce con una parola intera. Così «fino a un massimo» del PD si aggancia a «fino ad un massimo», non a un «fino a quando» della stessa pagina. Se la citazione finisce a metà di una parola del testo («a» in «ad»), la parte in comune si ferma alla parola intera prima; la punteggiatura invece non spezza una parola, quindi in «l'Italia, Paese» la citazione «Italia Paese» coincide fino a «Italia».

La spiegazione fa parte del testo del difetto, quindi va al modello nel secondo tentativo e, se il difetto resta, anche nella nota della scheda, dove aiuta il revisore. Gli altri motivi di scarto (pagina non valida, citazione vuota, tetto di parole) non cambiano. `pipeline verifica` usa la stessa verifica ma stampa solo il motivo, come prima. Il codice è in `pipeline/elezio_pipeline/citazioni.py` (`Esito.dettaglio`).

### Lancio su più coppie

- **Tetto di spesa.** Il tetto di `pipeline.toml` vale per l'intero lancio, non per coppia: tutte le coppie usano lo stesso client e quando la spesa lo raggiunge le coppie che restano e chiamano il modello falliscono. Quelle che non lo chiamano (assenti per il classificatore, già scritte, già revisionate) si chiudono comunque.
- **Errori.** Una coppia che fallisce non ferma le altre: passaggi mancanti o non classificati, classificazione senza registro, risposta del modello inservibile, tetto raggiunto, errore dell'endpoint, YAML della fonte illeggibile o senza `id`, `elezione`, `partiti` o `testo_estratto`, scheda esistente con YAML rotto o frontmatter vuoto. Una scheda illeggibile non si sovrascrive: va corretta a mano. Alla fine un riepilogo elenca le coppie scritte, assenti, saltate perché già revisionate, saltate perché già scritte e fallite, con il costo totale. Il codice di uscita è 1 se almeno una coppia è fallita.
- **Ripresa.** Una coppia è già scritta se esiste la scheda di ogni partito della fonte, in qualunque stato. Rilanciare lo stesso comando dopo un'interruzione rifà solo le coppie mancanti o fallite. Su una fonte condivisa con solo alcune schede scritte (un partito aggiunto, una scheda cancellata) si scrivono solo quelle che mancano: le bozze degli altri partiti restano come sono, anche se corrette a mano. `--rigenera` rifà anche quelle già scritte, e vale anche per una coppia sola: senza, rilanciare `pipeline bozze` su una bozza esistente non la riscrive. Le schede `verificata` e `contestata` non si toccano mai, con o senza `--rigenera`.
- **Tetto ai token in uscita.** Ogni chiamata del client chiede al massimo 32.000 token in uscita, ragionamento compreso (`max_tokens`, in `llm.py`). Nel lancio di #46, al secondo tentativo su Casa del centrodestra, `mistral-large-4-0` è entrato in un ciclo di ragionamento. Ha prodotto 131.072 token, il massimo del modello, senza scrivere la risposta, e la chiamata è costata 0,28 dollari e 18 minuti. Una risposta troncata al primo tentativo vale come JSON rotto e fa ripetere la chiamata. Troncata al secondo, la coppia riparte da capo una volta sola; se il secondo tentativo viene troncato di nuovo la coppia fallisce senza scrivere nulla, e il messaggio dice che la causa è il tetto e non il JSON rotto. Il valore viene dalle misure: nelle prime 52 chiamate di bozza di #46 la mediana era 10.599 token in uscita e il massimo normale 17.032, nella classificazione il massimo era 6.745. Un primo tetto di 20.000 lasciava poco margine sopra 17.032, e si è passati a 32.000: quasi il doppio della risposta normale più lunga. Nel resto del lancio una bozza normale è arrivata a 19.494 token (Istituzioni del PD), che il tetto di 20.000 avrebbe quasi troncato: 32.000 resta più di una volta e mezzo sopra quel valore. Un ciclo ora costa al massimo circa 0,07 dollari invece di 0,28. Se una risposta normale tocca il tetto, nei log compare `completion_tokens` uguale a 32.000 e il tetto va rivisto. Un secondo caso è del 26 dicembre 2026, nella misura di [#102](#il-prompt-v4): AVS Imprese con `bozza-v4.md`, di nuovo al secondo tentativo, 32.000 token in uscita di cui 31.999 di ragionamento, 0,07 dollari e nessuna risposta. Rilanciata, la coppia ha chiuso in una chiamata. La prima chiamata di quella coppia, che ha risposto, ha usato 22.742 token: più del massimo di 19.494 misurato fin lì. Da [#169](https://github.com/simones99/elezio/issues/169) il comando fa da solo quel rilancio. La coppia riparte dalla prima chiamata, senza la correzione, perché nei due casi è così che ha chiuso; ripetere la stessa seconda chiamata non è stato provato. Il rilancio costa quanto una coppia normale: di solito una chiamata, al massimo due se anche la nuova prima risposta ha difetti, sempre sotto il tetto di spesa del lancio. La prima risposta del giro troncato non si conserva: scrivere la scheda da quella resta una strada aperta di #169.
- **Log.** L'uso di ogni chiamata va in `lavoro/log/<momento>-bozze-<fonte>-<tema>.jsonl`, un file per coppia come con un lancio singolo. Ogni riga dice anche perché la risposta è finita (`finish_reason`): `length` vuol dire fermata dal tetto dei token in uscita.

### Classificazione accanto alla bozza

`pipeline classifica` scrive accanto a `passaggi.jsonl` il registro `classificazione.json`: id (data e ora), modello, prompt, soglia, data, numero di passaggi, passaggi incompleti e `copia`, il percorso di una copia dei passaggi classificati in `lavoro/<fonte>/classificazioni/<id>.jsonl`. La copia si scrive a ogni classificazione e non si cancella mai. `pipeline bozze` mette il registro dentro `lavoro/<fonte>/bozze/<tema>/<partito>.json`, insieme a `bozza_da` e alla risposta del modello (`null` se la scheda è assente senza chiamarlo). Se c'è stato un secondo tentativo, `risposta_scartata` conserva la prima risposta, altrimenti è `null`. Se la prima risposta non era JSON, conserva il suo testo grezzo, che è vuoto se il contenuto era nullo, come per un rifiuto o una risposta troncata dal tetto ai token: così si contano anche le citazioni scartate al primo tentativo (#46).

Il record è uno per partito, non uno per fonte e tema (#77). Su una fonte condivisa (accordo di centrodestra, programma Azione-IV) le schede dello stesso tema possono nascere in lanci diversi, perché un lancio senza `--rigenera` scrive solo quelle che mancano. Un file unico per fonte e tema sarebbe stato riscritto dal secondo lancio, e la bozza scritta prima avrebbe perso la classificazione da cui è nata. Così ogni lancio scrive il record solo dei partiti di cui scrive la scheda, ognuno subito dopo la sua scheda: se la scrittura si ferma a metà dei partiti, non resta il record di una scheda non scritta. Dalla scheda si risale al suo record: partito e tema vengono dal percorso della scheda, la fonte dal campo `fonte` delle citazioni. Una scheda assente non ha citazioni: la fonte è quella che in `contenuti/fonti/` elenca il partito per quell'elezione, oggi una sola per partito ed elezione. Si è scartato uno storico `<tema>.jsonl` con una riga per lancio, che obbligherebbe a cercare l'ultima riga che nomina il partito. Il record di Sanità di M5S (#37) è nel formato precedente, `lavoro/2022-m5s-programma/bozze/sanita.json`, e resta lì senza migrazione. Se la scheda si rigenera, il record nuovo si scrive in `bozze/sanita/m5s.json` e fa fede quello; il vecchio file resta solo come storia.

Si è scelta la copia e non un avviso prima di riscrivere `passaggi.jsonl`: rilanciare `pipeline classifica` è un'operazione normale (punteggi incompleti, nuovo prompt), e un avviso si ignora. Con la copia ogni bozza ritrova i punteggi da cui è nata anche dopo una nuova classificazione, e la pagina metodologia può pubblicare modello, prompt e soglia di ogni bozza. Il costo è un file di qualche centinaio di kB per classificazione, nel repo privato.

Una classificazione fatta prima del registro (M5S e AVS 2022, ticket #37, #58 e #61) non dice modello, prompt e soglia: `pipeline bozze` fallisce su quella fonte e chiede di rilanciare `pipeline classifica`, che costa pochi centesimi per fonte. Prima di riscriverla, `pipeline classifica` ne salva comunque una copia in `classificazioni/<data del file>-senza-registro.jsonl`, perché una bozza già scritta può venire da lì (Sanità di M5S, #37).

Vale anche per `pipeline estrai`, che riscrive `passaggi.jsonl` da capo e senza temi (#78). Se i passaggi erano classificati, prima di riscriverli si assicura che la copia esista: quella indicata dal registro, ricreata se manca, oppure la `-senza-registro`. Poi toglie `classificazione.json`, che non descriverebbe più i passaggi nuovi. Dopo `estrai`, `pipeline bozze` rifiuta la fonte finché non si rilancia `pipeline classifica`. Non c'è un'opzione per forzare né un blocco: rilanciare `estrai` è già una scelta esplicita, e con la copia non si perde nulla. La vecchia classificazione non si riapplica ai passaggi nuovi, perché gli id possono cambiare.

Prompt in `pipeline/prompts/<nome>-v<N>.md`, mai modificati dopo l'uso: una modifica è un nuovo file. `bozza_da.modello` è l'id completo del modello, `bozza_da.prompt` il nome del file. La pagina metodologia pubblica i prompt.

### Modello di sintesi (misura di #44)

Misura del 26 novembre 2026 sul programma PD 2022, temi Sanità, Lavoro e Ambiente, con `bozza-v2.md`. Due modelli Mistral: `mistralai/mistral-large-4-0`, della fascia Large/Pro chiesta dal criterio, e `mistralai/mistral-medium-3-5`, un gradino sotto, provato per vedere se un modello più economico bastava. Tutte e tre le coppie sono `dichiarata` con entrambi.

- **Large 4 resta il default.** Cita pezzi più corti e precisi (Sanità: 10 citazioni, 228 parole) e assegna meglio le sotto-questioni. Medium 3.5 cita pezzi lunghi, a volte fuori tema (Ambiente: 299 parole, quasi al tetto di 300), e la sintesi afferma cose che le citazioni non sostengono.
- **Difetti comuni.** Con entrambi tutte e tre le coppie hanno avuto bisogno del secondo tentativo, perché il modello aveva modificato il testo di una citazione. Una citazione scartata può lasciare nella sintesi una frase senza appoggio: la nota la segnala e il revisore la controlla. Entrambi hanno presentato come proposta l'aumento del Fondo sanitario di 10 miliardi già fatto dal PD al governo.
- **Costo.** Large 4: 0,128 dollari per le tre coppie. Medium 3.5: 0,111 dollari. Large 4 ragiona a lungo: in una chiamata misurata, 9.238 dei 9.660 token in uscita erano di ragionamento.

Il confronto completo è in `elezio-fonti`, in `lavoro/misure/44/`.

### Documento intero per i documenti brevi (misura di #44)

La proposta di #42 era questa: sotto le 6000 parole il modello di sintesi riceve tutto il documento invece dei passaggi classificati, e la regola vale se dà almeno le stesse posizioni dichiarate senza materiale fuori tema. Misura del 26 novembre 2026 su accordo di centrodestra e M5S 2022, 12 temi, Large 4 e `bozza-v2.md`, 0,50 dollari di tetto per modalità.

| | Coppie scritte | Costo | Citazioni in passaggi di un altro tema | Citazioni non trovate in un solo passaggio |
| --- | --- | --- | --- | --- |
| Documento intero | 18 su 24 (le altre ferme al tetto) | 0,516 dollari | 15 su 169 | 2 |
| Passaggi classificati | 22 su 24 | 0,517 dollari | 0 su 231 | 10 |

Le 18 coppie comuni sono `dichiarata` in tutte e due le modalità. Il documento intero però porta materiale di altri temi. Il caso più grave è Immigrazione del centrodestra: 8 citazioni su sicurezza urbana, droghe, carceri e antisemitismo, che sono Giustizia. Altri esempi: Famiglia del centrodestra prende le pensioni minime, che sono Lavoro; Lavoro di M5S prende il riscatto della laurea, che è Scuola. Il conteggio cerca ogni citazione nei passaggi e guarda i temi del classificatore; le citazioni a cavallo di due passaggi, o con apostrofi diversi, non si trovano in un solo passaggio e restano fuori dal conteggio, in tutte e due le modalità. I conteggi sono su tutte le schede scritte, cioè 18 coppie con il documento intero e 22 con i passaggi classificati, contando una volta sola l'accordo di centrodestra. Il costo per coppia è più alto con il documento intero.

Il confronto però poteva vedere solo lo svantaggio. Lo scopo del documento intero era evitare le false assenze, e nessuna delle 40 coppie scritte nelle due modalità è `assente`: su queste coppie i passaggi classificati non hanno perso nessuna posizione, ma il vantaggio non è misurato.

Esito: la regola non si adotta. `pipeline bozze` manda al modello solo i passaggi classificati del tema, per tutti i documenti. Il rischio di falsa assenza resta da misurare: si controlla a mano ogni assenza che uscirà sugli altri temi (#46), a partire dai documenti brevi. Dati grezzi in `elezio-fonti`, in `lavoro/misure/44/`.

### Sanità 2022 (#44)

Lancio del 26 novembre 2026: 6 fonti, 9 partiti, Large 4, `bozza-v2.md`, 0,172 dollari. Tutte le schede sono `dichiarata`, e `pipeline verifica` passa. Le fonti condivise hanno scritto la stessa bozza per ogni partito (FdI, FI e Lega; Azione e IV).

| Fonte | Testo | Chiamate | Citazioni scartate dopo il secondo tentativo | Citazioni valide |
| --- | --- | --- | --- | --- |
| `2022-cdx-accordo` | Mistral OCR | 1 | 0 | 8 |
| `2022-m5s-programma` | nativo | 1 | 0 | 6 |
| `2022-pd-programma` | Mistral OCR | 2 | 0 | 12 |
| `2022-avs-programma` | Mistral OCR | 2 | 2 | 15 |
| `2022-azione-iv-programma` | nativo | 1 | 0 | 12 |
| `2022-piu-europa-programma` | Mistral OCR | 1 | 0 | 15 |

Le due citazioni scartate di AVS non sono errori OCR: il testo estratto è giusto, è il modello che ha scritto "territoriales" e "indispensable". Il log registra ogni chiamata, ma il record di Sanità conserva solo la risposta finale (la prima risposta si salva da #46), quindi le citazioni scartate al primo tentativo non si contano: due chiamate vogliono dire che la prima risposta aveva almeno un difetto, una citazione non trovata o un errore di struttura. Per questo la tenuta della verifica sulle fonti da OCR è dimostrata solo dopo il secondo tentativo: PD e AVS, entrambe da OCR, l'hanno usato. Nessuna posizione assente: il controllo a mano delle assenze previsto da #44 non ha avuto niente da controllare, e il rischio di falsa assenza si misura sugli altri temi (#46).

### Gli altri 11 temi 2022 (#46)

Lancio del 26 novembre 2026: 6 fonti, 11 temi oltre Sanità, Large 4, `bozza-v2.md`, soglia 0,1, 2,55 dollari. Su 66 coppie ne sono uscite 63. Sono fallite Casa del centrodestra, per il ciclo di ragionamento descritto in [Lancio su più coppie](#lancio-su-più-coppie), e Europa e Istituzioni di AVS, perché il credito OpenRouter dell'account era finito (errore 402). Le tre coppie sono state rifatte il 27 novembre con il tetto di 32.000 token: 4 chiamate, 0,114 dollari, nessun ciclo. Casa del centrodestra e Istituzioni di AVS sono passate alla prima chiamata. Europa di AVS ne ha usate due: al primo tentativo il modello ha scritto «indispensable» al posto di «indispensabile», al secondo ha tolto la parte di citazione sul «cessate il fuoco», di cui la sintesi però parlava. Con queste le schede 2022 sono 108, divise in 6 PR, una per fonte: `pipeline verifica` passa su tutte quando sono unite.

La tabella comprende il rilancio del 27 novembre. Le citazioni valide sono quelle delle schede, dopo le correzioni descritte sotto. Le ha scritte Claude su richiesta del revisore, come le citazioni rimesse e accorciate.

| Fonte | Coppie scritte | Due chiamate | Citazioni scartate al 1° tentativo | Scartate dopo il 2° | Citazioni valide |
| --- | --- | --- | --- | --- | --- |
| `2022-cdx-accordo` (OCR) | 11 | 1 | 1 | 1 | 120 |
| `2022-m5s-programma` | 11 | 0 | 0 | 0 | 108 |
| `2022-pd-programma` (OCR) | 11 | 8 | 13 | 9 | 124 |
| `2022-avs-programma` (OCR) | 11 | 9 | 8 | 5 | 140 |
| `2022-azione-iv-programma` | 11 | 6 | 8 | 4 | 141 |
| `2022-piu-europa-programma` (OCR) | 11 | 4 | 4 | 2 | 106 |

- **Nessuna scheda assente.** Tutte le 66 coppie sono `dichiarata`, quindi il controllo a mano delle assenze non ha avuto niente da controllare, come per Sanità in #44. Su 72 coppie non è uscita nessuna assenza, né falsa né vera: il rischio che il documento intero doveva ridurre (#42, punto 3.3) non si è presentato.
- **Il modello mescola parole straniere nelle citazioni.** Delle 55 citazioni scartate, 33 contengono una parola che nel testo estratto non c'è: «proposons», «emploi», «régulation» (francese), «territoriales», «favorecer», «irá», «psíquiche» (spagnolo), «protagonist», «adequate», «indispensable» (inglese). Succede anche con Azione-IV, che ha il testo nativo, quindi la causa è il modello e non l'OCR. Il secondo tentativo quasi sempre ripete la stessa parola, perché la correzione dice "non trovata" ma non indica la parola sbagliata. Delle altre 22, 10 sono copiate alla lettera ma passano da una pagina alla successiva: sono 5 citazioni, scartate a tutti e due i tentativi. La verifica accetta un intervallo come `17-18`, ma il modello indica una pagina sola e la verifica, da sola, non provava quella pagina unita alla successiva. Ora la prova ([#90](https://github.com/simones99/elezio/issues/90), sezione [Verifica delle citazioni](#verifica-delle-citazioni)). Una sesta citazione a cavallo di pagina, in Casa del PD, è contata tra quelle con parole straniere. Le restanti 12 sono citazioni ritoccate o tagliate dal modello. Su M5S non c'è stato nessuno scarto.
- **Le parole straniere passano anche nelle sintesi, che nessuno confronta con la fonte.** Si sono cercate in titoli e sintesi di tutte le schede 2022 le parole che non compaiono in nessuno dei sei testi estratti. Ne sono uscite due, «territoriales» in `pd/casa` e «territories» in `avs/famiglia`. Le altre parole trovate sono italiane. Una ricerca dei caratteri non latini ha trovato poi «反对» (cinese per «contro») nella sintesi di `m5s/imprese`, che quella delle parole non vedeva. Le tre sintesi sono state corrette con IA (Claude) e le note lo dicono.
- **La sintesi racconta anche le citazioni scartate.** In `pd/casa`, `pd/istituzioni` e `avs/famiglia` la sintesi parlava di punti rimasti senza una citazione valida. Per questo le citazioni scartate per una o due parole sono state rimesse con IA (Claude) dal testo estratto, con una nota che dice cosa aveva scritto il modello: 16 in tutto, contando una volta quelle delle fonti condivise. Per esempio in Ambiente del centrodestra quella sui pozzi di gas naturale, scartata solo per «un ottica» al posto di «un'ottica», e in Europa di AVS quella sul «cessate il fuoco», scartata per «indispensable». A queste si aggiungono le 6 a cavallo di pagina, rimesse con l'intervallo di pagine: in Casa del PD anche con le due parole straniere corrette. Così nelle schede degli 11 temi non resta nessuna citazione scartata. Quando una citazione rimessa contiene un errore OCR del testo estratto, la citazione lo conserva e la nota lo segnala al revisore. Le altre citazioni non sono state confrontate una per una con il PDF: gli errori OCR trovati in revisione sono sotto, in [Cosa sbagliano le bozze](#cosa-sbagliano-le-bozze). Le note delle schede con una citazione a cavallo di pagina rimandano a #90.
- **Istituzioni e passaggi fuori tema.** Il tema riceve molti passaggi: 17 per il centrodestra, 21 per M5S, 32 per il PD, 67 per AVS, 73 per Azione-IV e 103 per +Europa, molti di argomento generale. Le citazioni scelte dal modello sono pertinenti. La sintesi del PD raccontava le autonomie della citazione scartata, ora rimessa. Quella di +Europa diceva il contrario del documento per un errore OCR: a pagina 4 il PDF chiede la firma digitale per le liste «per evitare che la competizione politica sia riservata» ai partiti già in Parlamento, l'OCR ha letto «per contro» dove passa un timbro e la sintesi diceva che il partito vuole riservarla. La sintesi è stata corretta con IA (Claude), la citazione ora comincia dalla legge sui partiti, senza la frase letta male, e la nota lo spiega. Istituzioni di AVS, rifatta il 27 novembre, ha 7 citazioni pertinenti e una sintesi che le rispecchia. Nessuna falsa assenza. I passaggi con punteggio tra 0,1 e 0,3, cioè quelli che la soglia 0,1 aggiunge rispetto a una soglia più alta, non hanno dato nessuna citazione su Istituzioni e 11 su 760 in tutti i 12 temi, senza le tre coppie rifatte il 27 novembre. Sono 202 dei 2.687 passaggi assegnati. I passaggi fuori tema hanno invece punteggi alti: nel PD un paragrafo sugli investimenti infrastrutturali ha 0,9 su Istituzioni. Alzare la soglia non li toglierebbe, quindi la soglia 0,1 resta.
- **Otto schede hanno superato le 300 parole di citazioni** e per far passare `pipeline verifica` sono state accorciate con IA (Claude). Tre già nella bozza: Lavoro del PD (329), Istituzioni di +Europa (307) ed Europa di AVS (341). Nel PD è stata tolta una citazione che descrive il problema senza proporre niente ed è stata accorciata un'altra; in +Europa è stata accorciata una citazione. In AVS è stata tolta la citazione sull'aggressione russa, che è una diagnosi, e ne sono state accorciate tre. Quella sulla via diplomatica ora arriva fino al «cessate il fuoco», copiato dal testo estratto, così la sintesi ha la sua citazione. Due dopo le citazioni scartate rimesse: Ambiente del PD (315) e Casa di AVS (350). Tre dopo quelle a cavallo di pagina: Casa e Istituzioni del PD e Scuola di +Europa. Le note delle schede dicono cosa è stato tolto. In due schede la sintesi parlava di una parte tolta ed è stata corretta con IA (Claude): Lavoro del PD degli incidenti sul lavoro, Europa di AVS dell'Ucraina e dell'escalation militare.

#### Cosa sbagliano le bozze

La revisione delle PR #84–#89 ha trovato errori che tornano in tutte le fonti. `bozza-v2.md` ha già una regola per ciascuno, ma il modello non la rispetta e `pipeline verifica` non se ne accorge, perché controlla solo che le citazioni siano nel testo. Le schede 2022 si correggono in revisione (#47). Per le bozze future ci sono due controlli ([#92](https://github.com/simones99/elezio/issues/92)): la [sintesi senza citazione](#sintesi-senza-citazione) torna al modello e, se resta, finisce nelle note; le [citazioni sovrapposte in più temi](#citazioni-sovrapposte-in-più-temi) sono un controllo di `pipeline verifica`, avviso fino a #132 e poi errore. La sotto-questione «più vicina» resta alla revisione. Le misure dei due controlli sono in [Controlli di #92](#controlli-di-92).

| Fonte | Testo citato in più temi | Schede con numeri o nomi della sintesi senza citazione |
| --- | --- | --- |
| `2022-cdx-accordo` | 7 | 1 |
| `2022-m5s-programma` | 6 | 3 |
| `2022-pd-programma` | 8 | 3 |
| `2022-avs-programma` | 2 | 3 |
| `2022-azione-iv-programma` | 7 | 5 |
| `2022-piu-europa-programma` | 4 | 3 |

Le due colonne sono misure automatiche sugli 11 temi oltre Sanità. Lo stesso testo è citato in più temi quando citazioni di due temi dello stesso partito hanno 8 parole di fila in comune: 34 casi su 739 citazioni. La seconda colonna conta le schede in cui la sintesi o il titolo hanno un numero, una sigla o un nome proprio che nessuna citazione contiene. È una misura grezza: prende anche parafrasi («l'1%» per «l'1 per cento») e nomi di sotto-questione usati come attacco di frase («Mezzogiorno»).

- **La sintesi prende frasi del documento che non cita.** Trovato in revisione in 12 schede, contando una volta quelle di Azione e IV. AVS Imprese ha sei affermazioni senza citazione (fiscalità europea, delocalizzazioni, appalti, canapa, Patente del Cibo, settori strategici); AVS Scuola il «3% del PIL» e «abrogando le norme»; AVS Casa l'«alta velocità» in Val Susa; AVS Europa il Patto di Stabilità, ora tolto dalla sintesi; Azione-IV Europa la «svolta federale», le «riforme dei Trattati» e il «budget comune», e in misura minore Giustizia, Lavoro, Fisco e Casa; +Europa Immigrazione il voto a maggioranza qualificata. Due sintesi cambiano il senso: PD Famiglia sul congedo di maternità, PD Scuola che promette la gratuità di trasporto e libri senza la condizione dell'ISEE. La regola violata: «Ogni cosa che scrivi deve essere sostenuta da una citazione». Ogni scheda ha una nota per il revisore, tranne Giustizia, Lavoro, Fisco e Casa di Azione-IV, dove il caso è minore.
- **Lo stesso testo finisce in più temi**, contro `temi.yaml` («Ogni proposta appartiene a un solo tema»). La tassazione negativa di Azione-IV è in Famiglia, Fisco e Lavoro; il fondo europeo per l'energia di M5S in Ambiente, Europa e Fisco; il 5G di +Europa in Casa e Imprese; il Patto di Stabilità del PD e il debito verde di AVS in Europa e Fisco. Fuori dalla misura, il numero chiuso di AVS è sia in Scuola sia in Sanità. Alcuni sono casi di confine, che la regola dello strumento in `temi.yaml` risolve: va scelto un tema solo.
- **Sotto-questione scelta perché la più vicina**, mentre il prompt chiede `altro`. Tre casi in revisione: in Azione-IV Lavoro sotto «Salario minimo», in AVS Europa il disarmo sotto «Difesa europea», in +Europa Lavoro il personale sanitario sotto «Sicurezza sul lavoro». Non è misurata in automatico.
- **Errori OCR nelle citazioni.** In +Europa «ed. fuori sede» (per «cd.») e nel PD «bloccchi navali» (per «blocchi»), segnalati nelle note di Istituzioni e di Immigrazione. «S Egidio», nella stessa scheda del PD, non è un errore OCR: il PDF lo scrive così. Il caso più grave è stato Istituzioni di +Europa, descritto sopra. Si correggono nel testo estratto con le correzioni OCR, non nella citazione ([#91](https://github.com/simones99/elezio/issues/91), sezione [Correzioni OCR](#correzioni-ocr)).
- **Citazioni che non sostengono nessuna frase della sintesi, e frammenti senza verbo presentati come proposte**, per esempio «il tempo libero nel doposcuola» in Scuola del PD. Trovati in revisione, non contati.

### Controlli di #92

Misure del 1° dicembre 2026. I dati e gli script sono in `elezio-fonti`, in `lavoro/misure/92/`. Gli script chiamano il codice della pipeline, comprese le esclusioni di `pipeline bozze`, quindi misurano la regola che gira davvero. Nella revisione della PR #100 le esclusioni dei partiti sono passate dalle parole ai nomi interi (vedi [Sintesi senza citazione](#sintesi-senza-citazione)) e le misure sono state rifatte: sulle schede 2022 cambia solo «Nazionale» in Lavoro di AVS, che era già segnalata per altre parole, e sulle risposte del campione non cambia niente.

**Sintesi senza citazione, senza modello.** Il controllo è passato sulle schede 2022 in due versioni: come le ha scritte il modello, cioè la prima versione di ogni file nella storia di git (PR #84–#89, e quella di #44 per Sanità), e come sono su `main` dopo la revisione. Le coppie fonte-tema contano una volta sola anche quando la fonte è condivisa.

| Schede | Coppie segnalate | Vere | Dubbie | Falsi positivi |
| --- | --- | --- | --- | --- |
| Prime versioni | 18 su 72 | 15 | 2 | 1 |
| `main` | 9 su 72 | 6 | 2 | 1 |

- **Vere.** In 8 delle 15 coppie delle prime versioni la parola viene da una citazione scartata: la sintesi racconta il punto, la citazione non c'è più. È il caso trovato in revisione in #46: il ponte sullo Stretto di Messina in Casa di AVS, la Strategia per le Aree Interne e il Piano Sud 2030 in Casa del PD, il Buono Lavoro di +Europa, l'«1,5%» del PIL per la ricerca in Scuola di +Europa. Nelle altre 7 la parola non stava in nessuna citazione, nemmeno scartata: il Patto di Stabilità in Europa di AVS, la Patente del Cibo in Imprese di AVS, il «PIL» in Scuola di AVS, «Trattati» e «PIL» in Europa di Azione-IV, l'alta velocità in Casa di Azione-IV, il reddito di cittadinanza nel titolo di Famiglia di Azione-IV, gli «Stati Uniti d'Europa» nel titolo di Europa di +Europa.
- **Dubbie**: un nome aggiunto a un contenuto che una citazione sostiene. La legge Severino in Giustizia del PD, dove la citazione descrive la norma senza nominarla, e il «progetto Mediterraneo» in Casa di M5S, dove la citazione parla delle interconnessioni tra porti.
- **Falso positivo**: «60 anni» in Lavoro del PD, dove la citazione dice «sessantesimo anno».
- **Le 12 schede della revisione.** Delle 12 schede con sintesi senza citazione trovate in revisione, il controllo ne segnala 6 per il motivo giusto: AVS Imprese, Scuola, Casa ed Europa, Azione-IV Europa e Casa. PD Famiglia è segnalata per un'altra parola, il reddito di cittadinanza della citazione scartata, e non per il congedo di maternità. Restano fuori PD Scuola (la condizione ISEE manca, non c'è una parola in più), +Europa Immigrazione («maggioranza qualificata» è fatta di parole comuni) e Giustizia, Lavoro e Fisco di Azione-IV.
- **Su `main`** restano 9 coppie. Tre la revisione le ha già segnalate nelle note (Imprese e Scuola di AVS, Europa di Azione-IV). Tre non hanno una nota e vanno a #47: l'alta velocità in Casa di Azione-IV, il reddito di cittadinanza nel titolo di Famiglia di Azione-IV e gli «Stati Uniti d'Europa» nel titolo di Europa di +Europa, che nessuna citazione nomina. Le ultime tre sono le due dubbie e il falso positivo.

Prima della taratura il controllo segnalava 19 schede su `main`, contando ogni partito: la sigla «PA» per «pubblica amministrazione» bastava a segnalare Istituzioni in 6 schede, e «UE» per «Unione Europea» Immigrazione di +Europa. Le sigle sciolte nelle citazioni hanno tolto quel caso. La misura grezza di #46 segnalava 18 schede su 66.

**Citazioni sovrapposte, senza modello.** `pipeline verifica` dà 39 avvisi sulle prime versioni e 41 su `main`, di cui 35 e 36 fuori da Sanità. Un avviso è una coppia di citazioni, quindi lo stesso testo citato in tre temi dà tre avvisi: la tassazione negativa di Azione-IV ne dà tre (Famiglia e Fisco, Famiglia e Lavoro, Fisco e Lavoro). La misura di #46 contava i testi citati, 34. Su `main` gli avvisi sono di più perché sono state rimesse, con IA (Claude), citazioni scartate, e alcune stanno in un altro tema dello stesso partito.

**Campione rilanciato.** Sei coppie 2022, una per fonte, rilanciate con il controllo in una copia a parte di contenuti e `lavoro/` (le schede su `main` non cambiano): Imprese di AVS, Europa di Azione-IV, Famiglia del PD, Immigrazione di +Europa, Casa di M5S e Casa del centrodestra. Le prime quattro sono tra le 12 della revisione. Per M5S e centrodestra la revisione non ne ha trovate, quindi si è presa Casa: per M5S è una coppia segnalata dal controllo, per il centrodestra una che non lo è. Stessa classificazione di #46, Large 4, `bozza-v2.md`. 8 chiamate, 0,199 dollari secondo i log della pipeline.

| Coppia | Chiamate prima | Senza citazione prima | Chiamate dopo | Senza citazione dopo |
| --- | --- | --- | --- | --- |
| AVS Imprese | 2 | Patente | 2 | MPS, nella nota |
| Azione-IV Europa | 1 | PIL, Trattati | 1 | nessuna |
| PD Famiglia | 2 | Cittadinanza | 2 | Cittadinanza, nella nota |
| +Europa Immigrazione | 1 | nessuna | 1 | nessuna |
| M5S Casa | 1 | Mediterraneo | 1 | nessuna |
| Centrodestra Casa | 1 | nessuna | 1 | nessuna |

- **Il secondo tentativo non ha corretto la sintesi.** Nelle due coppie con il difetto al primo tentativo, AVS Imprese e PD Famiglia, la parola veniva da una citazione scartata per una parola straniera («territoriales», «irá»). Al secondo tentativo il modello ha ripetuto la stessa citazione con la stessa parola straniera, come in #46, e ha lasciato la sintesi com'era. La scheda però ora lo dice: la nota elenca «MPS» e «Cittadinanza», che prima il revisore doveva trovare da solo.
- **Le altre quattro sono passate alla prima chiamata.** In Europa di Azione-IV e in Casa di M5S le parole segnalate prima ora sono citate («Trattati», «PIL», «mediterraneo»). Il modello però non vede il controllo alla prima chiamata, quindi è la variabilità del modello, non il controllo. In Immigrazione di +Europa la sintesi parla ancora di «maggioranza qualificata» dove la citazione dice «voto a maggioranza»: il controllo non lo vede.
- **Esito.** Con sei coppie il controllo non riduce le sintesi senza citazione, perché il secondo tentativo non le corregge, ma le porta tutte nelle note. Il caso che resta è sempre la citazione scartata per una parola straniera: la correzione dice «non trovata» senza indicare la parola, e il modello la ripete. Le sintesi senza citazione restano nel campione, quindi vale la strada 2 di #92. Si fa in due ticket: [#101](https://github.com/simones99/elezio/issues/101), il messaggio di correzione che indica la parola della citazione che non c'è nel testo, e poi, se le sintesi senza citazione restano, [#102](https://github.com/simones99/elezio/issues/102), il prompt v3 con ogni frase della sintesi legata alle sue citazioni. Le misure di #101 sono sotto.

### Messaggio di correzione di #101

Misura del 1° dicembre 2026. Le stesse sei coppie del [campione di #92](#controlli-di-92), rilanciate con il [messaggio di correzione nuovo](#citazione-non-trovata) in una copia a parte di contenuti e `lavoro/` (le schede su `main` non cambiano). Stessa classificazione di #46, Large 4, `bozza-v2.md`, commit `a098dbf`. 8 chiamate, 0,196 dollari secondo i log della pipeline. Dati e script sono in `elezio-fonti`, in `lavoro/misure/101/`: `campione.py` passa i record con il codice della pipeline, `campione-101.txt` è il risultato del rilancio e `campione-92.txt` quello dei record di #92 con il messaggio nuovo.

| Coppia | Chiamate #92 | Scartate #92, 1° → finale | Chiamate #101 | Scartate #101, 1° → finale | Senza citazione, finale #92 → #101 |
| --- | --- | --- | --- | --- | --- |
| AVS Imprese | 2 | 2 → 3 | 1 | 0 | MPS → nessuna |
| Azione-IV Europa | 1 | 0 | 2 | 0 → 0 | nessuna → nessuna |
| PD Famiglia | 2 | 4 → 2 | 2 | 1 → 0 | Cittadinanza → nessuna |
| +Europa Immigrazione | 1 | 0 | 1 | 0 | nessuna → nessuna |
| M5S Casa | 1 | 0 | 1 | 0 | nessuna → nessuna |
| Centrodestra Casa | 1 | 0 | 1 | 0 | nessuna → nessuna |

- **Le parole del messaggio sui record di #92.** Passate con il codice nuovo, le 7 citazioni scartate diverse dei due tentativi di #92 danno il messaggio previsto: «productive», «territoriales» e «proposons» per AVS Imprese, «irá» per PD Famiglia, «rendere» per una citazione del PD dove il testo dice «rendendo». La citazione su «1.350 KWh» ha tutte le parole nel testo: il messaggio dice che coincide fino a «fino» e che il testo prosegue con «ad un massimo di 1.350 KWh/anno per famiglia».
- **Il secondo tentativo ha corretto la parola.** In PD Famiglia la prima risposta aveva di nuovo «irá» nella citazione sul Reddito di Cittadinanza. Con il messaggio nuovo il modello l'ha riscritta con «andrà», che è nel testo, e la sintesi su «Cittadinanza» ora ha la sua citazione. In #92 la stessa citazione era tornata con «irá», e in #46 il secondo tentativo ripeteva quasi sempre la parola straniera.
- **Un caso solo.** Le citazioni con parole straniere al primo tentativo dipendono dal modello: questa volta AVS Imprese non ne ha avute e ha chiuso in una chiamata, quindi il messaggio è servito una volta sola. Il risultato va nella direzione voluta, ma una correzione su una non basta a dire quanto spesso il messaggio funzioni. Lo dirà il prossimo lancio di bozze, contando le parole ripetute al secondo tentativo.
- **Il controllo della sintesi ha funzionato da solo in Azione-IV Europa.** La prima risposta aveva «PIL» e «Commissione» senza citazione e nessuna citazione scartata: al secondo tentativo il modello ha aggiunto le citazioni.
- **Le parafrasi.** In PD Famiglia la sintesi ora lega il congedo di maternità al rientro al lavoro, come la citazione. È la variabilità del modello: il messaggio riguarda le citazioni, non la sintesi. In +Europa Immigrazione la sintesi parla ancora di «voto a maggioranza qualificata» per la politica migratoria. Il testo invece estende alla politica migratoria «il voto a maggioranza», e le citazioni che la scheda porta per il punto sono due frammenti della frase, «alla politica migratoria» e «e dell'asilo». Il controllo della sintesi non lo vede. PD Scuola, il caso della condizione ISEE, non era nel campione.
- **Esito per #102.** Nel campione non resta nessuna sintesi senza citazione: niente note «nella sintesi o nel titolo ci sono…». Secondo la regola di #101, quindi, la misura non chiede il prompt v3. Resta però il problema che #101 non tocca, le parafrasi che cambiano il senso: +Europa Immigrazione lo mostra ancora. Se fare [#102](https://github.com/simones99/elezio/issues/102) per quel problema lo decide il maintainer. La decisione è in [Il prompt v4](#il-prompt-v4).

## Verifica delle citazioni

Sottostringa esatta dopo normalizzazione di entrambi i lati: spazi e a capo collassati, virgolette e apostrofi tipografici unificati, trattini di sillabazione a fine riga rimossi, trattini unificati. Maiuscole e accenti restano come sono. Una citazione è un passaggio contiguo: niente `[...]`; due pezzi sono due citazioni. La ricerca avviene nella pagina indicata, che può essere un intervallo come `13-14`, con due tolleranze, provate in quest'ordine:
1. **La stessa finestra spostata di una pagina**, indietro e poi avanti, per gli errori di impaginazione dell'OCR.
2. **La finestra allargata di una pagina**, prima alla successiva e poi alla precedente, per le citazioni a cavallo di un cambio pagina quando il modello indica una pagina sola ([#90](https://github.com/simones99/elezio/issues/90)). Le pagine si uniscono con la stessa normalizzazione, quindi anche una parola sillabata a fine pagina si ricompone.

Vince il primo tentativo che trova la citazione: si allarga solo se spostare non basta. La generazione delle bozze scrive nella scheda la pagina vera, eventualmente un intervallo (`13-14`). `pipeline verifica` invece controlla solo che la citazione passi, quindi non segnala una pagina singola che dovrebbe essere un intervallo. Oltre una pagina di scarto o di allargamento la citazione è scartata.

La verifica vale per ogni scheda, in ogni stato: un errore OCR dentro una citazione non si corregge nella citazione, che non passerebbe più, ma nel testo estratto, con una correzione OCR.

### Citazioni sovrapposte in più temi

Due citazioni di schede diverse dello stesso partito e della stessa elezione sono sovrapposte quando hanno in comune almeno 8 parole di fila, cioè quando lo stesso testo del documento fonte è citato in due temi ([#92](https://github.com/simones99/elezio/issues/92)), con lo stesso criterio della misura di #46. Le parole si confrontano dopo la normalizzazione della verifica, senza punteggiatura né maiuscole.

Deciso in [#132](https://github.com/simones99/elezio/issues/132): una frase sta in due temi solo se tutte e due le citazioni lo dichiarano, ciascuna con `anche_in` uguale al tema dell'altra ([schema-scheda.md](schema-scheda.md#citazione)). `pipeline verifica` tace sulle coppie dichiarate e dà errore sulle altre:

```
2022/avs: citazioni sovrapposte in europa (pagina 6) e in fisco (pagina 6) senza anche_in: «Il debito verde deve essere escluso dal calcolo del debito pregresso e …»
sovrapposte: errori
```

- **Due bozze**: se le due schede sono tutte e due in bozza, la coppia non dichiarata è un avviso e non cambia il codice di uscita. Le bozze nascono un tema alla volta, quindi il modello non vede l'altra scheda; la scelta si fa in revisione.
- **Dichiarazione senza l'altra metà**: è un errore anche un `anche_in` che nessuna citazione di quel tema riprende, per esempio quando la revisione toglie una delle due copie e lascia il segno sull'altra.
- **Fonti condivise**: i partiti di una fonte condivisa (centrodestra, Azione-IV) hanno le stesse citazioni, quindi la riga si dice una volta sola con tutti i partiti.

Quale tema tiene la frase lo dicono gli esempi `dentro` e `altrove` di `temi.yaml` e, se tacciono, la regola «decide lo strumento che cambia». `anche_in` serve ai casi in cui la proposta è davvero di due temi, come l'esclusione della sanità dall'autonomia differenziata (Sanità e Istituzioni). Prima di #132 la sovrapposizione era solo un avviso, e su `main` se ne erano accumulati 27.

### Correzioni OCR

Deciso in [#91](https://github.com/simones99/elezio/issues/91). Quando una citazione contiene un errore dell'OCR (per esempio «bloccchi navali» per «blocchi navali»), il revisore corregge il **testo estratto** in `elezio-fonti`, non la citazione, e registra la correzione in `testo/<fonte>.correzioni-ocr.yaml`, accanto al testo:

```yaml
- pagina: 22
  ocr: bloccchi navali        # copiato dal testo estratto, così com'è
  corretto: blocchi navali    # come lo scrive il PDF
  revisore: simones99
  data: 2026-12-01
```

`pipeline correggi-ocr --fonte <id>` applica le correzioni al testo estratto e ai passaggi della stessa pagina. Non cambia gli id dei passaggi, non tocca la classificazione e non rifà l'OCR. Si può rilanciare: una correzione già applicata si salta. Si ferma senza scrivere nulla se una correzione non si può applicare: la pagina non esiste, il testo `ocr` compare più di una volta nella pagina (si allunga finché è unico) oppure non compare né compare già il testo `corretto`. Il testo `ocr` si copia dal testo estratto, non dalla citazione: deve stare su una riga, perché il confronto è esatto e non normalizza gli a capo. Nei passaggi vale lo stesso controllo, contando anche i passaggi a cavallo di due pagine, che contengono il testo dell'altra. Se il testo `ocr` non è nei passaggi, perché la segmentazione ha unito una riga o una sillabazione che il testo estratto tiene separate, il comando corregge il testo estratto e lo dice in un avviso: i passaggi servono solo a classificazione e bozze, la verifica legge il testo estratto. `pipeline estrai` riapplica le correzioni dopo ogni nuova estrazione, così un OCR rifatto non le perde. Se una non si applica più, si ferma prima di scrivere testo e passaggi e chiede di aggiornare il file; le pagine OCR appena lette restano comunque nella cache, così non si ripagano.

Perché qui e non nella citazione: la copia canonica è il PDF con il suo hash, e l'`hash` del YAML della fonte è quello del PDF, non del testo. Il testo estratto è un artefatto di lavoro. Correggerne l'OCR parola per parola, con una traccia per ogni correzione, non è riscrivere il documento. In cambio la verifica resta una sottostringa esatta, lo schema della scheda non cambia e la citazione pubblicata è identica al testo che la CI controlla. Le altre due strade del ticket sono state scartate:
- **un campo con il testo OCR originale nella citazione**: cambia lo schema e la verifica, e bisogna definire cosa sia una «piccola differenza»;
- **una tabella di correzioni applicata solo dal sito**: la scheda nel repo terrebbe le parole sbagliate.

**Passaggio illeggibile (#42).** Se l'OCR ha reso illeggibile un passaggio, il revisore lo legge nel PDF e registra la correzione. Se non si legge nemmeno nel PDF, cerca le parole in un'altra copia depositata dello stesso documento (`copie_equivalenti`) e registra la correzione sulla pagina della copia canonica. Se non basta, la scheda resta in bozza con una nota: pubblicarla senza quella citazione direbbe "nessuna proposta" dove una proposta può esserci.

Le correzioni OCR non vanno confuse con il registro delle correzioni, che è pubblico e riguarda le schede dopo la pubblicazione ([GLOSSARY.md](../GLOSSARY.md)).

## Revisione

Per il 2022, una PR per documento fonte (6 PR, fino a 36 schede per l'accordo di centrodestra). Dal 2027, una PR per tema con tutti i partiti disponibili e le 2 affermazioni del quiz del tema (vedi [playbook-fase-2.md](playbook-fase-2.md)). Per ogni scheda il revisore:

1. apre il PDF alla pagina citata e conferma che la citazione esiste e non è fuori contesto; se la citazione ha un errore OCR, lo corregge con una [correzione OCR](#correzioni-ocr) e lancia `pipeline correggi-ocr`, poi riscrive la citazione con il testo corretto;
2. conferma che la sintesi non aggiunge nulla oltre le citazioni, a partire dalle parole che la nota «Da controllare» elenca, e, per le citazioni sovrapposte che `pipeline verifica` segnala, tiene la frase in un solo tema oppure, se è davvero di tutti e due, aggiunge `anche_in` alle due citazioni (#132);
3. conferma il tema secondo gli esempi dentro/altrove;
4. se la posizione è assente, controlla con `pipeline passaggi` i passaggi assegnati e quelli scartati, cerca il tema nel testo estratto e segna quanto tempo ci mette;
5. per ogni sotto-questione del tema senza citazioni, cerca nel testo estratto se il documento ha una proposta: se c'è, aggiunge la citazione; se non c'è, la mappa "chi parla di cosa" mostra un cerchio vuoto, cioè "nessuna proposta" (#42). Una proposta citata sotto un'altra sotto-questione resta dov'è: lo «Psicologo di Base» di Azione-IV fa parte delle Case della Comunità e sta in "Medicina territoriale", non in "Salute mentale";
6. porta `stato` a `verificata`, oppure lascia bozza con una nota.

Il passo 5 c'è dal 17 dicembre 2026. Le sotto-questioni vuote delle schede verificate prima, 18 contando una volta i documenti condivisi, sono state ricontrollate lo stesso giorno: 17 confermate, una riempita (Salute mentale di Azione-IV, con la prevenzione delle dipendenze di pagina 19). Lo strumento di revisione dovrà elencare le sotto-questioni vuote di ogni scheda; finché non lo fa, si confrontano le citazioni con `temi.yaml`.

Con una correzione OCR le PR sono due, e l'ordine conta: la CI legge `elezio-fonti` dal ramo di default, quindi prima si unisce in `elezio-fonti` la PR con il testo corretto e il file delle correzioni, poi quella di `elezio` con la citazione corretta. Nell'ordine inverso il job «verifica delle citazioni» fallisce.

Non corregge lo stile della sintesi a meno che sia sbagliata. Budget: circa 10 minuti per scheda, 108 schede 2022, circa 18 ore. Il tempo del controllo delle posizioni assenti non è ancora misurato ([#61](https://github.com/simones99/elezio/issues/61)): si misura in #47.

### Strumento di revisione

Le bozze si leggono dal sito in locale, invece che da YAML e terminale ([#66](https://github.com/simones99/elezio/issues/66)). Da `sito/`:

```
ELEZIO_BOZZE=1 pnpm dev                 # bash
$env:ELEZIO_BOZZE='1'; pnpm dev         # PowerShell
```

e poi si apre `http://localhost:4321/revisione/`. L'indice elenca i documenti fonte con il conto di schede, bozze, verificate e assenti. La pagina di un documento (`/revisione/<fonte>/`) elenca le sue schede nell'ordine di revisione: tema per tema nell'ordine di `temi.yaml`, e dentro il tema i partiti nell'ordine della fonte, così le tre schede del centrodestra sullo stesso tema stanno vicine. Le posizioni assenti sono in evidenza. La pagina di una scheda mostra stato, file da modificare, titolo, sintesi, citazioni con sotto-questione, documento e pagina, `note`, `bozza_da` e la checklist qui sopra, con i link a precedente e successiva. Il numero di pagina di ogni citazione è un link che apre il PDF ufficiale a quella pagina (`#page=`, come sul sito). Per una posizione assente la pagina ricorda il passo 4 con il comando `pipeline passaggi` già compilato e il percorso del testo estratto nel repo privato.

Lo strumento non scrive nei contenuti: il revisore porta la scheda a `verificata` modificando il file, con `verificata_il` e `revisore`. Il server di sviluppo vede la modifica: basta ricaricare la pagina.

Le pagine esistono solo con `astro dev` e `ELEZIO_BOZZE=1`: le aggiunge l'integrazione in `sito/src/lib/revisione.mjs`, e stanno in `sito/src/revisione/`, fuori da `src/pages/`. In ogni build, anche con la variabile impostata, non ci sono. `tests/revisione.spec.ts` lo verifica sulla build dei contenuti di prova, che i test fanno con `ELEZIO_BOZZE=1`. Le pagine dello strumento le prova `tests/sviluppo/revisione.spec.ts`, con un server di sviluppo suo (`playwright.sviluppo.config.ts`). Astro accetta un solo server di sviluppo per progetto: per lanciare i test bisogna prima fermare quello della revisione.

## Fase 2 (programmi 2027)

`pipeline acquisisci --elezione 2027` legge il JSON della sezione Elezioni trasparenti del Ministero, riconosce i partiti in perimetro tramite `alias` del file partito, scarica, calcola hash, archivia, crea il YAML della fonte in bozza e lancia estrazione e OCR. Poi `pipeline classifica` e `pipeline bozze` senza intervento. L'umano conferma i YAML delle fonti e revisiona.

La pubblicazione è incrementale per tema, nell'ordine di `temi.yaml`, tutti i partiti disponibili insieme per ogni tema: una PR per tema con schede e affermazioni del quiz, il merge pubblica il tema. La pipeline gira su ogni programma appena il Ministero lo pubblica; la revisione parte quando sono pubblicati tutti i partiti in perimetro, o a T-32 se prima. Ore: circa 36 tra revisione, affermazioni, acquisizione e lancio, con 15 ore a settimana dichiarate da T-32 a T-15. Calendario, checklist di prontezza, ritardatari e taglio in [playbook-fase-2.md](playbook-fase-2.md).

## Costi

Misurato su M5S 2022 (#37, #58): classificazione di 124 passaggi con `ministral-14b-2512`, prompt v3 e schema a 12 chiavi 0,006 dollari, bozza di Sanità con `mistral-large-4-0` 0,015 dollari, una chiamata. AVS 2022 (#61): classificazione di 494 passaggi 0,025 dollari, con 4 o 5 ripetizioni per i passaggi saltati dal modello.

Misurato sulle 6 fonti 2022 (#44, 26 novembre 2026): classificazione di tutte le fonti con `ministral-14b-2512` 0,088 dollari; bozze di Sanità con `mistral-large-4-0` 0,172 dollari per 6 coppie, da 0,013 a 0,047 dollari a coppia, con una o due chiamate. Nelle prove di #44 su 12 temi una coppia è costata in media 0,024 dollari con i passaggi classificati. Bozze degli altri 11 temi (#46): 2,55 dollari per 63 coppie scritte e 3 fallite. Di questi, 0,28 dollari sono andati in un solo ciclo di ragionamento senza risposta. Senza quel ciclo una coppia costa in media 0,036 dollari, da 0,011 a 0,070. Il rilancio delle tre coppie fallite è costato 0,114 dollari, quindi #46 in tutto 2,66 dollari. Il conto torna con l'attività di OpenRouter del 26 novembre: 3,88 dollari su Large 4, cioè 2,72 nei log della pipeline (Sanità più #46) e 1,16 nelle prove di #44 in `lavoro/misure/44/`, che con 0,11 dollari di Medium 3.5 fanno 1,27 dollari.

Il campione di #92, 6 coppie rilanciate con il controllo della sintesi il 1° dicembre, è costato 0,199 dollari in 8 chiamate secondo i log della pipeline (`lavoro/misure/92/rilancio/log/`). Questo conto non è ancora confrontato con l'attività di OpenRouter.

Il campione di #101, le stesse 6 coppie rilanciate con il messaggio di correzione nuovo il 1° dicembre, è costato 0,196 dollari in 8 chiamate secondo i log della pipeline (`lavoro/misure/101/rilancio/log/`). Fuori dalla misura ci sono un primo rilancio interrotto: 2 chiamate su Europa di Azione-IV per 0,050 dollari, con il log in `lavoro/misure/101/fuori-misura/`, e due chiamate interrotte a metà su Imprese di AVS e Famiglia del PD, senza log. Neanche questo conto è ancora confrontato con l'attività di OpenRouter.

La misura di #102, 7 coppie con `bozza-v3.md` e con le due stesure di `bozza-v4.md` il 26 dicembre, è costata 0,932 dollari in 31 chiamate secondo i log della pipeline (`lavoro/misure/102/rilancio/` e `lavoro/misure/102/giro-2/rilancio/`): 0,228 per v3, 0,358 per la prima stesura di v4 e 0,346 per quella adottata, compreso il lancio fallito di AVS Imprese. Questo conto non è confrontato con l'attività di OpenRouter.

OCR delle 4 fonti scansionate 2022, dai log `lavoro/<fonte>/ocr-log.jsonl` (somma del 7 dicembre 2026): 0,201 dollari per 96 pagine, una chiamata a pagina e nessuna ripetuta.

| Fonte | Pagine | Costo in dollari |
| --- | --- | --- |
| `2022-avs-programma` | 38 | 0,0797 |
| `2022-pd-programma` | 24 | 0,0504 |
| `2022-cdx-accordo` (copia FdI, la canonica) | 19 | 0,0387 |
| `2022-piu-europa-programma` | 15 | 0,0323 |
| Totale | 96 | 0,2010 |

Fuori dal conto ci sono le altre due copie dell'accordo di centrodestra, lette solo per scegliere la canonica (`lavoro/2022-cdx-accordo/scelta-copia/`): Lega 14 pagine e FI 18, 0,065 dollari. Fuori anche le prove di OCR del campione d'oro (#28). Questo conto non è confrontato con l'attività di OpenRouter.

Costo di generazione del 2022 pubblicato nella pagina metodologia: classificazione 0,088, bozze di Sanità 0,172, bozze degli altri 11 temi 2,66, OCR 0,201, in tutto 3,12 dollari. Non comprende le prove e le misure (#44, #92, #101, #102).

Stima per il 2022, rifatta con le misure: 72 coppie, 6 fonti per 12 temi, tra 1,5 e 3,5 dollari di bozze; classificazione sotto il dollaro anche rilanciata; OCR con Mistral OCR a circa 0,002 dollari a pagina, sotto il dollaro per tutte le scansioni. Siamo sotto i 10 dollari per elezione, come stimato, spesa una tantum. La stima precedente diceva "pochi dollari" per le bozze: la misura lo conferma. I prezzi dei modelli su OpenRouter vanno letti su openrouter.ai/models al momento dell'uso: non sono riportati qui per non invecchiare.

`pipeline classifica` e `pipeline bozze` registrano `usage` di ogni chiamata nel repo privato, in `lavoro/log/<momento>-classifica-<fonte>.jsonl` e `lavoro/log/<momento>-bozze-<fonte>-<tema>.jsonl`; l'OCR lo registra in `lavoro/<fonte>/ocr-log.jsonl`. Ogni comando si ferma oltre il tetto di spesa, che per `pipeline bozze` vale per l'intero lancio. Il tetto funziona solo dove l'endpoint restituisce il costo (vedi [Configurazione](#configurazione)). La pagina metodologia pubblica il costo reale di generazione per elezione.

## Repo privato `elezio-fonti`

```
elezio-fonti/
├── pdf/<fonte>.pdf
├── testo/<fonte>.txt              # testo estratto con marcatori di pagina
├── testo/<fonte>.correzioni-ocr.yaml  # correzioni OCR del revisore, riapplicate da pipeline estrai
├── lavoro/<fonte>/ocr/p<NNN>.md     # uscita dell'OCR, una pagina per file (Markdown di Mistral OCR o testo di Tesseract)
├── lavoro/<fonte>/ocr/motore.txt    # motore che ha prodotto le pagine
├── lavoro/<fonte>/ocr-log.jsonl     # usage e costo di ogni pagina
├── lavoro/<fonte>/passaggi.jsonl    # passaggi segmentati, poi classificati
├── lavoro/<fonte>/classificazione.json            # modello, prompt e soglia della classificazione in passaggi.jsonl
├── lavoro/<fonte>/classificazioni/<id>.jsonl      # copia di ogni classificazione, mai cancellata
├── lavoro/<fonte>/bozze/<tema>/<partito>.json     # per ogni scheda: risposta del modello, bozza_da e registro della classificazione
└── lavoro/log/<momento>-<comando e argomenti>.jsonl  # uso e costo delle chiamate di classifica (per fonte) e bozze (per coppia)
```

Il repo pubblico tiene solo `contenuti/fonti/<fonte>.yaml` con URL, hash e percorso relativo (`testo_estratto`, `copie_equivalenti`, `ocr`). La CI pubblica clona `elezio-fonti` con un token di sola lettura per `pipeline verifica`.

`pipeline acquisisci` registra in `archivio` la prima copia su Wayback identica al byte al PDF scaricato (confronto del digest SHA-1 dell'API CDX), così l'archivio prova anche che il documento non è cambiato. Una fonte riceve `ocr` quando il PDF non ha testo nativo: più di un quarto delle pagine coperte da un'immagine, oppure meno di 50 parole a pagina. Le pagine OCR già salvate non si rifanno, quindi `pipeline estrai` si può rilanciare senza ripagarle. Per il 2022 le fonti sono 6, di cui 4 da OCR (accordo di centrodestra, PD, AVS, +Europa); la scelta della copia canonica dell'accordo è motivata in testa al suo YAML.
