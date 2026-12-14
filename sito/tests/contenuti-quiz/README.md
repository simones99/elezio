# Contenuti del quiz di prova

Contenuti finti per `tests/quiz.spec.ts` e `tests/quiz-schema.spec.ts`: il sito si costruisce da qui con `ELEZIO_CONTENUTI=tests/contenuti-quiz`. Partiti, documenti, citazioni, schede e affermazioni sono inventati e non vanno mai pubblicati; il sito vero legge solo `../contenuti`, e `tests/quiz-produzione.spec.ts` controlla che nessuna affermazione di prova arrivi nella build di produzione.

Il quiz si accende con almeno 10 affermazioni pubblicabili; qui ce ne sono 24, due per tema su sotto-questioni diverse, con i temi alternati, e nessuna riga tace (le righe che tacciono sono in `tests/righe-che-tacciono.mjs`): i temi sono copiati da `contenuti/temi.yaml`. I partiti coprono i casi delle regole di `docs/quiz.md`:

- Alfa e Beta hanno un programma e sono righe a sé;
- Gamma e Delta citano lo stesso accordo di coalizione con le stesse risposte, quindi sono una riga sola, «Delta, Gamma»;
- Epsilon ha solo un documento programmatico e resta fuori dal quiz, come Futuro Nazionale nel 2022.

C'è anche una venticinquesima affermazione in bozza, che non deve comparire, e la prima citazione di Alfa su Fisco contiene `@ % { } | $` per provare l'escape verso vue-i18n. Con tutte le risposte «D'accordo» l'affinità è 67% per Alfa, 50% per Delta e Gamma, 33% per Beta. I file passano `pipeline verifica` (`ELEZIO_CONTENUTI=sito/tests/contenuti-quiz`, senza `elezio-fonti`).
