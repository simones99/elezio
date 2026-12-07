// Regole di pubblicazione del quiz (ADR 0007, docs/quiz.md, «Regole di
// pubblicazione»). È l'unico punto da cambiare se il maintainer sceglie il
// piano di riserva di ADR 0007: il resto della generazione legge da qui.
//
// I controlli sui criteri di formulazione (nessuna affermazione unanime,
// accordi e disaccordi per riga) stanno in `pipeline verifica`, in testa a
// pipeline/elezio_pipeline/quiz.py.

export interface RegoleQuiz {
  /** Sotto questo numero di affermazioni pubblicabili il quiz è sospeso. */
  minimoAffermazioni: number;
  /**
   * Un'affermazione entra solo se tutti i partiti del quiz rispondono.
   * Open Election Compass 2.0.0-alpha.5, senza modifiche, conta una risposta
   * mancante (`skip`) come zero punti su un massimo pieno, cioè come un
   * disaccordo: con `false` le risposte mancanti diventano `skip`, e va
   * insieme alla patch del bundle del piano di riserva, mai da sola.
   */
  ogniPartitoDeveRispondere: boolean;
}

export const REGOLE_QUIZ: RegoleQuiz = {
  minimoAffermazioni: 20,
  ogniPartitoDeveRispondere: true,
};
