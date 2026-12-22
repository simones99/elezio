import { expect, test, type Page } from '@playwright/test';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildDaUnaCopia,
  linkDa44px,
  ORIGINE_DELLA_BUILD,
  senzaScorrimentoOrizzontale,
  serviLaBuild,
  spaziPrimaDegliElementiNelTesto,
} from './aiuti';

// Elenco dei partiti e pagina partito (#49), senza JavaScript. Dai contenuti di
// prova, con i casi del 2022: Beta e Gamma hanno depositato lo stesso accordo in
// due copie, come FdI e Lega; Beta ha due schede e Gamma solo una bozza; Delta
// ha solo un documento per il 2027, come Futuro Nazionale (#42).

const HASH_GAMMA = 'c'.repeat(64);

let copia: ReturnType<typeof buildDaUnaCopia>;

test.beforeAll(() => {
  test.setTimeout(120_000);
  copia = buildDaUnaCopia((contenuti) => {
    const file = (...p: string[]) => join(contenuti, ...p);
    const leggi = (...p: string[]) => readFileSync(file(...p), 'utf8');

    writeFileSync(
      file('fonti', '2022-beta-programma.yaml'),
      leggi('fonti', '2022-beta-programma.yaml')
        .replace(/^tipo: .*$/m, 'tipo: accordo_coalizione')
        .replace(/^- beta$/m, '- gamma\n- beta') +
        '\narchivio: https://web.archive.org/web/2022/https://example.org/beta/programma.pdf' +
        `\ncopie_equivalenti:\n- url: https://example.org/gamma/copia.pdf\n  hash: ${HASH_GAMMA}\n  partito: gamma\n`,
    );
    rmSync(file('fonti', '2022-gamma-programma.yaml'));
    writeFileSync(
      file('schede', '2022', 'gamma', 'sanita.md'),
      leggi('schede', '2022', 'gamma', 'sanita.md').replaceAll('2022-gamma-programma', '2022-beta-programma'),
    );
    writeFileSync(file('schede', '2022', 'beta', 'fisco.md'), leggi('schede', '2022', 'beta', 'sanita.md').replace(/^tema: .*$/m, 'tema: fisco'));

    writeFileSync(
      file('partiti', 'delta.yaml'),
      leggi('partiti', 'alfa.yaml')
        .replace(/^id: .*$/m, 'id: delta')
        .replace(/^nome: .*$/m, 'nome: Partito Delta di prova')
        .replace(/^sigla: .*$/m, 'sigla: "+Delta"')
        .replace('via: percentuale', 'via: parlamentari')
        .replace('https://example.org/risultati', 'https://example.org/delta/deputati'),
    );
    writeFileSync(
      file('fonti', '2026-delta-programmatico.yaml'),
      leggi('fonti', '2022-alfa-programma.yaml')
        .replace(/^id: .*$/m, 'id: 2026-delta-programmatico')
        .replace(/^titolo: .*$/m, 'titolo: Manifesto di prova del partito Delta')
        .replace(/^tipo: .*$/m, 'tipo: documento_programmatico')
        .replace(/^elezione: .*$/m, 'elezione: 2027')
        .replace(/^- alfa$/m, '- delta')
        .replace('/alfa/programma.pdf', '/delta/manifesto.pdf'),
    );
  });
  expect(copia.riuscita, copia.uscita).toBe(true);
});

test.afterAll(() => copia.pulisci());

async function apri(page: Page, percorso: string, larghezza = 390) {
  await serviLaBuild(page, copia.dist);
  await page.setViewportSize({ width: larghezza, height: 844 });
  await page.goto(ORIGINE_DELLA_BUILD + percorso);
}

const url = (percorso: string) => ORIGINE_DELLA_BUILD + percorso;
const documento = (page: Page) => page.getByRole('region', { name: 'Documento fonte' });
const apriLeCopie = (page: Page) => documento(page).getByText('Impronta del PDF e altre copie').click();
const criterio = (page: Page) => page.getByRole('region', { name: 'Perché è in elezio' });

test.describe('elenco dei partiti', () => {
  test("ci si arriva dalla home, e l'ordine è alfabetico per sigla e dichiarato", async ({ page }) => {
    await apri(page, '/');
    await page.getByRole('link', { name: 'Leggi per partito' }).click();
    await expect(page).toHaveURL(url('/partiti/'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('I partiti');
    await expect(page.getByText('4 partiti, in ordine alfabetico per sigla')).toBeVisible();
    await expect(page.locator('main li').getByRole('link')).toHaveText([/^\+Delta/, /^Alfa/, /^Beta/, /^Gamma/]);
  });

  test('ogni riga porta alla pagina del partito e dice cosa ci si trova', async ({ page }) => {
    await apri(page, '/partiti/');
    const riga = (sigla: string) => page.locator('main li').filter({ hasText: sigla });
    await expect(riga('Alfa')).toContainText('1 scheda');
    await expect(riga('Beta')).toContainText('2 schede');
    await expect(riga('Gamma')).toContainText('Schede in revisione');
    await expect(riga('Delta')).toContainText('Nessun documento per il 2022');
    for (const id of ['alfa', 'beta', 'gamma', 'delta']) {
      await expect(page.locator(`main a[href="/partiti/${id}/"]`)).toHaveCount(1);
    }
  });

  test('le righe sono alte uguali e i contrassegni non superano i 40px', async ({ page }) => {
    await apri(page, '/partiti/');
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      const altezze = await page.locator('main li').evaluateAll((e) => e.map((x) => Math.round(x.getBoundingClientRect().height)));
      expect(new Set(altezze).size, `${width}px: ${altezze.join()}`).toBe(1);
    }
    const lati = await page.locator('main img').evaluateAll((e) => e.map((x) => x.getBoundingClientRect().width));
    expect(lati).toEqual([40, 40, 40, 40]);
  });
});

test.describe('pagina partito', () => {
  test('dice chi è e mostra le schede con il loro tema, nell\'ordine di temi.yaml', async ({ page }) => {
    await apri(page, '/partiti/beta/');
    await expect(page).toHaveTitle('Partito Beta di prova · elezio');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Partito Beta di prova');
    const schede = page.getByRole('article');
    await expect(schede.getByRole('heading', { level: 2 })).toHaveText(['Fisco e conti pubblici', 'Sanità']);
    await expect(schede.getByRole('heading', { level: 3 })).toHaveText(['Il programma non tratta il tema', 'Il programma non tratta il tema']);
    await expect(schede.first()).toContainText('Coalizione');
    await schede.nth(1).getByRole('link', { name: 'Sanità' }).click();
    await expect(page).toHaveURL(url('/temi/sanita/'));
  });

  test('la scheda ha le stesse citazioni della pagina tema', async ({ page }) => {
    await apri(page, '/partiti/alfa/');
    const scheda = page.getByRole('article', { name: 'Sanità Più medici di base nei quartieri' });
    await scheda.getByText('Leggi nel programma · 2 citazioni').click();
    await expect(scheda.getByRole('link', { name: 'p. 7' })).toHaveAttribute('href', 'https://example.org/alfa/programma.pdf#page=7');
  });

  test('una bozza non compare, e i temi senza scheda sono detti', async ({ page }) => {
    await apri(page, '/partiti/alfa/');
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(page.getByText('Ancora in revisione: Fisco e conti pubblici e Ambiente ed energia.')).toBeVisible();
    await page.goto(url('/partiti/gamma/'));
    await expect(page.getByRole('article')).toHaveCount(0);
    await expect(page.getByText('Le schede di questo partito sono ancora in revisione.')).toBeVisible();
    await expect(page.getByText('Titolo della bozza Gamma')).toHaveCount(0);
  });

  test('il documento fonte ha la copia ufficiale, l\'hash e la data', async ({ page }) => {
    await apri(page, '/partiti/alfa/');
    const d = documento(page);
    await expect(d).toContainText('Programma di prova del partito Alfa');
    await expect(d).toContainText('Programma depositato');
    await expect(d).toContainText('20 pagine');
    await expect(d.getByRole('link', { name: 'Apri la copia ufficiale' })).toHaveAttribute('href', 'https://example.org/alfa/programma.pdf');
    await apriLeCopie(page);
    await expect(d.getByText('a'.repeat(64))).toBeVisible();
    await expect(d.getByText('13 novembre 2026')).toBeVisible();
    // niente link vuoti per ciò che il documento non ha
    await expect(d.getByRole('link', { name: "Copia d'archivio" })).toHaveCount(0);
    await expect(d).not.toContainText('lo stesso documento');
  });

  test('un documento comune dice con chi, e la copia depositata dal partito ha il suo hash', async ({ page }) => {
    await apri(page, '/partiti/gamma/');
    const d = documento(page);
    await expect(d).toContainText('Accordo di coalizione');
    await expect(d).toContainText('Beta e Gamma hanno depositato lo stesso documento: le loro schede vengono da lì.');
    await expect(d.getByRole('link', { name: 'Apri la copia ufficiale' })).toHaveAttribute('href', 'https://example.org/beta/programma.pdf');
    await apriLeCopie(page);
    await expect(d.getByRole('link', { name: "Copia d'archivio" })).toHaveAttribute('href', /^https:\/\/web\.archive\.org/);
    await expect(d.getByRole('link', { name: 'Apri la copia depositata da Gamma' })).toHaveAttribute('href', 'https://example.org/gamma/copia.pdf');
    await expect(d.getByText(HASH_GAMMA)).toBeVisible();
    await page.goto(url('/partiti/beta/'));
    await expect(documento(page)).not.toContainText(HASH_GAMMA);
  });

  test('il criterio di inclusione ha la via, la data e la fonte', async ({ page }) => {
    await apri(page, '/partiti/alfa/');
    await expect(criterio(page)).toContainText('Più del 2% alle ultime elezioni politiche');
    await expect(criterio(page)).toContainText('13 novembre 2026');
    await expect(criterio(page).getByRole('link', { name: 'Fonte del dato' })).toHaveAttribute('href', 'https://example.org/risultati');
    await page.goto(url('/partiti/delta/'));
    await expect(criterio(page)).toContainText('Almeno 5 parlamentari in carica');
    await criterio(page).getByRole('link', { name: 'Il criterio per tutti i partiti' }).click();
    await expect(page).toHaveURL(url('/metodologia/#partiti'));
    await expect(page.getByRole('heading', { name: 'Quali partiti' })).toBeInViewport();
  });

  test("senza un documento per l'elezione dice che manca il documento, non la proposta", async ({ page }) => {
    await apri(page, '/partiti/delta/');
    await expect(page.getByRole('article')).toHaveCount(0);
    await expect(page.getByText('Partito Delta di prova non ha un documento per le politiche 2022, quindi qui non ci sono schede.')).toBeVisible();
    await expect(page.getByText('in revisione')).toHaveCount(0);
    const d = documento(page);
    await expect(d).toContainText('Manifesto di prova del partito Delta');
    await expect(d).toContainText('Documento programmatico');
    await expect(d).toContainText('scritto per il 2027');
    await expect(d.getByRole('link', { name: 'Apri la copia ufficiale' })).toHaveAttribute('href', 'https://example.org/delta/manifesto.pdf');
  });
});

for (const percorso of ['/partiti/', '/partiti/alfa/', '/partiti/gamma/', '/partiti/delta/']) {
  for (const larghezza of [320, 390, 900, 1280]) {
    test(`${percorso} a ${larghezza}px: niente esce dallo schermo e i link si toccano`, async ({ page }) => {
      await apri(page, percorso, larghezza);
      if (percorso !== '/partiti/') await apriLeCopie(page);
      await senzaScorrimentoOrizzontale(page);
      await linkDa44px(page.locator('main'));
      await spaziPrimaDegliElementiNelTesto(page);
    });
  }
}
