// @ts-check
import { defineConfig } from 'astro/config';
import { cartellaContenuti, contenutiDiProva } from './src/lib/cartella-contenuti.mjs';
import { creditiDelRepository } from './src/lib/crediti.mjs';
import { ordineDeiTemi } from './src/lib/ordine-temi.mjs';
import { strumentoRevisione } from './src/lib/revisione.mjs';

// Con ELEZIO_CONTENUTI il sito si costruisce da un'altra cartella (i contenuti
// di prova dei test): build e cache vanno in cartelle separate, così le due
// build non si mescolano.
const contenuti = cartellaContenuti();
const prova = contenutiDiProva(contenuti);

export default defineConfig({
  site: 'https://elezio.pages.dev',
  trailingSlash: 'always',
  outDir: prova ? './dist-prova' : './dist',
  cacheDir: prova ? './node_modules/.astro-prova' : './node_modules/.astro',
  devToolbar: { enabled: false },
  // Le bozze solo con `astro dev` e ELEZIO_BOZZE=1 (#66, docs/pipeline.md).
  integrations: [strumentoRevisione()],
  vite: {
    // L'ordine dei temi di temi.yaml per src/lib/temi.ts (#95). In sviluppo
    // un cambio di ordine si vede riavviando il server.
    // Le sezioni di CREDITS.md per la pagina /crediti/ (#54), lette allo stesso modo.
    define: {
      __ORDINE_TEMI__: JSON.stringify(ordineDeiTemi(contenuti)),
      __CREDITI__: JSON.stringify(creditiDelRepository()),
    },
  },
});
