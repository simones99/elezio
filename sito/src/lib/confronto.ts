// Confronto tra due partiti, con un terzo facoltativo (ADR 0006, #48): indirizzi
// e testi comuni alle pagine e all'isola del terzo partito.

const elenco = new Intl.ListFormat('it', { type: 'conjunction' });

/** Tutte le coppie, ognuna una volta sola, nell'ordine di `valori`. */
export function coppie<T>(valori: T[]): [T, T][] {
  return valori.flatMap((a, i) => valori.slice(i + 1).map((b): [T, T] => [a, b]));
}

/** `<a>-<b>` con gli slug in ordine alfabetico, qualunque sia quello delle sigle. */
export function slugDellaCoppia(a: string, b: string): string {
  return [a, b].sort().join('-');
}

export function indirizzoDelConfronto(tema: string, a: string, b: string): string {
  return `/confronto/${tema}/${slugDellaCoppia(a, b)}/`;
}

/** Pagina di scelta, aperta sui confronti di un partito. */
export function indirizzoDellaScelta(tema: string, partito?: string): string {
  return `/confronto/${tema}/${partito ? `#con-${partito}` : ''}`;
}

/** "AVS, Azione e M5S a confronto". */
export function aConfronto(sigle: string[]): string {
  return `${elenco.format(sigle)} a confronto`;
}

/**
 * Frase per chi trova due schede uguali: nel 2022 FdI, FI e Lega hanno lo stesso
 * accordo, Azione e IV lo stesso programma. Vuota se nessun documento è comune.
 */
export function stessoDocumento(schede: { sigla: string; documenti: string }[]): string {
  const comuni = schede.filter((s) => schede.some((altra) => altra !== s && altra.documenti === s.documenti));
  if (comuni.length === 0) return '';
  return `${elenco.format(comuni.map((s) => s.sigla))} hanno depositato lo stesso documento: le loro schede vengono da lì.`;
}
