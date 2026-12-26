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
| Seggio vicino al Colosseo (Roma), video del Parlamento europeo, rif. I257607 | https://multimedia.europarl.europa.eu/en/video/european-elections-2024-ambiance-shots-of-polling-station-near-the-colosseum-in-the-historical-city-center-of-rome-italy_I257607 | © Unione europea, 2024, nota legale del Parlamento europeo | 8 fotogrammi tra 2:47,6 e 2:50,8, presi il 22 dicembre 2026 dal file «Original HD», ritagliati e posterizzati in quattro toni, per la copertina animata della home; `contenuti/copertine/home-1.jpg` … `home-8.jpg` | incluso |
| Dataprint mechanical adding machine - Southern Moreton Bay Islands Museum, Russell Island, Moreton Bay, Queensland, 2012, di David Jackmanson | https://commons.wikimedia.org/wiki/File:Dataprint_mechanical_adding_machine_-_Southern_Moreton_Bay_Islands_Museum,_Russell_Island,_Moreton_Bay,_Queensland,_2012.jpg | CC BY 2.0 | Immagine fino a 1920 px di larghezza, presa il 22 dicembre 2026, ritagliata e posterizzata in quattro toni, come copertina del tema Fisco e conti pubblici; `contenuti/copertine/fisco.jpg` | incluso |
| Holbrook Model B centre lathe Crossness Pumping Station London England, di Acabashi | https://commons.wikimedia.org/wiki/File:Holbrook_Model_B_centre_lathe_Crossness_Pumping_Station_London_England.jpg | CC BY-SA 4.0 | Immagine fino a 1920 px di larghezza, presa il 22 dicembre 2026, ritagliata e posterizzata in quattro toni, come copertina del tema Lavoro e pensioni; `contenuti/copertine/lavoro.jpg` | incluso |
| 1896 Mechanical loom (8811196649), di rumpleteaser | https://commons.wikimedia.org/wiki/File:1896_Mechanical_loom_(8811196649).jpg | CC BY 2.0 | Immagine fino a 1920 px di larghezza, presa il 22 dicembre 2026, ritagliata e posterizzata in quattro toni, come copertina del tema Imprese ed economia; `contenuti/copertine/imprese.jpg` | incluso |
| Ospedale Santa Maria della Misericordia, interno, corridoio ambulatori quinto piano (Rovigo) 01, di Threecharlie | https://commons.wikimedia.org/wiki/File:Ospedale_Santa_Maria_della_Misericordia,_interno,_corridoio_ambulatori_quinto_piano_(Rovigo)_01.jpg | CC BY-SA 4.0 | Immagine fino a 1920 px di larghezza, presa il 22 dicembre 2026, ritagliata e posterizzata in quattro toni, come copertina del tema Sanità; `contenuti/copertine/sanita.jpg` | incluso |
| A classroom at the Dept of History in University of Calcutta, di Billjones94 | https://commons.wikimedia.org/wiki/File:A_classroom_at_the_Dept_of_History_in_University_of_Calcutta.jpg | CC BY-SA 4.0 | Immagine fino a 1920 px di larghezza, presa il 22 dicembre 2026, ritagliata e posterizzata in quattro toni, come copertina del tema Scuola, università e ricerca; `contenuti/copertine/scuola.jpg` | incluso |
| A Bit Lost (94234357), di Colin Huang | https://commons.wikimedia.org/wiki/File:A_Bit_Lost_(94234357).jpeg | CC BY-SA 3.0 | Immagine fino a 1920 px di larghezza, presa il 22 dicembre 2026, ritagliata e posterizzata in quattro toni, come copertina del tema Famiglia, natalità e welfare; `contenuti/copertine/famiglia.jpg` | incluso |
| Aeropuerto Punta Arenas, 2019 (02), di Draceane | https://commons.wikimedia.org/wiki/File:Aeropuerto_Punta_Arenas,_2019_(02).jpg | CC BY-SA 4.0 | Immagine fino a 1920 px di larghezza, presa il 22 dicembre 2026, ritagliata e posterizzata in quattro toni, come copertina del tema Immigrazione e sicurezza; `contenuti/copertine/immigrazione.jpg` | incluso |
| 110 kV sunset, di Uni Taz | https://commons.wikimedia.org/wiki/File:110_kV_sunset.jpg | Pubblico dominio | Immagine fino a 1920 px di larghezza, presa il 22 dicembre 2026, ritagliata e posterizzata in quattro toni, come copertina del tema Ambiente ed energia; `contenuti/copertine/ambiente.jpg` | incluso |
| Binario del treno in Via Santa Maria - Vigevano, di Capricornis crispus | https://commons.wikimedia.org/wiki/File:Binario_del_treno_in_Via_Santa_Maria_-_Vigevano.jpg | CC BY-SA 4.0 | Immagine fino a 1920 px di larghezza, presa il 22 dicembre 2026, ritagliata e posterizzata in quattro toni, come copertina del tema Casa, infrastrutture e trasporti; `contenuti/copertine/casa.jpg` | incluso |
| Courtroon in Suekawa Memorial Hall (RItsumeikan University, Kyoto, Japan), di RoyHalzenski | https://commons.wikimedia.org/wiki/File:Courtroon_in_Suekawa_Memorial_Hall_(RItsumeikan_University,_Kyoto,_Japan).JPG | Pubblico dominio | Immagine fino a 1920 px di larghezza, presa il 22 dicembre 2026, ritagliata e posterizzata in quattro toni, come copertina del tema Giustizia e diritti civili; `contenuti/copertine/giustizia.jpg` | incluso |
| Castiglione Olona - Palazzo Branda 0100, di Phyrexian | https://commons.wikimedia.org/wiki/File:Castiglione_Olona_-_Palazzo_Branda_0100.JPG | CC BY-SA 4.0 | Immagine fino a 1920 px di larghezza, presa il 22 dicembre 2026, ritagliata e posterizzata in quattro toni, come copertina del tema Europa, esteri e difesa; `contenuti/copertine/europa.jpg` | incluso |
| Académie stanislas 01444, di G.Garitan | https://commons.wikimedia.org/wiki/File:Acad%C3%A9mie_stanislas_01444.JPG | CC BY-SA 4.0 | Immagine fino a 1920 px di larghezza, presa il 22 dicembre 2026, ritagliata e posterizzata in quattro toni, come copertina del tema Istituzioni e riforme; `contenuti/copertine/istituzioni.jpg` | incluso |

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
| GoatCounter | https://www.goatcounter.com | Piano hosted gratuito; codice EUPL-1.2 | Analytics senza cookie, server in UE (ticket #4): visite e quiz completati, solo sul sito di produzione, con il codice `elezio` (#52). Lo script `count.js`, licenza ISC, è self-hostato senza modifiche: `count.v5.js` preso da https://gc.zgo.at/count.v5.js il 26 dicembre 2026, in `sito/public/vendor/goatcounter-count.v5.js` (SHA-256 `9e4391f5c18cb24de433b6ef31d8b1f1c85ee41c6f0ad274b28664168063725a`), licenza in `LICENSE-goatcounter-count.txt` accanto | incluso |
| Proton Mail | https://proton.me | Piano gratuito | Casella di contatto del progetto per segnalazioni e stampa, `elezio.contatti@proton.me` | incluso |

## Ispirazione

Progetti letti e studiati, da cui non è stato copiato codice né dati.

| Progetto | Link | Licenza | Cosa ha ispirato |
| --- | --- | --- | --- |
| Mat-O-Wahl | https://github.com/msteudtn/Mat-O-Wahl | GPL-3.0 | Piano di riserva per il quiz, metodo di punteggio con risposta neutrale |
| Stemwijzert | https://github.com/ERRuijs/Stemwijzert | nessuna | Idea della modalità cieca: proposte anonime, partiti rivelati alla fine |
| Electio Italia | https://github.com/Electio-org/italia | nessuna | Rimando per i risultati elettorali storici |
