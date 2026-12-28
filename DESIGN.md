---
name: elezio
description: I programmi elettorali per tema, con la citazione alla lettera e la pagina del documento ufficiale.
colors:
  inchiostro: "#271002"
  inchiostro-2: "#5C4636"
  carta: "#FAF8F1"
  pietra-2: "#ECE7DF"
  tono-chiaro: "#B4ABA1"
  linea: "rgba(39,16,2,.18)"
  velo: "rgba(39,16,2,.42)"
typography:
  display:
    fontFamily: "Cinzel, serif"
    fontSize: "clamp(50px, 13vw, 104px)"
    fontWeight: 500
    lineHeight: 0.95
    letterSpacing: "0.01em"
  headline:
    fontFamily: "Cinzel, serif"
    fontSize: "19px"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "0.02em"
  marchio:
    fontFamily: "Cinzel, serif"
    fontSize: "19px"
    fontWeight: 600
    letterSpacing: "0.14em"
  title:
    fontFamily: "Archivo, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.22
    fontVariation: "'wdth' 112"
  body:
    fontFamily: "Archivo, sans-serif"
    fontSize: "16.5px"
    fontWeight: 400
    lineHeight: 1.55
    fontVariation: "'wdth' 108"
    fontFeature: "'tnum'"
  body-lead:
    fontFamily: "Archivo, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
    fontVariation: "'wdth' 108"
  quote:
    fontFamily: "Archivo, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
    fontVariation: "'wdth' 108"
  sigla:
    fontFamily: "Archivo, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    letterSpacing: "0.03em"
    fontVariation: "'wdth' 118"
  label:
    fontFamily: "Archivo, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    letterSpacing: "0.06em"
    fontVariation: "'wdth' 118"
  meta:
    fontFamily: "Archivo, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    letterSpacing: "0.04em"
    fontVariation: "'wdth' 118"
  nota:
    fontFamily: "Archivo, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.55
    fontVariation: "'wdth' 108"
rounded:
  none: "0px"
  full: "50%"
spacing:
  xs: "4px"
  sm: "10px"
  md: "16px"
  gutter: "20px"
  lg: "28px"
  xl: "34px"
  xxl: "44px"
components:
  tondo:
    backgroundColor: "{colors.inchiostro}"
    textColor: "{colors.carta}"
    rounded: "{rounded.full}"
    size: "52px"
  tondo-pop:
    backgroundColor: "{colors.inchiostro}"
    textColor: "{colors.carta}"
    rounded: "{rounded.full}"
    size: "44px"
  link-caps:
    textColor: "{colors.inchiostro}"
    typography: "{typography.label}"
  citazione:
    backgroundColor: "{colors.pietra-2}"
    textColor: "{colors.inchiostro}"
    typography: "{typography.quote}"
    rounded: "{rounded.none}"
    padding: "16px 18px"
  contrassegno:
    rounded: "{rounded.full}"
    size: "40px"
  contrassegno-mappa:
    rounded: "{rounded.full}"
    size: "30px"
  mappa-punto:
    textColor: "{colors.inchiostro}"
    rounded: "{rounded.full}"
    size: "44px"
  mappa-punto-hover:
    backgroundColor: "{colors.pietra-2}"
  scheda:
    backgroundColor: "{colors.carta}"
    textColor: "{colors.inchiostro}"
    padding: "32px 0 34px"
  pop-up:
    backgroundColor: "{colors.carta}"
    textColor: "{colors.inchiostro}"
    rounded: "{rounded.none}"
    width: "min(560px, 100vw)"
  scelta-partito:
    textColor: "{colors.inchiostro-2}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "7px 12px"
  scelta-partito-on:
    backgroundColor: "{colors.inchiostro}"
    textColor: "{colors.carta}"
---

# Design System: elezio

## Overview

**Creative North Star: "L'etichetta civica"**

La pagina di un'etichetta italiana di pregio applicata al dovere civico: capitali romane da iscrizione per i titoli, grottesco largo per il testo e l'interfaccia, inchiostro bruno su carta calda, tantissima aria. Il sistema è costruito per un elettore che legge da telefono in momenti brevi: una riga dice cosa propone un partito, un tocco mostra le parole esatte del programma e la pagina da cui vengono. Le immagini sono due e non si mescolano: il contrassegno ufficiale del partito, piccolo e inalterato, che identifica; e la copertina della home e di ogni tema, una fotografia posterizzata in quattro toni di inchiostro su carta che dà atmosfera e non dice nulla sui partiti. Tutto il resto è tipografia, filetti e due toni di carta.

La gerarchia è piatta per principio: ogni partito riceve la stessa sequenza di elementi, lo stesso spazio e lo stesso peso, in ordine alfabetico. Un'assenza ("il programma non tratta il tema") occupa lo stesso posto e la stessa gerarchia di una posizione dichiarata. Lo stato di una posizione si legge da segni grafici (punto pieno, cerchio vuoto, trattino), mai da un colore.

Rifiuti confermati: la griglia di card con accento blu dei siti civici, il grigio da modulistica della pubblica amministrazione, qualunque colore di partito nell'interfaccia, le fotografie a colori, le illustrazioni e le immagini generate.

**Key Characteristics:**
- Monocromia calda: un solo inchiostro bruno su carta crema, con un secondo tono di carta per le citazioni.
- Capitali lapidarie (Cinzel) solo per titolo del tema, titolo del pop-up e marchio; tutto il resto in Archivo esteso.
- Superfici piatte, angoli vivi; il tondo è riservato a contrassegni, punti della mappa e bottoni d'azione.
- Etichette e link in maiuscoletto largo e spaziato; i link sono sottolineati.
- Ogni citazione porta documento e pagina, con la pagina come link al PDF ufficiale.
- Il contenuto è HTML statico; la mappa interattiva è un arricchimento.

## Colors

Una monocromia bruna su carta calda: un inchiostro, la sua versione attenuata, due carte e un filetto trasparente.

### Primary
- **Inchiostro bruno** (inchiostro): testo principale, titoli, filetto forte sopra la mappa e sopra il confronto, fondo dei bottoni tondi, chip del partito selezionato, contorno di focus, selezione del testo (invertita su carta). È l'unico colore attivo del sistema.

### Neutral
- **Carta crema** (carta): fondo della pagina e del pop-up. Valore fissato dall'utente, misurato sul riferimento moncalisse.com; registrato come eccezione approvata in `.impeccable/config.json` (regola `cream-palette`). Non va "corretto" verso il bianco.
- **Inchiostro attenuato** (inchiostro-2): testo secondario: nota sotto il titolo, nomi estesi dei partiti, metadati della scheda, fonte della citazione, legenda, frasi di assenza, intestazione "Questione".
- **Pietra chiara** (pietra-2): fondo del riquadro di citazione e alone del punto della mappa al passaggio del puntatore. Il contratto di direzione indicava una pietra più scura (#DED8CF) per i riquadri; la build scelta usa questa più chiara per citazioni e stati, e la pietra scura non compare nella variante D.
- **Tono chiaro** (tono-chiaro): il terzo dei quattro toni delle copertine. Nell'interfaccia sta solo dietro la copertina della home, finché la foto non arriva: il titolo in inchiostro si legge subito.
- **Filetto** (linea): divisori tra schede, righe della mappa, testata, testa del pop-up, bordi delle chip non selezionate.
- **Velo** (velo): fondo dietro il pop-up aperto, lo stesso inchiostro al 42%.

### Named Rules
**The Neutralità Rule.** Nessun colore di partito, mai: né negli accenti, né nei punti della mappa, né nelle chip, né negli stati. Il colore appare solo dentro il contrassegno ufficiale, che è un'immagine del partito e non dell'interfaccia.

**The Un Inchiostro Rule.** L'interfaccia ha un solo colore attivo, l'inchiostro bruno. Uno stato, una selezione o un'enfasi si esprimono con peso, forma, riempimento o inversione inchiostro su carta, non con una nuova tinta.

## Typography

**Display Font:** Cinzel (con serif), variabile 400-900, self-hosted
**Body Font:** Archivo (con sans-serif), variabile 100-900, larghezza 62-125%, self-hosted

**Character:** Capitali romane da iscrizione contro un grottesco allargato: la lapide dà il nome alle cose, il grottesco le spiega. Archivo non si usa mai alla larghezza normale: il testo corrente sta a 108%, titoli di scheda a 112%, etichette, sigle e metadati a 118%.

### Hierarchy
- **Display** (Cinzel 500, clamp(50px, 13vw, 104px), interlinea 0.95, maiuscolo): solo il nome del tema in testa alla pagina, allineato a sinistra, e il marchio "Elezio" dentro la copertina della home (vedi Copertine). Il titolo può stare su più righe ma non spezza mai una parola: se la più lunga non entra ("Infrastrutture", "Immigrazione" a 390px) il corpo scende quanto basta, solo per quel tema. "E" ed "ed" stanno sulla riga della parola che segue (#53, `sito/src/lib/titolo.ts`).
- **Headline** (Cinzel 500, 19px, interlinea 1.15, maiuscolo, spaziatura 0.02em): titolo della sotto-questione nel pop-up e nome del tema in testa alle schede della pagina partito.
- **Marchio** (Cinzel 600, 19px, spaziatura 0.14em): il nome "Elezio" nella testata.
- **Title** (Archivo 700, 21px, interlinea 1.22, larghezza 112%, `text-wrap: balance`): titolo della scheda, la riga che dice cosa propone il partito. Nel confronto a due colonne su telefono scende a 17.5px e si stringe (vedi Layout). Per una posizione assente il peso scende a 500, stessa dimensione e stesso posto.
- **Body** (Archivo 400, 16.5px, interlinea 1.55, larghezza 108%, cifre tabellari): sintesi, massimo 62ch. La definizione del tema sotto il titolo sale a 17px, massimo 52ch.
- **Quote** (Archivo 400, 16px, interlinea 1.55): testo della citazione nel riquadro; 14.5px dentro la riga aperta della mappa.
- **Sigla** (Archivo 700, 15px, larghezza 118%, spaziatura 0.03em): sigla del partito accanto al contrassegno; 12px nella testa della mappa.
- **Label** (Archivo 600, 13px, larghezza 118%, spaziatura 0.06em, MAIUSCOLO): link e azioni testuali ("Leggi nel programma · 4 citazioni", "Vai alla scheda completa").
- **Meta** (Archivo 400, 12-12.5px, larghezza 118%, spaziatura 0.04-0.05em, MAIUSCOLO, inchiostro attenuato): metadati della scheda (tipo di documento, livello, stato) e riga fonte della citazione. Lo stato di verifica è in inchiostro pieno e 700.
- **Nota** (Archivo 400, 12.5-13px, inchiostro attenuato): nota sotto il titolo, legenda della mappa, istruzioni d'uso, sotto-questione sopra la citazione.

### Named Rules
**The Lapide Rule.** Cinzel compare solo dove si nomina: tema, sotto-questione nel pop-up, marchio. Mai per testo corrente, metadati, bottoni o etichette.

**The Grottesco Largo Rule.** Archivo si usa sempre allargato (108% testo, 112% titoli, 118% etichette e sigle). Il maiuscolo spaziato è riservato a link, metadati e fonti; il testo di lettura resta in tondo minuscolo.

## Layout

Colonna singola su telefono (riferimento 390px), con margine laterale di 20px (gutter). Da 900px il margine diventa `max(48px, (100vw - 1120px) / 2)`, cioè un contenuto di circa 1120px centrato, e l'elenco delle schede passa a due colonne con 56px di spazio tra le colonne.

Sequenza della pagina tema: testata sottile (marchio a sinistra, percorso in maiuscoletto a destra, filetto sotto); copertina con il titolo del tema in display nella fascia inchiostro attaccata alla foto (vedi Copertine; senza copertina il titolo sta su carta); definizione rientrata di `clamp(0px, 8vw, 180px)` sotto il titolo, poi la nota; la mappa "chi parla di cosa" con legenda e istruzioni; le schede dei partiti in ordine alfabetico; in fondo l'azione verso il confronto. La pagina confronto ripete testata e titolo, poi la scelta dei partiti, la mappa ristretta ai partiti scelti e le schede affiancate, in ordine alfabetico: due colonne uguali con filetto verticale, anche su telefono; con un terzo partito tre colonne da 900px e una colonna sola impilata sotto (#48). Le due colonne su telefono sono larghe circa 160px (128px su uno schermo da 320): lì il titolo scende a 17.5px, sotto i 400px di schermo si stringe alla larghezza 100% e sotto i 375px va a 16px e 90%, così le parole lunghe ("presidenzialismo") restano intere; la sintesi a 15px, la citazione a 14.5px con 12px di margine, l'aria sopra a 18px, e l'etichetta del bottone tondo va sotto il disco. Altrove le misure sono quelle della scheda. Alla coppia si arriva dalla pagina di scelta del tema (`/confronto/<tema>/`): un partito per riga, con contrassegno e sigla, che si apre sui confronti possibili. Nessuna coppia è proposta per prima. Se due o tre partiti del confronto hanno lo stesso documento fonte, le loro schede sono uguali: una frase sotto la scelta dei partiti lo dice ("FdI e Lega hanno depositato lo stesso documento: le loro schede vengono da lì.").

Sequenza della pagina partito (#49), senza copertina: contrassegno a 40px con la sigla, nome del partito in Archivo 700 (`clamp(30px, 8vw, 44px)`, come le pagine di testo: Cinzel non nomina i partiti), una frase, link all'elenco; poi "Documento fonte" e "Perché è in elezio", affiancati da 900px; poi le schede nell'ordine dei temi. Del documento si vedono titolo, tipo, livello, pagine e link alla copia ufficiale; impronta, data e altre copie si aprono con un `details`. Un partito senza documento per l'elezione ha la stessa pagina, con la frase che lo dice al posto delle schede. L'elenco dei partiti ha una riga per partito, tutte alte uguali: contrassegno, sigla, nome e quante schede ci sono. L'ordine è alfabetico per sigla ed è scritto sopra l'elenco.

Ritmo: le schede sono separate da un filetto e da 32-34px di aria sopra e sotto; dentro la scheda gli elementi stanno a 10-16px l'uno dall'altro; le azioni si staccano di 28px. La mappa della pagina tema ha due forme (#42). Su telefono è una pila di blocchi, uno per questione: il nome a tutta larghezza e sotto i partiti su due file da 5 colonne uguali (70px l'una a 390px di schermo, 56px a 320px). Da 900px è una griglia: la colonna delle questioni prende almeno 200px, i partiti si dividono lo spazio restante in parti uguali e ogni riga è alta almeno 54px. La griglia vuole almeno 44px per partito, cioè 640px di contenuto con 10 partiti: dove non ci sono, come nella colonna destra della pagina con copertina tra 900 e circa 1260px di schermo, restano i blocchi. Nel confronto, con 2 o 3 partiti, la mappa è una griglia anche su telefono, con una colonna di 50px per partito.

### Named Rules
**The Parità Rule.** Ogni partito riceve la stessa sequenza di elementi, la stessa larghezza di colonna e lo stesso spazio, in ordine alfabetico. Nessun partito è evidenziato, ingrandito o messo per primo per altre ragioni.

**The Senza JavaScript Rule.** Schede, citazioni e confronto sono HTML leggibile senza script; le citazioni si aprono con `details`. Nel sito Astro la mappa è HTML statico generato dalle schede; nel prototipo la disegna JavaScript solo per non ripetere i dati a mano.

## Copertine

La copertina è una fotografia d'atmosfera (vedi `GLOSSARY.md`): non dice nulla su un partito o su una posizione e, tolta, la pagina non perde contenuto. Il titolo del tema sta in una fascia color inchiostro attaccata alla foto, ed è testo HTML. Criterio deciso nel ticket #15; prototipo in `prototipi/15-copertina-sanita/` sul branch `prototipo/10-scheda-confronto`. La home ha regole sue, decise nel ticket #20 (sezione Home).

### Dove
- **Sì:** home (una scheda che entra nell'urna, in fotogrammi: vedi Home) e le 12 pagine tema, una copertina per tema.
- **No:** pagina partito (un'immagine accanto a un partito diventa un'associazione), confronto, quiz, pop-up.
- **Tutte o nessuna:** le copertine dei 12 temi si pubblicano insieme; un tema con la foto e uno senza sembrerebbero di importanza diversa. La home può arrivare prima. Le copertine non bloccano la beta.
- **Stabile tra le elezioni:** la copertina appartiene al tema, non alla scheda né all'elezione.

### Posizione nella pagina tema
- **Telefono (sotto 900px):** subito sotto la testata la foto a tutta larghezza, alta `clamp(150px, 44svh, 440px)`, ritaglio 4:5 con `object-fit: cover`; attaccata sotto, la **fascia**: un riquadro color inchiostro alto quanto il titolo, che ci sta dentro in display, in carta, con il margine laterale della pagina. Poi definizione, nota, credito, mappa e schede.
- **In orizzontale, da 560 a 900px di larghezza (telefono girato, computer con lo zoom al 200%):** foto a sinistra (5 parti su 12) e fascia a destra (7 parti), così si vedono insieme. Il titolo scende a `clamp(50px, 11vw, 104px)`. Sotto i 560px, in orizzontale, la foto è alta `30svh`.
- **Da 900px:** pagina divisa. La copertina occupa la colonna sinistra (5 parti su 12), alta quanto lo schermo e ferma (`position: sticky`) mentre si scorre: sopra la foto, sotto la fascia con il titolo, `clamp(50px, 7vw, 96px)`, e sotto gli 800px di altezza al massimo `9svh`, perché ci stia intero anche con la spaziatura del testo allargata. La fascia resta sul bordo dello schermo anche prima di scorrere, quando la testata spinge la copertina più in basso. Nella colonna destra (7 parti) scorre tutto il contenuto: definizione, nota, credito, mappa, schede in una colonna sola, azione verso il confronto; il margine laterale scende a 48px.
- **Un solo ordine:** quello che si vede è l'ordine del documento, a ogni larghezza. Niente `order` in CSS.
- Funziona senza JavaScript: solo CSS.

### Home
La copertina della home è una sequenza: lo scorrimento infila la scheda nell'urna. Deciso nel ticket #20; prototipo in `prototipi/20-home/` (variante E) sul branch `prototipo/10-scheda-confronto`.
- **Materiale:** 8 fotogrammi da un video vero, oggi il video del Parlamento europeo I257607 (seggio vicino al Colosseo, 2024) tra 2:47,6 e 2:50,8: la scheda piegata entra nella fessura, la mano si apre e si ritira, resta l'urna vuota. Duotono posterizzato come ogni copertina (vedi Cosa: soggetto e trattamento), ritaglio che esclude il manifesto delle liste con i simboli dei partiti. Mai livelli ritagliati e ritoccati da una foto ferma.
- **Scorrimento:** la copertina sta in una sezione alta `230svh` con un palco `position: sticky` alto uno schermo. Lo scorrimento sceglie il fotogramma con le animazioni legate allo scorrimento (`animation-timeline: view()`, un intervallo per fotogramma sull'88% della sezione): prima dell'inizio si vede il primo, alla fine resta l'ultimo, poi la pagina riprende a scorrere. Niente video, niente JavaScript.
- **Senza animazione:** senza supporto (Firefox) o con `prefers-reduced-motion: reduce` la sezione è alta `clamp(240px, 64svh, 620px)` su telefono e `72svh` da 900px, con fermo il terzo fotogramma (la scheda a metà nella fessura).
- **Titolo:** il marchio "Elezio" in display (Cinzel 500, `clamp(56px, min(17vw, 22svh), 120px)` su telefono, `min(17vw, 18svh)` in orizzontale sotto i 560px, `clamp(56px, min(11vw, 22svh), 176px)` da 900px), **in inchiostro**, in alto a sinistra dentro la foto con il margine laterale della pagina. È l'unico titolo sopra una foto: la scena è chiara e la zona dietro il titolo è sgombra in ogni fotogramma. I ritagli (4:5 in verticale, 16:9 da 900px e in orizzontale) sono agganciati in alto, così quella zona non si taglia, e spostano la scena perché la scheda non passi sotto il titolo.
- **Vai ai temi:** sempre visibile durante l'animazione, in basso a sinistra sulla foto: riquadro carta ad angoli vivi, link in maiuscoletto con la freccia in giù, che porta all'indice dei temi. Il contorno del fuoco sta dentro il riquadro, perché fuori c'è la foto.
- **Peso:** tutti gli 8 fotogrammi insieme stanno negli 80 KB della copertina su telefono (#53: 39 KB in AVIF, 36 KB in WebP senza perdita; 36 KB in AVIF il ritaglio largo a 1200 px).
- **Dopo la copertina:** riga di credito; promessa in Archivo 700 grande ("I programmi elettorali per tema, con le parole esatte dei partiti."); una riga che spiega; elezione e stato in meta ("Politiche 2022 · beta"); striscia di copertura della Fase 2 (vedi `docs/playbook-fase-2.md`); azioni tonde, "Leggi per tema", "Fai il quiz" (solo con il quiz attivo) e "Leggi per partito"; l'indice dei 12 temi, righe numerate con nome in Cinzel e definizione, due colonne da 900px; la banda del quiz tra due filetti inchiostro, solo con il quiz attivo; "Come lavora elezio" in tre regole; il piede con Metodologia, Registro delle correzioni, Segnala un errore, Crediti, Privacy, Codice sorgente e la riga "Sito indipendente, nessun partito lo finanzia".
- **Scartate:** il quiz come blocco principale, la griglia a scatole, la pagina divisa come i temi, la foto ferma del seggio con cabine (nel duotono il titolo non arriva a 3:1).

### Cosa: soggetto e trattamento
- **Soggetto:** "lo strumento, non il conflitto". Un luogo o un oggetto ordinario dove il tema accade (una corsia d'ospedale, un'aula, uno sportello, una banchina, un'aula di tribunale vuota, un traliccio).
- **Esclusi:** volti riconoscibili (solo persone di spalle o lontane); leader e politici; eventi di cronaca (proteste, sbarchi, arresti, disastri, emergenze); simboli, bandiere, manifesti e sedi di partito.
- **Test dell'opuscolo:** la foto potrebbe stare sull'opuscolo di uno qualunque dei partiti in perimetro senza che nessuno protesti. Se no, si cambia foto.
- **Duotono posterizzato:** ogni copertina, ferma o in fotogrammi, è ridotta a quattro toni piatti tra inchiostro e carta, come una serigrafia. Deciso nel ticket #25 perché i fotogrammi del video, morbidi e compressi, sembravano di bassa qualità; vale anche per le foto ferme dei temi, così home e temi restano un solo mondo visivo. Procedimento, in build e dentro il file (nessun filtro CSS o SVG):
  1. scala di grigi, ritaglio e riduzione alla larghezza finale;
  2. curva: il 6% più scuro diventa nero pieno, il 6% più chiaro bianco pieno;
  3. levigatura: sfocatura gaussiana di 1,5 px e poi mediana di 9 px, perché i bordi dei toni siano netti e non sfrangiati;
  4. quattro livelli, mappati in modo lineare da inchiostro (`#271002`, le ombre) a carta (`#FAF8F1`, le luci): `#271002`, `#6D5D52`, `#B4ABA1`, `#FAF8F1`.
- **Regolazione per immagine:** curva e levigatura si possono regolare foto per foto (o video per video) quando una zona diventa una macchia o un dettaglio importante sparisce; i quattro livelli e i loro toni no. I valori usati vanno nelle modifiche del registro.
- Nessun'altra tinta, nessun velo, nessuna sfumatura sopra la foto, nessuno schiarimento oltre il trattamento.
- **Trattamenti scartati (ticket #25):** grana di pellicola (63 KB per gli 8 fotogrammi, quasi invisibile su telefono), contrasto alto con grana (resta una foto morbida), dithering ordinato a pixel grossi (12 KB, ma ha un tono da computer d'epoca), retino a punti (2 MB nel file; nel browser con un filtro SVG non ha peso, ma dipende dal supporto di Safari e ridisegna a ogni fotogramma), grana generata da un filtro SVG. Prototipo: `prototipi/20-home/?variant=E&tratt=…` e `foto/trattamenti.py` sul branch `prototipo/10-scheda-confronto`.
- **Il titolo si legge sempre:** nelle pagine tema nessun testo sta sopra la foto. Il titolo sta nella fascia, in carta su inchiostro (17:1), quindi una foto non si sceglie né si scarta per il titolo. Nella prima versione stava sulla foto e la build misurava una zona fissa del file; ma ogni schermo ritaglia in modo diverso, e in orizzontale si perdevano fino a 17 lettere su 25. Ora `sito/tests/produzione.spec.ts` misura quello che il browser mostra, lettera per lettera, nei 12 temi e in ogni fotogramma della home, a 10 misure di schermo, da 320 a 3440px e con lo zoom al 400%: una lettera non passa se almeno un terzo del fondo che tocca sta sotto 3:1, o se non si vede. Un altro test allarga la spaziatura del testo come chiede WCAG 1.4.12: solo in quel caso una parola che non entra può andare a capo al suo interno, e nelle finestre basse il titolo deve vedersi tutto senza scorrere.
- **Alt:** descrive la scena in modo neutro, senza aggettivi di giudizio ("Il corridoio degli ambulatori di un ospedale pubblico…").

### Fonti e provenienza
- **Ammesse:** Wikimedia Commons con pubblico dominio, CC0, CC BY o CC BY-SA; foto del maintainer, rilasciate CC BY-SA 4.0 come i dati; foto e video del Parlamento europeo sotto la sua [nota legale](https://www.europarl.europa.eu/legal-notice/), che ammette riuso e opere derivate citando la fonte ("© Unione europea, anno"), presi dal Multimedia Centre o da Commons.
- **Escluse:** licenze NC e ND (la posterizzazione è una modifica), Unsplash e Pexels (licenza propria, provenienza fragile), archivi con condizioni proprie (tranne il Parlamento europeo, ammesso sopra), immagini generate da AI.
- **Registro:** ogni copertina è registrata in un file di contenuto in `contenuti/` con tema, file, autore, titolo, URL della fonte, licenza, data di presa, modifiche ("duotono posterizzato, ritaglio", con curva e levigatura se diverse da quelle standard), alt. Senza registrazione completa la build la rifiuta. Ogni copertina ha anche la sua riga in `CREDITS.md`, da cui si genera la pagina `/crediti`: un test controlla che ci siano tutte.
- **Credito visibile:** per ogni copertina (nei temi dopo la nota, nella home sotto la foto) una riga in stile meta (12px, larghezza 118%, maiuscolo, inchiostro attenuato): "Foto Autore · CC BY-SA 4.0 · Wikimedia Commons · posterizzata", con link alla pagina del file e alla licenza. Per il Parlamento europeo: "Video Parlamento europeo · © Unione europea, 2024 · fotogrammi posterizzati", con link alla pagina dell'elemento.
- **Scelta e correzioni:** sceglie il maintainer applicando il test dell'opuscolo; una copertina contestata segue il registro delle correzioni come una scheda: si sostituisce e si annota.

### Peso e caricamento
- AVIF con fallback WebP tramite `<picture>`, `srcset` a 390, 780 e 1200 px quando l'originale lo consente; `width` e `height` sempre dichiarati.
- Al massimo 80 KB per la copertina servita a un telefono; al massimo 250 KB per l'intera pagina tema su telefono, PDF linkati esclusi (i due font pesano circa 115 KB).
- Nessuna priorità alta né preload sulla copertina: testo e font arrivano prima. `decoding="async"`.
- Riferimento misurato sul prototipo: ritaglio 4:5 a 780 px, 16 KB in AVIF e 29 KB in WebP, prima della posterizzazione (che sui fotogrammi della home aggiunge circa il 20% in AVIF).
- Contrassegni: la build ne serve una copia in WebP (qualità 90) alla dimensione del file del Ministero, 100px, senza ritagli né ricolorazioni; l'originale resta in `contenuti/`. Gli 8 della beta passano da 138 a 42 KB; quello di Futuro Nazionale, un SVG, da 234 a 5 KB.
- Misura del 22 dicembre 2026 (#53): le copertine per telefono pesano 6-17 KB in AVIF e 6-20 KB in WebP senza perdita, che con quattro toni piatti pesa meno della metà di quello a qualità 60. Una pagina tema va da 186 a 203 KB, di cui 116 di font; la home, con gli 8 fotogrammi, è a circa 161. Lo controlla `sito/tests/produzione.spec.ts`.

### Anteprime social
Copertine tipografiche generate in build, senza foto e senza contrassegni: il nome del tema in Cinzel su carta crema con il marchio elezio. Una per tema e una per la home; il confronto usa quella del suo tema, la pagina partito quella generica.
- **Tema:** 1200x630, margini di 72px. In alto il marchio (Cinzel 600, 46px) con un filetto inchiostro sotto, in basso a sinistra il nome in Cinzel 500 maiuscolo a 114px, uguale per i 12 temi. Un nome che non ci sta rimpicciolisce. "E" ed "ed" vanno a capo con la parola che segue.
- **Generica:** solo il marchio, maiuscolo, a tutta larghezza in basso. La usano home, pagine dei partiti, pagine di testo e quiz.

### Icona del sito
La E del marchio in Cinzel, inchiostro su un quadrato di carta ad angoli vivi, in tracciato perché un SVG usato come icona non vede i font della pagina. Il peso è 800, contro il 600 del marchio: a 16px le aste sottili sparirebbero.

### Named Rules
**The Atmosfera Rule.** La copertina non porta contenuto: niente didascalie che argomentano, niente foto come prova, niente immagini accanto a un partito.

**The Opuscolo Rule.** Una copertina che non potrebbe stare sull'opuscolo di qualunque partito in perimetro non entra nel sito.

## Elevation & Depth

Il sistema è piatto. Non ci sono ombre: la profondità si esprime con il secondo tono di carta (pietra chiara) per i riquadri di citazione, con i filetti e con il velo bruno dietro il pop-up. L'unico strato sopra la pagina è il pop-up, che si distingue per il velo, non per un'ombra; la sua testa resta fissa in alto durante lo scorrimento, su fondo carta.

### Named Rules
**The Carta Piatta Rule.** Nessuna ombra, nessuna sfumatura. Un livello si separa dall'altro con un tono di carta, un filetto o il velo.

## Shapes

Angoli vivi ovunque: riquadri di citazione, pop-up, chip di scelta e schede non hanno raggio. Il tondo pieno è riservato a tre cose: i contrassegni dei partiti, i punti della mappa (e la loro area di tocco da 44px) e i bottoni d'azione scuri. Le linee sono filetti da 1px: inchiostro pieno sopra la mappa e sopra il confronto, filetto trasparente altrove; nella riga aperta della mappa su telefono i divisori tra partiti sono tratteggiati.

Icone in SVG a tratto 1.6px (più, freccia, chiudi) e 1.3px (cerchi della mappa). Il "più" ruota di 45 gradi per diventare una croce quando un elemento è aperto.

## Components

### Bottone tondo (azione)
Un disco scuro con una freccia, accompagnato da un'etichetta sottolineata: l'azione principale della pagina.
- **Forma:** cerchio (50%), 52px; 44px come bottone di chiusura nel pop-up.
- **Colori:** fondo inchiostro, icona carta (20px).
- **Uso:** accanto a un link in maiuscoletto sottolineato ("Confronta due partiti sulla sanità", "Aggiungi un terzo partito", "Controlla tu: apri il programma"); tutto il gruppo è il link.
- **Focus:** contorno inchiostro 2px a 3px di distanza, come ogni elemento attivo.

### Link in maiuscoletto
- **Stile:** Label (Archivo 600, 13px, larghezza 118%, maiuscolo), sottolineatura 1px.
- **Uso:** apertura delle citazioni (con il "più" che ruota), link alle schede, "Vai alla scheda completa".

### Scelta dei partiti (chip)
- **Stile:** riquadro ad angoli vivi, filetto, testo in inchiostro attenuato; selezionato: fondo inchiostro, testo carta.
- **Stato:** massimo tre partiti selezionati. Con tre, gli altri perdono il bordo e non si toccano finché non se ne toglie uno.
- **Tocco:** ogni chip è un link alto 44px. Un partito fuori dal confronto entra come terzo; il terzo si toglie; con tre partiti, togliere uno degli altri due porta alla coppia che resta; con due, porta alla pagina di scelta aperta sull'altro. Senza JavaScript ogni chip porta alla pagina di scelta.

### Scheda del partito
Lo stesso schema per ogni partito, senza riquadro: separata dalla successiva con un filetto.
- **Ordine:** contrassegno (40px) con sigla e nome esteso; titolo; sintesi; riga di metadati (tipo di documento, livello, stato di verifica); link "Leggi nel programma · N citazioni" che apre le citazioni.
- **Nella pagina partito:** in testa c'è il nome del tema (Headline, link alla pagina tema) al posto di contrassegno e sigla, che sono già il titolo della pagina. Il resto non cambia.
- **Posizione assente:** stessa sequenza e stesso spazio; il titolo dice che il programma non tratta il tema (peso 500), la sintesi lo spiega senza giudizio, e al posto delle citazioni c'è l'azione tonda "Controlla tu: apri il programma".

### Citazione
Il riquadro della prova.
- **Fondo:** pietra chiara, angoli vivi, padding 16px 18px.
- **Contenuto:** sotto-questione in nota sopra; testo alla lettera tra caporali «»; sotto, riga di meta in maiuscoletto con il documento a sinistra e la pagina a destra.
- **Pagina:** "p. N" è un link al PDF ufficiale aperto a quella pagina (`#page=N`), in inchiostro pieno, e non va mai a capo.

### Contrassegno
- **Forma:** il contrassegno depositato (per un partito senza deposito, quello del suo sito ufficiale), nella sua forma circolare, a 40px nelle schede e nel pop-up, 30px nella testa della mappa a griglia, 32px nella riga aperta. I blocchi della mappa su telefono hanno solo la sigla.
- **Regola:** sempre con la sigla scritta accanto o sotto; con alternativa testuale ("Contrassegno di …") quando è l'unica identificazione, `alt=""` quando la sigla è già scritta accanto.

### Mappa "chi parla di cosa"
Il componente distintivo: sotto-questioni in riga, partiti in colonna.
- **Su telefono, a blocchi:** per ogni questione il nome a tutta larghezza con il "più" a destra; sotto, i partiti in ordine alfabetico su due file da 5, ognuno con il segno e la sigla sotto, senza contrassegno. Ogni partito sta nello stesso posto in tutti i blocchi, così si segue in verticale. Si vedono tutti i partiti insieme, senza scorrimento orizzontale, senza scelte iniziali e senza JavaScript. Ogni questione è alta circa 141px, cioè il nome e due file da 44px, il minimo per toccare un punto: la stima di 120px di #42 non ci stava. Con i dati 2022 la mappa intera va da 967 a 1108px a 390px di schermo (#45). Provate e scartate in #45 una griglia a 9 colonne con la testa ferma (più bassa del 37%, ma con colonne da 39px, 35px con 10 partiti) e un elenco a parole, dove si perde il confronto in verticale (ramo `prototipo/45-mappa`).
- **Da 900px, a griglia:** "Questione" in meta maiuscolo a sinistra; per ogni partito una colonna con contrassegno (30px) e sigla in testa. Filetto inchiostro sopra. Vale la larghezza minima scritta in Layout.
- **Nel confronto:** sempre a griglia, ristretta ai 2 o 3 partiti scelti.
- **Vocabolario degli stati:** punto pieno = ne parla; cerchio vuoto = nessuna proposta; trattino = niente da segnare, solo nella riga "Altro nel tema", che non è una sotto-questione. Una legenda sotto la mappa ripete il punto e il cerchio con le parole. Non c'è un segno per "da verificare": una scheda con un dubbio aperto resta bozza e non si pubblica (#42).
- **Punto:** bottone tondo da 44px con il segno a 16px; al passaggio del puntatore un alone pietra chiara. L'etichetta accessibile dice partito, questione e stato ("AVS, Medicina territoriale: ne parla. Apri"; "M5S, Medicina territoriale: nessuna proposta. Apri").
- **Tocco su un punto:** apre il pop-up con le citazioni di quel partito su quella questione.
- **Testa del pop-up:** contrassegno, sigla e titolo, "Chiudi" sulla stessa riga; sotto i 420px di schermo il titolo va su una riga sua, a tutta larghezza, così le parole lunghe ("autodeterminazione") restano intere.
- **Tocco su un cerchio vuoto:** apre lo stesso pop-up con la frase "Nel programma non abbiamo trovato una proposta su questa questione" e l'azione "Controlla tu: apri il programma".
- **Tocco sulla questione:** la riga si apre, il "più" diventa croce, il nome passa a 700 e al posto dei punti compaiono le frasi dei partiti con la pagina. Ogni partito diventa una sotto-riga a tutta larghezza (contrassegno 32px e sigla a sinistra, frase a destra, massimo 62ch) separata da un filetto tratteggiato. Nella pagina tema vale anche da 900px: con 9 o 10 partiti una colonna è larga circa 100px, troppo poco per una frase (#45).
- **Senza JavaScript:** la questione è un `details` e il punto è un link alle parole di quel partito, che apre la riga. Il pop-up copia il contenuto della riga: le citazioni della mappa stanno nella pagina una volta sola.
- **Citazioni nella riga aperta:** senza il riquadro pietra chiara, con documento e pagina sotto ognuna: una riga ne mette in fila anche venti e le separano i filetti tra i partiti. Nel pop-up e nella scheda il riquadro c'è.
- **Scheda contestata:** l'avviso della scheda sta anche sotto le sue citazioni, nella riga aperta e nel pop-up.

### Pop-up della citazione
- **Telefono (sotto 900px):** foglio che sale dal basso, a tutta larghezza, alto al massimo l'86% dello schermo; entra con una salita del 40% in 0.34s.
- **Schermi larghi:** finestra centrata, larga fino a 560px; entra con 18px di salita e dissolvenza.
- **Struttura:** testa fissa (contrassegno 40px, sigla, sotto-questione in Headline, bottone tondo di chiusura 44px a destra) separata da un filetto; corpo con riquadri di citazione; piede con "Vai alla scheda completa". Si chiude con il bottone, con Esc o toccando il velo.
- **Tocco anticipato:** un punto toccato prima che lo script arrivi è un link alla riga; appena lo script c'è, la riga si richiude e si apre il pop-up.

### Testata
- **Stile:** marchio in Cinzel a sinistra, percorso in meta maiuscolo a destra con il primo livello come link; filetto sotto, padding 18px. Con il testo ingrandito, se non stanno affiancati nemmeno andando a capo tra le parole, il percorso scende sotto il marchio.

### Movimento
Una sola curva, `cubic-bezier(.16,1,.3,1)`: rotazione del "più" (0.25-0.3s) ed entrata del pop-up (0.34s). Con `prefers-reduced-motion` le transizioni si spengono.

## Do's and Don'ts

### Do:
- **Do** usare solo inchiostro bruno, inchiostro attenuato, carta crema e pietra chiara; la carta resta #FAF8F1, valore fissato dall'utente.
- **Do** identificare ogni partito con sigla scritta più contrassegno ufficiale, piccolo (30-40px) e inalterato, sempre con un'alternativa testuale.
- **Do** elencare i partiti in ordine alfabetico, ovunque: schede, colonne della mappa, scelta del confronto.
- **Do** esprimere lo stato di una posizione con un segno (punto pieno, cerchio vuoto, trattino) e ripeterlo a parole in legenda ed etichetta accessibile.
- **Do** mostrare ogni citazione nel riquadro pietra chiara (tranne nella riga aperta della mappa), tra caporali «», con documento e "p. N" come link al PDF ufficiale a quella pagina.
- **Do** dare a una posizione assente la stessa sequenza, lo stesso spazio e lo stesso posto in elenco di una posizione dichiarata.
- **Do** aprire il pop-up come foglio dal basso su telefono e come finestra centrata da 900px in su.
- **Do** tenere schede, citazioni e confronto leggibili senza JavaScript; la mappa interattiva è un arricchimento.
- **Do** dare ad ogni elemento toccabile almeno 44px e il contorno di focus in inchiostro da 2px.

### Don't:
- **Don't** usare colori di partito, né colori di stato (verde, rosso, giallo) per dire "ne parla" o "nessuna proposta".
- **Don't** ritagliare, ricolorare, deformare o ingrandire un contrassegno, né usarlo nel marchio di elezio.
- **Don't** usare ombre, sfumature o angoli arrotondati sui riquadri; il tondo è solo per contrassegni, punti e bottoni d'azione.
- **Don't** usare Cinzel per testo corrente, metadati o bottoni, né Archivo alla larghezza normale.
- **Don't** mettere fotografie fuori dalle copertine di home e temi, né illustrazioni o immagini generate da AI; niente foto a colori, veli o sfumature sopra la copertina.
- **Don't** mettere una copertina su pagina partito, confronto o quiz, né pubblicare le copertine di alcuni temi soltanto.
- **Don't** mostrare una citazione senza documento e pagina.
- **Don't** aggiungere alla mappa un segno per "da verificare", né scrivere "non ne parla" per un cerchio vuoto.
