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
import { temiInOrdine } from './temi';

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
const perTipo = (a: Fonte, b: Fonte) => PRIORITA_TIPO.indexOf(a.tipo) - PRIORITA_TIPO.indexOf(b.tipo);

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
  /** `id` HTML del titolo della scheda, senza #. */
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
 * URL del contrassegno servito al lettore: per tutti una copia in WebP a 100px,
 * la dimensione dei PNG del Ministero. Gli 8 della beta pesano 138 KB, più di
 * metà del budget della pagina tema (DESIGN.md, "Peso e caricamento"), e l'SVG
 * di Futuro Nazionale da solo 234.
 */
const contrassegnoServito = async ({ logo }: Partito): Promise<string> =>
  (await getImage({ src: logo, format: 'webp', quality: 90, width: 100 })).src;

const senzaRipetizioni = <T,>(valori: T[]) => [...new Set(valori)];

/** L'ordine dei partiti ovunque nel sito: alfabetico per sigla (DESIGN.md, "The Parità Rule"). */
const perSigla = (a: Partito, b: Partito) => a.sigla.localeCompare(b.sigla, 'it', { sensitivity: 'base' });

/** Le schede pubblicate di un tema, in ordine alfabetico per sigla. */
export async function schedeDelTema(tema: string): Promise<SchedaMostrata[]> {
  const schede = await schedePubblicate((s) => s.tema === tema);
  return schede.sort((a, b) => perSigla(a.partito, b.partito));
}

/** I temi nell'ordine di `temi.yaml`, ognuno con la scheda pubblicata del partito, se c'è. */
export async function schedeDelPartito(partito: string) {
  const [temi, schede] = await Promise.all([temiInOrdine(), schedePubblicate((s) => s.partito === partito)]);
  return temi.map((tema) => ({ tema: tema.data, scheda: schede.find((s) => s.entry.data.tema === tema.id) }));
}

export interface PartitoMostrato {
  partito: Partito;
  /** URL dell'immagine del contrassegno. */
  contrassegno: string;
  /** Documenti per l'elezione mostrata, dal più vicino al deposito. Vuoto: il partito è "non disponibile" (GLOSSARY.md, Copertura). */
  documenti: Fonte[];
  /** Documenti scritti per un'elezione successiva: qui non danno schede (#42). */
  documentiSuccessivi: Fonte[];
}

/** Tutti i partiti in perimetro, in ordine alfabetico per sigla. */
export async function partitiInOrdine(): Promise<PartitoMostrato[]> {
  const [partiti, fonti] = await Promise.all([getCollection('partiti'), getCollection('fonti')]);
  const mostrati = await Promise.all(
    partiti.map(async ({ id, data: partito }) => {
      const sue = fonti.map((f) => f.data).filter((f) => f.partiti.includes(id)).sort(perTipo);
      return {
        partito,
        contrassegno: await contrassegnoServito(partito),
        documenti: sue.filter((f) => f.elezione === ELEZIONE),
        documentiSuccessivi: sue.filter((f) => f.elezione > ELEZIONE),
      };
    }),
  );
  return mostrati.sort((a, b) => perSigla(a.partito, b.partito));
}

/**
 * Le schede pubblicate dell'elezione mostrata che passano `filtro`.
 * Le bozze non escono mai da qui. Un riferimento rotto ferma la build.
 */
async function schedePubblicate(filtro: (s: CollectionEntry<'schede'>['data']) => boolean): Promise<SchedaMostrata[]> {
  const [schede, partiti, fonti] = await Promise.all([
    getCollection('schede', (s) => filtro(s.data) && s.data.elezione === ELEZIONE && s.data.stato !== 'bozza'),
    getCollection('partiti'),
    getCollection('fonti'),
  ]);
  const partitoDa = new Map(partiti.map((p) => [p.id, p.data]));
  const contrassegnoDa = new Map(await Promise.all(partiti.map(async (p) => [p.id, await contrassegnoServito(p.data)] as const)));
  const fonteDa = new Map(fonti.map((f) => [f.id, f.data]));

  return schede.map((entry): SchedaMostrata => {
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
      .sort(perTipo)[0];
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
}
