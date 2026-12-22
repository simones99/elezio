import { expect, test, type Page } from '@playwright/test';

// Test di fumo sui contenuti di prova (tests/contenuti-prova), senza
// JavaScript: schede e citazioni devono essere HTML leggibile da solo.

async function senzaScorrimentoOrizzontale(page: Page) {
  const { larghezza, visibile } = await page.evaluate(() => ({
    larghezza: document.documentElement.scrollWidth,
    visibile: document.documentElement.clientWidth,
  }));
  expect(larghezza, 'la pagina scorre in orizzontale').toBeLessThanOrEqual(visibile);
}

// DESIGN.md: ogni elemento toccabile almeno 44px.
async function elementiToccabiliDa44px(page: Page) {
  const bassi = await page.locator('a, summary').evaluateAll((elementi) =>
    elementi
      .map((e) => ({ testo: e.textContent?.trim() ?? '', altezza: e.getBoundingClientRect().height }))
      .filter((e) => e.altezza > 0 && e.altezza < 44),
  );
  expect(bassi, 'elementi toccabili sotto i 44px').toEqual([]);
}

test('la home porta alla pagina del tema', async ({ page }) => {
  await page.goto('/');
  await elementiToccabiliDa44px(page);
  await page.getByRole('link', { name: 'Sanità' }).click();
  await expect(page).toHaveURL('/temi/sanita/');
});

// #95: l'ordine è quello di temi.yaml (Fisco, Sanità, Ambiente), non quello
// alfabetico di getCollection (Ambiente, Fisco, Sanità).
test("la home elenca e numera i temi nell'ordine di temi.yaml", async ({ page }) => {
  await page.goto('/');
  const temi = page.locator('.temi li');
  await expect(temi).toHaveCount(3);
  await expect(temi.nth(0)).toContainText('01');
  await expect(temi.nth(0)).toContainText('Fisco e conti pubblici');
  await expect(temi.nth(1)).toContainText('02');
  await expect(temi.nth(1)).toContainText('Sanità');
  await expect(temi.nth(2)).toContainText('03');
  await expect(temi.nth(2)).toContainText('Ambiente ed energia');
});

test("la pagina tema dice la posizione del tema nell'ordine di temi.yaml", async ({ page }) => {
  await page.goto('/temi/fisco/');
  await expect(page.getByText('Tema 1 di 3')).toBeVisible();
  await page.goto('/temi/sanita/');
  await expect(page.getByText('Tema 2 di 3')).toBeVisible();
  await page.goto('/temi/ambiente/');
  await expect(page.getByText('Tema 3 di 3')).toBeVisible();
});

test('la pagina tema mostra le schede pubblicate, non le bozze', async ({ page }) => {
  await page.goto('/temi/sanita/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sanità');
  await expect(page.getByText('Servizio sanitario nazionale, accesso alle cure e personale sanitario.')).toBeVisible();

  const schede = page.getByRole('article');
  await expect(schede).toHaveCount(2);
  // ordine alfabetico per sigla
  await expect(schede.nth(0)).toContainText('Alfa');
  await expect(schede.nth(1)).toContainText('Beta');

  await expect(page.getByText('Gamma')).toHaveCount(0);
  await expect(page.getByText('Titolo della bozza Gamma che non deve comparire')).toHaveCount(0);

  await senzaScorrimentoOrizzontale(page);
});

test('una posizione dichiarata mostra titolo, sintesi e citazioni con la pagina', async ({ page }) => {
  await page.goto('/temi/sanita/');
  const alfa = page.getByRole('article').filter({ hasText: 'Alfa' });

  await expect(alfa.getByRole('heading', { level: 2 })).toHaveText('Più medici di base nei quartieri e attese massime di 60 giorni');
  await expect(alfa).toContainText('Il partito Alfa vuole una casa della salute in ogni quartiere');
  await expect(alfa).toContainText('Programma depositato');
  await expect(alfa).toContainText('Verificata');

  const citazione = alfa.getByText('Apriremo una casa della salute in ogni quartiere con almeno dieci medici di base.');
  await expect(citazione).toBeHidden();
  await alfa.getByText('Leggi nel programma · 2 citazioni').click();
  await expect(citazione).toBeVisible();

  await expect(alfa.getByRole('link', { name: 'p. 7' })).toHaveAttribute('href', 'https://example.org/alfa/programma.pdf#page=7');
  await expect(alfa.getByRole('link', { name: 'pp. 8-9' })).toHaveAttribute('href', 'https://example.org/alfa/programma.pdf#page=8');

  await senzaScorrimentoOrizzontale(page);
  await elementiToccabiliDa44px(page);
});

test('una posizione assente ha lo stesso posto e il link al programma', async ({ page }) => {
  await page.goto('/temi/sanita/');
  const beta = page.getByRole('article').filter({ hasText: 'Beta' });

  await expect(beta.getByRole('heading', { level: 2 })).toHaveText('Il programma non tratta il tema');
  await expect(beta).toContainText('Verificata');
  await expect(beta.getByRole('link', { name: 'Controlla tu: apri il programma' })).toHaveAttribute(
    'href',
    'https://example.org/beta/programma.pdf',
  );
});

// #48: il confronto si legge senza JavaScript, come le schede.
test('il confronto affianca le schede dei due partiti, con citazioni, livello e documento', async ({ page }) => {
  await page.goto('/temi/sanita/');
  await page.getByRole('link', { name: 'Confronta due partiti su questo tema' }).click();
  await expect(page).toHaveURL('/confronto/sanita/');
  await elementiToccabiliDa44px(page);
  await page.getByText('Beta', { exact: true }).first().click();
  await page.getByRole('link', { name: 'Beta con Alfa' }).click();
  await expect(page).toHaveURL('/confronto/sanita/alfa-beta/');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sanità');
  await expect(page.getByText('Alfa e Beta a confronto')).toBeVisible();
  const schede = page.getByRole('article');
  await expect(schede).toHaveCount(2);
  const [alfa, beta] = [schede.nth(0), schede.nth(1)];

  await expect(alfa).toContainText('Programma depositato');
  await expect(alfa.getByText('Partito', { exact: true })).toBeVisible();
  await alfa.getByText('Leggi nel programma · 2 citazioni').click();
  await expect(alfa.getByText('Nessuna visita programmata dovrà attendere più di sessanta giorni.')).toBeVisible();
  await expect(alfa.getByRole('link', { name: 'p. 7' })).toHaveAttribute('href', 'https://example.org/alfa/programma.pdf#page=7');

  // la posizione assente: stesso posto, stessa larghezza, stessi metadati
  await expect(beta.getByRole('heading', { level: 2 })).toHaveText('Il programma non tratta il tema');
  await expect(beta).toContainText('Programma depositato');
  await expect(beta.getByText('Partito', { exact: true })).toBeVisible();
  await expect(beta.getByRole('link', { name: 'Controlla tu: apri il programma' })).toBeVisible();
  const [a, b] = [(await alfa.boundingBox())!, (await beta.boundingBox())!];
  expect(b.y).toBeCloseTo(a.y, 0);
  expect(b.x).toBeGreaterThanOrEqual(a.x + a.width);
  expect(b.width).toBeCloseTo(a.width, 0);

  await senzaScorrimentoOrizzontale(page);
  await elementiToccabiliDa44px(page);
});
