// Dati dello strumento di revisione (#66): le schede di ogni documento fonte,
// bozze comprese, nell'ordine in cui il revisore le apre. Solo per le pagine
// in `src/revisione/`, che esistono solo con `astro dev` e ELEZIO_BOZZE=1.
import { getCollection, type CollectionEntry } from 'astro:content';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cartellaContenuti } from './cartella-contenuti.mjs';
import { citazioneMostrata, ETICHETTA_TIPO, type CitazioneMostrata, type Fonte, type Partito } from './dati';

/**
 * Gli id dei temi nell'ordine di `temi.yaml`. `getCollection('temi')` li
 * restituisce in ordine alfabetico, quindi l'ordine si legge dal file.
 */
function ordineDeiTemi(attesi: number): Map<string, number> {
  const testo = readFileSync(join(cartellaContenuti(), 'temi.yaml'), 'utf8');
  const id = [...testo.matchAll(/^- id: *([a-z0-9-]+) *$/gm)].map((m) => m[1]!);
  if (id.length !== attesi) {
    throw new Error(`temi.yaml: trovati ${id.length} "- id:" a inizio riga, ma la collezione ha ${attesi} temi`);
  }
  return new Map(id.map((t, i) => [t, i]));
}

type Tema = CollectionEntry<'temi'>['data'];

export interface CitazioneInRevisione extends CitazioneMostrata {
  sottoQuestione: string | undefined;
}

export interface SchedaInRevisione {
  entry: CollectionEntry<'schede'>;
  partito: Partito;
  tema: Tema;
  /** Percorso del file da modificare, dalla radice del repo. */
  file: string;
  href: string;
  citazioni: CitazioneInRevisione[];
}

export interface FonteInRevisione {
  fonte: Fonte;
  tipo: string;
  href: string;
  schede: SchedaInRevisione[];
}

/**
 * Ogni documento fonte con le sue schede: quelle dei partiti che la fonte
 * elenca, per la stessa elezione. Ordine di revisione: tema per tema
 * nell'ordine di `temi.yaml`, e dentro il tema i partiti nell'ordine della
 * fonte, così le schede di una coalizione sullo stesso tema stanno vicine.
 * Elezioni dalla più recente, poi fonti in ordine alfabetico.
 */
export async function fontiInRevisione(): Promise<FonteInRevisione[]> {
  const [fonti, schede, partiti, temi] = await Promise.all([
    getCollection('fonti'),
    getCollection('schede'),
    getCollection('partiti'),
    getCollection('temi'),
  ]);
  const partitoDa = new Map(partiti.map((p) => [p.id, p.data]));
  const fonteDa = new Map(fonti.map((f) => [f.id, f.data]));
  const ordineTema = ordineDeiTemi(temi.length);
  const temaDa = new Map(temi.map((t) => [t.id, t.data]));

  const partito = (id: string, dove: string) => {
    const p = partitoDa.get(id);
    if (!p) throw new Error(`${dove}: manca contenuti/partiti/${id}.yaml`);
    return p;
  };

  return fonti
    .map((f) => f.data)
    .sort((a, b) => b.elezione - a.elezione || a.id.localeCompare(b.id))
    .map((fonte) => {
      const hrefFonte = `/revisione/${fonte.id}/`;
      const sue = schede
        .filter((s) => s.data.elezione === fonte.elezione && fonte.partiti.includes(s.data.partito))
        .sort(
          (a, b) =>
            (ordineTema.get(a.data.tema) ?? Infinity) - (ordineTema.get(b.data.tema) ?? Infinity) ||
            fonte.partiti.indexOf(a.data.partito) - fonte.partiti.indexOf(b.data.partito),
        )
        .map((entry): SchedaInRevisione => {
          const tema = temaDa.get(entry.data.tema);
          if (!tema) throw new Error(`${entry.id}: il tema "${entry.data.tema}" non è in temi.yaml`);
          return {
            entry,
            partito: partito(entry.data.partito, entry.id),
            tema,
            file: `contenuti/schede/${entry.id}.md`,
            href: `${hrefFonte}${entry.data.partito}/${entry.data.tema}/`,
            citazioni: entry.data.citazioni.map((c) => {
              const citata = fonteDa.get(c.fonte);
              if (!citata) throw new Error(`${entry.id}: la citazione punta alla fonte "${c.fonte}", che non esiste`);
              const sigle = citata.partiti.map((id) => partito(id, entry.id).sigla).join(' - ');
              return { ...citazioneMostrata(c, citata, sigle), sottoQuestione: c.sotto_questione };
            }),
          };
        });
      return { fonte, tipo: ETICHETTA_TIPO[fonte.tipo], href: hrefFonte, schede: sue };
    });
}

export const ETICHETTA_STATO: Record<CollectionEntry<'schede'>['data']['stato'], string> = {
  bozza: 'Bozza',
  verificata: 'Verificata',
  contestata: 'Contestata',
};

/** Quante schede per stato e quante assenti. */
export function conteggi(schede: SchedaInRevisione[]) {
  const conta = (f: (s: SchedaInRevisione) => boolean) => schede.filter(f).length;
  return {
    totale: schede.length,
    bozze: conta((s) => s.entry.data.stato === 'bozza'),
    verificate: conta((s) => s.entry.data.stato === 'verificata'),
    assenti: conta((s) => s.entry.data.posizione === 'assente'),
  };
}
