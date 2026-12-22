// Duotono posterizzato delle copertine (DESIGN.md, «Cosa: soggetto e
// trattamento», #25): ritaglio, grigi, curva, levigatura, quattro toni piatti
// da inchiostro a carta. Sta nel file, in build: nessun filtro CSS o SVG.
//
// Ogni passo di sharp è una chiamata a sé: in una sola catena sharp applica le
// operazioni in un ordine suo, non in quello in cui sono scritte.
import sharp from 'sharp';

/** I quattro toni, dalle ombre alle luci. Non si regolano per immagine. */
export const TONI = /** @type {const} */ ([
  [0x27, 0x10, 0x02],
  [0x6d, 0x5d, 0x52],
  [0xb4, 0xab, 0xa1],
  [0xfa, 0xf8, 0xf1],
]);

/** Larghezza a cui valgono i valori della levigatura. */
const RIFERIMENTO = 780;

/** @typedef {{ toni: Uint8Array, larghezza: number, altezza: number }} Poster ogni pixel è l'indice di un tono */

/**
 * Il rettangolo più grande con quel rapporto, il più vicino possibile al punto.
 * @param {number} L @param {number} A @param {number} rapporto larghezza / altezza
 * @param {readonly [number, number]} punto
 */
export function ritaglio(L, A, rapporto, [px, py]) {
  const width = L / A > rapporto ? Math.round(A * rapporto) : L;
  const height = L / A > rapporto ? A : Math.round(L / rapporto);
  /** @param {number} centro @param {number} lato @param {number} totale */
  const inizio = (centro, lato, totale) => Math.min(Math.max(Math.round(centro * totale - lato / 2), 0), totale - lato);
  return { left: inizio(px, width, L), top: inizio(py, height, A), width, height };
}

/**
 * @param {string | Buffer} foto
 * @param {{ rapporto: number, larghezza: number, fuoco: readonly [number, number], curva: number, levigatura: { sfocatura: number, mediana: number }, ingrandisci?: boolean }} opzioni
 *   `ingrandisci` ammette un ritaglio più piccolo della larghezza: solo per i fotogrammi di un video
 * @returns {Promise<Poster>}
 */
export async function posterizza(foto, { rapporto, larghezza, fuoco, curva, levigatura, ingrandisci = false }) {
  const { width, height } = await sharp(foto).metadata();
  const zona = ritaglio(width, height, rapporto, fuoco);
  if (zona.width < larghezza && !ingrandisci) throw new Error(`foto troppo piccola: il ritaglio è largo ${zona.width}px, ne servono ${larghezza}`);
  const altezza = Math.round(larghezza / rapporto);
  const rgb = await sharp(foto).extract(zona).resize(larghezza, altezza, { fit: 'fill' }).removeAlpha().toColourspace('srgb').raw().toBuffer();

  const nero = (255 * curva) / 100;
  const grigi = Buffer.alloc(larghezza * altezza);
  for (let i = 0; i < grigi.length; i++) {
    const g = 0.299 * rgb.readUInt8(i * 3) + 0.587 * rgb.readUInt8(i * 3 + 1) + 0.114 * rgb.readUInt8(i * 3 + 2);
    grigi[i] = Math.round(Math.min(Math.max((g - nero) / (255 - 2 * nero), 0), 1) * 255);
  }

  const scala = larghezza / RIFERIMENTO;
  const raw = /** @type {const} */ ({ width: larghezza, height: altezza, channels: 1 });
  const sfocati = await sharp(grigi, { raw }).blur(Math.max(0.3, levigatura.sfocatura * scala)).toColourspace('b-w').raw().toBuffer();
  const lato = Math.max(3, Math.round(levigatura.mediana * scala) | 1);
  const lisci = await sharp(sfocati, { raw }).median(lato).toColourspace('b-w').raw().toBuffer();
  if (lisci.length !== grigi.length) throw new Error('posterizza: atteso un solo canale di grigi');
  return { toni: Uint8Array.from(lisci, (v) => Math.round((v / 255) * (TONI.length - 1))), larghezza, altezza };
}

/** @param {Poster} poster */
function immagine({ toni, larghezza, altezza }) {
  const rgb = Buffer.alloc(toni.length * 3);
  toni.forEach((t, i) => rgb.set(TONI[/** @type {0 | 1 | 2 | 3} */ (t)], i * 3));
  return sharp(rgb, { raw: { width: larghezza, height: altezza, channels: 3 } });
}

/**
 * I byte del file. Con quattro toni piatti il WebP senza perdita pesa meno
 * della metà di quello a qualità 60, e tiene i toni esatti (#53).
 * @param {Poster} poster @param {'avif' | 'webp'} formato
 */
export function codifica(poster, formato) {
  const img = immagine(poster);
  return (formato === 'avif' ? img.avif({ quality: 42 }) : img.webp({ lossless: true })).toBuffer();
}

/** @param {readonly number[]} rgb */
function luminanza(rgb) {
  const [r = 0, g = 0, b = 0] = rgb.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Contrasto del titolo sulla sua zona (DESIGN.md, «Zona scura per il titolo» e
 * «Home»). Nei temi il titolo è chiaro, in carta: conta il 10% più chiaro del
 * terzo inferiore sinistro. Nella home è scuro, in inchiostro: conta il 10% più
 * scuro della fascia alta a sinistra.
 * @param {Poster} poster
 * @param {'chiaro' | 'scuro'} titolo
 */
export function contrastoDelTitolo({ toni, larghezza, altezza }, titolo) {
  const [sopra, sotto, destra] = titolo === 'chiaro' ? [2 / 3, 1, 0.75] : [0, 0.22, 0.7];
  const zona = [];
  for (let y = Math.floor(altezza * sopra); y < Math.floor(altezza * sotto); y++) {
    for (let x = 0; x < Math.floor(larghezza * destra); x++) zona.push(toni[y * larghezza + x] ?? 0);
  }
  zona.sort((a, b) => a - b);
  const peggiore = /** @type {0 | 1 | 2 | 3} */ (zona[Math.floor(zona.length * (titolo === 'chiaro' ? 0.9 : 0.1))]);
  const [a, b] = [luminanza(TONI[titolo === 'chiaro' ? 3 : 0]), luminanza(TONI[peggiore])];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
