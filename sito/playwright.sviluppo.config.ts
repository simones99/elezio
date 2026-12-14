import { defineConfig, devices } from '@playwright/test';

// Strumento di revisione (#66): `astro dev` con le bozze sui contenuti di
// prova, usato da tests/sviluppo/. Gira dopo playwright.config.ts e mai insieme
// a una build (`pnpm test` le mette in fila).
//
// Il motivo: Astro scrive i file del content layer in sito/.astro/, una
// cartella sola per progetto che `cacheDir` non sposta. Il server di sviluppo
// ci tiene anche il data store e la mappa delle immagini (content-assets.mjs)
// e li ricarica quando cambiano. Una build in parallelo, dei server di
// playwright.config.ts o dei test che costruiscono da una copia (tests/aiuti.ts),
// li riscrive con i suoi contenuti: il server di sviluppo non trova più i
// loghi (ImageNotFound) e le pagine di revisione si rompono a caso (#108).
const porta = 4330;

export default defineConfig({
  testDir: 'tests/sviluppo',
  outputDir: 'test-results-sviluppo',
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
  webServer: {
    command: `pnpm astro dev --port ${porta}`,
    env: { ELEZIO_CONTENUTI: 'tests/contenuti-prova', ELEZIO_BOZZE: '1' },
    url: `http://localhost:${porta}/revisione/`,
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
});
