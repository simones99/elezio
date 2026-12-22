import { expect, test, type Page } from '@playwright/test';

// Le icone del sito: dichiarate in ogni pagina e servite davvero. La pagina del
// quiz attivo non usa il layout del sito, quindi si prova a parte.

const TIPI = { '/favicon.svg': 'image/svg+xml', '/favicon.ico': /^image\/(x-icon|vnd\.microsoft\.icon)/, '/apple-touch-icon.png': 'image/png' };

/** Le icone dichiarate dalla pagina, dopo aver controllato che rispondano 200. */
async function iconeServite(page: Page) {
  const icone = await page
    .locator('head link[rel="icon"], head link[rel="apple-touch-icon"]')
    .evaluateAll((link) => link.map((l) => l.getAttribute('href')!));
  for (const icona of icone) {
    const risposta = await page.request.get(icona);
    expect(risposta.status(), icona).toBe(200);
    expect(risposta.headers()['content-type'], icona).toMatch(TIPI[icona as keyof typeof TIPI]);
  }
  return icone;
}

for (const indirizzo of ['/', '/temi/sanita/', '/quiz/']) {
  test(`${indirizzo} dichiara le icone, e rispondono`, async ({ page }) => {
    await page.goto(indirizzo);
    expect((await iconeServite(page)).sort()).toEqual(Object.keys(TIPI).sort());
  });
}

test.describe('con il quiz attivo', () => {
  test.use({ baseURL: 'http://localhost:4331' });

  test('/quiz/, senza il layout del sito, dichiara le stesse icone', async ({ page }) => {
    await page.goto('/quiz/');
    await expect(page.locator('#open-election-compass')).toHaveCount(1);
    expect((await iconeServite(page)).sort()).toEqual(Object.keys(TIPI).sort());
  });
});

// Un SVG usato come icona non vede i font della pagina: il glifo è un tracciato.
test("la favicon non dipende da un font e usa l'inchiostro sulla carta", async ({ page }) => {
  const svg = await (await page.request.get('/favicon.svg')).text();
  expect(svg).not.toMatch(/<text|font-family|<image/);
  expect([...new Set([...svg.toLowerCase().matchAll(/#[0-9a-f]{6}/g)].map((m) => m[0]))].sort()).toEqual(['#271002', '#faf8f1']);
});
