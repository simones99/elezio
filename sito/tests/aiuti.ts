import { expect, type Locator, type Page } from '@playwright/test';

// Controlli comuni alle pagine, come in smoke.spec.ts.

export async function senzaScorrimentoOrizzontale(page: Page) {
  const { larghezza, visibile } = await page.evaluate(() => ({
    larghezza: document.documentElement.scrollWidth,
    visibile: document.documentElement.clientWidth,
  }));
  expect(larghezza, 'la pagina scorre in orizzontale').toBeLessThanOrEqual(visibile);
}

// DESIGN.md: ogni elemento toccabile almeno 44px. I link dentro una frase
// sono esclusi, come nel criterio 2.5.8 delle WCAG 2.2: qui si controllano
// solo i link di navigazione.
export async function linkDa44px(zona: Locator) {
  const bassi = await zona.locator('a').evaluateAll((elementi) =>
    elementi
      .map((e) => ({ testo: e.textContent?.trim() ?? '', altezza: e.getBoundingClientRect().height }))
      .filter((e) => e.altezza > 0 && e.altezza < 44),
  );
  expect(bassi, 'link sotto i 44px').toEqual([]);
}
