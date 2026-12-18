# elezio

Sito che rende fruibili i programmi elettorali italiani per tema, li confronta tra partiti e offre un quiz di orientamento. Questo glossario fissa i termini del dominio; non contiene scelte di implementazione.

## Contenuto

**Partito**:
Soggetto politico in perimetro, identificato in modo stabile anche se cambia nome, si fonde o si scinde. Entra in perimetro solo se soddisfa il criterio di inclusione.
_Avoid_: lista, forza politica, movimento (come termine generico)

**Elezione di riferimento**:
L'elezione politica a cui una scheda e un documento fonte si riferiscono (2022, 2027). Le schede di elezioni diverse coesistono; quella più recente non cancella la precedente.
_Avoid_: anno, edizione, versione

**Documento fonte**:
Un documento ufficiale da cui si cita una posizione, registrato una sola volta con URL ufficiale, hash e data. Può essere un programma, un programma esteso, un accordo di coalizione o un documento programmatico; può essere condiviso da più partiti.
_Avoid_: fonte generica, riferimento

**Programma**:
Il documento ufficiale con cui un partito si presenta a una elezione politica, nella copia depositata al Ministero dell'Interno. Ha una elezione di riferimento. È il documento fonte primario.
_Avoid_: manifesto, piattaforma

**Programma esteso**:
La versione più lunga o più recente del programma pubblicata dal partito sul proprio sito e non depositata al Ministero. Si cita solo per i temi che il programma depositato non copre.
_Avoid_: programma completo, programma vero

**Accordo di coalizione**:
Un documento fonte depositato da più partiti insieme al posto di programmi di partito distinti. Le posizioni che ne derivano sono posizioni di coalizione.
_Avoid_: programma comune, programma di coalizione

**Documento programmatico**:
Un documento fonte ufficiale di un partito che non è un programma elettorale: manifesto, statuto, documento di indirizzo. Si usa quando il partito non ha un programma per l'elezione di riferimento.
_Avoid_: manifesto (come termine generico), documento di partito

**Copia canonica**:
La copia depositata scelta come riferimento quando lo stesso documento fonte è stato depositato da più partiti con impaginazioni diverse. Solo la sua numerazione di pagina vale per le citazioni; le altre copie sono registrate come prova di deposito.
_Avoid_: copia principale, originale

**Testo estratto**:
Il testo di un documento fonte ottenuto dalla copia canonica, per estrazione diretta o per OCR, con i confini di pagina conservati. È il riferimento contro cui si verifica ogni citazione. Non è pubblicato.
_Avoid_: trascrizione, testo del PDF, OCR (come nome del risultato)

**Tema**:
Una delle 12 aree di policy fisse in cui v1 organizza i contenuti, con un nome canonico, una definizione di una riga e un ordine di presentazione. Ogni proposta appartiene a un solo tema: in caso di dubbio decide lo strumento che cambia (la legge, la voce di bilancio, l'ente che agisce), non l'obiettivo né il destinatario. Non esiste un tema "altro".
_Avoid_: argomento, categoria, topic, area

**Sotto-questione**:
Una delle 3-6 questioni fisse in cui un tema si articola, uguale per tutti i partiti e per tutte le elezioni. Guida l'ordine della sintesi, la scelta del titolo della scheda e le affermazioni del quiz. Non è una scheda: per ogni partito, tema ed elezione la scheda resta una sola. Ogni citazione di una scheda appartiene al più a una sotto-questione; quelle che non ne hanno nessuna stanno sotto "Altro nel tema". Può restare vuota per una elezione se nessun documento fonte la tratta. Quando una scheda non ha citazioni su una sotto-questione, la mappa "chi parla di cosa" dice "nessuna proposta": non è una posizione assente, che riguarda il tema intero.
_Avoid_: sottotema, sezione, punto, sotto-tema

**Scheda**:
L'unità di contenuto: la posizione di un partito su un tema per una elezione di riferimento, con titolo, sintesi semplice, citazioni, riferimento al documento fonte e stato di verifica. Per ogni partito, tema ed elezione esiste al massimo una scheda.
_Avoid_: card, voce, posizione (per indicare l'intera unità), proposta originale

**Posizione**:
Ciò che un partito propone o sostiene su un tema, come risulta dal documento fonte. Una scheda contiene una posizione; una posizione è dichiarata (sostenuta da almeno una citazione) oppure assente (nessun documento fonte del partito tratta il tema). Non esistono posizioni inferite.
_Avoid_: opinione, idea, posizione inferita

**Posizione di coalizione**:
Una posizione dichiarata in un accordo di coalizione, cioè da partiti che si sono presentati con liste diverse. È attribuita a ciascuno di quei partiti e il lettore vede che è di coalizione, non del singolo partito.
_Avoid_: posizione comune, posizione condivisa, posizione di lista comune (se le liste erano diverse)

**Posizione di lista comune**:
Una posizione dichiarata nel programma di una lista sola presentata da più partiti, come Azione e Italia Viva nel 2022. È attribuita a ciascuno di quei partiti, e il lettore vede con chi: "Lista comune con Italia Viva".
_Avoid_: posizione di coalizione (se la lista era una sola), posizione comune, posizione condivisa

**Citazione**:
Frammento testuale preso alla lettera dal documento fonte, con riferimento al documento e alla pagina. Ogni posizione dichiarata ne ha almeno una; le citazioni di una scheda non superano in totale le 300 parole.
_Avoid_: estratto, quote

**Sintesi**:
Riscrittura in linguaggio semplice della posizione, pensata per chi legge da telefono. Segue l'ordine delle sotto-questioni del tema e tocca solo quelle che il documento fonte tratta: i buchi non li elenca, li mostra la mappa "chi parla di cosa". Non sostituisce la citazione.
_Avoid_: riassunto, spiegazione

**Stato di verifica**:
Dove si trova una scheda o una affermazione nel processo editoriale: bozza (non pubblicata), verificata (controllata dal revisore, pubblicabile), contestata (segnalazione aperta dopo la pubblicazione: la scheda resta online con avviso, l'affermazione esce dal quiz finché la segnalazione non è chiusa). Lo cambia solo il revisore.
_Avoid_: status, flag, superata (non è uno stato)

**Confronto**:
La presentazione affiancata delle schede di due o tre partiti sullo stesso tema.
_Avoid_: comparazione, versus

**Copertura**:
Per una elezione di riferimento, quali temi sono pubblicati e, dentro ogni tema, quali partiti hanno un documento fonte disponibile. Un partito senza documento fonte disponibile per quella elezione è "non disponibile": non ha una posizione assente, perché manca il documento, non la proposta. Un tema si pubblica con i partiti disponibili, senza aspettare gli altri.
_Avoid_: avanzamento, completezza, posizione assente (per un documento che manca)

**Copertina**:
La fotografia d'atmosfera della home o di un tema; per la home è una breve sequenza di fotogrammi che lo scorrimento fa avanzare. Non dice nulla su un partito o su una posizione: tolta, la pagina non perde contenuto. Ha sempre una provenienza registrata.
_Avoid_: foto del tema, immagine di copertina, illustrazione

## Quiz

**Quiz**:
L'insieme delle affermazioni di una elezione di riferimento, con le risposte dei partiti. Ogni elezione ha il suo quiz; quando esce quello della nuova elezione, il precedente non è più proposto. Nel quiz di una elezione entrano solo i partiti che hanno un programma, un programma esteso o un accordo di coalizione per quella elezione: un documento programmatico basta per le schede, non per il quiz.
_Avoid_: test, questionario, bussola

**Affermazione**:
Una frase di policy a cui chi fa il quiz risponde con accordo, neutro o disaccordo, oppure che salta. È legata a un tema e a una sotto-questione, e ha una risposta del partito per ciascun partito del quiz. Un partito può tacere, ma l'affermazione deve avere la risposta di più righe del quiz, con almeno un accordo e un disaccordo tra loro.
_Avoid_: domanda, tesi, statement

**Risposta del partito**:
Accordo o disaccordo di un partito su una affermazione, sempre sostenuto da una citazione presente nella scheda di quel partito sullo stesso tema; oppure silenzio, se il documento fonte del partito non parla della proposta. Il silenzio lo decide il revisore dopo aver cercato la proposta nel documento, e quell'affermazione non conta per il partito. Non esiste risposta neutra del partito: se la posizione non è netta o dipende da una condizione, l'affermazione va riscritta o scartata, mai segnata come silenzio.
_Avoid_: posizione (nel contesto del quiz), voto, risposta inferita, posizione assente (per il silenzio su una affermazione: la posizione è della scheda, su un tema intero)

**Raggruppamento**:
Più partiti che nel quiz compaiono come una sola riga, perché danno risposte identiche su tutte le affermazioni citando lo stesso documento fonte; tacere sulla stessa affermazione conta come risposta identica. Non si dichiara a mano: deriva dalle risposte. Senza raggruppamento la riga è il partito.
_Avoid_: coalizione (nel contesto del quiz), lista, voce

**Affinità**:
Il punteggio che il quiz calcola tra le risposte di chi lo fa e le risposte di ciascun partito o raggruppamento. La formula è pubblica.
_Avoid_: match, compatibilità, allineamento

## Processo

**Criterio di inclusione**:
La regola pubblica che decide quali partiti sono in perimetro: più del 2 percento alle ultime elezioni politiche, oppure almeno 5 parlamentari in carica che dichiarano l'appartenenza al momento del rilascio. Per ogni partito si registra quale via lo ha incluso e quando è stata verificata.
_Avoid_: soglia, lista dei partiti, eccezione

**Passaggio**:
Un paragrafo del testo estratto, con la sua pagina, a cui la pipeline assegna zero o più temi. Un passaggio può contenere più proposte; la regola "ogni proposta un solo tema" si applica alla sintesi, non al passaggio.
_Avoid_: chunk, frammento, segmento

**Lancio**:
Un'esecuzione della generazione delle bozze su una o più coppie di documento fonte e tema, con un solo tetto di spesa per tutte e un riepilogo finale degli esiti. Non tocca mai le schede verificate o contestate.
_Avoid_: run, batch, job

**Registro della classificazione**:
La descrizione di come sono stati classificati i passaggi di un documento fonte: modello, prompt, soglia e data, con il riferimento a una copia dei passaggi classificati che non si cancella mai. È un documento di lavoro, non pubblico, e non va confuso con il registro delle correzioni, che è pubblico e riguarda le schede.
_Avoid_: metadata, manifest, log della classificazione

**Record**:
Ciò che la pipeline conserva per ogni scheda generata: la risposta del modello, la risposta scartata al primo tentativo se ce n'è stato un secondo, modello e prompt della sintesi e il registro della classificazione da cui la bozza è nata. Serve a risalire da una scheda alla generazione che l'ha prodotta. Non è pubblico.
_Avoid_: log, traccia

**Verifica delle citazioni**:
Il controllo che ogni citazione esista alla lettera, come sequenza contigua, nel testo estratto della fonte indicata e alla pagina indicata. Una citazione che non passa non entra in una scheda. Non dipende da nessun modello.
_Avoid_: validazione, fact-check

**Citazioni sovrapposte**:
Due citazioni di schede diverse dello stesso partito che hanno in comune almeno 8 parole di fila: lo stesso testo del documento fonte è citato in due temi, contro la regola "ogni proposta un solo tema". Sono ammesse solo se tutte e due le citazioni lo dichiarano con `anche_in` (#132): altrimenti `pipeline verifica` fallisce, o dà un avviso se le due schede sono tutte e due in bozza. Il revisore sceglie il tema, o li tiene tutti e due con `anche_in`. Non sono due passaggi: il passaggio è il paragrafo della classificazione, e due citazioni sovrapposte possono venire dallo stesso passaggio o da passaggi diversi.
_Avoid_: stesso passaggio in più temi, citazione duplicata

**Correzione OCR**:
Una parola o un breve tratto del testo estratto che l'OCR ha letto male, corretto dal revisore guardando il PDF. Si registra con pagina, testo dell'OCR, testo corretto, revisore e data, in un file accanto al testo estratto, e la pipeline la riapplica a ogni nuova estrazione. Si corregge il testo estratto, mai la citazione, così la verifica delle citazioni resta esatta. È un documento di lavoro, non pubblico.
_Avoid_: registro delle correzioni (è quello pubblico delle schede), errata, patch dell'OCR

**Revisore**:
La persona che verifica una scheda prima della pubblicazione. In v1 è il maintainer.
_Avoid_: editor, moderatore

**Registro delle correzioni**:
L'elenco pubblico delle modifiche fatte alle schede dopo la pubblicazione, con data e motivo. Da non confondere con il registro della classificazione e con le correzioni OCR, che sono documenti di lavoro della pipeline.
_Avoid_: changelog, errata
