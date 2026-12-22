import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDaUnaCopia, ORIGINE_DELLA_BUILD, senzaScorrimentoOrizzontale, serviLaBuild } from './aiuti';

// Confronto tra 2 e 3 partiti (#48) con i 10 partiti di v1: id e sigle veri,
// contenuti inventati. M5S ha una posizione assente, solo il PD ha una citazione
// in "Altro nel tema", e FdI, FI e Lega hanno depositato lo stesso accordo.

const PARTITI: [id: string, sigla: string][] = [
  ['piu-europa', '+Europa'],
  ['avs', 'AVS'],
  ['azione', 'Azione'],
  ['fdi', 'FdI'],
  ['fi', 'FI'],
  ['futuro-nazionale', 'FN'],
  ['iv', 'IV'],
  ['lega', 'Lega'],
  ['m5s', 'M5S'],
  ['pd', 'PD'],
];

const ACCORDO = ['fdi', 'fi', 'lega'];

let copia: ReturnType<typeof buildDaUnaCopia>;

test.beforeAll(() => {
  test.setTimeout(120_000);
  copia = buildDaUnaCopia((contenuti) => {
    const leggi = (...p: string[]) => readFileSync(join(contenuti, ...p), 'utf8');
    const partito = leggi('partiti', 'alfa.yaml');
    const fonte = leggi('fonti', '2022-alfa-programma.yaml');
    const dichiarata = leggi('schede', '2022', 'alfa', 'sanita.md');
    const assente = leggi('schede', '2022', 'beta', 'sanita.md');
    for (const vecchio of ['alfa', 'beta', 'gamma']) {
      rmSync(join(contenuti, 'schede', '2022', vecchio), { recursive: true });
      rmSync(join(contenuti, 'fonti', `2022-${vecchio}-programma.yaml`));
      rmSync(join(contenuti, 'partiti', `${vecchio}.yaml`));
    }
    writeFileSync(join(contenuti, 'correzioni.yaml'), '[]\n');
    for (const [id, sigla] of PARTITI) {
      const documento = ACCORDO.includes(id) ? '2022-accordo' : `2022-${id}-programma`;
      const con = (testo: string) => testo.replaceAll('2022-alfa-programma', documento).replace(/\b(alfa|beta)$/gm, id);
      writeFileSync(join(contenuti, 'partiti', `${id}.yaml`), con(partito).replace(/^sigla: .*$/m, `sigla: "${sigla}"`).replace(/loghi\/\S+/, 'loghi/alfa.svg'));
      const sua = con(fonte);
      const comune = sua.replace(/^tipo: .*$/m, 'tipo: accordo_coalizione').replace(/^( *- )fdi$/m, ACCORDO.map((p) => `$1${p}`).join('\n'));
      if (id === 'fdi' || !ACCORDO.includes(id)) writeFileSync(join(contenuti, 'fonti', `${documento}.yaml`), id === 'fdi' ? comune : sua);
      mkdirSync(join(contenuti, 'schede', '2022', id), { recursive: true });
      const scheda = con(id === 'm5s' ? assente : dichiarata)
        .replace(/^titolo: .*$/m, `titolo: La proposta di ${sigla} sulla sanità nei quartieri`)
        // la seconda citazione è l'unica senza sotto-questione: resta al PD
        .replace('  pagina: 8-9\n', id === 'pd' ? '  pagina: 8-9\n' : '  pagina: 8-9\n  sotto_questione: Personale sanitario\n');
      writeFileSync(join(contenuti, 'schede', '2022', id, 'sanita.md'), scheda);
    }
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
const sigleDelleSchede = (page: Page) => page.getByRole('article').locator('.sigla');
const scelta = (page: Page) => page.getByRole('region', { name: 'Partiti a confronto, fino a tre' });
const partito = (page: Page, sigla: string) => scelta(page).getByText(sigla, { exact: true });
const mappa = (page: Page) => page.getByRole('region', { name: 'Chi parla di cosa' });

test.describe('pagine per coppia, senza JavaScript', () => {
  test("dieci partiti danno 45 coppie, con gli slug in ordine alfabetico nell'indirizzo", () => {
    const pagine = readdirSync(join(copia.dist, 'confronto', 'sanita'), { withFileTypes: true })
      .filter((v) => v.isDirectory())
      .map((v) => v.name);
    expect(pagine).toHaveLength(45);
    // per sigla +Europa viene prima, per slug è l'ultimo
    expect(pagine).toContain('avs-piu-europa');
    expect(pagine).not.toContain('piu-europa-avs');
    expect(pagine).toContain('fi-futuro-nazionale');
  });

  test('un tema con meno di due schede pubblicate non ha confronti', () => {
    expect(readdirSync(join(copia.dist, 'confronto'))).toEqual(['sanita']);
  });

  test('nella pagina i partiti sono in ordine alfabetico per sigla', async ({ page }) => {
    await apri(page, '/confronto/sanita/avs-piu-europa/');
    await expect(page.getByText('+Europa e AVS a confronto')).toBeVisible();
    await expect(sigleDelleSchede(page)).toHaveText(['+Europa', 'AVS']);
    await expect(scelta(page).getByRole('listitem')).toHaveText(PARTITI.map(([, sigla]) => sigla));
  });

  test('la mappa è una griglia ristretta ai due partiti, anche su telefono', async ({ page }) => {
    await apri(page, '/confronto/sanita/avs-m5s/');
    await expect(mappa(page).getByText('Questione', { exact: true })).toBeVisible();
    const punti = page.getByRole('list', { name: 'Medicina territoriale: i partiti' }).getByRole('link');
    await expect(punti).toHaveCount(2);
    const questione = (await mappa(page).locator('summary', { hasText: 'Medicina territoriale' }).boundingBox())!;
    const punto = (await punti.first().boundingBox())!;
    expect(punto.x).toBeGreaterThanOrEqual(questione.x + questione.width - 1);
  });

  test('un partito della scelta porta ai confronti possibili, già aperti', async ({ page }) => {
    await apri(page, '/confronto/sanita/avs-m5s/');
    await partito(page, 'M5S').click();
    await expect(page).toHaveURL(url('/confronto/sanita/#con-avs'));
    await page.getByRole('link', { name: 'AVS con PD' }).click();
    await expect(page).toHaveURL(url('/confronto/sanita/avs-pd/'));
  });

  test('due partiti con lo stesso documento: la pagina lo dice, sopra le schede', async ({ page }) => {
    await apri(page, '/confronto/sanita/fdi-lega/');
    const frase = page.getByText('FdI e Lega hanno depositato lo stesso documento: le loro schede vengono da lì.');
    await expect(frase).toBeVisible();
    expect((await frase.boundingBox())!.y).toBeLessThan((await mappa(page).boundingBox())!.y);
    await page.goto(url('/confronto/sanita/avs-fdi/'));
    await expect(page.getByText('lo stesso documento')).toBeHidden();
  });

  test('senza JavaScript non promette un terzo partito', async ({ page }) => {
    await apri(page, '/confronto/sanita/avs-m5s/');
    await expect(page.getByRole('link', { name: 'Aggiungi un terzo partito' })).toHaveCount(0);
  });

  for (const larghezza of [320, 390, 900, 1280]) {
    test(`a ${larghezza}px le due colonne sono uguali e niente esce dallo schermo`, async ({ page }) => {
      await apri(page, '/confronto/sanita/avs-m5s/', larghezza);
      await senzaScorrimentoOrizzontale(page);
      await page.getByText(/^Leggi nel programma/).click();
      await senzaScorrimentoOrizzontale(page);
      const [a, b] = [(await page.getByRole('article').nth(0).boundingBox())!, (await page.getByRole('article').nth(1).boundingBox())!];
      expect(b.width).toBeCloseTo(a.width, 0);
      expect(b.y).toBeCloseTo(a.y, 0);
    });
  }
});

test.describe('terzo partito, con JavaScript', () => {
  test.use({ javaScriptEnabled: true });

  test("si aggiunge senza ricaricare la pagina, al suo posto nell'ordine alfabetico", async ({ page }) => {
    await apri(page, '/confronto/sanita/avs-m5s/');
    await page.evaluate(() => Object.assign(window, { stessaPagina: true }));
    await partito(page, 'Azione').click();
    await expect(sigleDelleSchede(page)).toHaveText(['AVS', 'Azione', 'M5S']);
    await expect(page).toHaveURL(url('/confronto/sanita/avs-m5s/?terzo=azione'));
    await expect(page.getByText('AVS, Azione e M5S a confronto')).toBeVisible();
    await expect(page).toHaveTitle('Sanità: AVS, Azione e M5S a confronto · elezio');
    expect(await page.evaluate(() => 'stessaPagina' in window)).toBe(true);
    await expect(partito(page, 'Azione'), 'il fuoco resta sulla scelta').toBeFocused();
  });

  test('entra anche nella mappa, e il suo punto apre il pop-up', async ({ page }) => {
    await apri(page, '/confronto/sanita/avs-m5s/');
    await expect(mappa(page).getByText('Altro nel tema')).toHaveCount(0);
    await partito(page, 'PD').click();
    await expect(page.getByRole('list', { name: 'Medicina territoriale: i partiti' }).getByRole('link')).toHaveCount(3);
    await expect(mappa(page).getByRole('link', { name: 'PD, Altro nel tema: ne parla. Apri' })).toBeVisible();
    await expect(mappa(page).getByRole('link', { name: /^(Azione|Lega)/ })).toHaveCount(0);

    await mappa(page).getByRole('link', { name: 'PD, Medicina territoriale: ne parla. Apri' }).click();
    const popUp = page.getByRole('dialog', { name: 'PD Medicina territoriale' });
    await expect(popUp.getByRole('figure')).toContainText('Apriremo una casa della salute in ogni quartiere');
    await popUp.getByRole('link', { name: 'Vai alla scheda completa' }).click();
    await expect(page.getByRole('heading', { name: 'La proposta di PD sulla sanità nei quartieri' })).toBeInViewport();
  });

  test('dopo un altro pop-up, "Vai alla scheda completa" resta nella pagina con il terzo partito', async ({ page }) => {
    await apri(page, '/confronto/sanita/avs-m5s/');
    await mappa(page).getByRole('link', { name: 'AVS, Medicina territoriale: ne parla. Apri' }).click();
    await page.getByRole('button', { name: 'Chiudi' }).click();
    await partito(page, 'PD').click();
    await mappa(page).getByRole('link', { name: 'PD, Medicina territoriale: ne parla. Apri' }).click();
    await page.getByRole('link', { name: 'Vai alla scheda completa' }).click();
    await expect(page).toHaveURL(url('/confronto/sanita/avs-m5s/?terzo=pd#scheda-2022-pd-sanita'));
    await expect(sigleDelleSchede(page)).toHaveText(['AVS', 'M5S', 'PD']);
  });

  test("con due tocchi rapidi e la rete lenta vale l'ultimo", async ({ page }) => {
    await apri(page, '/confronto/sanita/avs-m5s/');
    let rispondi = () => {};
    const attesa = new Promise<void>((r) => (rispondi = r));
    await page.route('**/temi/sanita/', async (r) => {
      await attesa;
      await r.fallback();
    });
    await partito(page, 'PD').click();
    await partito(page, 'Lega').click();
    rispondi();
    await expect(sigleDelleSchede(page)).toHaveText(['AVS', 'Lega', 'M5S']);
    await expect(page).toHaveURL(url('/confronto/sanita/avs-m5s/?terzo=lega'));
    await page.goBack();
    await expect(page).toHaveURL(url('/confronto/sanita/avs-m5s/'));
  });

  test('dice quali partiti hanno lo stesso documento, anche se uno è il terzo', async ({ page }) => {
    await apri(page, '/confronto/sanita/avs-fdi/');
    const frase = page.getByText('lo stesso documento');
    await partito(page, 'Lega').click();
    await expect(frase).toHaveText('FdI e Lega hanno depositato lo stesso documento: le loro schede vengono da lì.');
    await partito(page, 'Lega').click();
    await expect(frase).toBeHidden();
    await page.goto(url('/confronto/sanita/fdi-fi/?terzo=lega'));
    await expect(frase).toHaveText('FdI, FI e Lega hanno depositato lo stesso documento: le loro schede vengono da lì.');
  });

  test('una riga aperta della mappa e le citazioni aperte restano aperte', async ({ page }) => {
    await apri(page, '/confronto/sanita/avs-m5s/');
    await mappa(page).locator('summary', { hasText: 'Medicina territoriale' }).click();
    await page.getByRole('article').getByText(/^Leggi nel programma/).click();
    await partito(page, 'PD').click();
    await expect(mappa(page).getByRole('figure').filter({ visible: true })).toHaveCount(2);
    await expect(page.getByRole('article').first().getByRole('figure').filter({ visible: true })).toHaveCount(2);
  });

  test("l'indirizzo con il terzo partito si condivide", async ({ page }) => {
    await apri(page, '/confronto/sanita/avs-m5s/?terzo=piu-europa');
    await expect(sigleDelleSchede(page)).toHaveText(['+Europa', 'AVS', 'M5S']);
  });

  test('si toglie, e Indietro lo rimette', async ({ page }) => {
    await apri(page, '/confronto/sanita/avs-m5s/');
    await partito(page, 'PD').click();
    await expect(sigleDelleSchede(page)).toHaveCount(3);
    await partito(page, 'PD').click();
    await expect(sigleDelleSchede(page)).toHaveText(['AVS', 'M5S']);
    await expect(page).toHaveURL(url('/confronto/sanita/avs-m5s/'));
    await expect(mappa(page).getByText('Altro nel tema')).toHaveCount(0);
    await expect(page).toHaveTitle('Sanità: AVS e M5S a confronto · elezio');
    await page.goBack();
    await expect(sigleDelleSchede(page)).toHaveText(['AVS', 'M5S', 'PD']);
    await page.goBack();
    await expect(sigleDelleSchede(page)).toHaveText(['AVS', 'M5S']);
  });

  test('con tre partiti, togliere uno dei primi due porta alla coppia che resta', async ({ page }) => {
    await apri(page, '/confronto/sanita/avs-m5s/?terzo=piu-europa');
    await expect(sigleDelleSchede(page)).toHaveCount(3);
    await partito(page, 'M5S').click();
    await expect(page).toHaveURL(url('/confronto/sanita/avs-piu-europa/'));
    await expect(sigleDelleSchede(page)).toHaveText(['+Europa', 'AVS']);
  });

  test('con tre partiti non se ne aggiunge un quarto', async ({ page }) => {
    await apri(page, '/confronto/sanita/avs-m5s/?terzo=pd');
    await expect(sigleDelleSchede(page)).toHaveCount(3);
    await expect(scelta(page).getByRole('link', { disabled: true })).toHaveCount(7);
    await expect(page.getByRole('link', { name: 'Aggiungi un terzo partito' })).toBeHidden();
  });

  for (const terzo of ['avs', 'inventato', '%3Cimg%3E']) {
    test(`un terzo partito che non vale (${terzo}) si ignora e sparisce dall'indirizzo`, async ({ page }) => {
      await apri(page, `/confronto/sanita/avs-m5s/?terzo=${terzo}`);
      await expect(page).toHaveURL(url('/confronto/sanita/avs-m5s/'));
      await expect(sigleDelleSchede(page)).toHaveText(['AVS', 'M5S']);
    });
  }

  test('se la scheda non si carica la pagina lo dice e resta la coppia, e si può riprovare', async ({ page }) => {
    await apri(page, '/confronto/sanita/avs-m5s/');
    await page.route('**/temi/sanita/', (r) => r.abort());
    await partito(page, 'PD').click();
    await expect(page.getByRole('alert')).toHaveText('La scheda di PD non si è caricata. Riprova.');
    await expect(sigleDelleSchede(page)).toHaveText(['AVS', 'M5S']);
    await expect(page).toHaveURL(url('/confronto/sanita/avs-m5s/'));
    await page.unroute('**/temi/sanita/');
    await partito(page, 'PD').click();
    await expect(sigleDelleSchede(page)).toHaveCount(3);
    await expect(page.getByRole('alert')).toBeHidden();
  });

  test("se un indirizzo condiviso non si carica, riprovare non aggiunge un passo alla cronologia", async ({ page }) => {
    await apri(page, '/confronto/sanita/avs-m5s/');
    await page.route('**/temi/sanita/', (r) => r.abort());
    await page.goto(url('/confronto/sanita/avs-m5s/?terzo=pd'));
    await expect(page.getByRole('alert')).toBeVisible();
    const passi = await page.evaluate(() => history.length);
    await page.unroute('**/temi/sanita/');
    await partito(page, 'PD').click();
    await expect(sigleDelleSchede(page)).toHaveCount(3);
    expect(await page.evaluate(() => history.length)).toBe(passi);
  });

  for (const larghezza of [320, 390, 900, 1280]) {
    test(`a ${larghezza}px tre schede ${larghezza < 900 ? 'si impilano' : 'stanno affiancate'}, larghe uguali`, async ({ page }) => {
      await apri(page, '/confronto/sanita/avs-m5s/?terzo=azione', larghezza);
      await expect(sigleDelleSchede(page)).toHaveCount(3);
      await senzaScorrimentoOrizzontale(page);
      const r = await page.getByRole('article').evaluateAll((e) => e.map((x) => x.getBoundingClientRect().toJSON() as DOMRect));
      const [a, b, c] = r as [DOMRect, DOMRect, DOMRect];
      expect(Math.max(...r.map((x) => x.width)) - Math.min(...r.map((x) => x.width))).toBeLessThan(1);
      if (larghezza < 900) {
        expect(b.top).toBeGreaterThanOrEqual(a.bottom);
        expect(c.top).toBeGreaterThanOrEqual(b.bottom);
      } else {
        expect(b.top).toBeCloseTo(a.top, 0);
        expect(c.left).toBeGreaterThanOrEqual(b.right);
      }
    });
  }
});
