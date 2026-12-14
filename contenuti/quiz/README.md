# Affermazioni del quiz

Un file per affermazione in `<elezione>/<affermazione>.yaml`, con le risposte dei partiti che puntano alle citazioni delle schede. Un partito che non parla della proposta risponde `assente`, senza citazione ([ADR 0008](../../docs/adr/0008-righe-del-quiz-che-tacciono.md)). Formato, controlli e regole di pubblicazione in [docs/quiz.md](../../docs/quiz.md). Le affermazioni le scrive a mano il maintainer, senza LLM; quelle del 2022 sono il ticket [#51](https://github.com/simones99/elezio/issues/51).

Finché un'elezione ha meno di 10 affermazioni pubblicabili, `/quiz/` mostra l'avviso di sospensione e non carica Open Election Compass.
