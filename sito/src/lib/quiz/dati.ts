// Il quiz da pubblicare, dalle collezioni (docs/quiz.md). La logica sta in
// genera.ts, che non dipende da Astro; qui si leggono solo i dati.
import { getCollection } from 'astro:content';
import client from '../../../public/vendor/open-election-compass-2.0.0-alpha.5.it.json';
import ui from '../../../public/vendor/open-election-compass-ui-0.13.1.it.json';
import { quizDaPubblicare } from './genera';
import { REGOLE_QUIZ, type RegoleQuiz } from './regole';

/** Versione di Open Election Compass in sito/public/vendor/ (CREDITS.md). */
export const VERSIONE_OEC = '2.0.0-alpha.5';

/**
 * Le stringhe italiane nel formato che Open Election Compass legge con
 * `load-from-tag` (`languages/parseLanguage` nel sorgente della 2.0.0-alpha.5).
 */
export const LINGUA_ITALIANA = { client, ui: ui.ui };

/** Da astro.config.mjs (vite.define): vero solo sui contenuti di prova con ELEZIO_PROVA_RIGHE_CHE_TACCIONO=1. */
declare const __PROVA_RIGHE_CHE_TACCIONO__: boolean;

/**
 * Le regole della build. Solo per la prova di #108, e solo sui contenuti di
 * prova, le affermazioni su cui una riga tace entrano nel quiz
 * (tests/quiz-righe-che-tacciono.spec.ts). Sui contenuti veri le regole
 * cambiano solo in regole.ts (#109).
 */
function regoleDellaBuild(): RegoleQuiz {
  return __PROVA_RIGHE_CHE_TACCIONO__ ? { ...REGOLE_QUIZ, ogniPartitoDeveRispondere: false } : REGOLE_QUIZ;
}

export async function quiz() {
  const [temi, partiti, fonti, schede, affermazioni] = await Promise.all([
    getCollection('temi'),
    getCollection('partiti'),
    getCollection('fonti'),
    getCollection('schede'),
    getCollection('affermazioni'),
  ]);
  return quizDaPubblicare({
    temi: temi.map((t) => ({ id: t.id, nome: t.data.nome })),
    partiti: partiti.map((p) => ({ id: p.id, nome: p.data.nome, sigla: p.data.sigla, logo: p.data.logo.src })),
    fonti: fonti.map((f) => ({ id: f.id, tipo: f.data.tipo, elezione: f.data.elezione, partiti: f.data.partiti })),
    schede: schede.map((s) => ({
      partito: s.data.partito,
      tema: s.data.tema,
      elezione: s.data.elezione,
      stato: s.data.stato,
      citazioni: s.data.citazioni,
    })),
    affermazioni: affermazioni.map((a) => ({
      id: a.id,
      elezione: a.data.elezione,
      tema: a.data.tema,
      ordine: a.data.ordine,
      testo: a.data.testo,
      stato: a.data.stato,
      risposte: a.data.risposte,
    })),
  }, regoleDellaBuild());
}
