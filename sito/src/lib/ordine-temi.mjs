// Ordine dei temi (#95): quello di `contenuti/temi.yaml`, che è l'ordine di
// presentazione sul sito (docs/schema-scheda.md). `getCollection('temi')` li
// restituisce in ordine alfabetico di id, quindi l'ordine si legge dal file.
//
// Lo legge `astro.config.mjs`, che gira sempre dai sorgenti, e lo passa alle
// pagine come costante `__ORDINE_TEMI__` (vite.define): dentro il bundle della
// build il percorso dei contenuti non si può ricavare da `import.meta.url`.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Gli id nell'ordine del file: ogni tema comincia con `- id: <slug>` a inizio riga.
 * @param {string} testo
 * @returns {string[]}
 */
export function idNellOrdineDelFile(testo) {
  return [...testo.matchAll(/^- id: *([a-z0-9-]+) *\r?$/gm)].map((m) => /** @type {string} */ (m[1]));
}

/**
 * Gli id dei temi nell'ordine di `temi.yaml` nella cartella dei contenuti.
 * @param {string} cartella
 */
export function ordineDeiTemi(cartella) {
  return idNellOrdineDelFile(readFileSync(join(cartella, 'temi.yaml'), 'utf8'));
}
