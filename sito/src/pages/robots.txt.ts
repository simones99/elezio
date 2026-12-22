// robots.txt: niente da vietare, indica la sitemap. Cloudflare può aggiungere in
// testa le sue regole per i crawler dei modelli; queste righe restano.
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', site)}\n`);
