// La sitemap: tutte le pagine pubbliche con il loro URL canonico. Le pagine
// fisse sono elencate qui; chi ne aggiunge una e la dimentica trova rosso
// tests/produzione.spec.ts, che confronta la sitemap con le pagine costruite.
import type { APIRoute } from 'astro';
import { coppie, indirizzoDelConfronto, indirizzoDellaScelta } from '../lib/confronto';
import { partitiInOrdine, schedeDelTema } from '../lib/dati';
import { quiz } from '../lib/quiz/dati';
import { temiInOrdine } from '../lib/temi';

const FISSE = ['/', '/partiti/', '/metodologia/', '/correzioni/', '/crediti/', '/privacy/', '/segnala/'];

/** Gli indirizzi di un tema: la pagina, la scelta dei partiti e un confronto per coppia. */
async function indirizziDelTema(tema: string): Promise<string[]> {
  const partiti = (await schedeDelTema(tema)).map((s) => s.partito.id);
  const confronti = coppie(partiti).map(([a, b]) => indirizzoDelConfronto(tema, a, b));
  return [`/temi/${tema}/`, ...(confronti.length > 0 ? [indirizzoDellaScelta(tema)] : []), ...confronti];
}

export const GET: APIRoute = async ({ site }) => {
  const temi = await Promise.all((await temiInOrdine()).map((t) => indirizziDelTema(t.id)));
  const partiti = (await partitiInOrdine()).map((p) => `/partiti/${p.partito.id}/`);
  // sospeso, /quiz/ è solo un avviso: rientra da solo quando è attivo, come il link della home
  const delQuiz = (await quiz()).stato === 'attivo' ? ['/quiz/'] : [];
  const url = [...FISSE, ...delQuiz, ...temi.flat(), ...partiti].map((i) => `  <url><loc>${new URL(i, site)}</loc></url>`);
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...url,
    '</urlset>',
    '',
  ].join('\n');
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
