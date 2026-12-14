// Regole di pubblicazione del quiz (ADR 0008, docs/quiz.md, «Regole di
// pubblicazione»): il resto della generazione legge da qui.
//
// Un'affermazione entra se è verificata, se ha una voce per ogni partito del
// quiz (anche `assente`) e se ogni risposta cita una scheda verificata
// (genera.ts). I controlli sui criteri di formulazione (righe che rispondono,
// unanimità, risposte per riga, affermazioni per tema) stanno in `pipeline
// verifica`, in testa a pipeline/elezio_pipeline/quiz.py.

export interface RegoleQuiz {
  /** Sotto questo numero di affermazioni pubblicabili il quiz è sospeso. Vale per ogni elezione. */
  minimoAffermazioni: number;
}

export const REGOLE_QUIZ: RegoleQuiz = {
  minimoAffermazioni: 10,
};
