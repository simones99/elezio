import { defineConfig, devices } from '@playwright/test';
import { CONTENUTI_RIGHE_CHE_TACCIONO } from './tests/righe-che-tacciono.mjs';

// Il test di fumo gira sul sito costruito dai contenuti di prova
// (tests/contenuti-prova), non da quelli veri: serve una scheda verificata,
// una assente e una bozza, che i contenuti veri non hanno ancora.
const porta = 4329;
// Strumento di revisione (#66): server di sviluppo con le bozze, usato da
// tests/revisione.spec.ts.
const portaRevisione = 4330;
// Quiz (#50): sito costruito dai contenuti del quiz di prova, usato da
// tests/quiz.spec.ts. Astro tiene un solo `astro preview` per progetto:
// questo secondo parte con --ignore-lock, accanto al primo.
const portaQuiz = 4331;
// Prova di #108: sito costruito da tests/contenuti-quiz con righe che tacciono,
// generato da tests/righe-che-tacciono.mjs, usato da tests/quiz-righe-che-tacciono.spec.ts.
const portaRigheCheTacciono = 4332;
const contenuti = 'tests/contenuti-prova';

export default defineConfig({
  testDir: 'tests',
  forbidOnly: !!process.env['CI'],
  retries: 0,
  reporter: process.env['CI'] ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${porta}`,
    javaScriptEnabled: false,
  },
  projects: [
    {
      name: 'telefono',
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: [
    {
      // ELEZIO_BOZZE=1 anche qui: la build deve ignorarla (tests/revisione.spec.ts).
      command: `pnpm astro build && pnpm astro preview --port ${porta}`,
      env: { ELEZIO_CONTENUTI: contenuti, ELEZIO_BOZZE: '1' },
      url: `http://localhost:${porta}/`,
      reuseExistingServer: !process.env['CI'],
      timeout: 120_000,
    },
    {
      command: `pnpm astro build && pnpm astro preview --port ${portaQuiz} --ignore-lock`,
      env: { ELEZIO_CONTENUTI: 'tests/contenuti-quiz' },
      url: `http://localhost:${portaQuiz}/`,
      reuseExistingServer: !process.env['CI'],
      timeout: 120_000,
    },
    {
      command: `node tests/righe-che-tacciono.mjs && pnpm astro build && pnpm astro preview --port ${portaRigheCheTacciono} --ignore-lock`,
      env: { ELEZIO_CONTENUTI: CONTENUTI_RIGHE_CHE_TACCIONO, ELEZIO_PROVA_RIGHE_CHE_TACCIONO: '1' },
      url: `http://localhost:${portaRigheCheTacciono}/`,
      reuseExistingServer: !process.env['CI'],
      timeout: 120_000,
    },
    {
      command: `pnpm astro dev --port ${portaRevisione}`,
      env: { ELEZIO_CONTENUTI: contenuti, ELEZIO_BOZZE: '1' },
      url: `http://localhost:${portaRevisione}/revisione/`,
      reuseExistingServer: !process.env['CI'],
      timeout: 120_000,
    },
  ],
});
