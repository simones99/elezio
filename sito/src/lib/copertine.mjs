// Registro delle copertine (#53, DESIGN.md «Copertine»): `contenuti/copertine.yaml`,
// una voce per tema, con le foto originali in `contenuti/copertine/`. Come il
// registro delle correzioni (correzioni.mjs), lo legge `astro.config.mjs`: una
// voce senza provenienza completa ferma la build.
import { z } from 'astro/zod';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseDocument } from 'yaml';

const FILE = 'copertine.yaml';

const https = z.url({ protocol: /^https$/ });
const testo = z.string().trim().min(1);
/** Punto della foto, da 0 a 1, che il ritaglio tiene il più possibile al centro. */
const punto = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]);

/** Le licenze ammesse: niente NC né ND, perché la posterizzazione è una modifica. */
const LICENZA = /^(CC0|Pubblico dominio|CC BY(-SA)? [1-4]\.\d)$/;

export const voceCopertina = z.strictObject({
  tema: testo,
  /** Nome del file in `contenuti/copertine/`. */
  file: z.string().regex(/^[a-z0-9-]+\.jpg$/, 'file: minuscole, cifre e trattini, .jpg'),
  /** SHA-256 del file: la foto registrata è quella che si pubblica. */
  sha256: z.string().regex(/^[0-9a-f]{64}$/, 'SHA-256 in esadecimale minuscolo'),
  titolo: testo,
  autore: testo,
  /** Pagina della foto, non il file: è il link del credito. */
  fonte: https,
  archivio: testo,
  licenza: z.string().regex(LICENZA, 'licenza ammessa: CC0, Pubblico dominio, CC BY o CC BY-SA con la versione'),
  licenza_url: https,
  presa_il: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'presa_il: aaaa-mm-gg'),
  alt: testo,
  fuoco: z.strictObject({ telefono: punto, largo: punto }),
  /** Percentuale di toni più scuri e più chiari portata a nero e bianco pieni. */
  curva: z.number().min(0).max(30).default(6),
  /** Raggio della sfocatura e lato della mediana, in px a 780 px di larghezza. */
  levigatura: z
    .strictObject({ sfocatura: z.number().min(0.3).max(6), mediana: z.number().int().min(3).max(25) })
    .default({ sfocatura: 1.5, mediana: 9 }),
});

/** @typedef {z.infer<typeof voceCopertina>} Copertina */

/**
 * Le voci del registro, controllate. Le copertine dei temi si pubblicano tutte
 * o nessuna (DESIGN.md, «Dove»): un registro vuoto va bene, uno a metà no.
 * @param {string} contenuto
 * @param {string[]} temi id dei temi di temi.yaml
 * @returns {Copertina[]}
 */
export function leggiCopertine(contenuto, temi) {
  const documento = parseDocument(contenuto, { schema: 'core' });
  const [errore] = documento.errors;
  if (errore) throw new Error(`${FILE}: ${errore.message}`);
  const voci = documento.toJS() ?? [];
  if (!Array.isArray(voci)) throw new Error(`${FILE}: il registro deve essere una lista di voci`);

  const copertine = voci.map((voce, i) => {
    const esito = voceCopertina.safeParse(voce);
    if (!esito.success) {
      const errori = esito.error.issues.map((e) => `${e.path.join('.') || 'voce'}: ${e.message}`).join('; ');
      throw new Error(`${FILE}, voce ${i + 1}: ${errori}`);
    }
    return esito.data;
  });

  const registrati = copertine.map((c) => c.tema);
  const ignoti = registrati.filter((t) => !temi.includes(t));
  if (ignoti.length > 0) throw new Error(`${FILE}: temi che non esistono in temi.yaml: ${ignoti.join(', ')}`);
  const doppi = registrati.filter((t, i) => registrati.indexOf(t) !== i);
  if (doppi.length > 0) throw new Error(`${FILE}: più di una copertina per ${doppi.join(', ')}`);
  const mancanti = temi.filter((t) => !registrati.includes(t));
  if (copertine.length > 0 && mancanti.length > 0) {
    throw new Error(`${FILE}: le copertine dei temi si pubblicano tutte o nessuna, mancano ${mancanti.join(', ')}`);
  }
  return copertine;
}

/**
 * Il registro di una cartella di contenuti, con le foto controllate sul disco.
 * Senza il file non ci sono copertine: vale per i contenuti di prova.
 * @param {string} cartella
 * @param {string[]} temi
 */
export function copertineDeiContenuti(cartella, temi) {
  const registro = join(cartella, FILE);
  if (!existsSync(registro)) return [];
  return leggiCopertine(readFileSync(registro, 'utf8'), temi).map((c) => {
    const foto = join(cartella, 'copertine', c.file);
    if (!existsSync(foto)) throw new Error(`${FILE}, ${c.tema}: manca la foto copertine/${c.file}`);
    const impronta = createHash('sha256').update(readFileSync(foto)).digest('hex');
    if (impronta !== c.sha256) throw new Error(`${FILE}, ${c.tema}: copertine/${c.file} non è la foto registrata (SHA-256 ${impronta})`);
    return { ...c, foto };
  });
}
