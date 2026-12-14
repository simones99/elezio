// @ts-check
import { defineConfig } from 'astro/config';
import { basename } from 'node:path';
import { cartellaContenuti, contenutiDiProva } from './src/lib/cartella-contenuti.mjs';
import { registroDeiContenuti } from './src/lib/correzioni.mjs';
import { creditiDelRepository } from './src/lib/crediti.mjs';
import { ordineDeiTemi } from './src/lib/ordine-temi.mjs';
import { strumentoRevisione } from './src/lib/revisione.mjs';
import { controlloSegnaposti } from './src/lib/segnaposti.mjs';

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
  // I segnaposti "da compilare" elencati a ogni build, rifiutati con ELEZIO_PRODUZIONE=1 (#54).
  integrations: [strumentoRevisione(), controlloSegnaposti()],
  vite: {
    build: {
      // Nessuno script inline: la CSP (docs/stack.md) ammette solo 'self'.
      // Astro mette inline gli script piccoli; gli altri file restano col
      // limite predefinito di Vite (undefined).
      assetsInlineLimit: (file) => (file.endsWith('.js') ? false : undefined),
    },
    // L'ordine dei temi di temi.yaml per src/lib/temi.ts (#95). In sviluppo
    // un cambio di ordine si vede riavviando il server.
    // Allo stesso modo, per #54, le sezioni di CREDITS.md della pagina
    // /crediti/ e il registro delle correzioni di /correzioni/.
    define: {
      __ORDINE_TEMI__: JSON.stringify(ordineDeiTemi(contenuti)),
      __CREDITI__: JSON.stringify(creditiDelRepository()),
      __CORREZIONI__: JSON.stringify(registroDeiContenuti(contenuti)),
      // Solo sui contenuti di prova: righe del quiz che tacciono, per #108 (src/lib/quiz/dati.ts).
      __PROVA_RIGHE_CHE_TACCIONO__: JSON.stringify(prova && process.env['ELEZIO_PROVA_RIGHE_CHE_TACCIONO'] === '1'),
    },
  },
});
