// Strumento di revisione (#66, docs/pipeline.md, "Revisione"): pagine che
// mostrano le schede in bozza al revisore, in locale.
//
// Le pagine non stanno in `src/pages/`: l'integrazione le aggiunge solo con
// `astro dev` e ELEZIO_BOZZE=1. In ogni build, anche con la variabile, non
// esistono, quindi nessuna bozza può finire nel sito pubblicato.

/**
 * Vero solo con il server di sviluppo e l'opzione esplicita.
 * @param {string} comando `dev`, `build`, `preview` o `sync`
 * @param {Record<string, string | undefined>} ambiente
 */
export function revisioneAttiva(comando, ambiente) {
  return comando === 'dev' && ambiente['ELEZIO_BOZZE'] === '1';
}

const pagina = (/** @type {string} */ nome) => new URL(`../revisione/${nome}.astro`, import.meta.url);

/** @returns {import('astro').AstroIntegration} */
export function strumentoRevisione() {
  return {
    name: 'elezio-revisione',
    hooks: {
      'astro:config:setup': ({ command, injectRoute, logger }) => {
        if (!revisioneAttiva(command, process.env)) return;
        injectRoute({ pattern: '/revisione', entrypoint: pagina('indice') });
        injectRoute({ pattern: '/revisione/[fonte]', entrypoint: pagina('fonte') });
        injectRoute({ pattern: '/revisione/[fonte]/[partito]/[tema]', entrypoint: pagina('scheda') });
        logger.info('strumento di revisione attivo: /revisione/ mostra le bozze');
      },
    },
  };
}
