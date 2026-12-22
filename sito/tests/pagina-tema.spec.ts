import { expect, test, type Page } from '@playwright/test';
import { conPiuSpaziatura, lettereFuoriDa, senzaScorrimentoOrizzontale } from './aiuti';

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

// Dal quinto: telefono in orizzontale, 1280x720 con lo zoom al 200% e due finestre basse.
for (const [width, height] of [[320, 800], [390, 800], [900, 800], [1280, 800], [844, 390], [640, 360], [800, 501], [559, 500]] as const) {
  test(`a ${width}x${height} il titolo sta nella fascia accanto alla foto, intero e a parole intere`, async ({ page }) => {
    await page.setViewportSize({ width, height });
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
      const [fascia, h1] = [(await page.locator('.fascia').boundingBox())!, (await page.locator('h1').boundingBox())!];
      expect(h1.y, tema).toBeGreaterThanOrEqual(fascia.y);
      expect(h1.y + h1.height, tema).toBeLessThanOrEqual(fascia.y + fascia.height);
      expect((await page.locator('.foto').boundingBox())!.height, `${tema}: la foto si vede`).toBeGreaterThan(140);
      await expect(page.locator('.fascia')).toHaveCSS('background-color', 'rgb(39, 16, 2)');
      await expect(page.locator('h1')).toHaveCSS('color', 'rgb(250, 248, 241)');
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

// WCAG 2.2, 1.3.2 e 2.4.3: chi legge con la tastiera o con la voce segue lo stesso ordine.
test('definizione, credito e mappa si vedono nello stesso ordine in cui si leggono', async ({ page }) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/temi/sanita/');
    const sopra = await page.locator('.contenuto > *:not(script)').evaluateAll((e) => e.map((x) => x.getBoundingClientRect().top));
    expect(sopra.length).toBeGreaterThan(3);
    expect(sopra, `a ${width}px`).toEqual([...sopra].sort((a, b) => a - b));
    await expect(page.locator('.contenuto > .credito')).toHaveCount(1);
  }
});

// Se la foto non arriva, il testo alternativo si vede: carta su inchiostro.
test('senza la foto il testo alternativo si legge sul fondo della copertina', async ({ page }) => {
  await page.route('**/copertine/**', (r) => r.abort());
  await page.goto('/temi/sanita/');
  await expect(page.locator('.foto img')).toHaveCSS('color', 'rgb(250, 248, 241)');
  await expect(page.locator('.copertina')).toHaveCSS('background-color', 'rgb(39, 16, 2)');
});

test('il titolo su carta del confronto regge più spaziatura', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const tema of ['ambiente', 'fisco', 'sanita']) {
    await page.goto(`/confronto/${tema}/`);
    await conPiuSpaziatura(page);
    expect(await lettereFuoriDa(page, 'body'), tema).toEqual([]);
  }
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
