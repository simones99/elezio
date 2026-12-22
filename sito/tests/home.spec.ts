import { expect, test, type Page } from '@playwright/test';
import { senzaScorrimentoOrizzontale } from './aiuti';

// La home propone il quiz solo quando è attivo: nella beta le affermazioni non
// bastano e il link portava a «Quiz sospeso».

test('con il quiz sospeso la home non ha il link, ma /quiz/ si raggiunge ancora', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Leggi per partito' })).toBeVisible();
  await expect(page.locator('a[href^="/quiz"]')).toHaveCount(0);
  await expect(page.getByText('Quale programma è più vicino')).toHaveCount(0);

  expect((await page.goto('/quiz/'))?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Quiz sospeso' })).toBeVisible();
});

test.describe('con il quiz attivo', () => {
  // tests/contenuti-quiz, secondo server di playwright.config.ts
  test.use({ baseURL: 'http://localhost:4331' });

  test('la home porta al quiz', async ({ page }) => {
    await page.goto('/');
    const link = page.getByRole('link', { name: 'Fai il quiz' });
    expect((await link.boundingBox())?.height, 'area di tocco di almeno 44px').toBeGreaterThanOrEqual(44);
    await link.click();
    await expect(page).toHaveURL('/quiz/');
    await expect(page).toHaveTitle('Quiz sui programmi · elezio');
    await expect(page.locator('#open-election-compass')).toHaveCount(1);
  });
});

// Copertina animata (#20, #53): i fotogrammi di prova sono in tests/contenuti-prova.
test.describe('copertina', () => {
  const visibili = (page: Page) =>
    page.locator('.quadro img').evaluateAll((img) => img.flatMap((i, n) => (getComputedStyle(i).opacity === '1' ? [n] : [])));

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    test(`a ${viewport.width}px lo scorrimento mostra un fotogramma alla volta, con "Vai ai temi" in vista`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto('/');
      const vai = page.getByRole('link', { name: 'Vai ai temi' });
      const { inizio, corsa } = await page.evaluate(() => {
        const scena = document.querySelector('.scena')!.getBoundingClientRect();
        return { inizio: scena.top + scrollY, corsa: scena.height - innerHeight };
      });
      // gli 8 fotogrammi si dividono il primo 88% della corsa, 11% a testa; l'ultimo resta fino alla fine
      const attesi: [number, number][] = [...Array.from({ length: 8 }, (_, n): [number, number] => [11 * n + 5.5, n]), [100, 7]];
      await expect.poll(() => visibili(page), 'prima di scorrere').toEqual([0]);
      await expect(vai).toBeInViewport({ ratio: 1 });
      for (const [punto, fotogramma] of attesi) {
        await page.evaluate((y) => scrollTo(0, y), inizio + (corsa * punto) / 100);
        await expect.poll(() => visibili(page), `al ${punto}% della corsa`).toEqual([fotogramma]);
        await expect(vai).toBeInViewport({ ratio: 1 });
      }
      await vai.click();
      await expect(page.getByRole('heading', { name: 'I 3 temi' })).toBeInViewport();
      await senzaScorrimentoOrizzontale(page);
    });
  }

  test('con meno movimento resta fermo il terzo fotogramma, in una fascia', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    expect(await visibili(page)).toEqual([2]);
    expect((await page.locator('.scena').boundingBox())!.height).toBeCloseTo(Math.min(844 * 0.64, 620), 0);
    await expect(page.getByRole('link', { name: 'Vai ai temi' })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('img')).toHaveCount(1);
  });

  // WCAG 2.2, 1.4.11: fuori dal riquadro ci sono i toni scuri della foto.
  test('il contorno del fuoco di "Vai ai temi" sta dentro il riquadro di carta', async ({ page }) => {
    await page.goto('/');
    const vai = page.getByRole('link', { name: 'Vai ai temi' });
    for (let i = 0; i < 5 && !(await vai.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press('Tab');
    await expect(vai).toBeFocused();
    await expect(vai).toHaveCSS('background-color', 'rgb(250, 248, 241)');
    const { spessore, stacco } = await vai.evaluate((e) => {
      const s = getComputedStyle(e);
      return { spessore: parseFloat(s.outlineWidth), stacco: parseFloat(s.outlineOffset) };
    });
    expect(spessore).toBeGreaterThanOrEqual(2);
    expect(stacco + spessore).toBeLessThanOrEqual(0);
  });

  test('il credito porta al video e alla nota legale', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Parlamento di prova' })).toHaveAttribute('href', 'https://example.org/video');
    await expect(page.getByRole('link', { name: '© Unione europea, 2024' })).toHaveAttribute('href', 'https://example.org/nota-legale');
  });
});
