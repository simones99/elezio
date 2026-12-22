// I file delle copertine (#53), scritti in build: src/lib/immagini-copertine.ts.
import type { APIRoute, GetStaticPaths } from 'astro';
import { fileDelleCopertine, fileDellaCopertina, type Formato } from '../../lib/immagini-copertine';

export const getStaticPaths = (async () =>
  (await fileDelleCopertine()).map(({ nome, formato }) => ({
    params: { file: `${nome}.${formato}` },
    props: { nome, formato },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ nome: string; formato: Formato }> = async ({ props }) =>
  new Response(new Uint8Array(await fileDellaCopertina(props.nome, props.formato)), {
    headers: { 'Content-Type': `image/${props.formato}` },
  });
