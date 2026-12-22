import { expect, test, type Page } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDaUnaCopia, senzaScorrimentoOrizzontale } from './aiuti';

// La copertina nelle pagine tema (#53, DESIGN.md «Posizione nella pagina tema»),
// sui contenuti di prova.

/** Le righe del titolo come si vedono, dalla posizione di ogni parola. */
const righeDelTitolo = (page: Page) =>
  page.locator('h1').evaluate((h1) => {
    const testo = h1.firstChild!;
    const parole = [...testo.textContent!.matchAll(/[^\s]+/g)].map((m) => {
      const zona = document.createRange();
      zona.setStart(testo, m.index);
      zona.setEnd(testo, m.index + m[0].length);
      return { parola: m[0], pezzi: zona.getClientRects().length, sopra: Math.round(zona.getBoundingClientRect().top) };
    });
    return { spezzate: parole.filter((p) => p.pezzi > 1).map((p) => p.parola), sborda: h1.scrollWidth > h1.clientWidth, parole };
  });

for (const width of [320, 390, 900, 1280]) {
  test(`a ${width}px il titolo sta dentro la foto, a parole intere`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const tema of ['ambiente', 'fisco', 'sanita']) {
      await page.goto(`/temi/${tema}/`);
      const titolo = await righeDelTitolo(page);
      expect(titolo.spezzate, tema).toEqual([]);
      expect(titolo.sborda, tema).toBe(false);
      // «e» ed «ed» stanno con la parola che segue
      titolo.parole.forEach((p, i) => {
        if (/^ed?$/i.test(p.parola)) expect(titolo.parole[i + 1]!.sopra, tema).toBe(p.sopra);
      });
      await expect(page.locator('h1')).toBeInViewport({ ratio: 1 });
      const [foto, h1] = [(await page.locator('.foto').boundingBox())!, (await page.locator('h1').boundingBox())!];
      expect(h1.y).toBeGreaterThanOrEqual(foto.y);
      expect(h1.y + h1.height).toBeLessThanOrEqual(foto.y + foto.height);
      await senzaScorrimentoOrizzontale(page);
    }
  });
}

test('la pagina ha un solo titolo, la foto con alt e il credito con i due link', async ({ page }) => {
  await page.goto('/temi/sanita/');
  await expect(page.locator('h1')).toHaveCount(1);
  const foto = page.getByRole('img', { name: 'Un disegno geometrico di prova.' });
  await expect(foto).toHaveAttribute('decoding', 'async');
  await expect(foto).not.toHaveAttribute('fetchpriority', /./);
  expect(await foto.evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(0);
  await expect(page.getByRole('link', { name: 'Autrice di prova' })).toHaveAttribute('href', 'https://example.org/foto/sanita');
  await expect(page.getByRole('link', { name: 'CC BY-SA 4.0' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by-sa/4.0/');
  await expect(page.getByText('posterizzata')).toBeVisible();
});

test('da 900px la foto resta ferma mentre le schede scorrono', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/temi/sanita/');
  await page.evaluate(() => scrollTo(0, 300));
  expect((await page.locator('.foto').boundingBox())!.y).toBeCloseTo(0, 0);
  const [prima, seconda] = [page.getByRole('article').nth(0), page.getByRole('article').nth(1)];
  expect((await seconda.boundingBox())!.x).toBeCloseTo((await prima.boundingBox())!.x, 0);
});

test('il confronto non ha copertina: il titolo sta su carta, a parole intere', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/confronto/sanita/alfa-beta/');
  await expect(page.locator('picture')).toHaveCount(0);
  expect((await righeDelTitolo(page)).spezzate).toEqual([]);
  await senzaScorrimentoOrizzontale(page);
});

// Una sola build: la foto di Sanità diventa tutta chiara, anche dove sta il titolo.
test('una foto chiara sotto il titolo ferma la build e dice quale', async () => {
  test.setTimeout(120_000);
  const { default: sharp } = await import('sharp');
  const { createHash } = await import('node:crypto');
  const chiara = await sharp({ create: { width: 800, height: 1200, channels: 3, background: '#eeeeee' } }).jpeg().toBuffer();
  const sito = buildDaUnaCopia((contenuti) => {
    writeFileSync(join(contenuti, 'copertine', 'sanita.jpg'), chiara);
    const registro = join(contenuti, 'copertine.yaml');
    const impronta = createHash('sha256').update(chiara).digest('hex');
    writeFileSync(registro, readFileSync(registro, 'utf8').replace(/(file: sanita\.jpg\n\s+sha256: )[0-9a-f]{64}/, `$1${impronta}`));
  });
  expect(sito.riuscita).toBe(false);
  expect(sito.uscita).toMatch(/copertina sanita, ritaglio telefono: il titolo ha un contrasto di 1\.0:1, serve almeno 3:1/);
  sito.pulisci();
});
