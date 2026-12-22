// Il nome del tema in display non spezza mai una parola: se la più lunga non
// entra nella riga, il titolo si rimpicciolisce quanto basta (DESIGN.md,
// «Display»). Il CSS non sa quanto è larga una parola: la misura HarfBuzz in
// build, dal font che serve il sito, e la pagina la riceve come `--parola`.
import { publicDir } from 'astro:config/server';
import { readFile } from 'node:fs/promises';
import { carattere, larghezzaDelNome } from './anteprima';

/** Cinzel, letto una volta sola: lo usano i titoli e le anteprime social. */
export const cinzel = readFile(new URL('fonts/cinzel-var-latin.woff2', publicDir)).then(carattere);

/** Il nome come si scrive in display: «e» ed «ed» stanno sulla riga della parola che segue. */
export const nomeInDisplay = (nome: string) => nome.replace(/ (ed?) /g, ' $1\u00a0');

/** Quanti em è larga la parola più lunga di un nome in display, con un margine del 2%. */
export async function parolaPiuLunga(nome: string): Promise<string> {
  const font = await cinzel;
  const larghezze = nome.toLocaleUpperCase('it').split(' ').map((parola) => larghezzaDelNome(font, parola));
  return (Math.max(...larghezze) * 1.02).toFixed(2);
}
