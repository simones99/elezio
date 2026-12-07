// Registro delle correzioni (#54, GLOSSARY.md): l'elenco pubblico delle
// modifiche fatte alle schede dopo la pubblicazione, con data e motivo.
// Vive in `contenuti/correzioni.yaml`, una lista; formato in
// docs/schema-scheda.md, "Registro delle correzioni".
//
// Il loader di Astro per i file YAML, su un file scritto male, scrive un
// errore e va avanti con una collezione vuota: per un registro pubblico
// vorrebbe dire "nessuna correzione". Per questo il file lo legge
// `leggiRegistro`, che ferma la build, e lo schema zod controlla ogni voce.
import { z } from 'astro/zod';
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
