// Mappa "chi parla di cosa" (DESIGN.md, "Mappa"): una riga per sotto-questione,
// una cella per partito. Il segno si ricava dalle citazioni della scheda
// (docs/schema-scheda.md, "Campi derivati in build").

export const ALTRO_NEL_TEMA = 'Altro nel tema';

/** `niente` è il trattino: solo in "Altro nel tema", che non è una sotto-questione. */
export type Segno = 'pieno' | 'vuoto' | 'niente';

interface ConCitazioni {
  id: string;
  citazioni: { sottoQuestione: string | undefined }[];
}

export interface Cella<S extends ConCitazioni> {
  scheda: S;
  segno: Segno;
  citazioni: S['citazioni'];
}

export interface Riga<S extends ConCitazioni> {
  nome: string;
  celle: Cella<S>[];
}

/**
 * Le righe nell'ordine di `sottoQuestioni`, con le celle nell'ordine di
 * `schede`. "Altro nel tema" chiude la mappa solo se una scheda ha citazioni
 * senza sotto-questione. Una sotto-questione che non è del tema ferma la
 * build: la citazione sparirebbe dalla mappa e il suo posto direbbe "nessuna
 * proposta".
 */
export function righeDellaMappa<S extends ConCitazioni>(sottoQuestioni: string[], schede: S[]): Riga<S>[] {
  for (const { id, citazioni } of schede) {
    for (const { sottoQuestione } of citazioni) {
      if (sottoQuestione !== undefined && !sottoQuestioni.includes(sottoQuestione)) {
        throw new Error(`${id}: "${sottoQuestione}" non è una sotto-questione del tema`);
      }
    }
  }

  const riga = (nome: string, sottoQuestione: string | undefined, senzaCitazioni: Segno): Riga<S> => ({
    nome,
    celle: schede.map((scheda) => {
      const citazioni = scheda.citazioni.filter((c) => c.sottoQuestione === sottoQuestione);
      return { scheda, segno: citazioni.length > 0 ? 'pieno' : senzaCitazioni, citazioni };
    }),
  });

  const righe = sottoQuestioni.map((q) => riga(q, q, 'vuoto'));
  const altro = riga(ALTRO_NEL_TEMA, undefined, 'niente');
  return altro.celle.some((c) => c.segno === 'pieno') ? [...righe, altro] : righe;
}
