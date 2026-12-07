// @ts-check
import { defineConfig } from 'astro/config';
import { basename } from 'node:path';
import { cartellaContenuti, contenutiDiProva } from './src/lib/cartella-contenuti.mjs';
import { ordineDeiTemi } from './src/lib/ordine-temi.mjs';
import { strumentoRevisione } from './src/lib/revisione.mjs';

// Con ELEZIO_CONTENUTI il sito si costruisce da un'altra cartella (i contenuti
// di prova dei test): build e cache vanno in cartelle separate, una per
// cartella di contenuti, così le build non si mescolano. `contenuti-prova` dà
// `dist-prova`, `contenuti-quiz` dà `dist-quiz` (#50).
const contenuti = cartellaContenuti();
const prova = contenutiDiProva(contenuti);
const nome = basename(contenuti).replace(/^contenuti-?/, '') || 'prova';

export default defineConfig({
  site: 'https://elezio.pages.dev',
  trailingSlash: 'always',
  outDir: prova ? `./dist-${nome}` : './dist',
  cacheDir: prova ? `./node_modules/.astro-${nome}` : './node_modules/.astro',
  devToolbar: { enabled: false },
  // Le bozze solo con `astro dev` e ELEZIO_BOZZE=1 (#66, docs/pipeline.md).
  integrations: [strumentoRevisione()],
  vite: {
    // L'ordine dei temi di temi.yaml per src/lib/temi.ts (#95). In sviluppo
    // un cambio di ordine si vede riavviando il server.
    define: { __ORDINE_TEMI__: JSON.stringify(ordineDeiTemi(contenuti)) },
  },
});
