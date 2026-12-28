import { expect, test } from '@playwright/test';
import { senzaScorrimentoOrizzontale } from './aiuti';

// Pagina metodologia (#54). Le parti che dipendono dai contenuti si generano
// in build: modelli e prompt delle schede pubblicate (`bozza_da`) e criterio
// di inclusione di ogni partito (ADR 0004, "la pagina metodologia li pubblica").

test('ha le sezioni chieste da #54, in ordine', async ({ page }) => {
  await page.goto('/metodologia/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Metodologia');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'Chi verifica le schede',
    'Il ruolo del modello',
    'Modelli e prompt',
    'Verifica delle citazioni',
    'Documenti fonte',
    'Temi',
    'Quali partiti',
    'Quiz',
    'Costo di generazione',
    'Segnalazioni e correzioni',
  ]);
});

const sezione = (page: import('@playwright/test').Page, titolo: string) =>
  page.locator('section', { has: page.getByRole('heading', { level: 2, name: titolo, exact: true }) });

test('elenca modello e prompt delle schede pubblicate, senza le bozze', async ({ page }) => {
  await page.goto('/metodologia/');
  const modelli = sezione(page, 'Modelli e prompt');
  // Alfa Sanità è verificata e generata; Beta Sanità è verificata e scritta a mano;
  // la bozza di Gamma, con lo stesso modello, non conta.
  const generate = modelli.locator('.generazioni li', { hasText: 'modello-di-prova' });
  await expect(generate).toHaveCount(1);
  await expect(generate).toContainText('1 scheda');
  await expect(generate.getByRole('link', { name: 'bozza-v2.md' })).toHaveAttribute(
    'href',
    'https://github.com/simones99/elezio/blob/main/pipeline/prompts/bozza-v2.md',
  );
  await expect(modelli.locator('.generazioni li', { hasText: 'Scritte a mano' })).toContainText('1 scheda');
  await expect(modelli.getByRole('link', { name: 'pipeline/prompts' })).toHaveAttribute(
    'href',
    'https://github.com/simones99/elezio/tree/main/pipeline/prompts',
  );
});

test('dice che i paragrafi delle schede 2022 sono stati scelti con soglia 0,2 e non con quella predefinita', async ({ page }) => {
  await page.goto('/metodologia/');
  const modelli = sezione(page, 'Modelli e prompt');
  await expect(modelli).toContainText('soglia 0,1');
  await expect(modelli).toContainText('Le schede 2022 fanno eccezione: i paragrafi sono stati scelti con soglia 0,2');
});

test('dice che le correzioni dopo la bozza le ha scritte Claude e il revisore decide quali pubblicare', async ({ page }) => {
  await page.goto('/metodologia/');
  const ruolo = sezione(page, 'Il ruolo del modello');
  await expect(ruolo.getByRole('heading', { level: 3, name: 'Le correzioni dopo la bozza' })).toBeVisible();
  await expect(ruolo).toContainText('Claude di Anthropic');
  await expect(ruolo).toContainText('Il revisore decide quali modifiche pubblicare');
  await expect(sezione(page, 'Modelli e prompt')).toContainText('claude-opus-5-5');
  await expect(sezione(page, 'Costo di generazione')).toContainText("né l'uso di Claude");
});

test('dice che nel quiz un modello legge le posizioni e il maintainer scrive i testi e controlla le risposte', async ({ page }) => {
  await page.goto('/metodologia/');
  const ruolo = sezione(page, 'Il ruolo del modello');
  await expect(ruolo).toContainText('Per il quiz, un modello propone i temi su cui i partiti si dividono');
  await expect(ruolo).toContainText('Il testo delle affermazioni lo scrive il maintainer, senza modelli');
  await expect(ruolo).not.toContainText('le risposte dei partiti le scrive sempre a mano');
});

test('pubblica la via di inclusione di ogni partito, con data e fonte', async ({ page }) => {
  await page.goto('/metodologia/');
  const partiti = sezione(page, 'Quali partiti').locator('.partiti > li');
  await expect(partiti).toHaveCount(3);
  await expect(partiti.nth(0).getByRole('heading', { level: 3 })).toHaveText('Alfa · Partito Alfa di prova');
  await expect(partiti.nth(0)).toContainText('Più del 2% alle ultime elezioni politiche');
  await expect(partiti.nth(0)).toContainText('13 novembre 2026');
  await expect(partiti.nth(0).getByRole('link', { name: 'Fonte del dato' })).toHaveAttribute('href', 'https://example.org/risultati');
});

test('pubblica criteri di formulazione e formula del quiz', async ({ page }) => {
  await page.goto('/metodologia/');
  const quiz = sezione(page, 'Quiz');
  await expect(quiz.locator('ol.criteri > li')).toHaveCount(5);
  await expect(quiz).toContainText('2 punti se la tua risposta coincide con quella del partito, 1 se una delle due è neutra, 0 se sono opposte.');
});

test('pubblica il costo di generazione del 2022, OCR e totale compresi, senza segnaposti', async ({ page }) => {
  await page.goto('/metodologia/');
  const costo = sezione(page, 'Costo di generazione');
  const voce = (nome: string) => costo.locator('dt', { hasText: nome }).locator('+ dd');
  // docs/pipeline.md, sezione Costi: somma dei log dell'OCR delle 4 fonti scansionate.
  await expect(voce('OCR delle 4 fonti scansionate')).toHaveText('0,201 dollari per 96 pagine');
  // 0,088 + 0,172 + 2,66 + 0,201
  await expect(voce('Totale')).toHaveText('3,12 dollari');
  await expect(page.locator('[data-da-compilare]')).toHaveCount(0);
});

test('indica la casella di contatto del progetto', async ({ page }) => {
  await page.goto('/metodologia/');
  await expect(sezione(page, 'Segnalazioni e correzioni').getByRole('link', { name: 'segnalacelo' })).toHaveAttribute('href', '/segnala/');
  await expect(sezione(page, 'Segnalazioni e correzioni').getByRole('link', { name: 'elezio.contatti@proton.me' })).toHaveAttribute(
    'href',
    'mailto:elezio.contatti@proton.me',
  );
  await expect(sezione(page, 'Segnalazioni e correzioni').getByRole('link', { name: 'registro delle correzioni' })).toHaveAttribute(
    'href',
    '/correzioni/',
  );
});

test('la metodologia si legge da telefono senza scorrimento orizzontale', async ({ page }) => {
  await page.goto('/metodologia/');
  await senzaScorrimentoOrizzontale(page);
});
