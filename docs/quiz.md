# Quiz: affermazioni, risposte dei partiti, configurazione di Open Election Compass

Ultimo aggiornamento: 14 dicembre 2026 (righe del quiz che tacciono, regole e testi, #109). Prima: 11 dicembre 2026, affinità sul massimo della riga (#108); 7 dicembre 2026, quiz costruito su affermazioni di prova (#50). Decisioni di fondo in [ADR 0007](adr/0007-modello-del-quiz.md) e [ADR 0008](adr/0008-righe-del-quiz-che-tacciono.md), che lo supera in parte; termini in [GLOSSARY.md](../GLOSSARY.md); deciso nel ticket [Modello del quiz di orientamento](https://github.com/simones99/elezio/issues/8), con il passaggio al quiz 2027 deciso nel ticket [Playbook Fase 2](https://github.com/simones99/elezio/issues/12). Questo file è la vista operativa e cambia più spesso dell'ADR.

## Layout dei file

```
contenuti/quiz/<elezione>/<affermazione>.yaml   # un file per affermazione
```

Esempio: `contenuti/quiz/2022/salario-minimo.yaml`. Lo slug dell'affermazione è il nome del file, stabile dopo la creazione.

## Affermazione (`quiz/<elezione>/<affermazione>.yaml`)

| Campo | Obbligatorio | Tipo | Note |
| --- | --- | --- | --- |
| `elezione` | sì | intero | Deve coincidere con la cartella. |
| `tema` | sì | slug | Uno dei 12 temi di `contenuti/temi.yaml`. |
| `sotto_questione` | sì | stringa | Una delle `sotto_questioni` del tema, scritta identica. |
| `ordine` | sì | intero da 1 | Posizione nel quiz. Unico nell'elezione. |
| `testo` | sì | stringa | L'affermazione. Al massimo 20 parole; senza i caratteri `[ ] < > { } @ \|` (sintassi di Open Election Compass e di vue-i18n). |
| `risposte` | sì | mappa | Chiave: slug del partito, una per ogni partito del quiz. Valore: risposta del partito, vedi sotto. Una chiave che manca tiene l'affermazione fuori dal quiz. |
| `stato` | sì | `bozza` \| `verificata` \| `contestata` | Come per le schede. |
| `verificata_il` | se stato ≠ bozza | data ISO | |
| `revisore` | se stato ≠ bozza | stringa | Handle GitHub. |
| `aggiornata_il` | sì | data ISO | Ultima modifica. |
| `note` | no | stringa | Note interne. Non pubblicate. |

### Risposta del partito

| Campo | Obbligatorio | Note |
| --- | --- | --- |
| `risposta` | sì | `accordo` \| `disaccordo` \| `assente`. Non esiste il neutro per i partiti. `assente` vuol dire che il documento del partito non parla della proposta: lo scrive il revisore dopo averla cercata nel documento fonte (ADR 0008). Una posizione condizionata non è mai `assente`: l'affermazione si riformula o si scarta. |
| `citazione` | con `accordo` o `disaccordo` | `id` di una citazione nella scheda `schede/<elezione>/<partito>/<tema>.md`, dove elezione e tema sono quelli dell'affermazione. Con `assente` non c'è. |

Esempio:

```yaml
elezione: 2022
tema: lavoro
sotto_questione: Salario minimo
ordine: 3
testo: Serve un salario minimo stabilito per legge.
risposte:
  pd:
    risposta: accordo
    citazione: salario-minimo-9-euro
  azione:
    risposta: disaccordo
    citazione: contrattazione-collettiva
  fdi:
    risposta: assente
  # ... un elemento per ogni partito del quiz
stato: verificata
verificata_il: 2027-01-20
revisore: simones99
aggiornata_il: 2027-01-18
```

Il testo della citazione non si ripete qui: vive solo nella scheda. Le citazioni richiamate dal quiz hanno un `id` stabile (vedi `docs/schema-scheda.md`), così riordinare le citazioni di una scheda non cambia la risposta.

## Partiti del quiz e raggruppamenti (derivati in build)

- **Partiti del quiz**: i partiti in perimetro che hanno almeno una fonte di tipo `programma`, `programma_esteso` o `accordo_coalizione` con l'elezione del quiz. Nel 2022 sono 9, senza Futuro Nazionale (solo documento programmatico).
- **Raggruppamento**: due partiti stanno nello stesso raggruppamento se, su tutte le affermazioni pubblicate, danno la stessa risposta e citano la stessa fonte, condivisa da entrambi; tacere entrambi (`assente`) conta come risposta uguale. La relazione è transitiva. Nel 2022 formano un raggruppamento Fratelli d'Italia, Lega e Forza Italia (accordo di coalizione) e Azione e Italia Viva (programma unico della lista), quindi il quiz 2022 ha 6 righe: PD, M5S, AVS, +Europa, Azione-IV, FdI-Lega-FI. Nessun file lo dichiara: se un partito cambia una sola risposta o fonte, il raggruppamento si scioglie da solo.

## Regole di pubblicazione (applicate dall'endpoint Astro)

Un'affermazione entra nel JSON del quiz solo se:

1. è `verificata`;
2. ha una voce per ogni partito del quiz, anche `assente`;
3. ogni scheda citata da una risposta `accordo` o `disaccordo` è `verificata` e contiene la citazione con quell'`id`. La scheda di un partito che tace non conta.

Una chiave che manca non è silenzio: l'affermazione resta fuori finché il partito non ha una voce, senza errori di `pipeline verifica`. È il caso di un partito il cui programma arriva tardi ([Passaggio al quiz 2027](#passaggio-al-quiz-2027)). Un'affermazione `contestata`, o che cita una scheda `contestata`, resta fuori finché la segnalazione non si chiude. Se le affermazioni pubblicabili sono meno di 10, `/quiz/` non carica Open Election Compass e mostra un avviso di sospensione. Sul sito c'è solo il quiz dell'elezione più recente che ha almeno 10 affermazioni pubblicabili.

La soglia di 10 sta in un punto solo, `sito/src/lib/quiz/regole.ts` (`REGOLE_QUIZ`); le regole 1-3 in `sito/src/lib/quiz/genera.ts`. Le soglie dei criteri di formulazione (righe che rispondono, unanimità, risposte per riga, affermazioni per tema) stanno invece in testa a `pipeline/elezio_pipeline/quiz.py`.

### Passaggio al quiz 2027

Il quiz 2027 si costruisce tema per tema: le affermazioni di un tema, al massimo 2, con le risposte dei partiti, stanno nella stessa PR delle schede 2027 di quel tema e si pubblicano con il suo merge. `ordine` si riassegna a ogni PR, così resta senza buchi e senza due temi uguali di seguito. Il quiz 2027 si accende alla decima affermazione pubblicabile, cioè dopo circa 5 temi, e la sua accensione è il lancio pubblico ([playbook-fase-2.md](playbook-fase-2.md)).

Fino ad allora resta il quiz 2022, con l'avviso "basato sui programmi 2022, non su quelli di questa elezione", e sparisce dalla home appena esiste un documento fonte 2027. Un partito il cui programma 2027 arriva tardi diventa partito del quiz appena ha la fonte: le affermazioni senza la sua voce escono dal quiz per la regola 2 finché la sua PR non le completa, con una risposta o con `assente`.

## Criteri di formulazione

Pubblicati nella pagina metodologia.

1. Una sola proposta concreta per affermazione, formulata sullo strumento che cambia (stessa regola dei temi).
2. Niente aggettivi valutativi, parole cariche, doppie negazioni o "e/o".
3. Direzione bilanciata: "accordo" non coincide sempre con la stessa area politica.
4. Discriminazione: almeno 3 righe del quiz rispondono a ogni affermazione, e tra chi risponde c'è almeno un accordo e un disaccordo. Ogni riga (partito o raggruppamento) risponde a più di un quarto delle affermazioni verificate e ad almeno 3, con almeno un accordo e un disaccordo (ADR 0008).
5. Linguaggio da terza media, al massimo 20 parole.

Copertura: al massimo 2 affermazioni per tema, e un tema può non averne; l'introduzione del quiz dice quali temi copre. Due affermazioni sulla stessa sotto-questione sono ammesse se riguardano proposte diverse. Ordine fisso con i temi alternati, mai due affermazioni dello stesso tema di seguito. Affermazioni e risposte si scrivono a mano, senza LLM, dopo che le schede del tema sono verificate (dal 2027 nella stessa PR del tema).

## Controlli

- **Schema zod** (singolo file): campi, enum, `elezione` uguale alla cartella, `tema` esistente, `testo` senza caratteri riservati e al massimo 20 parole, `risposta` solo `accordo` o `disaccordo` con una `citazione`, oppure `assente` senza.
- **`pipeline verifica`** (incroci tra file):
  - `sotto_questione` appartiene al tema;
  - ogni `citazione` di una risposta `accordo` o `disaccordo` esiste nella scheda indicata;
  - `ordine` è unico e senza buchi;
  - non ci sono due affermazioni dello stesso tema di seguito, né più di 2 verificate dello stesso tema (una bozza in più è ancora una candidata);
  - almeno 3 righe del quiz rispondono a ogni affermazione;
  - nessuna affermazione è unanime tra chi risponde;
  - ogni riga risponde a più di un quarto delle affermazioni verificate (più di floor(N/4)) e ad almeno 3, con almeno un accordo e un disaccordo. È il controllo automatico dei criteri 3 e 4: verifica l'equilibrio senza classificare i partiti su un asse destra-sinistra, cosa che elezio non fa. Si conta sulle sole affermazioni verificate perché il quiz pubblica solo quelle: con le bozze nel conto una riga potrebbe passare e rispondere, sul quiz pubblicato, a un quarto o meno delle affermazioni. Le righe si derivano come nel sito: partiti con le stesse fonti del quiz e la stessa risposta, `assente` compreso, su ogni affermazione che può entrare nel quiz (verificata e con una voce per ogni partito), così una bozza o un ritardatario non spezzano una riga;
  - una chiave che manca non è un errore: l'affermazione resta fuori dal quiz (regola 2);
  - ogni partito che risponde è un partito del quiz di quell'elezione (Futuro Nazionale non può rispondere nel 2022).

## Mappatura sul JSON di Open Election Compass

Il JSON è generato in build da `sito/src/lib/quiz/genera.ts` (funzioni pure, provate in `sito/tests/quiz-configurazione.spec.ts`) e incluso inline nella pagina come `<script type="application/json" id="config">`; non c'è un endpoint `config.json` a parte. Lingua unica: `languages: [{name: "Italiano", code: "it", "load-from-tag": "#lingua-it"}]`, ogni testo è `{it: "..."}`. Il bundle porta solo le stringhe inglesi: quelle italiane del client e della UI, invariate, stanno in un secondo script JSON inline, `#lingua-it`.

| Campo OEC | Da |
| --- | --- |
| `version` | `"1"` |
| `algorithm` | `"cityblock/approve-neutral-reject"` (default, scritto esplicito) |
| `title`, `subtitle` | Fissi: "Quiz sui programmi", "Politiche <elezione>". |
| `introduction.heading`, `.text` | Testo fisso, vedi sotto. |
| `parties[]` | Una voce per riga del quiz, in ordine alfabetico di `short`. `alias`: slug del partito, oppure slug del raggruppamento (slug dei partiti in ordine alfabetico uniti da `-`). `name`: nome del partito, oppure sigle unite da ", ". `short`: `sigla`, oppure per un raggruppamento sigle unite da `-`; le sigle sono in ordine alfabetico. `description`: righe di fatto senza giudizi, dal tipo dei documenti citati e dal numero di affermazioni a cui la riga risponde, es. "Programma depositato per le politiche 2022. Risponde a 9 affermazioni su 12." Open Election Compass la mostra nel risultato, sotto l'affinità. `logo`: contrassegno del partito. Open Election Compass accetta una voce senza logo, ma la mostra senza contrassegno accanto alle altre: per la parità (DESIGN.md) il contrassegno c'è solo se nessuna riga è un raggruppamento, quindi nel 2022 nessuna riga lo ha. |
| `theses[]` | Le affermazioni pubblicabili in ordine di `ordine`. `title`: nome del tema. `statement`: `testo`. |
| `theses[].positions.<alias>.position` | `accordo` → `approve`, `disaccordo` → `reject`, `assente` → `skip`, senza `explanation`. `neutral` non si genera mai. Con `skip` il sito toglie l'affermazione dal massimo della riga ([Affinità sul massimo della riga](#affinità-sul-massimo-della-riga)). |
| `theses[].positions.<alias>.explanation` | «testo della citazione» seguito da tipo breve del documento, elezione e pagina, es. «...» (Accordo di coalizione 2022, p. 12). Per un raggruppamento, se i partiti citano passi diversi della stessa fonte, ci sono tutti. Ogni testo del JSON passa da vue-i18n: il generatore escapa `{ } @ \| % $` con l'interpolazione letterale (`{'@'}`), e lo verificano un test sul generatore e il test Playwright, che legge in pagina una citazione con quei caratteri. Niente link: Open Election Compass mostra testo semplice. |
| `footer-links[]` | Metodologia, Temi, Crediti, Privacy. |
| `analysis` | Assente. Modalità `friends` non attivata. |

Ogni partito deve avere una voce sotto ogni affermazione, altrimenti Open Election Compass va in errore: la regola 2 lo garantisce.

## Testi

- **Introduzione**: "Il quiz confronta le tue risposte con i programmi depositati per le politiche <elezione>. <temi> Per ogni affermazione scegli d'accordo, neutro o in disaccordo, oppure saltala. Non è un consiglio di voto." <temi> dice quali temi il quiz copre, nell'ordine di `temi.yaml`: "Le affermazioni toccano tutti i 12 temi." oppure "Le affermazioni toccano 10 temi su 12: Fisco e conti pubblici, …. Nessuna affermazione su: Sanità, …." (da confermare).
- **Titolo dell'introduzione**: "Come funziona" (scelto in #50, da confermare).
- **Formula**, mostrata nei risultati con `languages[].overwrites` e nella pagina metodologia, che la legge dalla stessa costante (`FORMULA` di `genera.ts`): "2 punti se la tua risposta coincide con quella del partito, 1 se una delle due è neutra, 0 se sono opposte. Le affermazioni che segni come importanti valgono doppio, quelle saltate non contano. Per un partito non contano neanche le affermazioni di cui il suo programma non parla. L'affinità è la percentuale sul massimo che quel partito può raggiungere sulle affermazioni che restano." Sovrascrive `views.home.match.section.explanation`, il testo sotto il risultato.
- **Scelta dei partiti**, sovrascritta perché quella di Open Election Compass dice che l'elenco segue l'ordine della scheda elettorale: "Scegli almeno due partiti con cui confrontare le tue risposte. L'elenco è in ordine alfabetico. Partiti che danno le stesse risposte citando lo stesso documento sono una riga sola." (`views.home.party.section.instruction`, da confermare).
- **Correzioni al file italiano di Open Election Compass**, in `sito/src/lib/quiz/italiano.ts` e passate con `languages[].overwrites`: il file in `public/vendor/` resta invariato, con lo SHA-256 controllato.
  - I pulsanti dicono "D'accordo", "Neutro", "In disaccordo", le stesse parole dell'introduzione, al posto di "Favorevole / Neutrale / Respinta". Vale anche per etichette per lo screen reader, badge e risposta del partito (`algorithm.options`).
  - "Affermazione" al posto di "dichiarazione" in ogni stringa: contatore ("Affermazione 1 / 24"), menu, pulsanti di guida, avvisi su importanti e saltate, confronto, etichette per lo screen reader. Un test fonde le correzioni sul file e controlla che non resti nessuna "dichiarazione"; un test nel browser controlla il testo della pagina, anche nascosto.
  - La spiegazione del confronto è riscritta, perché quella originale parla di motivi dei partiti e di "dichiarazioni elettorali": "Per ogni affermazione trovi la risposta di ogni partito e la citazione del documento da cui viene. Leggere le citazioni aiuta a capire perché un partito ha risposto così." (`views.home.compare.section.explanation`, da confermare).
  - "Selezione le parti" diventa "Seleziona i partiti" (`elements.guide-button.party`). "Tinei presente" sta nella spiegazione del risultato, che la formula sostituisce già.
  - Una riga che tace (`skip`) ha nel confronto il badge "non ne parla" al posto di "sconosciuto" (`views.home.compare.answer.skip.status-text`) e la frase fissa "Il documento di {party} non parla di questa proposta." (`views.home.compare.answer.skip.content`), senza nota per affermazione. Dice «documento» e non «programma» perché una riga può essere un raggruppamento con un accordo di coalizione. `{party}` è il `name` della riga: per un raggruppamento le sigle, "Il programma di FdI, FI, Lega …".
- I limiti di Open Election Compass restano quelli predefiniti: "importante" al massimo per metà delle affermazioni, "salta" al massimo per un quarto.
- **Sospensione**: con meno di 10 affermazioni pubblicabili `/quiz/` dice che il quiz si pubblica solo con almeno 10 affermazioni verificate, a cui rispondono almeno tre partiti con una citazione, e che il quiz dice quando un programma non parla di una proposta.

## Affinità sul massimo della riga

Open Election Compass 2.0.0-alpha.5 divide i punti di ogni riga per un massimo unico, `theses/maxPoints`, contato sulle affermazioni a cui ha risposto chi fa il quiz. I punti invece sono già giusti, perché un'affermazione su cui la riga tace (`skip`) viene saltata. Una riga che tace prenderebbe quindi zero punti su un massimo pieno, come se fosse in disaccordo.

Senza toccare il bundle, che resta identico alla release (`sito/tests/quiz-bundle.spec.ts`), uno script del sito caricato dopo il bundle sostituisce il getter `parties/results` dello store Vuex con `store.hotUpdate` (`sito/src/lib/quiz/installa-massimo.ts`). Il nuovo getter usa `risultati()` di `sito/src/lib/quiz/massimo.ts`:

- il massimo di una riga conta solo le affermazioni a cui hanno risposto sia chi fa il quiz sia la riga, con il fattore delle importanti;
- le righe sono in ordine di affinità, non di punti, sia nel risultato sia nel confronto, che legge lo stesso getter;
- una riga con massimo zero (tace su tutte le affermazioni a cui chi fa il quiz ha risposto) ha affinità 0 e va in fondo, mai `NaN`.

`hotUpdate` sostituisce tutto l'oggetto `getters` del modulo e anche `namespaced`, per questo lo script li ripassa tutti. Lo script parte dopo il bundle, che monta il quiz subito: i componenti leggono il getter nuovo quando calcolano il risultato, e il test nel browser lo conferma. Non è provato il caso di un risultato già calcolato prima di `hotUpdate`, che con lo script al caricamento non capita. Senza la riga che tace il risultato è quello di Open Election Compass. Il calcolo è provato in `sito/tests/quiz-massimo.spec.ts`, il quiz nel browser, con la CSP di `/quiz/`, in `sito/tests/quiz-righe-che-tacciono.spec.ts`.

Il massimo zero si raggiunge solo se una riga risponde a non più di un quarto delle affermazioni, perché Open Election Compass non lascia saltarne di più. Per esempio: 12 affermazioni, una riga che risponde a 3, chi fa il quiz che salta proprio quelle 3. Open Election Compass mostra allora la riga in fondo con «0%» e la barra vuota, come un disaccordo pieno. Il maintainer ha scelto (11 dicembre 2026, #108) di rendere il caso impossibile con una regola: ogni riga risponde a più di un quarto delle affermazioni verificate ([Controlli](#controlli), ADR 0008). Resta possibile solo se un'affermazione verificata esce dal quiz per una scheda in bozza o contestata. La riga in fondo a 0 % resta come rete, e i contenuti di prova la usano apposta.

## Evento "quiz completato"

Open Election Compass non emette eventi verso la pagina. I risultati compaiono quando `parties.chosen` dello store Vuex diventa `true`, e non torna più `false` (il reset ricarica la pagina). Lo store si raggiunge dall'app Vue montata sul contenitore. Script del sito dopo il bundle, solo in produzione; è un file, perché la CSP di `/quiz/` non ammette script inline:

```js
const store = document.getElementById('open-election-compass')
  .__vue_app__.config.globalProperties.$store;
let inviato = false;
store.watch((s) => s.parties.chosen, (scelto) => {
  if (scelto && !inviato) {
    inviato = true;
    window.goatcounter?.count({ path: 'quiz-completato', event: true });
  }
});
```

Si invia solo l'evento, mai risposte o risultato. Il quiz di per sé non salva né invia nulla: il test Playwright di #50 completa il quiz e controlla che non ci siano scritture in `localStorage` o `sessionStorage`, cookie, database IndexedDB, cache né richieste diverse da letture dal sito. Il bundle contiene `useStorage` di VueUse (per lo schema colori e per elementi trascinabili) e le impostazioni dei plugin di Vue devtools, che il quiz non usa. È un interno non documentato, stabile perché il bundle è fissato alla 2.0.0-alpha.5. Il test Playwright di `/quiz/` completa il quiz e verifica che la chiamata parta, così un aggiornamento del bundle che rompe l'aggancio fa fallire la CI. In alternativa, un MutationObserver su `[data-section="match"]`.

Fonti nel sorgente della v2.0.0-alpha.5: `src/store/modules/parties/calculatePointsForParty.js`, `src/store/modules/theses/theses.js` (`maxPoints`), `src/store/modules/parties/parties.js`, `src/components/views/home/sections/06-compare/FullAnswer.vue`, `src/main.ts`.

## Matrice di fattibilità 2022

Calcolata il 3 dicembre 2026 per il ticket [#65](https://github.com/simones99/elezio/issues/65), prima di costruire il quiz (#50) e di scrivere le 24 affermazioni (#51). Dice dove tutte le sei righe del quiz 2022 hanno qualcosa di citabile sulla stessa sotto-questione.

**Metodo.** `pipeline matrice --elezione 2022` legge le schede di `contenuti/schede/2022/` e conta, per ogni sotto-questione di `contenuti/temi.yaml` e per ogni riga del quiz, le citazioni che portano quel campo `sotto_questione` (deciso in #42). Le righe sono i partiti del quiz raggruppati per fonte: senza affermazioni non si possono ancora derivare dalle risposte. Per una riga con più partiti conta la scheda con più citazioni, non la somma. Una citazione senza sotto-questione ("Altro nel tema") non entra nella matrice.

**Limiti.** Le 108 schede sono tutte bozze, quindi la matrice è un segnale e non una verifica. La sotto-questione l'ha assegnata il modello e nessun revisore l'ha ancora confermata: in revisione sono già usciti casi di sotto-questione scelta perché «la più vicina» ([pipeline.md](pipeline.md#cosa-sbagliano-le-bozze)). Una cella piena dice che la riga parla di quella sotto-questione, non che risponde a una stessa affermazione: per questo sotto la matrice ci sono le note sui disaccordi.

### Fisco e conti pubblici

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IRPEF e flat tax | 2 | 4 | 3 | – | 3 | – | no |
| Cuneo fiscale | – | 2 | 3 | 1 | – | – | no |
| Evasione e riscossione | 6 | 3 | 4 | 2 | 1 | 4 | sì |
| Patrimoniale e successioni | 3 | 2 | 1 | – | – | – | no |
| Debito e regole UE di bilancio | 2 | 4 | 1 | 3 | 1 | 4 | sì |

### Lavoro e pensioni

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Salario minimo | 3 | 4 | – | 1 | 4 | 1 | no |
| Precariato e contratti | 3 | 4 | 6 | 7 | 7 | 5 | sì |
| Sicurezza sul lavoro | 2 | – | 2 | 1 | – | 1 | no |
| Età pensionabile e uscite anticipate | 1 | – | 1 | 3 | 3 | 1 | no |
| Pensioni minime e pensioni dei giovani | 1 | 1 | 1 | 1 | 3 | 1 | sì |

### Imprese ed economia

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PMI, burocrazia e partite IVA | 1 | 1 | 5 | 3 | 3 | 3 | sì |
| Politica industriale e Made in Italy | 3 | 2 | 5 | 7 | 3 | 2 | sì |
| Concorrenza e banche | 3 | 1 | 2 | 1 | 3 | 5 | sì |
| Agricoltura e pesca | 4 | 1 | 5 | 5 | 2 | – | no |
| Innovazione digitale | 2 | 2 | 2 | 1 | 3 | 3 | sì |

### Sanità

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Finanziamento del SSN e liste d'attesa | 3 | 3 | 2 | 2 | 2 | 1 | sì |
| Medicina territoriale | 3 | 3 | 1 | – | 4 | 4 | no |
| Personale sanitario | 3 | 2 | 2 | 1 | 2 | 4 | sì |
| Salute mentale | 2 | 1 | – | 1 | 3 | – | no |
| Pubblico e privato convenzionato | 3 | 1 | – | – | 1 | – | no |
| Governo della sanità tra Stato e Regioni | 1 | 2 | 2 | 2 | – | 6 | no |

### Scuola, università e ricerca

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Docenti e stipendi | 4 | 4 | 1 | 1 | 4 | 3 | sì |
| Tempo pieno ed edilizia scolastica | 2 | 3 | 1 | – | 1 | 1 | no |
| Diritto allo studio e tasse universitarie | 3 | 2 | 4 | 3 | 4 | 1 | sì |
| Ricerca | 5 | 2 | – | 3 | – | 1 | no |
| Formazione professionale e ITS | 3 | 3 | 1 | 1 | 1 | 1 | sì |

### Famiglia, natalità e welfare

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Assegno unico e bonus natalità | – | 1 | 3 | – | – | – | no |
| Nidi e congedi parentali | 5 | 4 | 3 | 1 | 3 | 7 | sì |
| Non autosufficienza e disabilità | 4 | 3 | 3 | 4 | 2 | 3 | sì |
| Povertà e sostegno al reddito | 2 | 2 | 4 | 1 | 5 | 1 | sì |
| Terzo settore | 4 | 2 | 1 | – | 3 | – | no |

### Immigrazione e sicurezza

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Ingressi regolari e decreto flussi | 3 | 6 | 1 | 1 | 2 | 3 | sì |
| Asilo, sbarchi e ONG | 6 | 4 | 4 | 1 | 3 | 1 | sì |
| Cittadinanza | 1 | 2 | – | 1 | 2 | 1 | no |
| Integrazione | 3 | 2 | 1 | 1 | 1 | – | no |
| Forze dell'ordine e ordine pubblico | 1 | – | 1 | 1 | – | – | no |

### Ambiente ed energia

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Rinnovabili | 4 | 4 | 2 | 2 | 1 | 1 | sì |
| Nucleare | 1 | 1 | 1 | – | 1 | 2 | no |
| Gas, bollette e autosufficienza energetica | 4 | 4 | 5 | 4 | 5 | 2 | sì |
| Clima e Green Deal | 3 | 2 | 2 | 1 | 3 | 2 | sì |
| Suolo, acqua e dissesto idrogeologico | 3 | 6 | 4 | 3 | 3 | – | no |

### Casa, infrastrutture e trasporti

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Affitti ed edilizia pubblica | 7 | 4 | 2 | 2 | 1 | 1 | sì |
| Prima casa e mutui | – | – | 1 | 3 | – | – | no |
| Grandi opere | 1 | 3 | 2 | – | 2 | – | no |
| Trasporto pubblico e ferrovie | 6 | 7 | 2 | 2 | 2 | 6 | sì |
| Mezzogiorno e aree interne | – | 1 | 1 | 1 | 3 | 2 | no |

### Giustizia e diritti civili

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Processo penale e carriere dei magistrati | 1 | 3 | 3 | 1 | 4 | 3 | sì |
| Carceri | 2 | 4 | 1 | – | 2 | 2 | no |
| Antimafia | 3 | 2 | 1 | 4 | 6 | 2 | sì |
| Fine vita e autodeterminazione | 1 | – | – | – | 2 | 1 | no |
| Diritti LGBT+ | 1 | 1 | – | 1 | 2 | 2 | no |
| Parità e violenza di genere | 2 | 3 | 1 | 2 | 1 | 1 | sì |

### Europa, esteri e difesa

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Russia e guerra in Ucraina | 1 | 2 | 1 | – | 2 | 2 | no |
| Israele, Palestina e Medio Oriente | 2 | – | – | – | – | – | no |
| Riforma dell'UE e bilancio comune | 4 | 3 | 1 | 2 | 2 | 3 | sì |
| NATO e spesa militare | 1 | 1 | 1 | 1 | 1 | 1 | sì |
| Difesa europea | 4 | 4 | – | 1 | 2 | 1 | no |

### Istituzioni e riforme

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Premierato e presidenzialismo | 2 | 2 | 1 | 2 | 1 | – | no |
| Autonomia differenziata | 2 | 4 | 1 | 1 | 2 | 1 | sì |
| Legge elettorale | – | 2 | – | – | 2 | 3 | no |
| Parlamento e bicameralismo | 1 | 1 | – | 4 | 1 | – | no |
| Pubblica amministrazione e digitalizzazione | 2 | 4 | 4 | 4 | 3 | 5 | sì |

### Conteggi 2022

| Tema | Sotto-questioni | Coperte da tutte le righe |
| --- | --- | --- |
| Fisco e conti pubblici | 5 | 2 |
| Lavoro e pensioni | 5 | 2 |
| Imprese ed economia | 5 | 4 |
| Sanità | 6 | 2 |
| Scuola, università e ricerca | 5 | 3 |
| Famiglia, natalità e welfare | 5 | 3 |
| Immigrazione e sicurezza | 5 | 2 |
| Ambiente ed energia | 5 | 3 |
| Casa, infrastrutture e trasporti | 5 | 2 |
| Giustizia e diritti civili | 6 | 3 |
| Europa, esteri e difesa | 5 | 2 |
| Istituzioni e riforme | 5 | 2 |

Temi con almeno 2 sotto-questioni coperte da tutte le righe: 12 su 12.
Temi con 1: 0.
Temi con 0: 0.
Affermazioni possibili, al massimo 2 per tema: 24 su 24.

Le sotto-questioni coperte da tutte le righe sono 30 su 62. Ogni tema ne ha almeno 2, quindi il conteggio da solo non ferma il quiz: 24 è però un tetto, perché una cella piena non è ancora una risposta.

### Dove un disaccordo è citabile

ADR 0007 vuole che ogni riga risponda `accordo` o `disaccordo` con una citazione, e i criteri di formulazione scartano le affermazioni su cui tutti rispondono uguale. Per le 30 sotto-questioni coperte, la tabella dice su quale proposta le citazioni delle bozze si dividono e quali righe non ne parlano. È una lettura proposta dall'agente sulle sole citazioni di quella sotto-questione, non controllata sui documenti fonte: una riga che qui «tace» può avere la frase nel programma e non nella bozza. Le righe sono AVS, Azione-IV, centrodestra (FdI, FI, Lega), M5S, PD, +Europa.

| Tema | Sotto-questione | Proposta su cui le citazioni si dividono | Righe che tacciono |
| --- | --- | --- | --- |
| Fisco | Evasione e riscossione | Limite al contante: il centrodestra lo alza, AVS, M5S e PD puntano sui pagamenti tracciabili. Condoni: il centrodestra propone pace fiscale e saldo e stralcio, AVS e +Europa li escludono. | Sul contante Azione-IV e +Europa; sui condoni Azione-IV, M5S e PD. |
| Fisco | Debito e regole UE di bilancio | Nessuna: tutte chiedono di rivedere il Patto di stabilità o il debito comune. | Nessun disaccordo citabile. |
| Lavoro | Precariato e contratti | Decreto Dignità e causali: AVS, M5S e PD in accordo, Azione-IV in disaccordo. Voucher: Azione-IV, centrodestra e +Europa in accordo. | Sulle causali centrodestra e +Europa; sui voucher AVS, M5S e PD, senza un disaccordo scritto. |
| Lavoro | Pensioni minime e pensioni dei giovani | Nessuna: strumenti diversi (pensioni minime, pensione di garanzia, previdenza complementare). | Nessun disaccordo citabile. |
| Imprese | PMI, burocrazia e partite IVA | Nessuna: tutte per la semplificazione. | Nessun disaccordo citabile. |
| Imprese | Politica industriale e Made in Italy | Stato nel capitale delle imprese: AVS e M5S in accordo, +Europa in disaccordo con una citazione di Concorrenza e banche. | Azione-IV, centrodestra, PD. |
| Imprese | Concorrenza e banche | Privatizzazioni e gare: +Europa in accordo (ITA, partecipazioni pubbliche), AVS in disaccordo (MPS). | Azione-IV, centrodestra, M5S, PD. |
| Imprese | Innovazione digitale | Nessuna. | Nessun disaccordo citabile. |
| Sanità | Finanziamento del SSN e liste d'attesa | Nessuna: tutte per più risorse. Il MES sanitario è solo di Azione-IV. | Nessun disaccordo citabile. |
| Sanità | Personale sanitario | Nessuna: tutte per assunzioni o stipendi. Il numero chiuso a Medicina lo abolisce solo AVS. | Nessun disaccordo citabile. |
| Scuola | Docenti e stipendi | Nessuna. Gli stipendi legati al merito sono solo di +Europa. | Nessun disaccordo citabile. |
| Scuola | Diritto allo studio e tasse universitarie | Università gratuita per tutti: AVS in accordo e contro l'aiuto ai soli meritevoli, che è la proposta del centrodestra. | Azione-IV, M5S, PD, +Europa. |
| Scuola | Formazione professionale e ITS | Alternanza scuola-lavoro: AVS la cancella. | Tutte le altre cinque. |
| Famiglia | Nidi e congedi parentali | Nessuna: nidi gratuiti e congedi più lunghi per i padri sono condivisi. | Nessun disaccordo citabile. |
| Famiglia | Non autosufficienza e disabilità | Nessuna. | Nessun disaccordo citabile. |
| Famiglia | Povertà e sostegno al reddito | Reddito di cittadinanza: AVS, M5S e PD lo tengono o lo rafforzano, il centrodestra lo sostituisce. | Nessuna, ma Azione-IV e +Europa hanno una posizione condizionata (stretta sulle offerte rifiutate, riforma «nella direzione indicata dal Governo Draghi»). |
| Immigrazione | Ingressi regolari e decreto flussi | Nessuna: abolire la Bossi-Fini (AVS, PD) e sponsor (Azione-IV, +Europa) non hanno un disaccordo scritto. | Nessun disaccordo citabile. |
| Immigrazione | Asilo, sbarchi e ONG | Blocco degli sbarchi: centrodestra in accordo, AVS e PD in disaccordo. Richieste d'asilo valutate fuori dall'UE: centrodestra in accordo, Azione-IV in disaccordo. | M5S e +Europa su entrambe. |
| Ambiente | Rinnovabili | Nessuna. | Nessun disaccordo citabile. |
| Ambiente | Gas, bollette e autosufficienza energetica | Nuovi pozzi di gas nazionale: Azione-IV e centrodestra in accordo, AVS e M5S in disaccordo. | PD e +Europa, che parlano solo di rigassificatori. |
| Ambiente | Clima e Green Deal | Nessuna: tutte confermano gli obiettivi di riduzione delle emissioni. | Nessun disaccordo citabile. |
| Casa | Affitti ed edilizia pubblica | Nessuna sull'edilizia pubblica. Sgombero delle case occupate: centrodestra in accordo, AVS vuole abolire l'articolo 5 del decreto Lupi. | Azione-IV, M5S, PD, +Europa. |
| Casa | Trasporto pubblico e ferrovie | Torino-Lione: Azione-IV in accordo, AVS in disaccordo. | Centrodestra, M5S, PD, +Europa. |
| Giustizia | Processo penale e carriere dei magistrati | Separazione delle carriere: Azione-IV, centrodestra e +Europa in accordo. | AVS, M5S e PD, senza un disaccordo scritto. |
| Giustizia | Antimafia | Cannabis per uso personale: AVS, M5S, PD e +Europa in accordo. | Azione-IV e centrodestra, senza un disaccordo scritto. |
| Giustizia | Parità e violenza di genere | Nessuna. | Nessun disaccordo citabile. |
| Europa | Riforma dell'UE e bilancio comune | Nessuna: superare il veto (AVS, Azione-IV, PD, +Europa) e debito comune non hanno un disaccordo scritto. | Centrodestra e M5S sul veto. |
| Europa | NATO e spesa militare | Spesa militare al 2% del PIL: Azione-IV e centrodestra in accordo, AVS in disaccordo. | M5S e PD; +Europa parla di capacità di difesa senza la cifra. |
| Istituzioni | Autonomia differenziata | Attuare l'autonomia differenziata: centrodestra in accordo, AVS in disaccordo, M5S e Azione-IV riportano competenze allo Stato. | Nessuna, ma PD e +Europa hanno una posizione condizionata (legge quadro e livelli essenziali prima). |
| Istituzioni | Pubblica amministrazione e digitalizzazione | Nessuna. | Nessun disaccordo citabile. |

### Cosa ne esce

- In 2 sotto-questioni su 30 tutte le sei righe parlano della stessa proposta e almeno una è in disaccordo: reddito di cittadinanza e autonomia differenziata. In entrambe due righe hanno una posizione condizionata, che ADR 0007 non ammette come risposta: l'affermazione va scritta in modo che anche quelle righe siano nette, oppure scartata.
- In 11 sotto-questioni un disaccordo è citabile, ma da 2 a 5 righe tacciono: evasione, precariato, politica industriale, concorrenza, diritto allo studio, formazione professionale, asilo, gas, affitti, trasporti, spesa militare.
- In 17 sotto-questioni le citazioni vanno tutte nella stessa direzione oppure propongono strumenti diversi: un'affermazione sarebbe unanime, o chiederebbe di dedurre il disaccordo da una proposta diversa.
- Le righe che tacciono più spesso sono il centrodestra e il M5S, i due documenti brevi, ma anche PD e +Europa tacciono dove la proposta è di una parte sola.

Con le bozze di oggi le affermazioni che rispettano ADR 0007 così com'è sono molte meno di 20. Il conteggio delle celle (24 su 24) e la lettura delle citazioni (2, forse qualcuna in più dopo la revisione delle schede) non dicono la stessa cosa, e conta la seconda. Prima di lavorare a #50 il maintainer sceglie tra le strade del [piano di riserva](#piano-di-riserva).

## Piano di riserva

Se i dati 2022 non danno almeno 20 affermazioni con risposta di tutti i partiti del quiz, si toglie dal massimo di un partito le affermazioni a cui non risponde (ADR 0007, opzioni considerate). Il piano è stato scelto il 7 dicembre 2026 (#51) e adottato con [ADR 0008](adr/0008-righe-del-quiz-che-tacciono.md): una riga può tacere, la soglia è 10, e l'affinità si calcola sul massimo della riga senza patch del bundle ([Affinità sul massimo della riga](#affinità-sul-massimo-della-riga), #108). La metodologia dice che il file di Open Election Compass è invariato e che il sito sostituisce il calcolo del risultato. La patch del bundle minificato resta la riserva, solo dopo il sì del maintainer.
