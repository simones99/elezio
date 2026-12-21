import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { buildDaUnaCopia, senzaScorrimentoOrizzontale } from './aiuti';

// La mappa con i 10 partiti di v1 (#42): le sigle vere, che sono quelle che
// devono stare nelle colonne, su contenuti inventati. Il primo partito ha
// una scheda contestata con molte citazioni, per un pop-up più alto dello schermo.

const SIGLE = ['+Europa', 'AVS', 'Azione', 'FdI', 'FI', 'FN', 'IV', 'Lega', 'M5S', 'PD'];
const PRIMO = '+Europa, Medicina territoriale: ne parla. Apri';

let copia: ReturnType<typeof buildDaUnaCopia>;

test.beforeAll(() => {
  test.setTimeout(120_000);
  copia = buildDaUnaCopia((contenuti) => {
    const leggi = (...p: string[]) => readFileSync(join(contenuti, ...p), 'utf8');
    const partito = leggi('partiti', 'alfa.yaml');
    const fonte = leggi('fonti', '2022-alfa-programma.yaml');
    const scheda = leggi('schede', '2022', 'alfa', 'sanita.md');
    // alfa e beta hanno già le loro schede: qui restano solo i dieci
    for (const vecchio of ['alfa', 'beta']) {
      const file = join(contenuti, 'schede', '2022', vecchio, 'sanita.md');
      writeFileSync(file, bozza(readFileSync(file, 'utf8')));
    }
    SIGLE.forEach((sigla, i) => {
      const id = `partito-${i}`;
      const con = (testo: string) => testo.replaceAll('2022-alfa-programma', `2022-${id}-programma`).replace(/\balfa$/gm, id);
      writeFileSync(join(contenuti, 'partiti', `${id}.yaml`), con(partito).replace(/^sigla: .*$/m, `sigla: "${sigla}"`));
      writeFileSync(join(contenuti, 'fonti', `2022-${id}-programma.yaml`), con(fonte));
      mkdirSync(join(contenuti, 'schede', '2022', id), { recursive: true });
      const citazione = `- fonte: 2022-${id}-programma\n  pagina: 7\n  sotto_questione: Medicina territoriale\n  testo: Una proposta di prova abbastanza lunga da occupare più di una riga su un telefono.\n`;
      const sua = i === 0 ? con(scheda).replace('stato: verificata', `${citazione.repeat(12)}stato: contestata`) : con(scheda);
      writeFileSync(join(contenuti, 'schede', '2022', id, 'sanita.md'), sua);
    });
  });
  expect(copia.riuscita, copia.uscita).toBe(true);
});

test.afterAll(() => copia.pulisci());

const bozza = (scheda: string) => scheda.replace('stato: verificata', 'stato: bozza').replace(/^(verificata_il|revisore): .*\n/gm, '');

const TIPI: Record<string, string> = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

/** Apre la pagina Sanità dalla cartella della build, senza un server. */
async function apri(page: Page, larghezza: number) {
  await page.route('http://dieci.test/**', (r) => {
    const percorso = new URL(r.request().url()).pathname;
    const file = percorso.endsWith('/') ? `${percorso}index.html` : percorso;
    return r.fulfill({ body: readFileSync(join(copia.dist, file)), contentType: TIPI[extname(file)] ?? 'text/html' });
  });
  await page.setViewportSize({ width: larghezza, height: 844 });
  await page.goto('http://dieci.test/temi/sanita/');
}

test.describe('disposizione', () => {
  test.use({ javaScriptEnabled: true });

  for (const larghezza of [320, 390, 900, 1280]) {
    test(`a ${larghezza}px ci stanno tutti e dieci, in ordine alfabetico e con punti da almeno 44px`, async ({ page }) => {
      await apri(page, larghezza);
      await page.evaluate(() => document.fonts.ready);
      await senzaScorrimentoOrizzontale(page);
      const punti = page.getByRole('list', { name: 'Medicina territoriale: i partiti' }).getByRole('link');
      await expect(punti).toHaveCount(10);
      const visti = await punti.evaluateAll((e) =>
        e.map((x) => {
          const { width, height, left, top } = x.getBoundingClientRect();
          const sigla = x.querySelector('.sigla')!;
          return { width, height, left, top, sigla: sigla.textContent, taglia: sigla.getBoundingClientRect().width > width + 1 };
        }),
      );
      expect(visti.map((v) => v.sigla)).toEqual(SIGLE);
      expect(visti.filter((v) => v.width < 44 || v.height < 44 || v.taglia)).toEqual([]);
      const file = new Set(visti.map((v) => Math.round(v.top))).size;
      expect(file, 'file di punti: due a blocchi, una a griglia').toBe(larghezza < 900 ? 2 : 1);
    });
  }

  test('dove la griglia non ci sta restano i blocchi, anche su uno schermo largo', async ({ page }) => {
    await apri(page, 1000);
    const testa = page.getByText('Questione', { exact: true });
    await expect(testa).toBeVisible();
    // la colonna destra della pagina con copertina (DESIGN.md, "Copertine")
    await page.getByRole('main').evaluate((e) => (e.style.width = '600px'));
    await expect(testa).toBeHidden();
  });
});

test.describe('pop-up più alto dello schermo', () => {
  test.use({ javaScriptEnabled: true });

  test("si ferma all'86% dello schermo, con la testa sempre in vista", async ({ page }) => {
    await apri(page, 390);
    await page.getByRole('link', { name: PRIMO }).click();
    const popUp = page.getByRole('dialog');
    await popUp.evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)));
    expect((await popUp.boundingBox())!.height).toBeCloseTo(844 * 0.86, 0);
    await popUp.getByRole('link', { name: 'Vai alla scheda completa' }).scrollIntoViewIfNeeded();
    await expect(popUp.getByRole('button', { name: 'Chiudi' })).toBeInViewport({ ratio: 1 });
  });

  // WCAG 2.2, 2.4.11: il link a fuoco non finisce sotto la testa.
  test('tornando indietro con Maiusc+Tab ogni link a fuoco si vede', async ({ page }) => {
    await apri(page, 390);
    await page.getByRole('link', { name: PRIMO }).click();
    const popUp = page.getByRole('dialog');
    await popUp.evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)));
    await popUp.getByRole('link', { name: 'Vai alla scheda completa' }).focus();
    const pagine = await popUp.getByRole('link', { name: /^p\./ }).count();
    expect(pagine).toBe(13);
    for (let i = 0; i < pagine; i++) {
      await page.keyboard.press('Shift+Tab');
      const coperto = await page.evaluate(() => {
        const r = document.activeElement!.getBoundingClientRect();
        const sopra = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return sopra === document.activeElement ? '' : `${document.activeElement!.outerHTML.slice(0, 60)} ${r.top}-${r.bottom} sotto ${sopra?.outerHTML.slice(0, 90)}`;
      });
      expect(coperto, `link ${pagine - i}`).toBe('');
    }
  });

  test('selezionare una citazione e finire sul velo non lo chiude', async ({ page }) => {
    await apri(page, 390);
    await page.getByRole('link', { name: PRIMO }).click();
    const popUp = page.getByRole('dialog');
    await popUp.evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)));
    const testo = (await popUp.getByRole('figure').first().boundingBox())!;
    await page.mouse.move(testo.x + 60, testo.y + 30);
    await page.mouse.down();
    await page.mouse.move(60, 20, { steps: 4 });
    await page.mouse.up();
    await expect(popUp).toBeVisible();
  });
});

test('le citazioni di una scheda contestata portano l’avviso anche nella mappa', async ({ page }) => {
  await apri(page, 390);
  const mappa = page.getByRole('region', { name: 'Chi parla di cosa' });
  await mappa.locator('summary', { hasText: 'Medicina territoriale' }).click();
  await expect(mappa.getByText('Questa scheda è stata contestata ed è in revisione').filter({ visible: true })).toHaveCount(1);
});
