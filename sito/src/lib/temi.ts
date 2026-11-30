// I temi nell'ordine di `temi.yaml` (#95, src/lib/ordine-temi.mjs).
import { getCollection, type CollectionEntry } from 'astro:content';

/** Id dei temi nell'ordine del file, letto da astro.config.mjs. */
declare const __ORDINE_TEMI__: string[];

/** I temi nell'ordine di `temi.yaml`. Ferma la build se il file e la collezione non tornano. */
export async function temiInOrdine(): Promise<CollectionEntry<'temi'>[]> {
  const temi = await getCollection('temi');
  const posizione = new Map(__ORDINE_TEMI__.map((id, i) => [id, i]));
  const mancanti = temi.filter((t) => !posizione.has(t.id)).map((t) => t.id);
  if (__ORDINE_TEMI__.length !== temi.length || mancanti.length > 0) {
    throw new Error(
      `temi.yaml: trovati ${__ORDINE_TEMI__.length} "- id:" a inizio riga per ${temi.length} temi` +
        (mancanti.length > 0 ? `; senza posizione: ${mancanti.join(', ')}` : ''),
    );
  }
  return temi.sort((a, b) => posizione.get(a.id)! - posizione.get(b.id)!);
}
