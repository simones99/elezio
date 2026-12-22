// Le anteprime social: una per tema (/anteprime/<tema>.png) e quella generica
// (/anteprime/elezio.png) per tutte le altre pagine.
import type { APIRoute, GetStaticPaths } from 'astro';
import { publicDir } from 'astro:config/server';
import { readFile } from 'node:fs/promises';
import { anteprimaDelTema, anteprimaGenerica, carattere } from '../../lib/anteprima';
import { temiInOrdine } from '../../lib/temi';

export const getStaticPaths = (async () => [
  { params: { nome: 'elezio' }, props: {} },
  ...(await temiInOrdine()).map((t) => ({ params: { nome: t.id }, props: { tema: t.data.nome } })),
]) satisfies GetStaticPaths;

const cinzel = readFile(new URL('fonts/cinzel-var-latin.woff2', publicDir)).then(carattere);

export const GET: APIRoute<{ tema?: string }> = async ({ props }) => {
  const png = props.tema ? await anteprimaDelTema(await cinzel, props.tema) : await anteprimaGenerica(await cinzel);
  return new Response(png, { headers: { 'content-type': 'image/png' } });
};
