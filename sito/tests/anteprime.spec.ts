import { expect, test, type Page } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { anteprimaComposta, buildDaUnaCopia } from './aiuti';

// Anteprime social (DESIGN.md, "Anteprime social"): i metadati che leggono le
// app quando si condivide un link, e l'immagine che indicano.

const SITO = 'https://elezio.pages.dev';

/** I metadati Open Graph e Twitter della pagina, per nome. */
async function metadati(page: Page): Promise<Record<string, string>> {
  const coppie = await page
    .locator('head meta[property^="og:"], head meta[name^="twitter:"]')
    .evaluateAll((meta) => meta.map((m) => [m.getAttribute('property') ?? m.getAttribute('name')!, m.getAttribute('content')!]));
  expect(new Set(coppie.map(([nome]) => nome)).size, 'metadati ripetuti').toBe(coppie.length);
  return Object.fromEntries(coppie);
}

/** L'immagine è un PNG servito, con le dimensioni che legge chi la scarica (blocco IHDR). */
async function pngDa1200x630(page: Page, indirizzo: string) {
  const risposta = await page.request.get(indirizzo.replace(SITO, ''));
  expect(risposta.status(), indirizzo).toBe(200);
  expect(risposta.headers()['content-type'], indirizzo).toBe('image/png');
  const png = await risposta.body();
  expect(png.subarray(1, 4).toString(), indirizzo).toBe('PNG');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)], indirizzo).toEqual([1200, 630]);
}

test("la home ha l'anteprima generica, con URL assoluti", async ({ page }) => {
  await page.goto('/');
  expect(await metadati(page)).toEqual({
    'og:site_name': 'elezio',
    'og:type': 'website',
    'og:locale': 'it_IT',
    'og:title': 'elezio',
    'og:description': 'I programmi elettorali per tema, con la citazione alla lettera e la pagina del documento ufficiale.',
    'og:url': `${SITO}/`,
    'og:image': `${SITO}/anteprime/elezio.png`,
    'og:image:type': 'image/png',
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:image:alt': 'elezio',
    'twitter:card': 'summary_large_image',
  });
  await pngDa1200x630(page, `${SITO}/anteprime/elezio.png`);
});

for (const [pagina, titolo] of [
  ['/temi/sanita/', 'Sanità'],
  ['/confronto/sanita/', 'Sanità: scegli i partiti da confrontare'],
  ['/confronto/sanita/alfa-beta/', 'Sanità: Alfa e Beta a confronto'],
] as const) {
  test(`${pagina} ha l'anteprima del suo tema`, async ({ page }) => {
    await page.goto(pagina);
    expect(await metadati(page)).toMatchObject({
      'og:title': titolo,
      'og:url': `${SITO}${pagina}`,
      'og:image': `${SITO}/anteprime/sanita.png`,
      'og:image:alt': 'Sanità, elezio',
    });
    await pngDa1200x630(page, `${SITO}/anteprime/sanita.png`);
  });
}

test.describe('con il quiz attivo', () => {
  test.use({ baseURL: 'http://localhost:4331' });

  test("/quiz/, senza il layout del sito, ha l'anteprima generica", async ({ page }) => {
    await page.goto('/quiz/');
    await expect(page.locator('#open-election-compass')).toHaveCount(1);
    expect(await metadati(page)).toMatchObject({ 'og:title': 'Quiz sui programmi', 'og:image': `${SITO}/anteprime/elezio.png` });
  });
});

test('il nome di un tema più lungo di quelli di oggi rimpicciolisce e resta nei margini', async () => {
  test.setTimeout(120_000);
  const sito = buildDaUnaCopia((contenuti) => {
    const temi = join(contenuti, 'temi.yaml');
    const testo = readFileSync(temi, 'utf8');
    expect(testo).toContain('nome: Sanità\n');
    writeFileSync(temi, testo.replace('nome: Sanità\n', 'nome: Telecomunicazioni, infrastrutturazione digitale, cybersicurezza e intelligenza artificiale\n'));
  });
  try {
    expect(sito.riuscita, sito.uscita).toBe(true);
    await anteprimaComposta(readFileSync(join(sito.dist, 'anteprime', 'sanita.png')), 'nome lungo');
  } finally {
    sito.pulisci();
  }
});
