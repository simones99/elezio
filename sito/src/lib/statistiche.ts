// Statistiche di visita con GoatCounter hosted (#52, docs/stack.md «Header e
// analytics»). Lo script si carica solo nella build di produzione, quella con
// ELEZIO_PRODUZIONE=1 (Cloudflare Pages, ambiente di produzione): anteprime
// delle PR, sviluppo e test non contano visite.

/** Lo script di GoatCounter, sul suo dominio: sta in `script-src` delle CSP di `public/_headers`. */
const SCRIPT = 'https://gc.zgo.at/count.js';

/** Un sottodominio di goatcounter.com: il codice finisce in un indirizzo. */
const CODICE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

/**
 * Lo script da caricare e l'indirizzo a cui manda i conteggi, oppure niente se
 * il sito non ha un codice o la build non è quella di produzione.
 */
export function goatCounter(codice: string, ambiente: Record<string, string | undefined>) {
  if (!codice) return undefined;
  if (!CODICE.test(codice)) throw new Error(`codice GoatCounter non valido: «${codice}» non è un sottodominio`);
  if (ambiente['ELEZIO_PRODUZIONE'] !== '1') return undefined;
  return { script: SCRIPT, conteggio: `https://${codice}.goatcounter.com/count` };
}
