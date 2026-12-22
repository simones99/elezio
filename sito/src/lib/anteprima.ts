// Anteprime social (DESIGN.md, "Anteprime social"): un nome in Cinzel su carta,
// con il marchio. Le parole diventano tracciati con HarfBuzz, dallo stesso file
// del font che serve il sito: la build non dipende dai font del sistema.
import { Blob, Buffer as Testo, Face, Font, shape, Variation } from 'harfbuzzjs';
import sharp from 'sharp';
import decomprimi from 'woff2-encoder/decompress';

export const LARGHEZZA = 1200;
export const ALTEZZA = 630;

// Le tinte di src/styles/tokens.css.
const INCHIOSTRO = '#271002';
const CARTA = '#faf8f1';

const MARGINE = 72;
const NOME = { peso: 500, spaziatura: 0.01 };
const MARCHIO = { peso: 600, spaziatura: 0.14 };
const CORPO_MARCHIO = 46;
/** Corpo del nome di un tema, uguale per i 12 di oggi: scende solo per un nome che non ci sta. */
const CORPO_MASSIMO = 114;
const INTERLINEA = 1.02;
/** Spazio del nome sopra l'ultima linea di base, sotto il filetto. */
const ALTEZZA_NOME = 360;

interface Stile {
  peso: number;
  /** Spazio in più dopo ogni lettera, in em. */
  spaziatura: number;
}

/** Una riga come tracciato SVG a corpo 1, con la linea di base a y = 0, e la sua larghezza in em. */
interface Riga {
  tracciato: string;
  larghezza: number;
}

/** Il file WOFF2 di Cinzel, pronto per disegnare le parole. */
export async function carattere(woff2: Uint8Array): Promise<Face> {
  return new Face(new Blob(await decomprimi(woff2)));
}

function componi(cinzel: Face, testo: string, { peso, spaziatura }: Stile): Riga {
  const font = new Font(cinzel);
  font.setVariations([new Variation('wght', peso)]);
  const buffer = new Testo();
  buffer.addText(testo);
  buffer.guessSegmentProperties();
  shape(font, buffer);

  const em = cinzel.upem;
  const posizioni = buffer.getGlyphPositions();
  let x = 0;
  const lettere = buffer.getGlyphInfos().map(({ codepoint: glifo }, i) => {
    if (glifo === 0) throw new Error(`anteprima "${testo}": Cinzel non ha uno dei caratteri`);
    const { xAdvance, xOffset, yOffset } = posizioni[i]!;
    // nel font le y salgono, in SVG scendono
    const lettera = `<path transform="translate(${x + xOffset / em} ${-yOffset / em}) scale(${1 / em} ${-1 / em})" d="${font.glyphToPath(glifo)}"/>`;
    x += xAdvance / em + spaziatura;
    return lettera;
  });
  return { tracciato: lettere.join(''), larghezza: x - spaziatura };
}

/** Quanti em è larga una riga di un nome in display. */
export const larghezzaDelNome = (cinzel: Face, testo: string) => componi(cinzel, testo, NOME).larghezza;

/** Tutti i modi di andare a capo tra le parole, dal numero di righe più basso. */
function capoversi(parole: string[]): string[][] {
  const [prima, ...altre] = parole;
  if (prima === undefined) return [];
  if (altre.length === 0) return [[prima]];
  return capoversi(altre)
    .flatMap(([riga, ...resto]) => [
      [`${prima} ${riga}`, ...resto],
      [prima, riga!, ...resto],
    ])
    .sort((a, b) => a.length - b.length);
}

const disegna = (riga: Riga, y: number, corpo: number) =>
  `<g transform="translate(${MARGINE} ${y}) scale(${corpo})">${riga.tracciato}</g>`;

async function png(disegno: string): Promise<Uint8Array<ArrayBuffer>> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGHEZZA}" height="${ALTEZZA}"><rect width="100%" height="100%" fill="${CARTA}"/><g fill="${INCHIOSTRO}">${disegno}</g></svg>`;
  return new Uint8Array(await sharp(Buffer.from(svg)).png({ palette: true }).toBuffer());
}

/** L'anteprima generica: il marchio a tutta larghezza. */
export function anteprimaGenerica(cinzel: Face): Promise<Uint8Array<ArrayBuffer>> {
  const marchio = componi(cinzel, 'ELEZIO', NOME);
  const corpo = (LARGHEZZA - 2 * MARGINE) / marchio.larghezza;
  return png(disegna(marchio, ALTEZZA - MARGINE, corpo));
}

/** L'anteprima di un tema: il marchio in alto, il nome in basso, a capo dove le lettere restano più grandi. */
export function anteprimaDelTema(cinzel: Face, nome: string): Promise<Uint8Array<ArrayBuffer>> {
  // "e" ed "ed" restano con la parola che segue: "Lavoro / e pensioni"
  const parole = nome.toLocaleUpperCase('it').split(/(?<! ED?) /);
  const composizioni = capoversi(parole).map((testi) => {
    const righe = testi.map((t) => componi(cinzel, t, NOME));
    const larghezza = Math.max(...righe.map((r) => r.larghezza));
    const corpo = Math.min(CORPO_MASSIMO, (LARGHEZZA - 2 * MARGINE) / larghezza, ALTEZZA_NOME / (righe.length * INTERLINEA));
    return { righe, larghezza, corpo };
  });
  const { righe, corpo } = composizioni.reduce((a, b) =>
    b.corpo > a.corpo || (b.corpo === a.corpo && b.righe.length === a.righe.length && b.larghezza < a.larghezza) ? b : a,
  );

  const ultima = ALTEZZA - MARGINE;
  return png(
    [
      disegna(componi(cinzel, 'Elezio', MARCHIO), 104, CORPO_MARCHIO),
      `<rect x="${MARGINE}" y="136" width="${LARGHEZZA - 2 * MARGINE}" height="2"/>`,
      ...righe.map((riga, i) => disegna(riga, ultima - (righe.length - 1 - i) * corpo * INTERLINEA, corpo)),
    ].join(''),
  );
}
