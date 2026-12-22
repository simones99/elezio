# Crediti

elezio riusa il più possibile lavoro open source e dati pubblici esistenti. Questo file elenca ogni componente riusato, cosa ne è stato preso e sotto quale licenza. La stessa lista, in forma leggibile, va nella pagina `/crediti` del sito.

Regole per aggiungere una voce:

- una riga per componente, nella sezione giusta, nel momento in cui entra nel repository o nel sito;
- versione o data esatta del materiale preso, e link alla sua fonte;
- se si copia un file di terze parti, il testo della sua licenza va accanto al file copiato (per esempio `sito/public/vendor/LICENSE-open-election-compass.txt`);
- materiale senza licenza non si copia: al massimo si cita come ispirazione nell'ultima sezione;
- lo stato dice se la voce è già nel repository (`incluso`), solo sul branch di un prototipo (`prototipo`) o decisa ma non ancora integrata (`previsto`).

## Codice

| Componente | Link | Licenza | Cosa è stato preso | Stato |
| --- | --- | --- | --- | --- |
| Open Election Compass, client 2.0.0-alpha.5 | https://github.com/open-election-compass/client | GPL-3.0 | Bundle UMD `dist/open-election-compass.umd.min.js` e foglio di stile `dist/style.css` del pacchetto npm `@open-election-compass/client` 2.0.0-alpha.5 (tarball https://registry.npmjs.org/@open-election-compass/client/-/client-2.0.0-alpha.5.tgz, integrità `sha512-rzG8zyEpSF33J8AxCGN2wAzyozUW4tslun0FqMFZWMWk8DUOGRt6EXQzUUTYrOqujsgr62mK27x3jrSvsIEC0Q==`, commit `1f940f2` del tag `v2.0.0-alpha.5`), preso il 7 dicembre 2026 e self-hostato senza modifiche per il quiz di orientamento (ADR 0006, ADR 0007): `sito/public/vendor/open-election-compass-2.0.0-alpha.5.umd.min.js` (SHA-256 `7029fc0ac2fcae13a8df3b990d6d820b4a105e088dc03c950f579022d078f4a2`) e `sito/public/vendor/open-election-compass-2.0.0-alpha.5.css` (SHA-256 `6896a2462a055e914ef1f59a3143ae4b9a3c827f0dd0ebb27f8b3503ecb18e93`), con le stringhe italiane `src/locales/it.json` dello stesso pacchetto in `sito/public/vendor/open-election-compass-2.0.0-alpha.5.it.json` (SHA-256 `9baea69cf943794f00c257a456f60c29dec1b0151d2a9d793787c8a55fed61c9`), perché il bundle porta solo l'inglese; licenza in `LICENSE-open-election-compass.txt` accanto | incluso |
| Open Election Compass, UI 0.13.1 | https://github.com/open-election-compass/ui | GPL-3.0 (dichiarata nel registro npm) | Inclusa nel bundle del client; la versione è quella del `package-lock.json` del tag `v2.0.0-alpha.5` del client. Prese a parte solo le stringhe italiane `src/locales/it.json` del pacchetto npm `@open-election-compass/ui` 0.13.1 (tarball https://registry.npmjs.org/@open-election-compass/ui/-/ui-0.13.1.tgz, integrità `sha512-Z3xJNNjhXL0t+Lrwgzt3sUgPsCt6MxJ/NwdYE+a6EvLkC31WTuzfFdrIEWr+Kp4XX0Zs5MYLo0UvD950uHI00Q==`), in `sito/public/vendor/open-election-compass-ui-0.13.1.it.json` (SHA-256 `5e48d4feca24648a678c215206a07f39320cbdb19c96a955739b7007f046375e`), il 7 dicembre 2026 | incluso |

## Font

| Componente | Link | Licenza | Cosa è stato preso | Stato |
| --- | --- | --- | --- | --- |
| Cinzel, di Natanael Gama | https://github.com/NDISCOVER/Cinzel | SIL Open Font License 1.1 | File variabile, sottoinsieme latino in WOFF2, per le capitali dei titoli; `sito/public/fonts/cinzel-var-latin.woff2`, preso il 28 ottobre 2026 per il prototipo (#10), licenza in `OFL-cinzel.txt` accanto. La lettera E al peso 800, convertita in tracciato, è l'icona del sito (`sito/public/favicon.svg`, `favicon.ico`, `apple-touch-icon.png`) | incluso |
| Archivo, di Omnibus-Type | https://github.com/Omnibus-Type/Archivo | SIL Open Font License 1.1 | File variabile, sottoinsieme latino in WOFF2, per il testo; `sito/public/fonts/archivo-var-latin.woff2`, preso il 28 ottobre 2026 per il prototipo (#10), licenza in `OFL-archivo.txt` accanto | incluso |

## Fotografie

| Foto | Link | Licenza | Cosa è stato preso | Stato |
| --- | --- | --- | --- | --- |
| Seggio vicino al Colosseo (Roma), video del Parlamento europeo, rif. I257607 | https://multimedia.europarl.europa.eu/en/video/european-elections-2024-ambiance-shots-of-polling-station-near-the-colosseum-in-the-historical-city-center-of-rome-italy_I257607 | © Unione europea, 2024, nota legale del Parlamento europeo | 8 fotogrammi tra 2:47,6 e 2:50,8, ritagliati e posterizzati in duotono, per la copertina animata della home | prototipo |
| Corridoio ambulatori, Ospedale Santa Maria della Misericordia (Rovigo), di Threecharlie | https://commons.wikimedia.org/wiki/File:Ospedale_Santa_Maria_della_Misericordia,_interno,_corridoio_ambulatori_quinto_piano_(Rovigo)_01.jpg | CC BY-SA 4.0 | Miniatura da 1920 px, in duotono inchiostro-carta e ritagliata, come copertina di prova del tema Sanità | prototipo |

## Dati e documenti fonte

| Fonte | Link | Condizioni | Cosa è stato preso | Stato |
| --- | --- | --- | --- | --- |
| Ministero dell'Interno, Elezioni trasparenti, politiche 2022 | https://dait.interno.gov.it/elezioni/trasparenza/elezioni-politiche-2022 | Documenti pubblicati per legge (art. 4 l. 165/2017); diritti dei rispettivi partiti | Programmi depositati, solo come link con hash e citazioni brevi con pagina; contrassegni a fini identificativi dei nove partiti in perimetro presenti nel 2022 (Azione e Italia Viva con quello della loro lista unica), in `contenuti/partiti/loghi/` con l'URL di origine di ognuno | incluso |
| Futuro Nazionale, sito ufficiale | https://futuronazionale.it/ | Diritti del partito; riprodotto solo a fini identificativi, senza alterazioni, come gli altri contrassegni (ticket #4) | Contrassegno a fini identificativi, SVG senza modifiche preso il 13 novembre 2026, perché il partito non ha un deposito 2022 al Ministero; `contenuti/partiti/loghi/futuro-nazionale.svg`, URL di origine e hash nel README accanto | incluso |

## Servizi

Servizi esterni su cui il sito gira, gratuiti. Non sono componenti copiati: si elencano perché il lettore sappia chi tratta le sue richieste.

| Servizio | Link | Condizioni | Uso | Stato |
| --- | --- | --- | --- | --- |
| Cloudflare Pages | https://pages.cloudflare.com | Piano gratuito | Hosting del sito statico e indirizzo ufficiale `elezio.pages.dev`, anteprime delle PR (ADR 0006) | incluso |
| GoatCounter | https://www.goatcounter.com | Piano hosted gratuito; codice EUPL-1.2 | Analytics senza cookie, server in UE (ticket #4) | previsto |
| Proton Mail | https://proton.me | Piano gratuito | Casella di contatto del progetto per segnalazioni e stampa, `elezio.contatti@proton.me` | incluso |

## Ispirazione

Progetti letti e studiati, da cui non è stato copiato codice né dati.

| Progetto | Link | Licenza | Cosa ha ispirato |
| --- | --- | --- | --- |
| Mat-O-Wahl | https://github.com/msteudtn/Mat-O-Wahl | GPL-3.0 | Piano di riserva per il quiz, metodo di punteggio con risposta neutrale |
| Stemwijzert | https://github.com/ERRuijs/Stemwijzert | nessuna | Idea della modalità cieca: proposte anonime, partiti rivelati alla fine |
| Electio Italia | https://github.com/Electio-org/italia | nessuna | Rimando per i risultati elettorali storici |
