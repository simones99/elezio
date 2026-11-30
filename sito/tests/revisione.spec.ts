import { expect, test } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { revisioneAttiva } from '../src/lib/revisione.mjs';

// Strumento di revisione (#66, docs/pipeline.md, "Revisione"): le bozze si
// vedono solo con `astro dev` e ELEZIO_BOZZE=1, mai in una build.
// Il server di sviluppo con l'opzione è il secondo di playwright.config.ts.
const sviluppo = 'http://localhost:4330';

test.describe('senza opzione o in build le bozze non compaiono', () => {
  test('solo `astro dev` con ELEZIO_BOZZE=1 attiva lo strumento', () => {
    expect(revisioneAttiva('dev', { ELEZIO_BOZZE: '1' })).toBe(true);
    expect(revisioneAttiva('dev', {})).toBe(false);
    expect(revisioneAttiva('dev', { ELEZIO_BOZZE: 'true' })).toBe(false);
    for (const comando of ['build', 'preview', 'sync']) {
      expect(revisioneAttiva(comando, { ELEZIO_BOZZE: '1' })).toBe(false);
    }
  });

  // La build di playwright.config.ts gira con ELEZIO_BOZZE=1.
  test('la build con ELEZIO_BOZZE=1 non ha pagine di revisione né testo delle bozze', async ({ page }) => {
    for (const percorso of ['/revisione/', '/revisione/2022-gamma-programma/', '/revisione/2022-gamma-programma/gamma/sanita/']) {
      const risposta = await page.goto(percorso);
      expect(risposta?.status(), percorso).toBe(404);
    }

    const file = readdirSync('dist-prova', { recursive: true, encoding: 'utf8' });
    expect(file.filter((f) => f.split(/[\\/]/).includes('revisione'))).toEqual([]);
    const conBozza = file
      .filter((f) => f.endsWith('.html'))
      .filter((f) => readFileSync(join('dist-prova', f), 'utf8').includes('Titolo della bozza Gamma'));
    expect(conBozza).toEqual([]);
  });
});

test.describe('con `astro dev` e ELEZIO_BOZZE=1', () => {
  test.use({ baseURL: sviluppo });

  test("l'indice elenca i documenti fonte con il conto delle schede", async ({ page }) => {
    await page.goto('/revisione/');
    const gamma = page.getByRole('listitem').filter({ hasText: 'Programma di prova del partito Gamma' });
    await expect(gamma).toContainText('1 schede · 1 bozze · 0 verificate · 0 assenti');
    await gamma.getByRole('link').click();
    await expect(page).toHaveURL('/revisione/2022-gamma-programma/');
  });

  test('la vista del documento elenca le schede con stato e posizione, assenti in evidenza', async ({ page }) => {
    await page.goto('/revisione/2022-gamma-programma/');
    const voce = page.getByRole('listitem').filter({ hasText: 'Sanità · Gamma' });
    await expect(voce).toContainText('Dichiarata');
    await expect(voce).toContainText('Bozza');

    await page.goto('/revisione/2022-beta-programma/');
    const assente = page.locator('li.assente');
    await expect(assente).toHaveCount(1);
    await expect(assente).toContainText('Assente: controlla a mano');
    await expect(assente).toContainText('Verificata');
  });

  test("le schede seguono l'ordine dei temi in temi.yaml e la scheda ha precedente e successiva", async ({ page }) => {
    await page.goto('/revisione/2022-alfa-programma/');
    const voci = page.locator('ol.elenco > li');
    await expect(voci).toHaveCount(2);
    // In temi.yaml Sanità viene prima di Ambiente: l'ordine alfabetico sarebbe l'opposto.
    await expect(voci.nth(0)).toContainText('Sanità · Alfa');
    await expect(voci.nth(1)).toContainText('Ambiente ed energia · Alfa');
    await expect(voci.nth(1)).toContainText('Assente: controlla a mano');
    await expect(voci.nth(1)).toContainText('Bozza');

    await voci.nth(0).getByRole('link').click();
    await expect(page.getByText('2022-alfa-programma · 1 di 2')).toBeVisible();
    await page.getByRole('link', { name: 'Successiva' }).click();
    await expect(page).toHaveURL('/revisione/2022-alfa-programma/alfa/ambiente/');
    await expect(page.getByRole('link', { name: 'Precedente' })).toHaveAttribute('href', '/revisione/2022-alfa-programma/alfa/sanita/');
    await expect(page.getByRole('link', { name: 'Successiva' })).toHaveCount(0);
  });

  test('una bozza mostra titolo, sintesi, citazioni con il link alla pagina, note e bozza_da', async ({ page }) => {
    await page.goto('/revisione/2022-gamma-programma/gamma/sanita/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Titolo della bozza Gamma che non deve comparire');
    await expect(page.getByText('Sintesi della bozza Gamma, che il sito non deve mostrare.')).toBeVisible();
    await expect(page.getByText('Bozza', { exact: true })).toBeVisible();
    await expect(page.getByText('contenuti/schede/2022/gamma/sanita.md')).toBeVisible();

    const citazione = page.getByRole('figure');
    await expect(citazione).toContainText('Questa citazione appartiene a una bozza.');
    await expect(citazione).toContainText("Finanziamento del SSN e liste d'attesa");
    await expect(citazione).toContainText('Programma Gamma 2022');
    await expect(citazione.getByRole('link', { name: 'p. 3' })).toHaveAttribute('href', 'https://example.org/gamma/programma.pdf#page=3');

    await expect(page.getByText('Nota di prova per il revisore.')).toBeVisible();
    await expect(page.getByText('modello-di-prova')).toBeVisible();
    await expect(page.getByText('bozza-v2.md')).toBeVisible();
  });

  test('una posizione assente ricorda il controllo a mano e il comando da lanciare', async ({ page }) => {
    await page.goto('/revisione/2022-beta-programma/beta/sanita/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Posizione assente: controlla a mano');
    await expect(page.getByText('pipeline passaggi --fonte 2022-beta-programma --tema sanita')).toBeVisible();
    await expect(page.getByText('testo/2022-beta-programma.txt')).toBeVisible();
    await expect(page.getByRole('link', { name: 'PDF ufficiale' })).toHaveAttribute('href', 'https://example.org/beta/programma.pdf');
  });
});
