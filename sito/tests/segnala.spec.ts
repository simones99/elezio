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
    righe: [
      'Pagina di elezio: ',
      'Cosa non va: ',
      '',
      "Se l'errore è in una scheda",
      'Partito e tema: ',
      'Cosa dice il programma, e a che pagina (se lo sai): ',
      '',
      'Se è un problema del sito',
      'Telefono e browser: ',
    ],
  });
});

test('l’indirizzo si legge in pagina, per chi non ha un’app di posta, e GitHub è la seconda strada', async ({ page }) => {
  await page.goto('/segnala/');
  const main = page.getByRole('main');
  // Non un link: il bottone è già il mailto, qui chi non può aprirlo copia.
  const indirizzo = main.getByText('elezio.contatti@proton.me', { exact: true });
  await expect(indirizzo).toHaveCSS('user-select', 'all');
  await expect(main.locator('a[href="mailto:elezio.contatti@proton.me"]')).toHaveCount(0);
  // Chi copia non vede le domande dell'email: qui trova le stesse che servono a cercare la scheda.
  await expect(main).toContainText("dicci in quale pagina hai visto l'errore e cosa non va. Se l'errore è in una scheda, scrivi anche partito e tema.");
  await expect(main.getByRole('link', { name: 'aprire una segnalazione su GitHub' })).toHaveAttribute('href', MODULO);
});

test('si legge e si tocca da telefono, senza scorrimento orizzontale', async ({ page }) => {
  await page.goto('/segnala/');
  const bottone = await page.getByRole('link', { name: 'Scrivi una email' }).boundingBox();
  expect(bottone?.height).toBeGreaterThanOrEqual(44);
  await senzaScorrimentoOrizzontale(page);
});

test.describe('con JavaScript', () => {
  test.use({ javaScriptEnabled: true });

  const pagina = async (page: Page) => (await emailDelBottone(page)).righe[0];

  test('l’email ha già l’indirizzo della pagina da cui si arriva dal piede', async ({ page, baseURL }) => {
    await page.goto('/confronto/sanita/alfa-beta/');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Segnala un errore' }).click();
    await expect(page).toHaveURL('/segnala/');
    await expect.poll(() => pagina(page)).toBe(`Pagina di elezio: ${baseURL}/confronto/sanita/alfa-beta/`);
    // il resto delle domande non cambia
    expect((await emailDelBottone(page)).righe).toHaveLength(9);
  });

  // Chi arriva da un post social ha nell'indirizzo un codice che lo riconosce:
  // nell'email non ci va. `terzo` invece dice quale confronto si vede.
  test('dell’indirizzo l’email tiene solo la pagina e il terzo partito', async ({ page, baseURL }) => {
    await page.goto('/temi/sanita/?fbclid=abc123&terzo=pd#scheda-2022-alfa-sanita');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Segnala un errore' }).click();
    await expect(page).toHaveURL('/segnala/');
    await expect.poll(() => pagina(page)).toBe(`Pagina di elezio: ${baseURL}/temi/sanita/?terzo=pd`);
  });

  // Lì si parla di errori nelle schede: l'errore non è nella pagina che ci porta qui.
  for (const [percorso, nome] of [
    ['/metodologia/', 'segnalacelo'],
    ['/correzioni/', 'segnalacelo'],
    ['/privacy/', 'Segnala un errore'],
  ] as const) {
    test(`da «${nome}» nel testo di ${percorso} la pagina resta da scrivere`, async ({ page }) => {
      await page.goto(percorso);
      await page.getByRole('main').getByRole('link', { name: nome }).click();
      await expect(page).toHaveURL('/segnala/');
      await page.waitForLoadState();
      expect(await pagina(page)).toBe('Pagina di elezio: ');
    });
  }

  test('da un link rotto l’email ha l’indirizzo che non esiste', async ({ page, baseURL }) => {
    await page.goto('/temi/sanit%C3%A0&body=x/');
    await page.getByRole('link', { name: 'segnalacelo' }).click();
    await expect(page).toHaveURL('/segnala/');
    await expect.poll(() => pagina(page)).toBe(`Pagina di elezio: ${baseURL}/temi/sanit%C3%A0&body=x/`);
  });

  test('chi arriva da un altro sito, o ricarica dal piede della pagina stessa, trova la riga da riempire', async ({ page }) => {
    await page.goto('/segnala/', { referer: 'https://esempio.it/articolo' });
    expect(await pagina(page)).toBe('Pagina di elezio: ');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Segnala un errore' }).click();
    await page.waitForLoadState();
    expect(await pagina(page)).toBe('Pagina di elezio: ');
  });
});
