// Lettura dei contenuti per le pagine e campi derivati in build
// (docs/schema-scheda.md, "Campi derivati in build, mai scritti nei file").
//
// Gli errori qui sotto non duplicano `pipeline verifica`: la pagina ha
// bisogno di partito e documento per disegnare la scheda, e senza non può
// che fermarsi.
import { getImage } from 'astro:assets';
import { getCollection, type CollectionEntry } from 'astro:content';
import { livello } from './livello';
import { estremi, etichetta } from './pagina';

/** Elezione mostrata dal sito. Cambia quando arrivano le schede 2027. */
export const ELEZIONE = 2022;

export type Fonte = CollectionEntry<'fonti'>['data'];
export type Partito = CollectionEntry<'partiti'>['data'];
type Citazione = CollectionEntry<'schede'>['data']['citazioni'][number];

export const ETICHETTA_TIPO: Record<Fonte['tipo'], string> = {
  programma: 'Programma depositato',
  programma_esteso: 'Programma esteso',
  accordo_coalizione: 'Accordo di coalizione',
  documento_programmatico: 'Documento programmatico',
};

/** Accompagna ogni testo di una scheda contestata, ovunque compaia. */
export const AVVISO_CONTESTATA = 'Questa scheda è stata contestata ed è in revisione: il testo può cambiare.';

const ETICHETTA_TIPO_BREVE: Record<Fonte['tipo'], string> = {
  programma: 'Programma',
  programma_esteso: 'Programma esteso',
  accordo_coalizione: 'Accordo',
  documento_programmatico: 'Documento programmatico',
};

/** Per una posizione assente si apre il documento più vicino al deposito. */
const PRIORITA_TIPO: Fonte['tipo'][] = ['programma', 'accordo_coalizione', 'documento_programmatico', 'programma_esteso'];

export interface CitazioneMostrata {
  /** Assente se la citazione sta in "Altro nel tema". */
  sottoQuestione: string | undefined;
  testo: string;
  documento: string;
  pagina: string;
  href: string;
}

export interface SchedaMostrata {
  id: string;
  /** `id` HTML della scheda nella pagina tema, senza #. */
  ancora: string;
  partito: Partito;
  /** URL dell'immagine del contrassegno. */
  contrassegno: string;
  posizione: 'dichiarata' | 'assente';
  titolo: string | undefined;
  stato: 'verificata' | 'contestata';
  /** Tipi di documento, senza ripetizioni (es. "Programma depositato"). */
  tipi: string[];
  /** "Partito", "Coalizione" oppure "Lista comune con …", senza ripetizioni. */
  livelli: string[];
  /** Id dei documenti da cui viene la posizione: uguali per due partiti con lo stesso documento. */
  documenti: string;
  citazioni: CitazioneMostrata[];
  /** Documento fonte da aprire per controllare un'assenza, del tema o di una sotto-questione. */
  documentoDaAprire: { url: string };
  entry: CollectionEntry<'schede'>;
}

/**
 * Documento e pagina di una citazione, con il link al PDF ufficiale aperto
 * alla prima pagina citata. `sigle` sono quelle dei partiti della fonte.
 */
export function citazioneMostrata(c: Citazione, fonte: Fonte, sigle: string): CitazioneMostrata {
  return {
    sottoQuestione: c.sotto_questione,
    testo: c.testo,
    documento: `${ETICHETTA_TIPO_BREVE[fonte.tipo]} ${sigle} ${fonte.elezione}`,
    pagina: etichetta(c.pagina),
    href: `${fonte.url}#page=${estremi(c.pagina)[0]}`,
  };
}

/**
 * URL del contrassegno servito al lettore. I PNG del Ministero passano in WebP
 * alla stessa dimensione: gli 8 della beta pesano 138 KB, più di metà del
 * budget della pagina tema (DESIGN.md, "Peso e caricamento").
 */
async function contrassegnoServito({ logo }: Partito): Promise<string> {
  if (logo.format === 'svg') return logo.src;
  return (await getImage({ src: logo, format: 'webp', quality: 90 })).src;
}

const senzaRipetizioni = <T,>(valori: T[]) => [...new Set(valori)];

/**
 * Le schede pubblicate di un tema, in ordine alfabetico per sigla.
 * Le bozze non escono mai da qui. Un riferimento rotto ferma la build.
 */
export async function schedeDelTema(tema: string): Promise<SchedaMostrata[]> {
  const [schede, partiti, fonti] = await Promise.all([
    getCollection('schede', (s) => s.data.tema === tema && s.data.elezione === ELEZIONE && s.data.stato !== 'bozza'),
    getCollection('partiti'),
    getCollection('fonti'),
  ]);
  const partitoDa = new Map(partiti.map((p) => [p.id, p.data]));
  const contrassegnoDa = new Map(await Promise.all(partiti.map(async (p) => [p.id, await contrassegnoServito(p.data)] as const)));
  const fonteDa = new Map(fonti.map((f) => [f.id, f.data]));

  const mostrate = schede.map((entry): SchedaMostrata => {
    const scheda = entry.data;
    if (scheda.stato === 'bozza') throw new Error(`${entry.id}: una bozza non si pubblica`);

    const partitoInPerimetro = (id: string) => {
      const partito = partitoDa.get(id);
      if (!partito) throw new Error(`${entry.id}: manca contenuti/partiti/${id}.yaml (nessun partito senza inclusione)`);
      return partito;
    };
    const partito = partitoInPerimetro(scheda.partito);

    const fontiCitate = scheda.citazioni.map((c) => {
      const fonte = fonteDa.get(c.fonte);
      if (!fonte) throw new Error(`${entry.id}: la citazione punta alla fonte "${c.fonte}", che non esiste`);
      return fonte;
    });

    const documentoDaAprire = fonti
      .map((f) => f.data)
      .filter((f) => f.elezione === scheda.elezione && f.partiti.includes(scheda.partito))
      .sort((a, b) => PRIORITA_TIPO.indexOf(a.tipo) - PRIORITA_TIPO.indexOf(b.tipo))[0];
    if (!documentoDaAprire) {
      throw new Error(`${entry.id}: nessuna fonte ${scheda.elezione} elenca il partito "${scheda.partito}"`);
    }

    // Per un'assenza tipo e livello vengono dal documento che non tratta il tema.
    const fontiDellaPosizione = scheda.posizione === 'dichiarata' ? fontiCitate : [documentoDaAprire];

    return {
      id: entry.id,
      ancora: `scheda-${entry.id.replaceAll('/', '-')}`,
      partito,
      contrassegno: contrassegnoDa.get(scheda.partito)!,
      posizione: scheda.posizione,
      titolo: scheda.titolo,
      stato: scheda.stato,
      tipi: senzaRipetizioni(fontiDellaPosizione.map((f) => ETICHETTA_TIPO[f.tipo])),
      livelli: senzaRipetizioni(
        fontiDellaPosizione.map((f) =>
          livello(
            f.tipo,
            f.partiti.filter((id) => id !== scheda.partito).map((id) => partitoInPerimetro(id).nome),
          ),
        ),
      ),
      documenti: senzaRipetizioni(fontiDellaPosizione.map((f) => f.id)).sort().join(' '),
      citazioni: scheda.citazioni.map((c, i) => {
        const fonte = fontiCitate[i]!;
        const sigle = fonte.partiti.map((id) => partitoInPerimetro(id).sigla).join(' - ');
        return citazioneMostrata(c, fonte, sigle);
      }),
      documentoDaAprire: { url: documentoDaAprire.url },
      entry,
    };
  });

  return mostrate.sort((a, b) => a.partito.sigla.localeCompare(b.partito.sigla, 'it', { sensitivity: 'base' }));
}
