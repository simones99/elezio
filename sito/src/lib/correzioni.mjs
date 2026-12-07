// Registro delle correzioni (#54, GLOSSARY.md): l'elenco pubblico delle
// modifiche fatte alle schede dopo la pubblicazione, con data e motivo.
// Vive in `contenuti/correzioni.yaml`, una lista; formato in
// docs/schema-scheda.md, "Registro delle correzioni".
//
// Non è una collezione di Astro: il loader dei file YAML, su un file scritto
// male, scrive un errore e va avanti con una collezione vuota, che per un
// registro pubblico vorrebbe dire "nessuna correzione", e una collezione vuota
// dà un avviso a ogni build. Il registro lo legge `astro.config.mjs`, come
// l'ordine dei temi (#95), e lo passa alla pagina come `__CORREZIONI__`: un
// file mancante, scritto male o con una voce sbagliata ferma la build.
import { z } from 'astro/zod';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseDocument } from 'yaml';

const FILE = 'correzioni.yaml';

const SLUG = '[a-z0-9]+(?:-[a-z0-9]+)*';

/** Data ISO di calendario, `aaaa-mm-gg`; il 30 febbraio non passa. */
const dataIso = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'data: aaaa-mm-gg')
  .refine((s) => {
    const giorno = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(giorno.getTime()) && giorno.toISOString().slice(0, 10) === s;
  }, 'data inesistente');

/** Una voce del registro. */
export const voceCorrezione = z.strictObject({
  /** Giorno in cui la scheda corretta è stata pubblicata. */
  data: dataIso,
  /** La scheda corretta: `<elezione>/<partito>/<tema>`, come il suo percorso in `schede/`. */
  scheda: z.string().regex(new RegExp(`^\\d{4}/${SLUG}/${SLUG}$`), 'scheda: <elezione>/<partito>/<tema>'),
  /** Cosa era sbagliato e cosa è cambiato. */
  motivo: z.string().trim().min(1),
  /** La segnalazione da cui è nata, se c'è. */
  segnalazione: z.url({ protocol: /^https?$/ }).optional(),
});

/**
 * Le voci del registro, nell'ordine del file e senza controlli sui campi
 * (li fa lo schema). Le date restano testo: lo schema YAML `core` non le
 * converte. Un file con soli commenti, o `[]`, è un registro vuoto.
 * @param {string} testo
 * @returns {unknown[]}
 */
export function leggiRegistro(testo) {
  const documento = parseDocument(testo, { schema: 'core' });
  const [errore] = documento.errors;
  if (errore) throw new Error(`${FILE}: ${errore.message}`);
  const voci = documento.toJS();
  if (voci === null || voci === undefined) return [];
  if (!Array.isArray(voci)) throw new Error(`${FILE}: il registro deve essere una lista di voci`);
  return voci;
}

/**
 * @typedef {z.infer<typeof voceCorrezione> & { posizione: number }} Correzione
 */

/**
 * Le voci del registro controllate con lo schema, con la posizione nel file
 * da 1. Ferma la lettura alla prima voce sbagliata, dicendo quale e perché.
 * @param {string} testo
 * @returns {Correzione[]}
 */
export function registroValidato(testo) {
  return leggiRegistro(testo).map((voce, i) => {
    const esito = voceCorrezione.safeParse(voce);
    if (!esito.success) {
      const errori = esito.error.issues.map((e) => `${e.path.join('.') || 'voce'}: ${e.message}`).join('; ');
      throw new Error(`${FILE}, voce ${i + 1}: ${errori}`);
    }
    return { ...esito.data, posizione: i + 1 };
  });
}

/**
 * Il registro della cartella dei contenuti.
 * @param {string} cartella
 */
export function registroDeiContenuti(cartella) {
  return registroValidato(readFileSync(join(cartella, FILE), 'utf8'));
}
