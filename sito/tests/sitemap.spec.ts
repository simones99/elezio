import { expect, test, type Page } from '@playwright/test';

// Sitemap e robots.txt sui siti di prova. Sui contenuti veri li controlla
// produzione.spec.ts, che confronta la sitemap con le pagine costruite.

/** I percorsi della sitemap che robots.txt indica. */
async function percorsiDellaSitemap(page: Page): Promise<string[]> {
  const robots = await page.request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  const testo = await robots.text();
  expect(testo).toContain('User-agent: *\nAllow: /\n');
  const indirizzo = testo.match(/^Sitemap: https:\/\/elezio\.pages\.dev(\/\S+)$/m)?.[1];
  expect(indirizzo, testo).toBeDefined();

  const sitemap = await page.request.get(indirizzo!);
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()['content-type']).toMatch(/xml/);
  return [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname);
}

test("robots.txt indica la sitemap, le sue pagine rispondono e il quiz sospeso non c'è", async ({ page }) => {
  const percorsi = await percorsiDellaSitemap(page);
  expect(percorsi).toContain('/temi/sanita/');
  expect(percorsi).not.toContain('/quiz/');
  for (const percorso of percorsi) {
    expect((await page.request.get(percorso, { maxRedirects: 0 })).status(), percorso).toBe(200);
  }
});

test.describe('con il quiz attivo', () => {
  test.use({ baseURL: 'http://localhost:4331' });

  test('la sitemap ha anche /quiz/', async ({ page }) => {
    expect(await percorsiDellaSitemap(page)).toContain('/quiz/');
  });
});
