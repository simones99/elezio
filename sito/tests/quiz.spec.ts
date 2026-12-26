import { expect, test, type Page } from '@playwright/test';
import { CSP_DEL_QUIZ, CSP_DEL_SITO } from './aiuti';
import { REGOLE_QUIZ } from '../src/lib/quiz/regole';

// /quiz/ sui contenuti del quiz di prova (tests/contenuti-quiz, terzo server di
// playwright.config.ts): 24 affermazioni pubblicabili, Open Election Compass
// self-hostato, calcolo nel browser, niente salvato e niente inviato.
const QUIZ = 'http://localhost:4331';

const INTRODUZIONE =
  'Il quiz confronta le tue risposte con i programmi depositati per le politiche 2022. ' +
  'Le affermazioni toccano tutti i 12 temi. ' +
  "Per ogni affermazione scegli d'accordo, neutro o in disaccordo, oppure saltala. Non è un consiglio di voto.";
const FORMULA =
  '2 punti se la tua risposta coincide con quella del partito, 1 se una delle due è neutra, 0 se sono opposte. ' +
  'Le affermazioni che segni come importanti valgono doppio, quelle saltate non contano. ' +
  'Per un partito non contano neanche le affermazioni di cui il suo programma non parla. ' +
  "L'affinità è la percentuale sul massimo che quel partito può raggiungere sulle affermazioni che restano.";

test.describe('con JavaScript', () => {
  test.use({ baseURL: QUIZ, javaScriptEnabled: true });

  /** Richieste, errori in console e avvisi di vue-i18n durante il test. */
  function osserva(page: Page) {
    const richieste: string[] = [];
    const errori: string[] = [];
    page.on('request', (r) => richieste.push(`${r.method()} ${r.url()}`));
    page.on('pageerror', (e) => errori.push(e.message));
    page.on('console', (m) => {
      // un messaggio che vue-i18n non sa compilare finisce qui (escape mancante)
      if (m.type() === 'error' || /compil/i.test(m.text())) errori.push(m.text());
    });
    return { richieste, errori };
  }

  /**
   * Il testo della pagina, anche quello nascosto (menu chiuso) e le etichette per
   * lo screen reader, senza gli script: quello della lingua contiene il file
   * italiano originale di Open Election Compass.
   */
  async function testoDellaPagina(page: Page): Promise<string> {
    return page.evaluate(() => {
      const parti: string[] = [];
      const visita = (nodo: Node) => {
        if (nodo.nodeType === Node.TEXT_NODE) parti.push(nodo.textContent ?? '');
        if (!(nodo instanceof Element)) return;
        if (['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT'].includes(nodo.tagName)) return;
        for (const nome of ['aria-label', 'aria-roledescription', 'title', 'alt', 'placeholder']) {
          const valore = nodo.getAttribute(nome);
          if (valore) parti.push(valore);
        }
        nodo.childNodes.forEach(visita);
      };
      visita(document.body);
      return parti.join(' ');
    });
  }

  test('carica Open Election Compass con titolo, introduzione e le 24 affermazioni pubblicabili', async ({ page }) => {
    const { errori } = osserva(page);
    await page.goto('/quiz/');
    await expect(page.getByText('Quiz sui programmi').first()).toBeVisible();
    await expect(page.getByText('Politiche 2022').first()).toBeVisible();
    await expect(page.getByText(INTRODUZIONE)).toBeAttached();
    // le affermazioni compaiono una alla volta: la prima dice quante sono
    await expect(page.getByText('Affermazione 1 / 24', { exact: false })).toBeVisible();
    await expect(page.getByText('Dichiarazione 1 / 24', { exact: false })).toHaveCount(0);
    await expect(page.getByText('Affermazione di prova 1: una regola finta sul tema Fisco e conti pubblici.')).toBeAttached();
    expect(await testoDellaPagina(page)).not.toMatch(/dichiaraz/i);
    // la bozza resta fuori, e con lei il partito con il solo documento programmatico
    expect(await page.content()).not.toContain('Affermazione in bozza di prova');
    expect(await page.content()).not.toContain('Epsilon');
    expect(errori).toEqual([]);
  });

  test('completa il quiz e calcola il risultato nel browser, senza salvare né inviare nulla', async ({ page, context }) => {
    const { richieste, errori } = osserva(page);
    // Ogni scrittura in localStorage e sessionStorage, anche se poi cancellata: il
    // bundle contiene useStorage di VueUse e le impostazioni di Vue devtools.
    await page.addInitScript(() => {
      const scritture: string[] = [];
      (window as unknown as { scritture: string[] }).scritture = scritture;
      for (const metodo of ['setItem', 'removeItem', 'clear'] as const) {
        const originale = Storage.prototype[metodo] as (...a: unknown[]) => unknown;
        Storage.prototype[metodo] = function (this: Storage, ...argomenti: unknown[]) {
          scritture.push(`${metodo} ${String(argomenti[0] ?? '')}`);
          return originale.apply(this, argomenti);
        } as never;
      }
    });
    await page.goto('/quiz/');

    for (let i = 0; i < 24; i++) {
      const tesi = page.locator(`[data-section="thesis-${i}"]`);
      await tesi.getByRole('checkbox', { name: /^D'accordo/ }).click();
    }

    const partiti = page.locator('[data-section="party"]');
    await expect(partiti.getByText("L'elenco è in ordine alfabetico.", { exact: false })).toBeVisible();
    for (const nome of ['Partito Alfa di prova', 'Partito Beta di prova', 'Delta, Gamma']) {
      await partiti.getByRole('checkbox', { name: new RegExp(nome) }).click();
    }
    await partiti.getByRole('button', { name: 'Fatto' }).click();

    // Le stringhe sbagliate del file italiano di Open Election Compass restano nello
    // script della lingua, ma non si vedono: le sostituisce languages[].overwrites.

    // Alfa è d'accordo 16 volte su 24, Beta 8, Gamma e Delta 12: con tutte le risposte «D'accordo»
    const risultato = page.locator('[data-section="match"]');
    await expect(risultato.getByText(FORMULA)).toBeVisible();
    const affinita = (partito: string, percentuale: number) =>
      risultato.getByRole('img', { name: `La tua corrispondenza con il partito '${partito}' e del ${percentuale} %` });
    await expect(affinita('Partito Alfa di prova', 67)).toBeVisible();
    await expect(affinita('Delta, Gamma', 50)).toBeVisible();
    await expect(affinita('Partito Beta di prova', 33)).toBeVisible();

    // la citazione con { } @ | % $ arriva intatta attraverso vue-i18n
    await expect(
      page.getByText('«Scriveteci a fisco@alfa.example: aliquota al 15% {fissa} | senza $ eccezioni.» (Programma 2022, pp. 1-2)'),
    ).toBeAttached();

    // Le stringhe sbagliate del file italiano di Open Election Compass restano nello
    // script della lingua, ma non arrivano nella pagina: le sostituisce
    // languages[].overwrites. Controllato dopo risultato e confronto.
    await expect(page.locator('[data-section="compare"]')).toBeAttached();
    expect(await testoDellaPagina(page)).not.toMatch(/Selezione le parti|Tinei|Favorevole|Neutrale|Respint|dichiaraz/i);

    // niente salvato: né cookie, né storage, né IndexedDB, né cache
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => (window as unknown as { scritture: string[] }).scritture)).toEqual([]);
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
    expect(await page.evaluate(async () => (await indexedDB.databases()).length)).toBe(0);
    expect(await page.evaluate(async () => (await caches.keys()).length)).toBe(0);
    // niente inviato: solo letture dal sito stesso
    expect(richieste.filter((r) => !r.startsWith(`GET ${QUIZ}/`))).toEqual([]);
    expect(errori).toEqual([]);
  });

  // #52: l'aggancio allo store di Open Election Compass è un interno non
  // documentato (docs/quiz.md, «Evento "quiz completato"»). Se un aggiornamento
  // del bundle lo rompe, questo test lo dice. Qui GoatCounter è finto: quello
  // vero si carica solo in produzione.
  test('alla fine del quiz parte un solo evento «quiz-completato», senza risposte né risultato', async ({ page }) => {
    const { errori } = osserva(page);
    await page.addInitScript(() => {
      const conteggi: unknown[] = [];
      Object.assign(window, { conteggi, goatcounter: { count: (dati: unknown) => conteggi.push(dati) } });
    });
    const conteggi = () => page.evaluate(() => (window as unknown as { conteggi: unknown[] }).conteggi);
    await page.goto('/quiz/');

    for (let i = 0; i < 24; i++) {
      await page.locator(`[data-section="thesis-${i}"]`).getByRole('checkbox', { name: /^D'accordo/ }).click();
    }
    const partiti = page.locator('[data-section="party"]');
    for (const nome of ['Partito Alfa di prova', 'Partito Beta di prova']) {
      await partiti.getByRole('checkbox', { name: new RegExp(nome) }).click();
    }
    // risposte date e partiti scelti, ma il risultato non c'è ancora
    expect(await conteggi()).toEqual([]);

    await partiti.getByRole('button', { name: 'Fatto' }).click();
    const risultato = page.locator('[data-section="match"]');
    await expect(risultato.getByRole('img', { name: /Partito Alfa di prova/ })).toBeVisible();
    expect(await conteggi()).toEqual([{ path: 'quiz-completato', event: true }]);

    // guardare il confronto e cambiare un partito non conta un secondo quiz
    await expect(page.locator('[data-section="compare"]')).toBeAttached();
    await partiti.getByRole('checkbox', { name: /Delta, Gamma/ }).click();
    expect(await conteggi()).toEqual([{ path: 'quiz-completato', event: true }]);
    expect(errori).toEqual([]);
  });
});

// Le CSP di public/_headers (aiuti.ts), quelle che vanno online. Open Election
// Compass 2.0.0-alpha.5 compila nel browser il template di Vue e i messaggi di
// vue-i18n con `new Function`: senza 'unsafe-eval' non parte, e senza patch del
// bundle non si evita. Per questo /quiz/ ha una CSP sua (docs/stack.md).

test.describe('con la CSP', () => {
  test.use({ baseURL: QUIZ, javaScriptEnabled: true });

  async function conCsp(page: Page, csp: string) {
    const errori: string[] = [];
    page.on('pageerror', (e) => errori.push(e.message));
    // una risorsa bloccata dalla CSP non lancia errori: lo dice solo la console
    page.on('console', (m) => {
      if (/Content Security Policy/i.test(m.text())) errori.push(m.text());
    });
    await page.route('**/quiz/', async (r) => {
      const risposta = await r.fetch();
      await r.fulfill({ response: risposta, headers: { ...risposta.headers(), 'content-security-policy': csp } });
    });
    await page.goto('/quiz/');
    return errori;
  }

  test("del quiz, con 'unsafe-eval', Open Election Compass funziona", async ({ page }) => {
    const errori = await conCsp(page, CSP_DEL_QUIZ);
    const prima = page.locator('[data-section="thesis-0"]');
    await expect(prima.getByRole('checkbox', { name: /^D'accordo/ })).toBeVisible();
    await expect(prima.getByRole('checkbox', { name: /^Neutro/ })).toBeVisible();
    await expect(prima.getByRole('checkbox', { name: /^In disaccordo/ })).toBeVisible();
    expect(errori).toEqual([]);
  });

  test("del resto del sito, senza 'unsafe-eval', Open Election Compass non parte", async ({ page }) => {
    const errori = await conCsp(page, CSP_DEL_SITO);
    await expect.poll(() => errori.join(' ')).toContain('unsafe-eval');
    await expect(page.getByRole('checkbox', { name: /^D'accordo/ })).toHaveCount(0);
  });
});

test.describe('senza JavaScript', () => {
  test.use({ baseURL: QUIZ });

  test('dice che il quiz ha bisogno di JavaScript e porta ai temi', async ({ page }) => {
    await page.goto('/quiz/');
    // getByText non guarda dentro <noscript>: si cerca per classe
    const avviso = page.locator('.senza-script');
    await expect(avviso).toBeVisible();
    await expect(avviso).toContainText('Il quiz funziona solo con JavaScript attivo.');
    await expect(avviso.locator('a')).toHaveText('Leggi i programmi per tema');
    await expect(avviso.locator('a')).toHaveAttribute('href', '/');
  });
});

// Il server dei contenuti di prova (tests/contenuti-prova) non ha affermazioni.
test(`sotto le ${REGOLE_QUIZ.minimoAffermazioni} affermazioni il quiz è sospeso e Open Election Compass non si carica`, async ({ page }) => {
  await page.goto('/quiz/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Quiz sospeso');
  await expect(page.getByText(`almeno ${REGOLE_QUIZ.minimoAffermazioni} affermazioni verificate`)).toBeVisible();
  expect(await page.locator('script[src*="open-election-compass"]').count()).toBe(0);
  expect(await page.locator('#open-election-compass').count()).toBe(0);
});
