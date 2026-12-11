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
   * Con `false` le risposte mancanti diventano `skip`, e l'affinità della
   * riga si calcola sul suo massimo (installa-massimo.ts, #108) invece che
   * come un disaccordo. Le regole per le righe che tacciono sono in #109.
   */
  ogniPartitoDeveRispondere: boolean;
}

export const REGOLE_QUIZ: RegoleQuiz = {
  minimoAffermazioni: 20,
  ogniPartitoDeveRispondere: true,
};
