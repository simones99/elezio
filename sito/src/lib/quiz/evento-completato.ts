// Nel browser, dopo il bundle di Open Election Compass 2.0.0-alpha.5: conta un
// quiz completato su GoatCounter (#52, docs/quiz.md «Evento "quiz completato"»).
//
// Open Election Compass non emette eventi verso la pagina. Il risultato compare
// quando `parties.chosen` dello store diventa `true`, e non torna `false`: il
// reset ricarica la pagina. Si manda solo il nome dell'evento, mai risposte o
// risultato. Dove GoatCounter non è caricato, cioè fuori dalla produzione, non
// succede niente.

interface Store {
  watch<T>(valore: (stato: { parties: { chosen: boolean } }) => T, quando: (nuovo: T) => void): void;
}

interface GoatCounter {
  count?: (dati: { path: string; event: boolean }) => void;
}

export function segnalaQuizCompletato(store: Store) {
  let inviato = false;
  store.watch(
    (stato) => stato.parties.chosen,
    (scelto) => {
      if (!scelto || inviato) return;
      inviato = true;
      (window as { goatcounter?: GoatCounter }).goatcounter?.count?.({ path: 'quiz-completato', event: true });
    },
  );
}
