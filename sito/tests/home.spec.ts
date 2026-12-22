import { expect, test } from '@playwright/test';

// La home propone il quiz solo quando è attivo: nella beta le affermazioni non
// bastano e il link portava a «Quiz sospeso».

test('con il quiz sospeso la home non ha il link, ma /quiz/ si raggiunge ancora', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'I partiti' })).toBeVisible();
  await expect(page.locator('a[href^="/quiz"]')).toHaveCount(0);

  expect((await page.goto('/quiz/'))?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Quiz sospeso' })).toBeVisible();
});

test.describe('con il quiz attivo', () => {
  // tests/contenuti-quiz, secondo server di playwright.config.ts
  test.use({ baseURL: 'http://localhost:4331' });

  test('la home porta al quiz', async ({ page }) => {
    await page.goto('/');
    const link = page.getByRole('link', { name: 'Quiz sui programmi' });
    expect((await link.boundingBox())?.height, 'area di tocco di almeno 44px').toBeGreaterThanOrEqual(44);
    await link.click();
    await expect(page).toHaveURL('/quiz/');
    await expect(page).toHaveTitle('Quiz sui programmi · elezio');
    await expect(page.locator('#open-election-compass')).toHaveCount(1);
  });
});
