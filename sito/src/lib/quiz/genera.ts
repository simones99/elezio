// Il JSON di Open Election Compass 2.0.0-alpha.5 generato in build dalle
// collezioni (docs/quiz.md, «Mappatura sul JSON di Open Election Compass»).
//
// Funzioni pure sui dati, senza `astro:content`, così si provano senza build
// (tests/quiz-configurazione.spec.ts). Le legge `src/lib/quiz/dati.ts`.
// Partiti del quiz e raggruppamenti sono derivati qui: nessun file li dichiara.
import { etichetta } from '../pagina';
import { CORREZIONI_ITALIANO } from './italiano';
import { REGOLE_QUIZ, type RegoleQuiz } from './regole';

type Tipo = 'programma' | 'programma_esteso' | 'accordo_coalizione' | 'documento_programmatico';
type Stato = 'bozza' | 'verificata' | 'contestata';

/** La risposta del partito: con `assente` il partito tace, senza citazione (ADR 0008). */
export type RispostaDelPartito =
  | { risposta: 'accordo' | 'disaccordo'; citazione: string }
  | { risposta: 'assente' };

export interface DatiQuiz {
  /** Nell'ordine di temi.yaml: lo segue l'introduzione. */
  temi: { id: string; nome: string }[];
  partiti: { id: string; nome: string; sigla: string; logo: string }[];
  fonti: { id: string; tipo: Tipo; elezione: number; partiti: string[] }[];
  schede: {
    partito: string;
    tema: string;
    elezione: number;
    stato: Stato;
    citazioni: { id?: string | undefined; fonte: string; pagina: number | string; testo: string }[];
  }[];
  affermazioni: {
    /** `<elezione>/<slug>` */
    id: string;
    elezione: number;
    tema: string;
    ordine: number;
    testo: string;
    stato: Stato;
    risposte: Record<string, RispostaDelPartito>;
  }[];
}

type Testo = { it: string };
type Posizione = { position: 'approve' | 'reject' | 'skip'; explanation?: Testo };

export interface ConfigurazioneOEC {
  version: '1';
  languages: {
    name: string;
    code: string;
    'load-from-tag': string;
    overwrites: typeof CORREZIONI_ITALIANO & {
      views: { home: { match: { section: { explanation: string } }; party: { section: { instruction: string } } } };
    };
  }[];
  algorithm: 'cityblock/approve-neutral-reject';
  title: Testo;
  subtitle: Testo;
  introduction: { heading: Testo; text: Testo };
  parties: { alias: string; name: Testo; short: Testo; description: Testo; logo?: string }[];
  theses: { title: Testo; statement: Testo; positions: Record<string, Posizione> }[];
  'footer-links': { text: Testo; href: Testo }[];
}

export interface QuizAttivo {
  stato: 'attivo';
  elezione: number;
  configurazione: ConfigurazioneOEC;
}
export interface QuizSospeso {
  stato: 'sospeso';
}

/**
 * Il bundle porta solo le stringhe inglesi: quelle italiane del client e della
 * UI di Open Election Compass stanno in uno script JSON con questo id, che la
 * pagina riempie da public/vendor/.
 */
export const ID_LINGUA_ITALIANA = 'lingua-it';

/** Le fonti che fanno di un partito un partito del quiz (docs/quiz.md). */
const TIPI_DEL_QUIZ: Tipo[] = ['programma', 'programma_esteso', 'accordo_coalizione'];

/** Per la descrizione della riga: «Programma depositato per le politiche 2022». */
const DOCUMENTO: Record<Tipo, string> = {
  programma: 'Programma depositato',
  programma_esteso: 'Programma esteso pubblicato dal partito',
  accordo_coalizione: 'Accordo di coalizione depositato',
  documento_programmatico: 'Documento programmatico',
};

/** Per la riga sotto la citazione: «(Accordo di coalizione 2022, p. 12)». */
const DOCUMENTO_BREVE: Record<Tipo, string> = {
  programma: 'Programma',
  programma_esteso: 'Programma esteso',
  accordo_coalizione: 'Accordo di coalizione',
  documento_programmatico: 'Documento programmatico',
};

// Testi fissi di docs/quiz.md, «Testi».

/** I temi con almeno un'affermazione e quelli senza, nell'ordine di temi.yaml (ADR 0008). */
function copertura(temi: DatiQuiz['temi'], affermazioni: Affermazione[]): string {
  const coperti = temi.filter((t) => affermazioni.some((a) => a.tema === t.id));
  const scoperti = temi.filter((t) => !coperti.includes(t));
  if (scoperti.length === 0) return `Le affermazioni toccano tutti i ${temi.length} temi.`;
  return (
    `Le affermazioni toccano ${coperti.length} temi su ${temi.length}: ${coperti.map((t) => t.nome).join(', ')}. ` +
    `Nessuna affermazione su: ${scoperti.map((t) => t.nome).join(', ')}.`
  );
}

const introduzione = (elezione: number, temiCoperti: string) =>
  `Il quiz confronta le tue risposte con i programmi depositati per le politiche ${elezione}. ${temiCoperti} ` +
  "Per ogni affermazione scegli d'accordo, neutro o in disaccordo, oppure saltala. Non è un consiglio di voto.";
export const FORMULA =
  '2 punti se la tua risposta coincide con quella del partito, 1 se una delle due è neutra, 0 se sono opposte. ' +
  'Le affermazioni che segni come importanti valgono doppio, quelle saltate non contano. ' +
  'Per un partito non contano neanche le affermazioni di cui il suo programma non parla. ' +
  "L'affinità è la percentuale sul massimo che quel partito può raggiungere sulle affermazioni che restano.";
// Il testo predefinito di Open Election Compass dice che l'elenco segue l'ordine
// della scheda elettorale: qui è alfabetico.
const SCELTA_DEI_PARTITI =
  'Scegli almeno due partiti con cui confrontare le tue risposte. ' +
  "L'elenco è in ordine alfabetico. Partiti che danno le stesse risposte citando lo stesso documento sono una riga sola.";
const LINK_DEL_PIEDE: [string, string][] = [
  ['Metodologia', '/metodologia/'],
  ['Temi', '/'],
  ['Crediti', '/crediti/'],
  ['Privacy', '/privacy/'],
];

/**
 * Ogni testo del JSON passa dal compilatore dei messaggi di vue-i18n 9.2, dove
 * `{ } @ |` e `%` (prima di `{`) sono sintassi: diventano interpolazioni
 * letterali, `{'@'}`. Anche `$`, per prudenza.
 */
export function testoPerVueI18n(testo: string): string {
  return testo.replace(/[{}@|%$]/g, (c) => `{'${c}'}`);
}

const it = (testo: string): Testo => ({ it: testoPerVueI18n(testo) });

/** JSON da mettere in `<script type="application/json">` senza poter chiudere il tag. */
export function jsonPerScriptInline(valore: unknown): string {
  return JSON.stringify(valore).replace(/[<>&\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

/** Slug dei partiti con un programma, un programma esteso o un accordo di coalizione per l'elezione. */
export function partitiDelQuiz(dati: DatiQuiz, elezione: number): string[] {
  const partiti = dati.fonti
    .filter((f) => f.elezione === elezione && TIPI_DEL_QUIZ.includes(f.tipo))
    .flatMap((f) => f.partiti);
  return [...new Set(partiti)].sort();
}

type Affermazione = DatiQuiz['affermazioni'][number];
type Citazione = DatiQuiz['schede'][number]['citazioni'][number];

/** La citazione a cui punta la risposta del partito, se la scheda è verificata e la contiene. */
function citazioneVerificata(dati: DatiQuiz, a: Affermazione, partito: string): Citazione | undefined {
  const risposta = a.risposte[partito];
  if (!risposta || risposta.risposta === 'assente') return undefined;
  const scheda = dati.schede.find((s) => s.partito === partito && s.tema === a.tema && s.elezione === a.elezione);
  if (scheda?.stato !== 'verificata') return undefined;
  return scheda.citazioni.find((c) => c.id === risposta.citazione);
}

/**
 * Regole 1-3 di docs/quiz.md, «Regole di pubblicazione», in ordine di `ordine`.
 * Una chiave mancante non è silenzio: l'affermazione resta fuori finché ogni
 * partito del quiz non ha una voce, anche `assente`.
 */
function pubblicabili(dati: DatiQuiz, elezione: number, partiti: string[]): Affermazione[] {
  return dati.affermazioni
    .filter((a) => a.elezione === elezione && a.stato === 'verificata')
    .filter((a) =>
      partiti.every((p) => {
        const r = a.risposte[p];
        return r !== undefined && (r.risposta === 'assente' || citazioneVerificata(dati, a, p) !== undefined);
      }),
    )
    .sort((a, b) => a.ordine - b.ordine);
}

/** Vero se il partito risponde accordo o disaccordo: non tace e ha una voce. */
function risponde(a: Affermazione, partito: string): boolean {
  const r = a.risposte[partito];
  return r !== undefined && r.risposta !== 'assente';
}

/**
 * Le righe del quiz: partiti con la stessa risposta su ogni affermazione,
 * citando la stessa fonte che li comprende tutti, sono una riga sola. Il
 * silenzio comune conta come risposta uguale (ADR 0008).
 */
function righe(dati: DatiQuiz, affermazioni: Affermazione[], partiti: string[]): string[][] {
  const fonte = (id: string) => dati.fonti.find((f) => f.id === id);
  const firma = (p: string) =>
    affermazioni
      .map((a) => {
        if (!risponde(a, p)) return 'assente';
        const c = citazioneVerificata(dati, a, p);
        if (!c) return '-';
        // una fonte che non comprende il partito non lo lega a nessun altro
        return fonte(c.fonte)?.partiti.includes(p) ? `${a.risposte[p]!.risposta}:${c.fonte}` : `${p}:${c.fonte}`;
      })
      .join(',');
  const gruppi = new Map<string, string[]>();
  for (const p of partiti) gruppi.set(firma(p), [...(gruppi.get(firma(p)) ?? []), p]);
  return [...gruppi.values()];
}

function partito(dati: DatiQuiz, id: string) {
  const p = dati.partiti.find((x) => x.id === id);
  if (!p) throw new Error(`quiz: manca contenuti/partiti/${id}.yaml (nessun partito senza inclusione)`);
  return p;
}

const perSigla = (a: { sigla: string }, b: { sigla: string }) => a.sigla.localeCompare(b.sigla, 'it', { sensitivity: 'base' });

function configurazione(dati: DatiQuiz, elezione: number, affermazioni: Affermazione[], partiti: string[]): ConfigurazioneOEC {
  const fonte = (id: string) => dati.fonti.find((f) => f.id === id)!;
  const tutteLeRighe = righe(dati, affermazioni, partiti).map((membri) => {
    const persone = membri.map((id) => partito(dati, id)).sort(perSigla);
    const sigle = persone.map((p) => p.sigla);
    const tipi = new Set(
      affermazioni.flatMap((a) => {
        const c = citazioneVerificata(dati, a, membri[0]!);
        return c ? [fonte(c.fonte).tipo] : [];
      }),
    );
    const documenti = (Object.keys(DOCUMENTO) as Tipo[]).filter((t) => tipi.has(t)).map((t) => DOCUMENTO[t]);
    const descrizione = documenti.map((d, i) => (i === 0 ? d : d.toLowerCase())).join(' e ');
    const risposte = affermazioni.filter((a) => risponde(a, membri[0]!)).length;
    return {
      membri,
      alias: [...membri].sort().join('-'),
      name: persone.length === 1 ? persone[0]!.nome : sigle.join(', '),
      short: sigle.join('-'),
      description: `${descrizione} per le politiche ${elezione}. Risponde a ${risposte} ${risposte === 1 ? 'affermazione' : 'affermazioni'} su ${affermazioni.length}.`,
      logo: persone.length === 1 ? persone[0]!.logo : undefined,
    };
  });
  tutteLeRighe.sort((a, b) => a.short.localeCompare(b.short, 'it', { sensitivity: 'base' }));
  // Parità (DESIGN.md): o tutte le righe hanno il contrassegno o nessuna, e un
  // raggruppamento non ne ha uno suo.
  const conContrassegno = tutteLeRighe.every((r) => r.logo !== undefined);

  const spiegazione = (a: Affermazione, membri: string[]) => {
    const citate = new Map<string, string>();
    for (const p of membri) {
      const c = citazioneVerificata(dati, a, p);
      if (!c) continue;
      const f = fonte(c.fonte);
      const testo = `«${c.testo}» (${DOCUMENTO_BREVE[f.tipo]} ${f.elezione}, ${etichetta(c.pagina)})`;
      citate.set(testo, testo);
    }
    return [...citate.values()].join(' ');
  };

  return {
    version: '1',
    languages: [
      {
        name: 'Italiano',
        code: 'it',
        'load-from-tag': `#${ID_LINGUA_ITALIANA}`,
        // correzioni al file italiano (italiano.ts), più formula e scelta dei partiti
        overwrites: {
          ...CORREZIONI_ITALIANO,
          views: {
            home: {
              ...CORREZIONI_ITALIANO.views.home,
              match: { section: { explanation: testoPerVueI18n(FORMULA) } },
              party: { section: { instruction: testoPerVueI18n(SCELTA_DEI_PARTITI) } },
            },
          },
        },
      },
    ],
    algorithm: 'cityblock/approve-neutral-reject',
    title: it('Quiz sui programmi'),
    subtitle: it(`Politiche ${elezione}`),
    introduction: { heading: it('Come funziona'), text: it(introduzione(elezione, copertura(dati.temi, affermazioni))) },
    parties: tutteLeRighe.map((r) => ({
      alias: r.alias,
      name: it(r.name),
      short: it(r.short),
      description: it(r.description),
      ...(conContrassegno && r.logo ? { logo: r.logo } : {}),
    })),
    theses: affermazioni.map((a) => {
      const tema = dati.temi.find((t) => t.id === a.tema);
      if (!tema) throw new Error(`quiz: l'affermazione ${a.id} ha il tema "${a.tema}", che non esiste`);
      const positions: Record<string, Posizione> = {};
      for (const r of tutteLeRighe) {
        // `assente` diventa `skip`: Open Election Compass mostra «non ne parla»
        // (italiano.ts) e il sito toglie l'affermazione dal massimo della riga
        // (installa-massimo.ts). Una chiave mancante qui non arriva (pubblicabili).
        const risposta = a.risposte[r.membri[0]!]!;
        positions[r.alias] =
          risposta.risposta === 'assente'
            ? { position: 'skip' }
            : { position: risposta.risposta === 'accordo' ? 'approve' : 'reject', explanation: it(spiegazione(a, r.membri)) };
      }
      return { title: it(tema.nome), statement: it(a.testo), positions };
    }),
    'footer-links': LINK_DEL_PIEDE.map(([testo, href]) => ({ text: it(testo), href: it(href) })),
  };
}

/**
 * Il quiz dell'elezione più recente con abbastanza affermazioni pubblicabili,
 * oppure la sospensione: allora `/quiz/` non carica Open Election Compass.
 */
export function quizDaPubblicare(dati: DatiQuiz, regole: RegoleQuiz = REGOLE_QUIZ): QuizAttivo | QuizSospeso {
  const elezioni = [...new Set(dati.affermazioni.map((a) => a.elezione))].sort((a, b) => b - a);
  for (const elezione of elezioni) {
    const partiti = partitiDelQuiz(dati, elezione);
    const affermazioni = pubblicabili(dati, elezione, partiti);
    if (affermazioni.length >= regole.minimoAffermazioni) {
      return { stato: 'attivo', elezione, configurazione: configurazione(dati, elezione, affermazioni, partiti) };
    }
  }
  return { stato: 'sospeso' };
}
