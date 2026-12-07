// Segnaposti (#54): quando un dato non è nei documenti del repository, la
// pagina non lo inventa. Mostra un segnaposto visibile (componente
// `DaCompilare`), che ogni build elenca e che la build di produzione, con
// ELEZIO_PRODUZIONE=1, rifiuta (docs/stack.md).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** @typedef {{ pagina: string, testo: string }} Segnaposto */

const MARCA = /<mark\b[^>]*\bdata-da-compilare\b[^>]*>([\s\S]*?)<\/mark>/g;

/**
 * Il testo dei segnaposti di una pagina, senza "Da compilare:".
 * @param {string} html
 */
export function segnapostiNellHtml(html) {
  return [...html.matchAll(MARCA)].map((m) =>
    (m[1] ?? '')
      .replace(/<[^>]+>/g, '')
      .replace(/^\s*Da compilare:\s*/, '')
      .trim(),
  );
}

/**
 * Cosa fare dei segnaposti trovati: elencarli sempre, fermare la build solo in produzione.
 * @param {Segnaposto[]} trovati
 * @param {Record<string, string | undefined>} ambiente
 * @returns {{ ferma: boolean, messaggio: string | undefined }}
 */
export function esitoSegnaposti(trovati, ambiente) {
  if (trovati.length === 0) return { ferma: false, messaggio: undefined };
  const elenco = trovati.map((s) => `  ${s.pagina}: ${s.testo}`).join('\n');
  const messaggio = `${trovati.length} segnaposti da compilare prima della pubblicazione:\n${elenco}`;
  return { ferma: ambiente['ELEZIO_PRODUZIONE'] === '1', messaggio };
}

/** Integrazione di Astro: cerca i segnaposti nelle pagine costruite. */
export function controlloSegnaposti() {
  return {
    name: 'elezio:segnaposti',
    hooks: {
      /** @param {{ dir: URL, logger: { warn: (m: string) => void } }} opzioni */
      'astro:build:done': ({ dir, logger }) => {
        const cartella = fileURLToPath(dir);
        /** @type {Segnaposto[]} */
        const trovati = readdirSync(cartella, { recursive: true, encoding: 'utf8' })
          .filter((f) => f.endsWith('.html'))
          .sort()
          .flatMap((pagina) =>
            segnapostiNellHtml(readFileSync(join(cartella, pagina), 'utf8')).map((testo) => ({
              pagina: pagina.split('\\').join('/'),
              testo,
            })),
          );
        const { ferma, messaggio } = esitoSegnaposti(trovati, process.env);
        if (ferma) throw new Error(`ELEZIO_PRODUZIONE=1: ${messaggio}`);
        if (messaggio) logger.warn(messaggio);
      },
    },
  };
}
