// Le immagini delle copertine (#53): quali file servono a ogni pagina e i loro
// byte, posterizzati in build da `contenuti/copertine/`. Le pagine chiedono i
// nomi (`copertinaDelTema`, `copertinaDellaHome`), i file li scrive l'endpoint
// src/pages/copertine/[file].ts. Una copertina su cui il titolo non si legge
// ferma la build.
import sharp from 'sharp';
import type { Copertine } from './copertine.mjs';
import { codifica, contrastoDelTitolo, posterizza, ritaglio, type Poster } from './posterizza.mjs';

/** Il registro di contenuti/copertine.yaml, letto da astro.config.mjs. */
declare const __COPERTINE__: Copertine;

const FORMATI = ['avif', 'webp'] as const;
export type Formato = (typeof FORMATI)[number];
type Taglio = 'telefono' | 'largo';

/** I due ritagli di DESIGN.md con le larghezze dello `srcset`. */
const TEMA = {
  telefono: { rapporto: 4 / 5, larghezze: [390, 780] },
  largo: { rapporto: 2 / 3, larghezze: [780, 1200] },
};
const HOME = {
  telefono: { rapporto: 4 / 5, larghezze: [780] },
  largo: { rapporto: 16 / 9, larghezze: [780, 1200] },
};

/** Il fotogramma che resta fermo senza animazione: la scheda a metà nella fessura. */
export const FERMO = 2;

/** Contrasto minimo del titolo sulla sua zona (DESIGN.md, «Zona scura per il titolo»). */
const CONTRASTO = 3;

interface Immagine {
  /** Nome del file senza formato, per esempio `sanita-telefono-780`. */
  nome: string;
  larghezza: number;
  altezza: number;
}

export type Tagli = Record<Taglio, Immagine[]>;

interface Origine {
  chi: string;
  foto: string;
  fuoco: Record<Taglio, readonly [number, number]>;
  curva: number;
  levigatura: { sfocatura: number; mediana: number };
}

/** Come si ottiene ogni immagine: lo riempie `tagli`, lo legge `fileDellaCopertina`. */
const ricette = new Map<string, () => Promise<Poster>>();

/** Le larghezze che la foto consente: se non arriva alla più grande, la sua. */
function larghezzePossibili(volute: number[], disponibile: number) {
  const massima = Math.max(...volute);
  return disponibile >= massima ? volute : [...volute.filter((l) => l < disponibile * 0.9), disponibile];
}

async function tagli(prefisso: string, suffisso: string, origine: Origine, misure: typeof TEMA, titolo: 'chiaro' | 'scuro') {
  const { width, height } = await sharp(origine.foto).metadata();
  const uno = (taglio: Taglio): Immagine[] => {
    const { rapporto, larghezze } = misure[taglio];
    const fuoco = origine.fuoco[taglio];
    // I fotogrammi del video si ingrandiscono: posterizzati dopo, i bordi restano netti (#25).
    const ingrandisci = titolo === 'scuro';
    const possibili = ingrandisci ? larghezze : larghezzePossibili(larghezze, ritaglio(width, height, rapporto, fuoco).width);
    return possibili.map((larghezza) => {
      const nome = `${prefisso}-${taglio}-${larghezza}${suffisso}`;
      let poster: Promise<Poster> | undefined;
      ricette.set(nome, () => (poster ??= disegna()));
      const disegna = async () => {
        const fatto = await posterizza(origine.foto, { ...origine, fuoco, rapporto, larghezza, ingrandisci });
        const contrasto = contrastoDelTitolo(fatto, titolo);
        if (contrasto < CONTRASTO) {
          throw new Error(`copertina ${origine.chi}, ritaglio ${taglio}: il titolo ha un contrasto di ${contrasto.toFixed(1)}:1, serve almeno ${CONTRASTO}:1 (DESIGN.md, «Zona scura per il titolo»)`);
        }
        return fatto;
      };
      return { nome, larghezza, altezza: Math.round(larghezza / rapporto) };
    });
  };
  return { telefono: uno('telefono'), largo: uno('largo') } satisfies Tagli;
}

/** La copertina di un tema; `undefined` se il registro non ha copertine. */
export async function copertinaDelTema(tema: string) {
  const voce = __COPERTINE__.temi.find((c) => c.tema === tema);
  return voce && { ...voce, tagli: await tagli(tema, '', { ...voce, chi: tema }, TEMA, 'chiaro') };
}

/** I fotogrammi della home; `undefined` se il registro non li ha. */
export async function copertinaDellaHome() {
  const voce = __COPERTINE__.home;
  return (
    voce && {
      ...voce,
      fotogrammi: await Promise.all(
        voce.fotogrammi.map(({ foto }, n) => tagli('home', `-${n}`, { ...voce, foto, chi: `home, fotogramma ${n + 1}` }, HOME, 'scuro')),
      ),
    }
  );
}

export const indirizzo = (nome: string, formato: Formato) => `/copertine/${nome}.${formato}`;

/** Il valore di `srcset` di un ritaglio. */
export const srcset = (immagini: Immagine[], formato: Formato) =>
  immagini.map((i) => `${indirizzo(i.nome, formato)} ${i.larghezza}w`).join(', ');

const fatti = new Map<string, Promise<Buffer>>();

/** I byte di un file. */
export async function fileDellaCopertina(nome: string, formato: Formato): Promise<Buffer> {
  if (!ricette.has(nome)) await registra();
  const ricetta = ricette.get(nome);
  if (!ricetta) throw new Error(`copertina sconosciuta: ${nome}`);
  const chiave = `${nome}.${formato}`;
  const byte = fatti.get(chiave) ?? ricetta().then((poster) => codifica(poster, formato));
  fatti.set(chiave, byte);
  return byte;
}

const registra = () => Promise.all([copertinaDellaHome(), ...__COPERTINE__.temi.map((c) => copertinaDelTema(c.tema))]);

/**
 * Tutti i file da scrivere, come parametri dell'endpoint. In build li prepara
 * qui, quattro alla volta: Astro chiama l'endpoint per un file dopo l'altro.
 */
export async function fileDelleCopertine() {
  await registra();
  const file = [...ricette.keys()].flatMap((nome) => FORMATI.map((formato) => ({ nome, formato })));
  if (import.meta.env.PROD) {
    const coda = [...file];
    const operaio = async () => {
      for (let f = coda.shift(); f; f = coda.shift()) await fileDellaCopertina(f.nome, f.formato);
    };
    await Promise.all(Array.from({ length: 4 }, operaio));
  }
  return file;
}
