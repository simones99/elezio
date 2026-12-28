import { expect, test } from '@playwright/test';
import { CSP_DEL_SITO, senzaScorrimentoOrizzontale } from './aiuti';

// Mappa "chi parla di cosa" della pagina tema (#45, DESIGN.md, "Mappa") sui
// contenuti di prova: in Sanità Alfa ha una citazione su Medicina territoriale
// e una senza sotto-questione, Beta ha una posizione assente, Gamma è una bozza.

const CASA_DELLA_SALUTE = '«Apriremo una casa della salute in ogni quartiere con almeno dieci medici di base.»';
const NESSUNA_PROPOSTA = 'Nel programma non abbiamo trovato una proposta su questa questione.';

test.describe('senza JavaScript', () => {
  test('ha una riga per sotto-questione e "Altro nel tema", con un segno per ogni partito pubblicato', async ({ page }) => {
    await page.goto('/temi/sanita/');
    const mappa = page.getByRole('region', { name: 'Chi parla di cosa' });
    await expect(mappa.locator('summary')).toHaveText([
      "Finanziamento del SSN e liste d'attesa",
      'Medicina territoriale',
      'Personale sanitario',
      'Salute mentale',
      'Pubblico e privato convenzionato',
      'Altro nel tema',
    ]);
    await expect(mappa.getByRole('link', { name: 'Alfa, Medicina territoriale: ne parla. Apri' })).toBeVisible();
    await expect(mappa.getByRole('link', { name: 'Beta, Medicina territoriale: nessuna proposta. Apri' })).toBeVisible();
    await expect(mappa.getByRole('link', { name: 'Alfa, Altro nel tema: ne parla. Apri' })).toBeVisible();
    await expect(mappa.getByRole('link', { name: /^Beta, Altro nel tema/ })).toHaveCount(0);
    await expect(mappa.getByRole('img', { name: 'Beta, Altro nel tema: niente da segnare' })).toBeVisible();
    await expect(mappa).not.toContainText('Gamma');
    await expect(mappa.getByText('ne parla', { exact: true })).toBeVisible();
    await expect(mappa.getByText('nessuna proposta', { exact: true })).toBeVisible();
  });

  test('sta sopra le schede', async ({ page }) => {
    await page.goto('/temi/sanita/');
    const mappa = await page.getByRole('region', { name: 'Chi parla di cosa' }).boundingBox();
    const scheda = await page.getByRole('article').first().boundingBox();
    expect(mappa!.y + mappa!.height).toBeLessThanOrEqual(scheda!.y);
  });

  test('il tocco sulla questione apre la riga: le parole dei partiti al posto dei punti', async ({ page }) => {
    await page.goto('/temi/sanita/');
    const mappa = page.getByRole('region', { name: 'Chi parla di cosa' });
    const punto = mappa.getByRole('link', { name: 'Alfa, Medicina territoriale: ne parla. Apri' });
    await expect(mappa.getByText(CASA_DELLA_SALUTE)).toBeHidden();

    await mappa.getByText('Medicina territoriale', { exact: true }).click();
    await expect(mappa.getByText(CASA_DELLA_SALUTE)).toBeVisible();
    await expect(mappa.getByText('Programma Alfa 2022').first()).toBeVisible();
    await expect(mappa.getByRole('link', { name: 'p. 7' })).toHaveAttribute('href', 'https://example.org/alfa/programma.pdf#page=7');
    await expect(mappa.getByText(NESSUNA_PROPOSTA).filter({ visible: true })).toHaveCount(1);
    await expect(mappa.getByRole('link', { name: 'Controlla tu: apri il programma' })).toHaveAttribute('href', 'https://example.org/beta/programma.pdf');
    await expect(punto).toBeHidden();
    const tagliate = await mappa.locator('.parole .sigla').evaluateAll((e) => e.filter((x) => x.getBoundingClientRect().left < 20).length);
    expect(tagliate, 'sigle fuori dal margine della pagina').toBe(0);
    await senzaScorrimentoOrizzontale(page);
  });

  test('nella riga "Altro nel tema" un partito che non tratta il tema non risulta averne parlato', async ({ page }) => {
    await page.goto('/temi/sanita/');
    const mappa = page.getByRole('region', { name: 'Chi parla di cosa' });
    await mappa.getByText('Altro nel tema', { exact: true }).click();
    await expect(mappa.getByText('Il programma non tratta il tema.').filter({ visible: true })).toHaveCount(1);
    await expect(mappa.getByText("Nient'altro su questo tema.")).toHaveCount(0);
  });

  test('il tocco su un punto porta alle parole di quel partito, nella riga aperta', async ({ page }) => {
    await page.goto('/temi/sanita/');
    const mappa = page.getByRole('region', { name: 'Chi parla di cosa' });
    await mappa.getByRole('link', { name: 'Alfa, Medicina territoriale: ne parla. Apri' }).click();
    await expect(mappa.getByText(CASA_DELLA_SALUTE)).toBeVisible();
    await expect(mappa.getByText(CASA_DELLA_SALUTE)).toBeInViewport();
  });

  test('un tema senza schede pubblicate non ha la mappa', async ({ page }) => {
    await page.goto('/temi/ambiente/');
    await expect(page.getByRole('region', { name: 'Chi parla di cosa' })).toHaveCount(0);
  });

  for (const larghezza of [320, 390]) {
    test(`a ${larghezza}px sta nello schermo e ogni punto si tocca su almeno 44px`, async ({ page }) => {
      await page.setViewportSize({ width: larghezza, height: 844 });
      await page.goto('/temi/sanita/');
      await senzaScorrimentoOrizzontale(page);
      const piccoli = await page
        .getByRole('region', { name: 'Chi parla di cosa' })
        .locator('a, summary')
        .evaluateAll((e) => e.map((x) => x.getBoundingClientRect()).filter((r) => r.width > 0 && (r.width < 44 || r.height < 44)).length);
      expect(piccoli).toBe(0);
    });
  }

  test('da 900px è una griglia, con i contrassegni in testa e i punti sulla riga della questione', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/temi/sanita/');
    const mappa = page.getByRole('region', { name: 'Chi parla di cosa' });
    await expect(mappa.getByText('Questione', { exact: true })).toBeVisible();
    const questione = (await mappa.locator('summary', { hasText: 'Salute mentale' }).boundingBox())!;
    const punto = (await mappa.getByRole('link', { name: /^Alfa, Salute mentale/ }).boundingBox())!;
    expect(punto.x).toBeGreaterThanOrEqual(questione.x + questione.width - 1);
    expect(Math.abs(punto.y + punto.height / 2 - (questione.y + questione.height / 2))).toBeLessThan(4);
  });
});

test.describe('con JavaScript', () => {
  test.use({ javaScriptEnabled: true });

  // Con la CSP che va online: uno script inline si fermerebbe qui.
  test.beforeEach(async ({ page }) => {
    await page.route('**/temi/**', async (r) => {
      const risposta = await r.fetch();
      await r.fulfill({ response: risposta, headers: { ...risposta.headers(), 'content-security-policy': CSP_DEL_SITO } });
    });
    await page.goto('/temi/sanita/');
  });

  test('il tocco su un punto apre il pop-up con le citazioni di quel partito su quella questione', async ({ page }) => {
    const punto = page.getByRole('link', { name: 'Alfa, Medicina territoriale: ne parla. Apri' });
    await punto.click();
    const popUp = page.getByRole('dialog', { name: 'Medicina territoriale' });
    await expect(popUp).toBeVisible();
    await expect(popUp).toContainText('Alfa');
    await expect(popUp.getByRole('figure')).toHaveCount(1);
    await expect(popUp.getByRole('figure')).toContainText(CASA_DELLA_SALUTE);
    await expect(popUp.getByRole('figure')).toContainText('Programma Alfa 2022');
    await expect(popUp.getByRole('link', { name: 'p. 7' })).toHaveAttribute('href', 'https://example.org/alfa/programma.pdf#page=7');
    await expect(punto, 'la riga sotto resta chiusa').toBeVisible();
    await expect(page).toHaveURL('/temi/sanita/');
  });

  test('il tocco su un cerchio vuoto apre lo stesso pop-up, con il link al programma', async ({ page }) => {
    await page.getByRole('link', { name: 'Beta, Salute mentale: nessuna proposta. Apri' }).click();
    const popUp = page.getByRole('dialog', { name: 'Salute mentale' });
    await expect(popUp).toContainText('Beta');
    await expect(popUp).toContainText(NESSUNA_PROPOSTA);
    await expect(popUp.getByRole('figure')).toHaveCount(0);
    await expect(popUp.getByRole('link', { name: 'Controlla tu: apri il programma' })).toHaveAttribute('href', 'https://example.org/beta/programma.pdf');
  });

  test('aperto su un altro punto, il pop-up non tiene niente del punto di prima', async ({ page }) => {
    const popUp = page.getByRole('dialog');
    await page.getByRole('link', { name: 'Alfa, Medicina territoriale: ne parla. Apri' }).click();
    await popUp.getByRole('button', { name: 'Chiudi' }).click();
    await page.getByRole('link', { name: 'Beta, Salute mentale: nessuna proposta. Apri' }).click();
    await expect(popUp).not.toContainText('Alfa');
    await expect(popUp.getByRole('figure')).toHaveCount(0);
  });

  test('si chiude con il bottone, con Esc e toccando il velo, e il fuoco torna sul punto', async ({ page }) => {
    const punto = page.getByRole('link', { name: 'Alfa, Medicina territoriale: ne parla. Apri' });
    const popUp = page.getByRole('dialog');
    const modi = [
      () => popUp.getByRole('button', { name: 'Chiudi' }).click(),
      () => page.keyboard.press('Escape'),
      () => page.mouse.click(10, 10),
    ];
    for (const chiudi of modi) {
      await punto.click();
      await expect(popUp).toBeVisible();
      await chiudi();
      await expect(popUp).toBeHidden();
      await expect(punto).toBeFocused();
    }
  });

  // Lo script è un modulo: su una rete lenta arriva dopo i punti, che nel frattempo sono link alla riga.
  test.describe('un punto toccato prima che arrivi lo script', () => {
    test.beforeEach(async ({ page }) => {
      let arriva = () => {};
      const attesa = new Promise<void>((r) => (arriva = r));
      await page.route('**/_astro/*.js', async (r) => {
        await attesa;
        await r.continue();
      });
      await page.goto('/temi/sanita/?da=prova', { waitUntil: 'commit' });
      await page.getByRole('link', { name: 'Alfa, Medicina territoriale: ne parla. Apri' }).click();
      await expect(page).toHaveURL(/#mappa-/);
      await expect(page.getByRole('dialog')).toBeHidden();
      arriva();
    });

    test('apre lo stesso il pop-up, e alla chiusura la pagina è come prima del tocco', async ({ page }) => {
      const popUp = page.getByRole('dialog', { name: 'Medicina territoriale' });
      await expect(popUp).toBeVisible();
      await expect(popUp.getByRole('figure')).toContainText(CASA_DELLA_SALUTE);
      await expect(page, 'ricaricare non riapre il pop-up').toHaveURL('/temi/sanita/?da=prova');
      await page.keyboard.press('Escape');
      const punto = page.getByRole('link', { name: 'Alfa, Medicina territoriale: ne parla. Apri' });
      await expect(punto, 'la riga sotto resta chiusa').toBeVisible();
      await expect(punto).toBeInViewport();
      await expect(punto).toBeFocused();
    });

    test('"Vai alla scheda completa" porta alla scheda e ci resta', async ({ page }) => {
      await page.getByRole('link', { name: 'Vai alla scheda completa' }).click();
      await expect(page.getByRole('dialog')).toBeHidden();
      await page.waitForLoadState();
      await expect(page.getByRole('article').filter({ hasText: 'Alfa' }).getByRole('heading', { level: 2 })).toBeInViewport();
    });
  });

  test('un tocco dentro il pop-up non lo chiude', async ({ page }) => {
    await page.getByRole('link', { name: 'Alfa, Medicina territoriale: ne parla. Apri' }).click();
    await page.getByRole('dialog').getByText(CASA_DELLA_SALUTE).click();
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('"Vai alla scheda completa" chiude il pop-up e porta alla scheda del partito', async ({ page }) => {
    await page.getByRole('link', { name: 'Beta, Salute mentale: nessuna proposta. Apri' }).click();
    await page.getByRole('link', { name: 'Vai alla scheda completa' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page).toHaveURL('/temi/sanita/#scheda-2022-beta-sanita');
    await expect(page.getByRole('article').filter({ hasText: 'Beta' }).getByRole('heading', { level: 2 })).toBeInViewport();
  });

  test('su telefono è un foglio in basso a tutta larghezza, su schermo largo una finestra centrata', async ({ page }) => {
    const punto = page.getByRole('link', { name: 'Alfa, Medicina territoriale: ne parla. Apri' });
    const popUp = page.getByRole('dialog');
    // la salita dura 0,34 secondi: si aspetta che il foglio sia fermo
    const riquadro = async () => {
      await popUp.evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)));
      return (await popUp.boundingBox())!;
    };
    await punto.click();
    const foglio = await riquadro();
    expect(foglio.x).toBe(0);
    expect(foglio.width).toBe(390);
    expect(foglio.y + foglio.height).toBeCloseTo(844, 0);
    expect(foglio.height).toBeLessThanOrEqual(844 * 0.86 + 1);
    await senzaScorrimentoOrizzontale(page);
    await page.keyboard.press('Escape');

    await page.setViewportSize({ width: 1280, height: 900 });
    await punto.click();
    const finestra = await riquadro();
    expect(finestra.width).toBe(560);
    expect(finestra.x).toBeCloseTo((1280 - 560) / 2, 0);
    expect(finestra.y).toBeGreaterThan(100);
  });
});
