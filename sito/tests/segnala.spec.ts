import { expect, test, type Page } from '@playwright/test';
import { senzaScorrimentoOrizzontale } from './aiuti';

// Pagina «Segnala un errore» (#55): il canale per chi non ha un account GitHub.
// Un'email alla casella del progetto con le domande già scritte; il modulo di
// GitHub resta come seconda strada.

const MODULO = 'https://github.com/simones99/elezio/issues/new?template=segnalazione.yml';

/** L'email che il bottone apre: destinatario, oggetto e righe del testo. */
async function emailDelBottone(page: Page) {
  const href = await page.getByRole('link', { name: 'Scrivi una email' }).getAttribute('href');
  const url = new URL(href ?? '');
  expect(url.protocol).toBe('mailto:');
  // un `+` in un mailto resta un più: gli spazi sono %20 (RFC 6068)
  expect(href).not.toContain('+');
  return {
    a: url.pathname,
    oggetto: url.searchParams.get('subject'),
    righe: (url.searchParams.get('body') ?? '').split('\r\n'),
  };
}

test('senza JavaScript il bottone apre un’email alla casella del progetto con le domande già scritte', async ({ page }) => {
  await page.goto('/segnala/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Segnala un errore');
  expect(await emailDelBottone(page)).toEqual({
    a: 'elezio.contatti@proton.me',
    oggetto: 'Segnalazione su elezio',
    righe: ['Pagina: ', 'Cosa non va: ', '', 'Se riguarda un programma, anche:', 'Partito: ', 'Cosa dice il documento, e a che pagina: '],
  });
});

test('l’indirizzo si legge in pagina, per chi non ha un’app di posta, e GitHub è la seconda strada', async ({ page }) => {
  await page.goto('/segnala/');
  const main = page.getByRole('main');
  await expect(main.getByRole('link', { name: 'elezio.contatti@proton.me' })).toHaveAttribute('href', 'mailto:elezio.contatti@proton.me');
  await expect(main.getByRole('link', { name: 'aprire una segnalazione su GitHub' })).toHaveAttribute('href', MODULO);
});

test('si legge e si tocca da telefono, senza scorrimento orizzontale', async ({ page }) => {
  await page.goto('/segnala/');
  const bottone = await page.getByRole('link', { name: 'Scrivi una email' }).boundingBox();
  expect(bottone?.height).toBeGreaterThanOrEqual(44);
  await senzaScorrimentoOrizzontale(page);
});

test('la pagina non trovata porta alla segnalazione, non al modulo di GitHub', async ({ page }) => {
  await page.goto('/404.html');
  await expect(page.getByRole('main').getByRole('link', { name: 'segnalacelo' })).toHaveAttribute('href', '/segnala/');
});

test.describe('con JavaScript', () => {
  test.use({ javaScriptEnabled: true });

  const pagina = async (page: Page) => (await emailDelBottone(page)).righe[0];

  test('l’email ha già l’indirizzo della pagina da cui si arriva dal piede', async ({ page, baseURL }) => {
    await page.goto('/confronto/sanita/alfa-beta/');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Segnala un errore' }).click();
    await expect(page).toHaveURL('/segnala/');
    await expect.poll(() => pagina(page)).toBe(`Pagina: ${baseURL}/confronto/sanita/alfa-beta/`);
    // il resto delle domande non cambia
    expect((await emailDelBottone(page)).righe).toHaveLength(6);
  });

  test('da un link rotto l’email ha l’indirizzo che non esiste', async ({ page, baseURL }) => {
    await page.goto('/temi/sanit%C3%A0&body=x/');
    await page.getByRole('link', { name: 'segnalacelo' }).click();
    await expect(page).toHaveURL('/segnala/');
    await expect.poll(() => pagina(page)).toBe(`Pagina: ${baseURL}/temi/sanit%C3%A0&body=x/`);
  });

  test('chi arriva da un altro sito, o ricarica dal piede della pagina stessa, trova la riga da riempire', async ({ page }) => {
    await page.goto('/segnala/', { referer: 'https://esempio.it/articolo' });
    expect(await pagina(page)).toBe('Pagina: ');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Segnala un errore' }).click();
    await page.waitForLoadState();
    expect(await pagina(page)).toBe('Pagina: ');
  });
});
