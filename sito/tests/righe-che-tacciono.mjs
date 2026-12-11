// Contenuti per tests/quiz-righe-che-tacciono.spec.ts (#108): una copia di
// tests/contenuti-quiz in cui alcune righe del quiz tacciono. La genera il
// quarto server di playwright.config.ts prima della build; la cartella non è
// versionata (.gitignore).
//
// - Beta tace su 10 affermazioni, tutte tra quelle su cui era in disaccordo;
// - Gamma e Delta rispondono solo alle 6 di AFFERMAZIONI_DI_GAMMA_E_DELTA (5 accordi,
//   1 disaccordo), e tacciono sulle altre. Sono esattamente un quarto delle 24,
//   sotto la regola «più di un quarto» di #109: apposta, perché chi fa il quiz
//   possa saltarle tutte e il test provi la rete del massimo zero.
//
// La build le fa entrare nel quiz con ELEZIO_PROVA_RIGHE_CHE_TACCIONO=1.
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BETA_TACE = [2, 5, 8, 11, 14, 15, 17, 20, 21, 23];
export const AFFERMAZIONI_DI_GAMMA_E_DELTA = [1, 3, 6, 9, 12, 18];

/** Cartella generata, relativa a `sito/` come ELEZIO_CONTENUTI. */
export const CONTENUTI_RIGHE_CHE_TACCIONO = 'tests/contenuti-quiz-righe-che-tacciono';

/**
 * Toglie la risposta di `partito` dal file YAML di un'affermazione; si ferma
 * se non la trova.
 * @param {string} yaml
 * @param {string} partito
 * @param {string} file
 */
function senzaRisposta(yaml, partito, file) {
  const dopo = yaml.replace(new RegExp(`^  ${partito}:\\n    risposta: .*\\n    citazione: .*\\n`, 'm'), '');
  if (dopo === yaml) throw new Error(`${file}: manca la risposta di ${partito} da togliere`);
  return dopo;
}

/** @param {string} destinazione */
export function generaContenutiConRigheCheTacciono(destinazione) {
  rmSync(destinazione, { recursive: true, force: true });
  cpSync('tests/contenuti-quiz', destinazione, { recursive: true });
  const cartella = join(destinazione, 'quiz', '2022');
  for (const file of readdirSync(cartella)) {
    const n = Number(file.match(/^prova-(\d+)\.yaml$/)?.[1]);
    if (!(n >= 1 && n <= 24)) continue; // la 25 è in bozza
    let yaml = readFileSync(join(cartella, file), 'utf8');
    if (BETA_TACE.includes(n)) yaml = senzaRisposta(yaml, 'beta', file);
    if (!AFFERMAZIONI_DI_GAMMA_E_DELTA.includes(n)) yaml = senzaRisposta(senzaRisposta(yaml, 'gamma', file), 'delta', file);
    writeFileSync(join(cartella, file), yaml);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) generaContenutiConRigheCheTacciono(CONTENUTI_RIGHE_CHE_TACCIONO);
