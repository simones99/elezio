# Quiz: affermazioni, risposte dei partiti, configurazione di Open Election Compass

Ultimo aggiornamento: 21 dicembre 2026 (matrice di fattibilità sulle schede verificate e proposte contese, #51). Prima: 14 dicembre 2026, righe del quiz che tacciono, regole e testi (#109); 11 dicembre 2026, affinità sul massimo della riga (#108); 7 dicembre 2026, quiz costruito su affermazioni di prova (#50). Decisioni di fondo in [ADR 0007](adr/0007-modello-del-quiz.md) e [ADR 0008](adr/0008-righe-del-quiz-che-tacciono.md), che lo supera in parte; termini in [GLOSSARY.md](../GLOSSARY.md); deciso nel ticket [Modello del quiz di orientamento](https://github.com/simones99/elezio/issues/8), con il passaggio al quiz 2027 deciso nel ticket [Playbook Fase 2](https://github.com/simones99/elezio/issues/12). Questo file è la vista operativa e cambia più spesso dell'ADR.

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

Copertura: al massimo 2 affermazioni per tema, e un tema può non averne; l'introduzione del quiz dice quali temi copre. Due affermazioni sulla stessa sotto-questione sono ammesse se riguardano proposte diverse. Ordine fisso con i temi alternati, mai due affermazioni dello stesso tema di seguito. Un modello propone i temi su cui i partiti si dividono e legge nelle citazioni chi è a favore e chi è contro. Il testo delle affermazioni lo scrive il maintainer, senza modelli, e controlla ogni risposta sul programma prima di pubblicarla. Si comincia dopo che le schede del tema sono verificate (dal 2027 nella stessa PR del tema).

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

Ricalcolata il 21 dicembre 2026 per il ticket [#51](https://github.com/simones99/elezio/issues/51), sulle 108 schede verificate, e aggiornata lo stesso giorno dopo le PR [#140](https://github.com/simones99/elezio/pull/140) e [#141](https://github.com/simones99/elezio/pull/141) e dopo la correzione di cinque schede di +Europa e due del M5S ([#47](https://github.com/simones99/elezio/issues/47)). Dice dove le sei righe del quiz 2022 hanno qualcosa di citabile sulla stessa sotto-questione, e su quali proposte si dividono. Sostituisce la matrice del 3 dicembre ([#65](https://github.com/simones99/elezio/issues/65)), calcolata sulle bozze: con la sua lettura dei disaccordi per sotto-questione resta in un [commento di #51](https://github.com/simones99/elezio/issues/51#issuecomment-7386643815).

**Metodo.** `pipeline matrice --elezione 2022` legge le schede di `contenuti/schede/2022/` e conta, per ogni sotto-questione di `contenuti/temi.yaml` e per ogni riga del quiz, le citazioni che portano quel campo `sotto_questione` (deciso in #42). Le righe sono i partiti del quiz raggruppati per fonte: senza affermazioni non si possono ancora derivare dalle risposte. Per una riga con più partiti conta la scheda con più citazioni, non la somma. Una citazione senza sotto-questione ("Altro nel tema") non entra nella matrice.

**Limiti.** Una cella piena dice che la riga parla di quella sotto-questione, non che risponde a una stessa affermazione: per questo sotto la matrice ci sono le proposte contese. La matrice vale per le schede di quel giorno: se cambiano, si rilancia il comando.

### Fisco e conti pubblici

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IRPEF e flat tax | 2 | 4 | 2 | – | 3 | 1 | no |
| Cuneo fiscale | – | 2 | 2 | 1 | 1 | – | no |
| Evasione e riscossione | 6 | 3 | 4 | 2 | 1 | 4 | sì |
| Patrimoniale e successioni | 3 | 3 | 1 | – | – | – | no |
| Debito e regole UE di bilancio | 2 | 2 | 1 | 1 | 1 | 4 | sì |

### Lavoro e pensioni

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Salario minimo | 2 | 1 | – | 1 | 5 | 1 | no |
| Precariato e contratti | 4 | 5 | 6 | 10 | 6 | 6 | sì |
| Sicurezza sul lavoro | 2 | 1 | 1 | 1 | – | – | no |
| Età pensionabile e uscite anticipate | 1 | – | 1 | 3 | 3 | 1 | no |
| Pensioni minime e pensioni dei giovani | 1 | 1 | 1 | 1 | 2 | 1 | sì |

### Imprese ed economia

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PMI, burocrazia e partite IVA | 2 | 1 | 5 | 3 | 3 | 3 | sì |
| Politica industriale e Made in Italy | 4 | 3 | 4 | 6 | 3 | 2 | sì |
| Concorrenza e banche | 1 | 4 | 3 | 1 | 3 | 5 | sì |
| Agricoltura e pesca | 5 | 1 | 7 | 6 | 1 | – | no |
| Innovazione digitale | 1 | 2 | 3 | 1 | 4 | 3 | sì |

### Sanità

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Finanziamento del SSN e liste d'attesa | 3 | 3 | 2 | 1 | 1 | 1 | sì |
| Medicina territoriale | 3 | 3 | 1 | – | 4 | 2 | no |
| Personale sanitario | 3 | 2 | 2 | 1 | 2 | 4 | sì |
| Salute mentale | 3 | 1 | – | – | 3 | – | no |
| Pubblico e privato convenzionato | 3 | 1 | – | – | – | – | no |
| Governo della sanità tra Stato e Regioni | 1 | 2 | 2 | 2 | – | 4 | no |

### Scuola, università e ricerca

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Docenti e stipendi | 3 | 4 | 1 | 1 | 4 | 3 | sì |
| Tempo pieno ed edilizia scolastica | 2 | 3 | 1 | – | 2 | 1 | no |
| Diritto allo studio e tasse universitarie | 2 | 2 | 3 | 2 | 4 | 1 | sì |
| Ricerca | 4 | 2 | 1 | 2 | 1 | 1 | sì |
| Formazione professionale e ITS | 3 | 4 | 1 | 1 | 1 | 1 | sì |

### Famiglia, natalità e welfare

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Assegno unico e bonus natalità | – | 1 | 3 | – | – | – | no |
| Nidi e congedi parentali | 5 | 4 | 3 | 1 | 1 | 7 | sì |
| Non autosufficienza e disabilità | 4 | 3 | 3 | 4 | 2 | 3 | sì |
| Povertà e sostegno al reddito | 1 | 1 | 4 | 1 | 4 | 1 | sì |
| Terzo settore | 4 | 2 | 1 | – | 3 | – | no |

### Immigrazione e sicurezza

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Ingressi regolari e decreto flussi | 3 | 6 | 1 | 1 | 2 | 2 | sì |
| Asilo, sbarchi e ONG | 7 | 4 | 4 | 1 | 3 | – | no |
| Cittadinanza | 1 | 2 | – | 1 | 2 | 1 | no |
| Integrazione | 3 | 2 | 1 | 1 | 1 | 1 | sì |
| Forze dell'ordine e ordine pubblico | 1 | 1 | 5 | 1 | – | – | no |

### Ambiente ed energia

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Rinnovabili | 4 | 3 | 1 | 1 | 2 | 1 | sì |
| Nucleare | 1 | 1 | 1 | – | 1 | 2 | no |
| Gas, bollette e autosufficienza energetica | 5 | 5 | 5 | 2 | 4 | 2 | sì |
| Clima e Green Deal | 3 | 2 | 2 | 2 | 1 | 2 | sì |
| Suolo, acqua e dissesto idrogeologico | 4 | 6 | 3 | 3 | 2 | – | no |

### Casa, infrastrutture e trasporti

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Affitti ed edilizia pubblica | 7 | 4 | 2 | 2 | 1 | 1 | sì |
| Prima casa e mutui | – | – | 1 | 3 | – | – | no |
| Grandi opere | 1 | 3 | 2 | 1 | 2 | – | no |
| Trasporto pubblico e ferrovie | 7 | 7 | 2 | 2 | 2 | 6 | sì |
| Mezzogiorno e aree interne | – | 2 | 1 | 1 | 4 | 1 | no |

### Giustizia e diritti civili

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Processo penale e carriere dei magistrati | 1 | 5 | 3 | 1 | 5 | 4 | sì |
| Carceri | 2 | 4 | 1 | – | 3 | 2 | no |
| Antimafia | 3 | 2 | 2 | 4 | 5 | 2 | sì |
| Fine vita e autodeterminazione | 1 | – | – | – | 1 | 1 | no |
| Diritti LGBT+ | 2 | 1 | – | 1 | 1 | 2 | no |
| Parità e violenza di genere | 3 | 3 | 1 | 2 | 1 | 3 | sì |

### Europa, esteri e difesa

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Russia e guerra in Ucraina | 1 | 2 | 1 | – | 2 | 2 | no |
| Israele, Palestina e Medio Oriente | 2 | – | – | – | – | – | no |
| Riforma dell'UE e bilancio comune | 3 | 3 | 1 | 2 | 2 | 5 | sì |
| NATO e spesa militare | 2 | 1 | 1 | 1 | 1 | 1 | sì |
| Difesa europea | 4 | 4 | – | 1 | 2 | 1 | no |

### Istituzioni e riforme

| Sotto-questione | avs | azione, iv | fdi, fi, lega | m5s | pd | piu-europa | Tutte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Premierato e presidenzialismo | 2 | 2 | 1 | 2 | 1 | – | no |
| Autonomia differenziata | 2 | 4 | 1 | 1 | 2 | 1 | sì |
| Legge elettorale | – | 2 | – | 1 | 2 | 3 | no |
| Parlamento e bicameralismo | 1 | 1 | 1 | 4 | 1 | 1 | sì |
| Pubblica amministrazione e digitalizzazione | 2 | 4 | 4 | 4 | 2 | 6 | sì |

### Conteggi 2022

| Tema | Sotto-questioni | Coperte da tutte le righe |
| --- | --- | --- |
| Fisco e conti pubblici | 5 | 2 |
| Lavoro e pensioni | 5 | 2 |
| Imprese ed economia | 5 | 4 |
| Sanità | 6 | 2 |
| Scuola, università e ricerca | 5 | 4 |
| Famiglia, natalità e welfare | 5 | 3 |
| Immigrazione e sicurezza | 5 | 2 |
| Ambiente ed energia | 5 | 3 |
| Casa, infrastrutture e trasporti | 5 | 2 |
| Giustizia e diritti civili | 6 | 3 |
| Europa, esteri e difesa | 5 | 2 |
| Istituzioni e riforme | 5 | 3 |

Temi con almeno 2 sotto-questioni coperte da tutte le righe: 12 su 12.
Temi con 1: 0.
Temi con 0: 0.
Affermazioni possibili, al massimo 2 per tema: 24 su 24.

Le sotto-questioni coperte da tutte le righe sono 32 su 62. 24 è un tetto, perché una cella piena non è ancora una risposta. E dal 7 dicembre una riga può tacere ([ADR 0008](adr/0008-righe-del-quiz-che-tacciono.md)): bastano 3 righe, quindi conta la lettura delle proposte, non il numero di celle piene.

| Conteggio | Bozze, 3 dicembre | Verificate, 21 dicembre |
| --- | --- | --- |
| Sotto-questioni coperte da tutte le righe | 30 su 62 | 32 su 62 |
| Temi con almeno 2 | 12 su 12 | 12 su 12 |
| Tetto teorico di affermazioni | 24 | 24 |

Entrano Ricerca, Integrazione e «Parlamento e bicameralismo». Esce «Asilo, sbarchi e ONG», dove +Europa ora non ha citazioni.

### Proposte contese

Le proposte e le posizioni «a favore» e «contro» sono una **lettura dell'agente**, che il maintainer deve ancora confermare; della n. 10 il maintainer ha scelto il verso e confermato il no del PD. Le citazioni sono copiate dalle schede verificate. Il testo delle affermazioni lo scrive il maintainer, che controlla ogni risposta sul programma prima di pubblicarla (#51).

Le righe sono AVS, Azione-IV, centrodestra (FdI, FI, Lega), M5S, PD, +Europa. Le righe non nominate non hanno trovato posto a favore o contro: il loro `assente` si scrive solo dopo la ricerca nel documento fonte.

#### Con almeno tre righe nette

**1. Flat tax** (Fisco)
- A favore, centrodestra, p. 6: «Estensione della flat tax per le partite IVA fino a 100.000 euro di fatturato, flat tax su incremento di reddito rispetto alle annualità precedenti, con la prospettiva di ulteriore ampliamento per famiglie e imprese»
- Contro, PD, p. 14: «Le flat tax proposte dalle destre sono propaganda elettorale sulla pelle di chi ha meno»
- Contro, AVS, p. 13: «tutte le fonti di reddito debbano essere cumulate e tassate alla stessa maniera, con un'imposta unica e progressiva»

**2. Condoni fiscali** (Fisco)
- A favore, centrodestra, p. 6: «Pace fiscale e "saldo e stralcio": accordo tra cittadini ed Erario per la risoluzione del pregresso»
- Contro, AVS, p. 14: «negare qualsiasi spazio a condoni»
- Contro, +Europa, p. 10: «di non introdurre condoni fiscali di alcun genere.»

**3. Limiti ai contratti a termine** (Lavoro)
- A favore, AVS, p. 12: «il contratto a termine, ma solo per causali che ne giustifichino l’impiego.»
- A favore, M5S, p. 2: «Rafforzamento delle misure del decreto dignità»
- A favore, PD, p. 16: «riproponendo la necessità di introdurre la causale fin dall'inizio del rapporto di lavoro»
- Contro, Azione-IV, p. 12: «Il Decreto Dignità ha perseguito un obiettivo giusto (combattere il precariato) in maniera totalmente sbagliata, perseguendo il lavoro flessibile regolare»

**4. Nuovi pozzi di gas** (Ambiente)
- A favore, centrodestra, p. 13: «Pieno utilizzo delle risorse nazionali, anche attraverso la riattivazione e nuova realizzazione di pozzi di gas naturale»
- A favore, Azione-IV, p. 36: «programmare impianti eolici offshore e impianti di estrazione gas;»
- Contro, AVS, p. 3: «Stop a nuove trivelle permanente e piano graduale di uscita dalla produzione fossile nazionale entro il 2045»
- Contro, M5S, p. 6: «STOP A NUOVE TRIVELLAZIONI E A NUOVI INCENERITORI»
- Nota: a p. 7 Azione-IV parla di riattivare e potenziare gli impianti già esistenti. La citazione sui nuovi è quella di p. 36.

**5. Alternanza scuola-lavoro** (Scuola)
- A favore, +Europa, p. 2: «rafforzando e qualificando maggiormente i programmi di Alternanza Scuola/Lavoro»
- A favore, Azione-IV, p. 5: «promuovere la formazione professionale sul campo attraverso l’alternanza scuola-lavoro e l’apprendistato duale»
- Contro, AVS, p. 25: «Cancellare l’attuale legislazione relativa ai PCTO (alternanza scuola-lavoro),»
- Nota: per Azione-IV la frase sta tra le misure per le piccole imprese artigiane. Senza questa riga le risposte sono solo 2.

#### Da formulare o da confermare

**6. Reddito di cittadinanza** (Famiglia)
- Per mantenerlo, AVS, p. 33: «difendere e rafforzare il reddito di cittadinanza»
- Per mantenerlo, M5S, p. 3: «RAFFORZAMENTO DEL REDDITO DI CITTADINANZA»
- Per mantenerlo, PD, p. 17: «del Reddito di Cittadinanza (che andrà opportunamente ricalibrato secondo le indicazioni elaborate dalla Commissione Saraceno»
- Per sostituirlo, centrodestra, p. 11: «Sostituzione dell'attuale reddito di cittadinanza con misure più efficaci di inclusione sociale»
- Da sciogliere, Azione-IV, p. 13: «Proponiamo che il sussidio venga tolto dopo il primo rifiuto di un’offerta di lavoro congrua»
- Da sciogliere, +Europa, p. 3: «di riformare il reddito di cittadinanza nella direzione indicata dal Governo Draghi»
- Problema: Azione-IV e +Europa hanno una posizione condizionata, che [ADR 0008](adr/0008-righe-del-quiz-che-tacciono.md) non ammette. La formulazione deve renderle nette, altrimenti la proposta si scarta.

**7. Nucleare** (Ambiente)
- A favore, Azione-IV, p. 7: «includere il nucleare nel mix energetico per arrivare ad “emissioni zero” nel 2050»
- Contro, AVS, p. 3: «No al nucleare, come da mandato dei due referendum.»
- Contro, PD, p. 11: «smetterla di inseguire la discussione sulla costruzione di centrali nucleari»
- Da sciogliere, centrodestra, p. 13: «valutando anche il ricorso al nucleare pulito e sicuro»
- Da sciogliere, +Europa, p. 5: «valutare la possibilità di inserire il nucleare nel mix di fonti energetiche nazionali con tecnologie intrinsecamente sicure.»
- Problema: centrodestra e +Europa si fermano al «valutare». Se la formulazione resta su quel verbo, le righe che rispondono sono 5.

**8. Blocco degli sbarchi** (Immigrazione)
- A favore, centrodestra, p. 8: «controllo delle frontiere e blocco degli sbarchi»
- Contro, PD, p. 22: «Siamo stati, siamo e saremo sempre contro politiche di respingimenti, apparenti "chiusure dei nostri porti" o, addirittura, non meglio precisati "blocchi navali"»
- Contro da confermare, AVS, p. 22: «a partire dal principio di non respingimento» e «vada ripristinata una missione pubblica (italiana ed europea) di salvataggio in mare»
- Problema: AVS non nomina il blocco, quindi il suo no è dedotto. Senza AVS le righe sono 2. Azione-IV (p. 46, «Vogliamo sempre garantire il salvataggio in mare») è ancora meno esplicita.

**9. Aumento della spesa militare** (Europa)
- A favore, Azione-IV, p. 47: «Per raggiungere tale obiettivo entro il 2025, dobbiamo aumentare la spesa militare di 2,6 mld l’ anno.»
- Contro, AVS, p. 27: «Mentre si è scelto, irresponsabilmente, l'aumento delle spese militari fino al 2% del PIL»
- A favore da confermare, centrodestra, p. 3: «Rispetto degli impegni assunti nell'Alleanza Atlantica, anche in merito all'adeguamento degli stanziamenti per la difesa»
- Contro da confermare, M5S, p. 13: «NO ALLA CORSA AL RIARMO»
- Problema: il 2% lo scrivono solo Azione-IV e AVS. Sull'aumento, senza la cifra, le righe possono essere 4.

**10. Ridurre le partecipazioni pubbliche** (Imprese)
- A favore, +Europa, p. 6: «di ridurre, significativamente, sia la spesa che le partecipazioni pubbliche»
- Contro, AVS, p. 15: «Riteniamo inoltre che sia tempo di ripensare ad un ritorno al controllo pubblico di tutte le reti infrastrutturali e di servizi essenziali del paese» oppure, su MPS, «una volta superata la sciagurata idea della privatizzazione»
- Contro, PD, p. 13: «l'istituzione di un coordinamento strategico per la valorizzazione del ruolo e del contributo delle imprese a partecipazione pubblica nelle strategie di politica industriale»
- Contro da confermare, M5S, p. 4: «consente allo Stato di entrare nel capitale delle aziende in crisi per un ammontare massimo di 10 milioni di Euro»
- Nota: il verso l'ha scelto il maintainer il 21 dicembre 2026. Prima la proposta era «Stato nel capitale delle imprese», dove la terza riga poteva essere solo M5S.
- Il no del PD l'ha confermato il maintainer il 21 dicembre 2026: il PD vuole valorizzare quelle imprese, anche se non dice di no a ridurle. Con +Europa e AVS le righe sono 3. M5S sarebbe la quarta, ma parla solo di aziende in crisi.
- Bozza: `contenuti/quiz/2022/partecipazioni-pubbliche.yaml`, con il testo ancora da scrivere.

### Equilibrio per riga

Se tutte e dieci reggono:

- **+Europa** è la più a rischio: risponde a condoni, alternanza e partecipazioni pubbliche, cioè il minimo di 3. Nucleare e reddito di cittadinanza dipendono dalla formulazione.
- **Azione-IV** ha un solo disaccordo netto, sui contratti a termine. Se quella proposta cade, ne serve un altro, per esempio dalla formulazione sul reddito di cittadinanza.
- Fisco e Ambiente sono già al massimo di 2.

### Proposte di riserva

**Patrimoniale** (Fisco): potrebbe solo sostituire una delle due di Fisco. AVS è a favore e il centrodestra contro. Azione-IV scrive a p. 2 del programma «Non serve inventare nuove tasse, sognare la patrimoniale», e la frase è nella scheda dal 21 dicembre: le righe nette sono 3.

Si fermano invece a 2 righe nette Ponte sullo Stretto, Torino-Lione e autonomia differenziata.

### Cosa ne esce

- Sulle bozze del 3 dicembre, con la regola di ADR 0007 (rispondono tutte le righe), restavano 2 affermazioni: reddito di cittadinanza e autonomia differenziata. È il dato che ha portato ad [ADR 0008](adr/0008-righe-del-quiz-che-tacciono.md).
- Le proposte contese che possono reggere sono dieci, cioè esattamente la soglia di pubblicazione, senza margine. In 5 almeno tre righe hanno una posizione netta per iscritto; nella n. 10 la terza riga l'ha confermata il maintainer; le altre 4 dipendono dalla formulazione o dalla conferma di una riga.
- Conviene formulare per prima la n. 10, poi la n. 6 e la n. 7. La n. 10 ha 3 righe, il minimo: se una formulazione ne perde una e M5S non la sostituisce, le proposte scendono a 9, sotto la soglia, e +Europa resta con 2 risposte nette, sotto il minimo di 3. La patrimoniale non aiuta, perché può solo sostituire una proposta di Fisco.
- La regola delle 3 righe per ora non si riapre: si decide dopo aver provato a formulare la n. 10 e le 4 ancora incerte. Se le affermazioni restano meno di 10, si riapre quella regola e non la soglia, e la scelta si scrive in #51.

## Piano di riserva

Se i dati 2022 non danno almeno 20 affermazioni con risposta di tutti i partiti del quiz, si toglie dal massimo di un partito le affermazioni a cui non risponde (ADR 0007, opzioni considerate). Il piano è stato scelto il 7 dicembre 2026 (#51) e adottato con [ADR 0008](adr/0008-righe-del-quiz-che-tacciono.md): una riga può tacere, la soglia è 10, e l'affinità si calcola sul massimo della riga senza patch del bundle ([Affinità sul massimo della riga](#affinità-sul-massimo-della-riga), #108). La metodologia dice che il file di Open Election Compass è invariato e che il sito sostituisce il calcolo del risultato. La patch del bundle minificato resta la riserva, solo dopo il sì del maintainer.
