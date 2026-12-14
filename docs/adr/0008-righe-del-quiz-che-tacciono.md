---
status: accepted
date: 2026-12-14
---

# Righe del quiz che tacciono: un partito può non parlare di un'affermazione, l'affinità si calcola sul suo massimo

Supera [ADR 0007](0007-modello-del-quiz.md) nei punti elencati sotto; il resto di ADR 0007 vale ancora. Decisione del maintainer del 7 dicembre 2026 ([#51](https://github.com/simones99/elezio/issues/51), dopo la matrice di [#65](https://github.com/simones99/elezio/issues/65)), con la regola «più di un quarto» scelta l'11 dicembre in [#108](https://github.com/simones99/elezio/issues/108) e il conteggio sulle sole affermazioni verificate scelto il 14 dicembre in [#109](https://github.com/simones99/elezio/issues/109).

ADR 0007 faceva entrare un'affermazione solo se tutti i partiti del quiz avevano una risposta, perché Open Election Compass 2.0.0-alpha.5 calcola un massimo unico per tutti i partiti: un partito senza risposta prende zero punti su un massimo pieno, come se fosse in disaccordo. Sulle bozze 2022 la regola lascia 2 affermazioni ([docs/quiz.md](../quiz.md#cosa-ne-esce)): i programmi parlano di proposte diverse, e un disaccordo scritto è raro.

**Una riga del quiz può tacere.** Il partito risponde `assente`, senza citazione. Lo scrive il revisore dopo aver cercato la proposta nel documento fonte, mai il modello e mai per deduzione. Chi fa il quiz vede «non ne parla» e la frase «Il programma di {partito} non parla di questa proposta», senza nota per affermazione, e quell'affermazione non conta per quel partito, né a favore né contro. Una chiave che manca non è silenzio: l'affermazione resta fuori dal quiz finché il partito non ha una voce, così un partito il cui programma arriva tardi non viene contato come silenzioso. Una posizione condizionata resta non ammessa: mai `assente`, mai neutro; l'affermazione si riformula o si scarta.

**L'affinità si calcola sul massimo della riga, con il bundle invariato.** Uno script del sito caricato dopo il bundle sostituisce il getter `parties/results` dello store di Open Election Compass con `store.hotUpdate`: il massimo di una riga conta solo le affermazioni a cui hanno risposto sia chi fa il quiz sia la riga, e le righe sono in ordine di affinità. Il file in `public/vendor/` resta quello della release, con lo SHA-256 controllato, ma la frase «usato senza modifiche» non basta più a descriverlo: la metodologia dice che il file è invariato e che il sito sostituisce il calcolo del risultato. La prova è in #108, il meccanismo in [docs/quiz.md](../quiz.md#affinità-sul-massimo-della-riga).

**Le regole.**

| Regola | ADR 0007 | Ora |
| --- | --- | --- |
| Righe che rispondono a un'affermazione | tutte | almeno 3 (metà delle 6 righe del 2022) |
| Unanimità tra chi risponde | vietata | resta vietata: almeno un accordo e un disaccordo |
| Silenzio | non previsto | `risposta: assente`, esplicita e senza citazione |
| Posizione condizionata | non ammessa | resta non ammessa |
| Soglia di pubblicazione | 20 | 10, per ogni elezione |
| Copertura | 24 affermazioni, 2 per tema | al massimo 2 affermazioni verificate per tema; un tema può non averne, e l'introduzione del quiz lo dice |
| Stessa sotto-questione | mai due affermazioni | ammesse, se sono proposte diverse |
| Equilibrio per riga | almeno 6 accordi e 6 disaccordi | più di un quarto delle affermazioni verificate e comunque almeno 3, con un accordo e un disaccordo |

«Più di un quarto» e non «almeno un quarto»: chi fa il quiz può saltare fino a un quarto delle affermazioni, e con «almeno» potrebbe saltare proprio tutte quelle a cui una riga risponde. Il massimo della riga sarebbe zero e la riga finirebbe in fondo a 0 %, come un disaccordo totale. La regola rende il caso impossibile sulle affermazioni verificate, le sole che il quiz pubblica; come rete, il sito mette comunque in fondo a 0 % una riga con massimo zero, senza `NaN`.

**Raggruppamenti.** Il silenzio comune conta come risposta uguale: partiti che citano lo stesso documento e tacciono sulle stesse affermazioni restano una riga sola, e il quiz 2022 resta a 6 righe. La descrizione di ogni riga dice a quante affermazioni risponde.

## Considered options

- Tenere la regola di ADR 0007, tutti i partiti rispondono: scartata perché sulle bozze 2022 lascia 2 affermazioni.
- Patch del bundle minificato per togliere dal massimo le affermazioni su cui il partito tace: resta la riserva, solo dopo il sì del maintainer, perché tocca un file GPL compilato e la frase pubblica «senza modifiche». La prova di #108 ha mostrato che non serve.
- Fork di Open Election Compass con build da sorgente: scartato. I motivi non sono stati registrati.
- Un risultato calcolato dal sito, mostrato accanto a quello di Open Election Compass: scartato. I motivi non sono stati registrati.
- Soglia di pubblicazione a 8 invece di 10: scartata. I motivi non sono stati registrati.
- Almeno 2 righe che rispondono invece di 3: scartata. I motivi non sono stati registrati.
- Equilibrio per riga «almeno un quarto»: scartato l'11 dicembre (#108) per il caso del massimo zero descritto sopra.
- Contare il quarto su tutte le affermazioni dell'elezione, bozze comprese: scartato il 14 dicembre (#109), perché una riga potrebbe passare la verifica e rispondere sul quiz pubblicato a un quarto o meno delle affermazioni.
- Contare il massimo per tema anche sulle bozze: scartato il 14 dicembre (#122), per coerenza con il quarto: una bozza è ancora una candidata, e una terza affermazione dello stesso tema può restare in bozza come riserva.
- Frase fissa «Il programma di {party} non parla di questa proposta.»: scartata il 14 dicembre (#122), perché per un raggruppamento come FdI, FI e Lega il documento citato è un accordo di coalizione, non un programma. Il quiz dice «Il documento di {party}…» per ogni riga, perché Open Election Compass ha una sola frase per tutte.
- Chiave mancante come errore di `pipeline verifica`: scartato il 14 dicembre (#109), perché obbligherebbe la PR di un partito ritardatario a rispondere subito a tutte le affermazioni già uscite; l'affermazione resta invece fuori dal quiz finché la voce non c'è.

## Consequences

Le affermazioni si scrivono anche dove alcune righe tacciono, quindi il quiz copre proposte di una parte sola e non solo quelle che tutti i documenti toccano. Il prezzo è che l'affinità di una riga si basa su meno affermazioni, e la descrizione della riga lo dichiara. Il sito dipende da un interno dello store di Open Election Compass in più (`parties/results`), fissato dalla versione 2.0.0-alpha.5 e protetto dai test nel browser. Il quiz 2027 si accende alla decima affermazione pubblicabile. Rischio accettato: sulle bozze le affermazioni candidate con almeno 3 righe sono circa 9, e la beta può uscire con `/quiz/` sospeso. Regole di dettaglio, controlli e testi in [docs/quiz.md](../quiz.md).
