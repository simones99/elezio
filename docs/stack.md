# Stack tecnico di v1: vista operativa

Ultimo aggiornamento: 22 dicembre 2026 (copertine, #53; favicon, sitemap e anteprime social; pagine dei partiti, #49; confronto tra partiti, #48). Prima: 11 dicembre 2026, script dopo il bundle del quiz e nessuno script inline (#108); 7 dicembre 2026, pagine di metodo (#54) e quiz con Open Election Compass (#50). Decisioni di fondo in [ADR 0006](adr/0006-stack-tecnico-v1.md); deciso nel ticket [Stack tecnico di v1](https://github.com/simones99/elezio/issues/7). Questo file cambia quando cambiano versioni, comandi o configurazione.

## Layout del repo

```
elezio/
├── contenuti/            # dati: temi, partiti, fonti, schede, quiz (vedi docs/schema-scheda.md)
├── docs/                 # vision, roadmap, ADR, schemi
├── pipeline/             # Python standalone (vedi docs/pipeline.md)
└── sito/                 # Astro
    ├── src/
    │   ├── content.config.ts   # collezioni con loader glob su ../contenuti, schemi zod
    │   ├── components/Testa.astro   # contenuto di <head>, comune al layout e alla pagina del quiz attivo
    │   ├── layouts/
    │   ├── pages/
    │   │   ├── index.astro
    │   │   ├── temi/[tema].astro
    │   │   ├── partiti/index.astro              # elenco dei partiti in perimetro
    │   │   ├── partiti/[partito].astro          # documento fonte, inclusione e schede del partito
    │   │   ├── confronto/[tema]/index.astro     # scelta dei due partiti
    │   │   ├── confronto/[tema]/[coppia].astro  # una pagina per coppia; il terzo partito da src/lib/terzo-partito.ts
    │   │   ├── quiz/index.astro         # pagina dedicata, senza layout del sito; JSON inline da src/lib/quiz/
    │   │   ├── metodologia.astro
    │   │   ├── crediti.astro                # generata da CREDITS.md
    │   │   ├── privacy.astro
    │   │   ├── correzioni.astro             # registro delle correzioni, da contenuti/correzioni.yaml
    │   │   ├── segnala.astro                # email già scritta alla casella del progetto, senza account (#55)
    │   │   ├── copertine/[file].ts          # copertine posterizzate in build, AVIF e WebP
    │   │   ├── anteprime/[nome].png.ts      # anteprime social, una per tema e una generica
    │   │   ├── sitemap.xml.ts               # tutte le pagine pubbliche
    │   │   ├── robots.txt.ts                # indica la sitemap
    │   │   └── 404.astro                    # indirizzi che non esistono
    │   ├── lib/quiz/            # regole.ts (soglie), genera.ts (JSON di OEC), italiano.ts (correzioni al file italiano), dati.ts (collezioni), massimo.ts (affinità sul massimo della riga), installa-massimo.ts (la mette nello store di OEC, #108)
    │   └── styles/tokens.css
    ├── public/
    │   ├── vendor/open-election-compass-2.0.0-alpha.5.*   # bundle, CSS e it.json self-hostati, licenza accanto
    │   ├── _headers                                 # CSP e header per Cloudflare Pages
    │   ├── favicon.svg, favicon.ico, apple-touch-icon.png   # la E di Cinzel in tracciato; ico e PNG derivano dall'SVG
    │   └── fonts/                                   # Cinzel e Archivo, con le licenze OFL
    ├── src/revisione/                               # strumento di revisione, solo con astro dev e ELEZIO_BOZZE=1
    └── tests/
        ├── smoke.spec.ts
        ├── home.spec.ts                             # copertina animata e ferma, link al quiz solo quando è attivo
        ├── copertine.spec.ts                        # registro, posterizzazione e contrasto del titolo, senza browser
        ├── pagina-tema.spec.ts                      # copertina, titolo a parole intere, build ferma se il titolo non si legge
        ├── anteprime.spec.ts                        # metadati Open Graph e immagini, anche con un nome di tema fuori misura
        ├── sitemap.spec.ts                          # sitemap e robots.txt, con il quiz sospeso e attivo
        ├── favicon.spec.ts                          # icone dichiarate e servite, anche dalla pagina del quiz attivo
        ├── revisione.spec.ts                        # la build non ha le bozze
        ├── pagine-partito.spec.ts                   # elenco e pagina partito, con documento comune e partito senza documento
        ├── confronto.spec.ts                        # coppie, selettore e terzo partito, con 10 partiti
        ├── quiz*.spec.ts
        ├── righe-che-tacciono.mjs                   # genera contenuti-quiz-righe-che-tacciono/, non versionata (#108)
        ├── sviluppo/revisione.spec.ts               # strumento di revisione con astro dev, playwright.sviluppo.config.ts
        ├── contenuti-prova/                         # contenuti finti per il test di fumo
        └── contenuti-quiz/                          # contenuti finti per il quiz: 24 affermazioni
```

Astro legge `../contenuti` con i loader `glob` e `file` del content layer; nessun dato pubblicato vive in `sito/`, che ha solo i contenuti inventati dei test (`tests/contenuti-prova/`). I contrassegni stanno accanto ai file dei partiti, in `contenuti/partiti/loghi/`, e il campo `logo` li indica con un percorso relativo (`./loghi/m5s.png`): la build fallisce se il file manca.

`getCollection('temi')` restituisce i temi in ordine alfabetico di id, non nell'ordine di `temi.yaml`. Le pagine li prendono da `temiInOrdine()` (`src/lib/temi.ts`), che segue l'ordine del file: lo legge `astro.config.mjs` e lo passa come costante `__ORDINE_TEMI__`, perché dentro il bundle della build il percorso dei contenuti non si ricava ([#95](https://github.com/simones99/elezio/issues/95)). In sviluppo un cambio di ordine si vede riavviando il server.

Allo stesso modo `astro.config.mjs` legge `CREDITS.md` alla radice del repo (`__CREDITI__`, per `/crediti/`) e `contenuti/correzioni.yaml` (`__CORREZIONI__`, per `/correzioni/`), con `src/lib/crediti.mjs` e `src/lib/correzioni.mjs` ([#54](https://github.com/simones99/elezio/issues/54)). Un file scritto male ferma ogni comando, `astro check` compreso: in `CREDITS.md` una sezione senza tabella o una riga con un numero di celle diverso dalle colonne; nel registro un campo mancante, una data inesistente o una scheda che non c'è. Una voce nuova di `CREDITS.md` entra nella pagina senza toccare il codice.

Un dato che i documenti del repo non hanno ancora (per esempio un costo non sommato) nelle pagine non si inventa: resta un segnaposto visibile, il componente `DaCompilare`. Ogni build elenca i segnaposti in un avviso, e con `ELEZIO_PRODUZIONE=1` la build si ferma (`src/lib/segnaposti.mjs`). La variabile sta nell'ambiente di produzione di Cloudflare Pages, non nelle anteprime: così una PR con un segnaposto si vede in anteprima. La CI rifà la stessa build con la variabile, nel job obbligatorio `build del sito`, e la PR non si unisce finché il segnaposto resta. Senza quel passo il segnaposto entrerebbe in `main` e da lì ogni deploy di produzione fallirebbe, mentre Cloudflare continua a servire l'ultima versione riuscita e il sito sembra in ordine.

Con la variabile `ELEZIO_CONTENUTI` (percorso relativo a `sito/`) il sito si costruisce da un'altra cartella, con build e cache separate per cartella: `tests/contenuti-prova` va in `dist-prova/` e `node_modules/.astro-prova/`, `tests/contenuti-quiz` in `dist-quiz/` e `node_modules/.astro-quiz/`. La usano i test: `tests/contenuti-prova/` ha tre partiti inventati con una scheda verificata, una assente e una bozza, casi che i contenuti veri non hanno ancora; `tests/contenuti-quiz/` ha i 12 temi, cinque partiti inventati e 24 affermazioni finte pubblicabili, più della soglia di 10 sotto cui il quiz è sospeso (#50, ADR 0008). Nessuno dei due entra nella build di produzione, e `tests/produzione.spec.ts` lo controlla. Il terzo server di `playwright.config.ts` costruisce `tests/contenuti-quiz-righe-che-tacciono/`, una copia di `tests/contenuti-quiz` in cui alcune righe del quiz tacciono (`risposta: assente`, ADR 0008), generata da `tests/righe-che-tacciono.mjs` e non versionata. I test che costruiscono il sito (`costruisci` in `tests/aiuti.ts`) lo fanno da una copia di `sito/` in una cartella `dist-test-*`, cancellata alla fine: Astro scrive i file dei contenuti in `.astro/` dentro la radice del sito, e due build in parallelo sulla stessa radice se li scambiavano (#45).

I test dello strumento di revisione con `astro dev` (`tests/sviluppo/`) hanno una configurazione loro, `playwright.sviluppo.config.ts`, e `pnpm test` li lancia dopo gli altri, come la CI. Astro scrive i file del content layer in `sito/.astro/`, una cartella per progetto che `cacheDir` non sposta: il server di sviluppo ci tiene il data store e la mappa delle immagini e li ricarica quando cambiano. Una build in parallelo li riscriveva con i suoi contenuti, e il server di sviluppo non trovava più i loghi (`ImageNotFound`) ([#108](https://github.com/simones99/elezio/issues/108)).

Con `ELEZIO_BOZZE=1` e `pnpm dev` il sito in locale ha anche le pagine `/revisione/`, che mostrano le bozze al revisore. Non esistono in nessuna build, anche con la variabile impostata. Uso in [pipeline.md](pipeline.md#strumento-di-revisione).

## Strumenti e versioni

- Node 26 (LTS corrente), pnpm 11. Versioni fissate in `sito/package.json` (`packageManager`, versioni esatte) e `sito/.nvmrc`.
- Astro 7.4, scaffolding del 13 novembre 2026. Nessun framework UI; isole in TypeScript vanilla.
- TypeScript 6: `astro check` non supporta ancora TypeScript 7.
- Playwright con il solo Chromium, viewport da telefono (390 px) e JavaScript spento.
- Open Election Compass: pacchetto `@open-election-compass/client` 2.0.0-alpha.5, `dist/open-election-compass.umd.min.js`, `dist/style.css` e `src/locales/it.json` copiati in `public/vendor/` con la versione nel nome del file, più `src/locales/it.json` della UI 0.13.1 inclusa nel bundle (il bundle porta solo l'inglese). Licenza GPL-3.0 in `public/vendor/LICENSE-open-election-compass.txt`, tarball, integrità e SHA-256 in `CREDITS.md`; `tests/quiz-bundle.spec.ts` controlla che i file siano invariati. Modalità "friends" spenta.
- Anteprime social: `harfbuzzjs` 1.6.4 e `woff2-encoder` 2.0.0, tutti e due in WebAssembly e senza dipendenze, trasformano le parole in tracciati; `sharp` 0.35.5, la stessa versione che usa Astro per i contrassegni, ne fa un PNG. Quando si aggiorna Astro si allinea anche `sharp`.
- Python 3.12 o successivo per `pipeline/` (vedi `docs/pipeline.md`).

## Collezioni e schemi

| Collezione | Sorgente | Schema |
| --- | --- | --- |
| `temi` | `contenuti/temi.yaml` | id, nome, definizione, sotto_questioni, dentro, altrove |
| `partiti` | `contenuti/partiti/*.yaml` | campi di `docs/schema-scheda.md` |
| `fonti` | `contenuti/fonti/*.yaml` | campi di `docs/schema-scheda.md` |
| `schede` | `contenuti/schede/**/*.md` | frontmatter di `docs/schema-scheda.md`; slug di partito, tema ed elezione coerenti con il percorso |
| `affermazioni` | `contenuti/quiz/<elezione>/*.yaml` | campi di `docs/quiz.md`; `elezione` uguale alla cartella, `tema` presente in `temi.yaml` |

Lo schema zod rifiuta la build su campi mancanti, enum sbagliati, slug non coerenti, `posizione: dichiarata` senza citazioni, `posizione: assente` con titolo. I controlli che richiedono il repo privato o incroci tra file stanno in `pipeline verifica`.

## Pagine

- Home, elenco temi, pagina tema con le schede di tutti i partiti, pagina partito con le sue 12 schede, confronto, quiz, risultato del quiz (dentro Open Election Compass), metodologia, crediti, privacy, registro delle correzioni, segnalazione. Il piede di ogni pagina con il layout del sito porta a metodologia, registro delle correzioni, segnalazione, crediti, privacy e codice sorgente.
- Segnalazioni (#55): `/segnala/` apre un'email alla casella del progetto con le domande già scritte (`src/lib/segnalazione.ts`), perché il modulo di GitHub chiede un account; il modulo resta come seconda strada. Uno script aggiunge all'email la pagina del sito da cui si arriva, letta da `document.referrer` e ridotta a percorso e `terzo`; i link nel testo di metodologia, registro delle correzioni e privacy non la mandano (`referrerpolicy`), perché l'errore non è lì; senza JavaScript la riga resta da riempire. Niente moduli di terzi: aggiungerebbero un altro responsabile del trattamento.
- Partiti: `/partiti/` elenca tutti i partiti di `contenuti/partiti/` in ordine alfabetico per sigla, e lo scrive in pagina. `/partiti/<partito>/` mostra il documento fonte (link alla copia ufficiale, hash, copia depositata dal partito se è in `copie_equivalenti`), la via di inclusione con data e fonte, e le schede pubblicate nell'ordine di `temi.yaml`. Un partito senza una fonte per l'elezione mostrata ha la pagina senza schede, con una frase che lo dice; se ha un documento per un'elezione successiva, la pagina mostra quello e dice per quale elezione è scritto. Oggi è il caso di Futuro Nazionale (#42). Lo calcola la build dalle fonti: nel codice non c'è nessun partito per nome (#49).
- Confronto: `/confronto/<tema>/<a>-<b>/` con gli slug in ordine alfabetico, una pagina per ogni coppia di partiti con una scheda pubblicata sul tema: 45 con 10 partiti, 36 nella beta 2022 che ne ha 9 (#42). `/confronto/<tema>/` è la pagina di scelta, fatta di soli link. Terzo partito: `?terzo=<slug>`, letto da un'isola (`src/lib/terzo-partito.ts`) che prende scheda e colonna della mappa dall'HTML di `/temi/<tema>/`. L'endpoint `/dati/<tema>.json` previsto prima non c'è: avrebbe chiesto una seconda copia in JavaScript del markup di scheda, citazioni e mappa. L'isola dipende quindi dagli attributi `data-*` di `Scheda.astro` e `Mappa.astro`; lo prova `tests/confronto.spec.ts` (#48).
- Quiz: `/quiz/` senza layout del sito; `<div id="open-election-compass">`, tag `<open-election-compass load-tag="#config">`, JSON inline generato in build da `src/lib/quiz/genera.ts` e stringhe italiane inline in `#lingua-it`. Il bundle è caricato solo qui, seguito dallo script che calcola l'affinità sul massimo della riga (`src/lib/quiz/installa-massimo.ts`, [quiz.md](quiz.md#affinità-sul-massimo-della-riga)). Con meno di 10 affermazioni pubblicabili (`src/lib/quiz/regole.ts`) `/quiz/` è una pagina del sito con l'avviso di sospensione, senza bundle, e la home non ha il link al quiz: legge lo stesso stato da `quiz()`, quindi il link torna da solo quando le affermazioni bastano.
- Anteprime social: `/anteprime/<tema>.png` per la pagina tema e i suoi confronti, `/anteprime/elezio.png` per tutte le altre. Le disegna in build `src/lib/anteprima.ts` dallo stesso `cinzel-var-latin.woff2` che serve il sito, senza browser e senza font di sistema, quindi vengono uguali in locale e su Cloudflare Pages. I metadati Open Graph stanno in `src/components/Testa.astro`, con URL assoluti presi da `site` di `astro.config.mjs`: anche nelle anteprime delle PR puntano al sito di produzione.
- Copertine (#53): `contenuti/copertine.yaml` registra le foto dei 12 temi e gli 8 fotogrammi della home, con gli originali in `contenuti/copertine/`. `astro.config.mjs` lo legge con `src/lib/copertine.mjs`, che ferma la build se manca la provenienza, se la licenza non è ammessa, se un file non è quello registrato (SHA-256) o se le copertine dei temi non ci sono tutte. `src/lib/immagini-copertine.ts` decide ritagli e larghezze, `src/lib/posterizza.mjs` li riduce a quattro toni con `sharp`. Che il titolo si legga lo prova `tests/produzione.spec.ts` sulle pagine costruite, a più misure di schermo. Senza fotogrammi nel registro la home ha il titolo su carta. Regole in `DESIGN.md`, «Copertine».
- Sitemap: `/sitemap.xml` ha l'URL canonico di ogni pagina, tranne la 404 e `/quiz/` quando è sospeso. È un endpoint di Astro e non `@astrojs/sitemap`, che lavora sugli indirizzi e non sa se il quiz è attivo: `src/pages/sitemap.xml.ts` legge temi, partiti e coppie dalle stesse funzioni delle pagine. Una pagina fissa nuova va aggiunta all'elenco `FISSE`; se manca, `tests/produzione.spec.ts` fallisce. `/robots.txt` non vieta niente e indica la sitemap.
- Schede in stato `bozza` non vengono renderizzate; `contestata` sì, con avviso.

## CI (GitHub Actions)

Su ogni PR, due workflow filtrati per percorso:

1. `pipeline.yml` (su `contenuti/**`, `pipeline/**`): esegue i test della pipeline, poi clona `elezio-fonti` con un token di sola lettura ed esegue `pipeline verifica`.
2. `sito.yml` (su `sito/**`, `contenuti/**`): `pnpm install --frozen-lockfile`, `astro check`, `astro build` sui contenuti veri, la stessa build con `ELEZIO_PRODUZIONE=1` (si ferma su un segnaposto), `lychee` offline sui link interni del build, Playwright sui contenuti di prova. Oggi il test di fumo apre la home, la pagina tema e un confronto e controlla schede, citazioni, assenza, bozza nascosta e niente scorrimento orizzontale; `tests/quiz.spec.ts` completa il quiz su `tests/contenuti-quiz` con Open Election Compass montato (#50). I server di `playwright.config.ts` sono tre: contenuti di prova, contenuti del quiz e righe che tacciono (#108); i due di quiz partono con `astro preview --ignore-lock`, perché Astro tiene un solo `astro preview` per progetto. Il server di sviluppo della revisione sta in `playwright.sviluppo.config.ts` e gira dopo, da solo (vedi sopra).

Il filtro per percorso sta dentro ogni workflow (job `percorsi toccati` in `pipeline.yml`, `percorsi toccati dal sito` in `sito.yml`), non in `on.pull_request.paths`: un controllo richiesto dalla protezione di `main` che non parte resterebbe in attesa e bloccherebbe la PR, mentre un job saltato vale come superato.

`sito.yml` ha il job `build del sito`, con Node da `sito/.nvmrc` e permessi `contents: read`; se Playwright fallisce carica `test-results/` come artefatto.

`pipeline.yml` ha due job, entrambi con Python 3.12 e permessi `contents: read`:

- `test della pipeline`: `python -m pytest` da `pipeline/` e `pipeline verifica` sul solo schema di fonti e schede. Non ha bisogno di secret, quindi gira anche sulle PR da fork.
- `verifica delle citazioni`: clona `pdf/` e `testo/` di `elezio-fonti` accanto al repo ed esegue `pipeline verifica` completa (hash dei PDF, citazioni nel testo estratto).

### Token di `elezio-fonti`

`verifica delle citazioni` dipende dal secret `ELEZIO_FONTI_TOKEN` del repo `elezio`: un fine-grained personal access token limitato al solo repo `simones99/elezio-fonti`, con il solo permesso Contents in lettura. Lo inserisce il maintainer (Settings, Secrets and variables, Actions) e lo rinnova alla scadenza. Il token passa solo all'azione `actions/checkout`, che lo maschera nei log e con `persist-credentials: false` non lo lascia nella configurazione di git; nessuno script lo riceve.

Senza il secret il job fallisce con un messaggio esplicito invece di ripiegare sul solo schema: la verifica delle citazioni non resta mai saltata senza che si veda. Vale anche per le PR da fork, a cui GitHub non passa i secret: cosa succede dopo lo dice `CONTRIBUTING.md`.

Le funzioni pure del sito (`livello.ts`, `mappa.ts`) si provano nella stessa suite Playwright, senza browser. Nessun altro strumento di unit test in v1.

## Deploy

Cloudflare Pages, progetto `elezio` collegato al repository dall'app GitHub «Cloudflare Workers and Pages», con accesso al solo `simones99/elezio` (#40). Ogni push su `main` va in produzione su `elezio.pages.dev`; ogni altro ramo ha un'anteprima, e la PR riceve il link in un commento.

| Impostazione | Valore |
| --- | --- |
| Build command | `pnpm astro build` |
| Root directory | `sito` (la build legge comunque `../contenuti` e `../CREDITS.md`: Cloudflare clona tutto il repository) |
| Build output directory | `dist` |
| Variabili, produzione e anteprime | `NODE_VERSION=26`, `PNPM_VERSION=11.10.0`, da tenere allineate a `sito/.nvmrc` e a `packageManager` di `sito/package.json` |
| Variabili, solo produzione | `ELEZIO_PRODUZIONE=1` (segnaposti, sopra; script di GoatCounter, sotto) |

Una variabile cambiata vale dal deploy successivo: per applicarla subito, «Retry deployment» sull'ultimo deploy di produzione.

`src/pages/404.astro` diventa `dist/404.html`. Senza quel file Cloudflare Pages tratta il sito come un'app a pagina singola e a un indirizzo che non esiste risponde con la home e lo stato 200.

## Header e analytics

`public/_headers`, controllato da `tests/intestazioni.spec.ts`. I test non ne tengono una copia: `tests/aiuti.ts` legge le CSP dal file (`CSP_DEL_SITO`, `CSP_DEL_QUIZ`), così provano quelle che vanno online. Il file:

```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; img-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin

/quiz/*
  ! Content-Security-Policy
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-eval'; img-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'
```

Lo `'unsafe-inline'` per gli stili è richiesto dagli stili scoped di Astro; da rivedere se Astro offre nonce. Per gli script non serve: `astro.config.mjs` impedisce ad Astro di mettere inline gli script piccoli (`vite.build.assetsInlineLimit`), così ogni script è un file servito da `'self'`.

`/quiz/` ha una CSP sua, con `'unsafe-eval'` in `script-src`, deciso in #40: Open Election Compass 2.0.0-alpha.5 monta Vue con il compilatore dei template nel browser (`vue.esm-bundler.js`) e compila i messaggi di vue-i18n con `new Function`, e senza modifiche al bundle non si evita (verificato in #50, `tests/quiz.spec.ts`, «con la CSP»). Non apre agli script iniettati, perché inline e domini esterni restano bloccati: allarga solo i danni di un'iniezione già riuscita, e su `/quiz/` non ci sono login, cookie né testo scritto dai visitatori. La patch del bundle è scartata in ADR 0007. Su Cloudflare Pages le regole di `_headers` che corrispondono allo stesso percorso si sommano, e due CSP valgono entrambe: la regola di `/quiz/*` toglie quella generale con `! Content-Security-Policy` prima di mettere la sua. `tests/quiz.spec.ts` prova il quiz con le due CSP lette dal file, guardando anche le violazioni che la CSP scrive in console.

GoatCounter si collega con un codice solo, `GOATCOUNTER` in `sito/src/lib/progetto.ts`, cioè il sottodominio di `goatcounter.com` (#52). Il codice è `elezio`, e le statistiche sono su `elezio.goatcounter.com`; se fosse vuoto il sito non conterebbe le visite. `Testa.astro` mette lo script in ogni pagina, ma solo nella build con `ELEZIO_PRODUZIONE=1` (`src/lib/statistiche.ts`): anteprime delle PR, sviluppo e test non contano visite. Lo script è una copia nel sito, come Open Election Compass: `public/vendor/goatcounter-count.v5.js` è `count.v5.js` di `https://gc.zgo.at` senza modifiche, con lo SHA-256 controllato da `tests/statistiche.spec.ts` e scritto in `CREDITS.md`. Caricarlo da `gc.zgo.at` avrebbe lasciato a un dominio di terzi la possibilità di cambiare uno script su ogni pagina, anche su `/quiz/` che ammette `'unsafe-eval'`: per questo `script-src` resta `'self'`. La versione numerata non cambia; per aggiornarla si prende il file nuovo, si rilegge e si cambiano nome e hash. Le due CSP di `public/_headers` ammettono solo `https://elezio.goatcounter.com` in `connect-src` e `img-src`: lo script manda il conteggio con `sendBeacon` e, se non va, con un'immagine. Cambiare codice, o scollegarlo, vuol dire cambiare insieme il codice in `progetto.ts`, le due CSP (`tests/statistiche.spec.ts`) e il testo di `/privacy/` (`tests/privacy.spec.ts`): i test lo chiedono. `/privacy/` descrive le impostazioni predefinite dell'account (Settings → Data collection: lingua e singole visite spente); se cambiano, nessun test se ne accorge e il testo va aggiornato a mano. `tests/produzione.spec.ts` controlla che ogni pagina della build di produzione abbia lo script una volta sola e, nel browser con la CSP che va online, che aprire una pagina mandi un solo conteggio, senza cookie. Nei test risponde `serviLaBuild` al posto di GoatCounter. Lo script si carica anche su `/quiz/`, perché lì serve all'evento `quiz-completato`: `src/lib/quiz/evento-completato.ts` lo manda con `window.goatcounter.count` quando compare il risultato, una volta sola e senza risposte né risultato (`docs/quiz.md`, `tests/quiz.spec.ts`). GoatCounter hosted: server Hetzner in Finlandia e Germania, operatore in Irlanda (privacy policy letta il 27 ottobre 2026).

## Fuori dallo stack v1

Ricerca full-text, service worker, ottimizzazione immagini oltre i loghi, i18n, librerie grafici. Hosting alternativo in UE (Bunny.net o Codeberg Pages) resta possibile senza cambiare la build: il sito è una cartella statica.
