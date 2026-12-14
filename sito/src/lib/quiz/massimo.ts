// L'affinità di ogni riga del quiz sul massimo della riga stessa (#108).
//
// Open Election Compass 2.0.0-alpha.5 divide i punti di ogni riga per un
// massimo unico, calcolato sulle affermazioni a cui ha risposto chi fa il quiz:
// una riga che tace (`skip`) prende zero punti su un massimo pieno, come se
// fosse in disaccordo. Qui il massimo conta solo le affermazioni a cui hanno
// risposto sia chi fa il quiz sia la riga. Funzioni pure, con la stessa forma
// del getter `parties/results` che sostituiscono (installa-massimo.ts).

export type Risposta = 'approve' | 'neutral' | 'reject' | 'skip' | null;

/** Un'affermazione come la tiene lo store di Open Election Compass (`theses/theses`). */
export interface Affermazione {
  /** La risposta di chi fa il quiz: `null` finché non risponde. */
  status: Risposta;
  /** 2 se chi fa il quiz la segna come importante. */
  factor: number;
  /** La risposta di ogni riga, per `alias`. */
  positions: Record<string, Risposta>;
}

/** L'algoritmo di Open Election Compass (`algorithm/algorithm`): punti per coppia di risposte. */
export interface Algoritmo {
  options: { alias: string }[];
  points: number[][];
}

export interface Risultato<R> {
  party: R;
  points: number;
  percentage: number;
}

const contano = (r: Risposta) => r !== 'skip' && r !== null;

/** Punti e massimo della riga, sulle affermazioni a cui rispondono sia chi fa il quiz sia la riga. */
function puntiEMassimo(alias: string, affermazioni: Affermazione[], algoritmo: Algoritmo) {
  const indice = algoritmo.options.map((o) => o.alias);
  const piuAlto = Math.max(...algoritmo.points.flat());
  let punti = 0;
  let massimo = 0;
  for (const a of affermazioni) {
    const rispostaDellaRiga = a.positions[alias] ?? null;
    if (!contano(a.status) || !contano(rispostaDellaRiga)) continue;
    punti += algoritmo.points[indice.indexOf(a.status!)]![indice.indexOf(rispostaDellaRiga!)]! * a.factor;
    massimo += piuAlto * a.factor;
  }
  return { punti, massimo };
}

/** Il risultato di ogni riga scelta, come `parties/results`, con la percentuale sul massimo della riga. */
export function risultati<R extends { alias: string }>(righe: R[], affermazioni: Affermazione[], algoritmo: Algoritmo): Risultato<R>[] {
  return righe
    .map((party) => {
      const { punti, massimo } = puntiEMassimo(party.alias, affermazioni, algoritmo);
      // Massimo zero: la riga tace su tutto ciò a cui chi fa il quiz ha risposto.
      // Zero e in fondo, mai NaN (che il bundle mostrerebbe come «NaN %»).
      return { party, points: punti, percentage: massimo > 0 ? punti / massimo : 0, confrontabile: massimo > 0 };
    })
    .sort((a, b) => Number(b.confrontabile) - Number(a.confrontabile) || b.percentage - a.percentage)
    .map(({ party, points, percentage }) => ({ party, points, percentage }));
}
