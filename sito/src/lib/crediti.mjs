// Crediti (#54): la pagina /crediti/ si genera da CREDITS.md, così ogni voce
// aggiunta al file entra nel sito senza toccare la pagina.
//
// Lo legge `astro.config.mjs`, come l'ordine dei temi (#95), e lo passa alle
// pagine come costante `__CREDITI__`: un file scritto male ferma la build.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * @typedef {{ titolo: string, nota: string | undefined, colonne: string[], righe: string[][] }} Sezione
 * @typedef {{ testo: string, codice: boolean }} Pezzo
 */

const FILE = 'CREDITS.md';

/** @param {string} riga */
const rigaDiTabella = (riga) => riga.trimStart().startsWith('|');

/**
 * Le celle di una riga `| a | b |`; `\|` resta dentro la cella.
 * @param {string} riga
 */
function celle(riga) {
  const interno = riga.trim().replace(/^\|/, '').replace(/\|$/, '');
  return interno.split(/(?<!\\)\|/).map((c) => c.trim().replaceAll('\\|', '|'));
}

/**
 * Le sezioni di CREDITS.md: ogni titolo `## ` con il paragrafo che lo segue
 * (la nota) e la sua tabella. Il testo prima del primo titolo, cioè le regole
 * per chi aggiunge una voce, non entra. Ferma la build se una sezione non ha
 * una tabella o se una riga ha un numero di celle diverso dalle colonne.
 * @param {string} testo
 * @returns {Sezione[]}
 */
export function leggiCrediti(testo) {
  const righe = testo.split(/\r?\n/);
  /** @type {Sezione[]} */
  const sezioni = [];
  /** @type {{ titolo: string, paragrafo: string[], tabella: { riga: number, testo: string }[] } | undefined} */
  let corrente;

  const chiudi = () => {
    if (!corrente) return;
    const [intestazione, separatore, ...dati] = corrente.tabella;
    if (!intestazione || !separatore) {
      throw new Error(`${FILE}: la sezione "${corrente.titolo}" non ha una tabella`);
    }
    const colonne = celle(intestazione.testo);
    const righeDati = dati.map(({ riga, testo: t }) => {
      const valori = celle(t);
      if (valori.length !== colonne.length) {
        throw new Error(`${FILE}, riga ${riga}: ${valori.length} celle per ${colonne.length} colonne`);
      }
      return valori;
    });
    const nota = corrente.paragrafo.join(' ').trim();
    sezioni.push({ titolo: corrente.titolo, nota: nota || undefined, colonne, righe: righeDati });
  };

  righe.forEach((riga, i) => {
    const titolo = /^## +(.+?)\s*$/.exec(riga);
    if (titolo) {
      chiudi();
      corrente = { titolo: /** @type {string} */ (titolo[1]), paragrafo: [], tabella: [] };
      return;
    }
    if (!corrente) return;
    if (rigaDiTabella(riga)) {
      corrente.tabella.push({ riga: i + 1, testo: riga });
    } else if (corrente.tabella.length === 0 && riga.trim() !== '') {
      corrente.paragrafo.push(riga.trim());
    }
  });
  chiudi();

  if (sezioni.length === 0) throw new Error(`${FILE}: nessuna sezione`);
  return sezioni;
}

/**
 * Il testo di una cella diviso tra testo e codice tra apici inversi.
 * @param {string} testo
 * @returns {Pezzo[]}
 */
export function pezzi(testo) {
  return testo
    .split('`')
    .map((t, i) => ({ testo: t, codice: i % 2 === 1 }))
    .filter((p) => p.testo !== '');
}


/** Le sezioni del CREDITS.md alla radice del repository. */
export function creditiDelRepository() {
  return leggiCrediti(readFileSync(fileURLToPath(new URL('../../../CREDITS.md', import.meta.url)), 'utf8'));
}
