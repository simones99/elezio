import { expect, test } from '@playwright/test';
import { conTestoDoppio, paroleSpezzate } from './aiuti';

// Testata del sito (DESIGN.md, «Sequenza della pagina tema»): marchio a
// sinistra, percorso a destra. Le pagine sono quelle con il percorso più corto
// e più lunghi.
const PAGINE = ['/', '/temi/sanita/', '/confronto/sanita/', '/segnala/', '/correzioni/', '/metodologia/'];

for (const percorso of PAGINE) {
  test(`in ${percorso} la testata sta in 320px anche con il testo al 200%`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto(percorso);
    await conTestoDoppio(page);
    const testata = page.getByRole('banner');
    const { contenuto, visibile } = await testata.evaluate((e) => ({ contenuto: e.scrollWidth, visibile: e.clientWidth }));
    expect(contenuto, 'la testata sborda').toBeLessThanOrEqual(visibile);
    expect(await paroleSpezzate(testata)).toEqual([]);
  });
}

test('con il testo normale marchio e percorso restano affiancati', async ({ page }) => {
  for (const larghezza of [320, 390, 1280]) {
    await page.setViewportSize({ width: larghezza, height: 844 });
    for (const percorso of PAGINE) {
      await page.goto(percorso);
      const marchio = (await page.getByRole('link', { name: 'Elezio', exact: true }).boundingBox())!;
      const nav = (await page.getByRole('navigation', { name: 'Percorso' }).boundingBox())!;
      expect(nav.x, `${percorso} a ${larghezza}px`).toBeGreaterThanOrEqual(marchio.x + marchio.width);
      expect(Math.abs(nav.y + nav.height / 2 - (marchio.y + marchio.height / 2)), `${percorso} a ${larghezza}px`).toBeLessThan(1);
    }
  }
});
