import { expect, test } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import sharp from 'sharp';
import { GOATCOUNTER } from '../src/lib/progetto';
import {
  anteprimaComposta,
  conPiuSpaziatura,
  costruisci,
  lettereFuoriDa,
  lettereIlleggibili,
  ORIGINE_DELLA_BUILD,
  paroleSpezzate,
  senzaScorrimentoOrizzontale,
  serviLaBuild,
} from './aiuti';

// Controlli sulla build di produzione dei contenuti veri (../contenuti), con
// ELEZIO_PRODUZIONE=1 come su Cloudflare Pages: una sola per tutto il file.

let sito: ReturnType<typeof costruisci>;
let dist: string;

test.beforeAll(() => {
  test.setTimeout(180_000);
  sito = costruisci(undefined, { ELEZIO_PRODUZIONE: '1' });
  dist = sito.dist;
  expect(sito.riuscita, sito.uscita).toBe(true);
});

test.afterAll(() => sito.pulisci());

// Le affermazioni di prova (tests/contenuti-quiz) non entrano nella build di
// produzione, che legge solo ../contenuti. Con i contenuti veri di oggi il quiz
// 2022 ha meno di 10 affermazioni pubblicabili: /quiz/ è sospeso e non carica
// Open Election Compass.
test('la build sui contenuti veri ha il quiz sospeso e nessuna affermazione di prova', () => {
  const quiz = readFileSync(join(dist, 'quiz', 'index.html'), 'utf8');
  expect(quiz).toContain('Quiz sospeso');
  expect(quiz).not.toContain('open-election-compass-2.0.0-alpha.5.umd.min.js');
  expect(quiz).not.toContain('id="config"');

  const diProva = readdirSync('tests/contenuti-quiz/quiz/2022')
    .map((f) => readFileSync(join('tests/contenuti-quiz/quiz/2022', f), 'utf8').match(/^testo: '?(.*?)'?$/m)?.[1])
    .filter((t): t is string => Boolean(t));
  expect(diProva.length).toBeGreaterThanOrEqual(20);
  const generati = readdirSync(dist, { recursive: true, encoding: 'utf8' }).filter((f) => /\.(html|json|js|txt)$/.test(f));
  for (const f of generati) {
    if (f.startsWith('vendor')) continue; // Open Election Compass, invariato
    const testo = readFileSync(join(dist, f), 'utf8');
    for (const t of diProva) expect(testo, `${f} contiene un'affermazione di prova`).not.toContain(t);
    expect(testo, `${f} contiene un partito di prova`).not.toMatch(/Partito (Alfa|Beta|Gamma|Delta|Epsilon) di prova/);
  }
});

// #52: GoatCounter conta le visite di ogni pagina, anche di /quiz/, dove serve
// all'evento «quiz-completato». Finché il sito non ha un codice non si carica.
test('ogni pagina della build di produzione carica GoatCounter una volta sola, con il codice del sito', () => {
  const pagine = readdirSync(dist, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.html'));
  expect(pagine.length).toBeGreaterThan(100);
  const atteso = GOATCOUNTER
    ? [`<script data-goatcounter="https://${GOATCOUNTER}.goatcounter.com/count" async src="/vendor/goatcounter-count.v5.js"></script>`]
    : [];
  for (const f of pagine) {
    const script = readFileSync(join(dist, f), 'utf8').match(/<script[^>]*goatcounter[^>]*><\/script>/g) ?? [];
    expect(script, f).toEqual(atteso);
  }
});

// Lo script vero, con la CSP che va online: `serviLaBuild` risponde anche al
// posto di GoatCounter, così il test non esce in rete.
test.describe('GoatCounter nel browser', () => {
  test.use({ javaScriptEnabled: true });
  test.skip(!GOATCOUNTER, 'GoatCounter non è collegato');

  test('aprire una pagina manda un solo conteggio al codice del sito, senza cookie e senza violare la CSP', async ({ page, context }) => {
    const console_: string[] = [];
    page.on('console', (m) => console_.push(m.text()));
    page.on('pageerror', (e) => console_.push(e.message));
    const fuori: string[] = [];
    page.on('request', (r) => {
      if (!r.url().startsWith(ORIGINE_DELLA_BUILD)) fuori.push(r.url());
    });
    await serviLaBuild(page, dist);
    await page.goto(`${ORIGINE_DELLA_BUILD}/temi/sanita/`);

    await expect.poll(() => fuori.length).toBe(1);
    const conteggio = new URL(fuori[0]!);
    expect(conteggio.origin + conteggio.pathname).toBe(`https://${GOATCOUNTER}.goatcounter.com/count`);
    expect(conteggio.searchParams.get('p')).toBe('/temi/sanita/');
    // quello che parte: pagina, provenienza, titolo, schermo, segno di browser automatico
    expect([...conteggio.searchParams.keys()].sort()).toEqual(['b', 'p', 'rnd', 's', 't']);
    expect(console_.filter((m) => /Content Security Policy|goatcounter/i.test(m))).toEqual([]);
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
  });
});

// #49: l'elenco porta alle pagine di tutti i partiti in perimetro, ognuna con le
// schede pubblicate. Futuro Nazionale non ha un documento per il 2022 (#42).
test('ogni partito ha la sua pagina, con le 12 schede se ha un documento per il 2022', () => {
  const elenco = readFileSync(join(dist, 'partiti', 'index.html'), 'utf8');
  const partiti = [...elenco.matchAll(/href="\/partiti\/([^/"]+)\/"/g)].map((m) => m[1]!);
  expect(partiti).toEqual(['piu-europa', 'avs', 'azione', 'fdi', 'fi', 'futuro-nazionale', 'iv', 'lega', 'm5s', 'pd']);
  for (const id of partiti) {
    const pagina = readFileSync(join(dist, 'partiti', id, 'index.html'), 'utf8');
    expect(pagina.match(/<article/g)?.length ?? 0, id).toBe(id === 'futuro-nazionale' ? 0 : 12);
    expect(pagina.includes('non ha un documento per le politiche 2022'), id).toBe(id === 'futuro-nazionale');
  }
});

// Parità anche nel peso: il contrassegno di Futuro Nazionale è un SVG da 234 KB,
// gli altri sono PNG da 100px del Ministero (contenuti/partiti/loghi/README.md).
test('ogni contrassegno arriva al lettore a 100px e sotto i 10 KB', async () => {
  const elenco = readFileSync(join(dist, 'partiti', 'index.html'), 'utf8');
  const contrassegni = [...elenco.matchAll(/<img src="([^"]+)"/g)].map((m) => m[1]!);
  expect(contrassegni).toHaveLength(10);
  for (const percorso of contrassegni) {
    const immagine = readFileSync(join(dist, percorso));
    const { width, height } = await sharp(immagine).metadata();
    expect.soft([width, height], percorso).toEqual([100, 100]);
    expect.soft(immagine.length, percorso).toBeLessThanOrEqual(10_000);
  }
});

// La sitemap elenca le pagine a mano (src/pages/sitemap.xml.ts): questo test
// ferma chi ne aggiunge una e la dimentica.
test('la sitemap ha tutte le pagine costruite, con il loro URL canonico, tranne la 404 e il quiz sospeso', () => {
  const canonici = readdirSync(dist, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.html') && f !== '404.html' && f !== join('quiz', 'index.html'))
    .map((f) => readFileSync(join(dist, f), 'utf8').match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? f);
  const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
  const elencati = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);

  expect([...elencati].sort()).toEqual(canonici.sort());
  expect(elencati.filter((url) => !/^https:\/\/elezio\.pages\.dev\/([a-z0-9-]+\/)*$/.test(url))).toEqual([]);
  expect(elencati).toContain('https://elezio.pages.dev/');
  expect(elencati).toContain('https://elezio.pages.dev/confronto/sanita/avs-m5s/');
});

// DESIGN.md, "Anteprime social": una per tema e una generica, e ogni pagina ne indica una che c'è.
test("ogni pagina indica un'anteprima social costruita, e i nomi dei 12 temi stanno nei margini", async () => {
  const anteprime = readdirSync(join(dist, 'anteprime')).sort();
  expect(anteprime).toEqual(
    ['ambiente', 'casa', 'elezio', 'europa', 'famiglia', 'fisco', 'giustizia', 'immigrazione', 'imprese', 'istituzioni', 'lavoro', 'sanita', 'scuola'].map(
      (nome) => `${nome}.png`,
    ),
  );
  const immagini = anteprime.map((f) => readFileSync(join(dist, 'anteprime', f)));
  expect(new Set(immagini.map((png) => png.toString('base64'))).size, 'due anteprime uguali').toBe(13);
  for (const [i, png] of immagini.entries()) await anteprimaComposta(png, anteprime[i]!.replace('.png', ''));

  const pagine = readdirSync(dist, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.html'));
  const senza = pagine.filter((f) => {
    const immagine = readFileSync(join(dist, f), 'utf8').match(/property="og:image" content="https:\/\/elezio\.pages\.dev\/anteprime\/([^"]+)"/)?.[1];
    const tema = f.split(/[\\/]/).slice(0, 2);
    const attesa = tema[0] === 'temi' || tema[0] === 'confronto' ? `${tema[1]}.png` : 'elezio.png';
    return immagine !== attesa;
  });
  expect(senza).toEqual([]);
});

// DESIGN.md, "Peso e caricamento": 250 KB per l'intera pagina tema, font
// compresi. HTML, CSS e JavaScript contano compressi, come li manda il server.
test('ogni pagina tema sta nel budget di 250 KB, con la copertina più pesante per un telefono sotto gli 80', () => {
  const file = (percorso: string) => readFileSync(join(dist, percorso));
  const pesi = readdirSync(join(dist, 'temi')).map((tema) => {
    const html = file(`temi/${tema}/index.html`);
    const collegati = new Set([...html.toString().matchAll(/(?:src|href)="(\/_astro\/[^"]+)"/g)].map((m) => m[1]!));
    // I font stanno nel CSS, che Astro mette in parte in un file e in parte nella pagina.
    const css = [html, ...[...collegati].filter((f) => f.endsWith('.css')).map(file)];
    for (const testo of css) for (const m of testo.toString().matchAll(/url\(["']?(\/[^)"']+)/g)) collegati.add(m[1]!);
    // Della copertina il telefono scarica un file solo: conta il più pesante, il WebP di riserva.
    const copertina = [...html.toString().matchAll(/\/copertine\/[a-z-]+-telefono-\d+\.webp/g)].map((m) => m[0]);
    expect(copertina, `${tema} ha la copertina`).not.toHaveLength(0);
    const pesante = copertina.reduce((a, b) => (file(a).length > file(b).length ? a : b));
    expect(file(pesante).length, pesante).toBeLessThanOrEqual(80_000);
    collegati.add(pesante);
    expect([...collegati].filter((f) => f.endsWith('.woff2')), 'i due font contano nel peso').toHaveLength(2);
    const byte = [...collegati].reduce(
      (somma, f) => somma + (/\.(css|js|svg)$/.test(f) ? gzipSync(file(f)) : file(f)).length,
      gzipSync(html).length,
    );
    return { tema, kb: Math.round(byte / 1000) };
  });
  expect(pesi).toHaveLength(12);
  expect(pesi.filter((p) => p.kb > 250)).toEqual([]);
});

// DESIGN.md, «Home», "Peso": gli 8 fotogrammi insieme stanno negli 80 KB della copertina.
test('gli 8 fotogrammi della home stanno insieme negli 80 KB su telefono, e la pagina nei 250', () => {
  const html = readFileSync(join(dist, 'index.html'));
  const fotogrammi = new Set([...html.toString().matchAll(/\/copertine\/home-telefono-780-\d\.webp/g)].map((m) => m[0]));
  expect(fotogrammi.size).toBe(8);
  const immagini = [...fotogrammi].reduce((somma, f) => somma + readFileSync(join(dist, f)).length, 0);
  expect(immagini).toBeLessThanOrEqual(80_000);
  const css = [...html.toString().matchAll(/href="(\/_astro\/[^"]+\.css)"/g)].map((m) => gzipSync(readFileSync(join(dist, m[1]!))).length);
  const font = ['archivo', 'cinzel'].map((f) => readFileSync(join(dist, 'fonts', `${f}-var-latin.woff2`)).length);
  const pagina = [gzipSync(html).length, immagini, ...css, ...font].reduce((a, b) => a + b, 0);
  expect(pagina).toBeLessThanOrEqual(250_000);
});

// DESIGN.md, «Il titolo si legge sempre»: si misura quello che il browser mostra,
// non il file della foto, che lo schermo ritaglia ogni volta in modo diverso.
const SCHERMI = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 844, height: 390 }, // telefono in orizzontale
  { width: 640, height: 360 }, // 1280x720 con lo zoom al 200%
  { width: 320, height: 256 }, // 1280x1024 con lo zoom al 400%
  { width: 1280, height: 800 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
  { width: 3440, height: 1440 },
];
for (const schermo of SCHERMI) {
  const nome = `${schermo.width}x${schermo.height}`;

  test(`a ${nome} ogni lettera del titolo dei 12 temi si legge`, async ({ page }) => {
    await page.setViewportSize(schermo);
    await serviLaBuild(page, dist);
    const perse: Record<string, string[]> = {};
    for (const tema of readdirSync(join(dist, 'temi'))) {
      await page.goto(`${ORIGINE_DELLA_BUILD}/temi/${tema}/`);
      await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].slice(0, 1).map((i) => i.decode())]));
      await page.locator('h1').evaluate((e) => e.getBoundingClientRect().bottom > innerHeight && e.scrollIntoView({ block: 'end' }));
      const lettere = await lettereIlleggibili(page);
      if (lettere.length) perse[tema] = lettere;
    }
    expect(perse).toEqual({});
  });

  test(`a ${nome} ogni lettera del titolo della home si legge, in ogni fotogramma e da ferma`, async ({ page }) => {
    await page.setViewportSize(schermo);
    await serviLaBuild(page, dist);
    const perse: Record<string, string[]> = {};
    const misura = async (momento: string) => {
      const lettere = await lettereIlleggibili(page);
      if (lettere.length) perse[momento] = lettere;
    };
    await page.goto(ORIGINE_DELLA_BUILD);
    const { inizio, corsa } = await page.evaluate(async () => {
      await Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]);
      const scena = document.querySelector('.scena')!.getBoundingClientRect();
      return { inizio: scena.top, corsa: scena.height - innerHeight };
    });
    await misura('prima di scorrere');
    for (let n = 0; n < 8; n++) {
      await page.evaluate((y) => scrollTo(0, y), inizio + (corsa * (11 * n + 5.5)) / 100);
      const visibile = () => page.locator('.quadro img').evaluateAll((img) => img.findIndex((i) => getComputedStyle(i).opacity === '1'));
      await expect.poll(visibile).toBe(n);
      await misura(`fotogramma ${n + 1}`);
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => scrollTo(0, 0));
    await misura('ferma');
    expect(perse).toEqual({});
  });
}

// WCAG 2.2, 1.4.12: chi allarga lettere, parole e righe non perde un pezzo del titolo.
for (const schermo of SCHERMI.filter((s) => [320, 390, 844, 1280, 2560].includes(s.width))) {
  test(`a ${schermo.width}x${schermo.height}, con più spaziatura, i titoli stanno nella pagina`, async ({ page }) => {
    await page.setViewportSize(schermo);
    await serviLaBuild(page, dist);
    const fuori: Record<string, string[]> = {};
    const pagine = [['/', '.palco'], ...readdirSync(join(dist, 'temi')).map((t) => [`/temi/${t}/`, '.fascia'])] as [string, string][];
    for (const [percorso, riquadro] of pagine) {
      await page.goto(`${ORIGINE_DELLA_BUILD}${percorso}`);
      await page.evaluate(() => document.fonts.ready);
      await conPiuSpaziatura(page);
      const lettere = await lettereFuoriDa(page, riquadro);
      if (lettere.length) fuori[percorso] = lettere;
      else await senzaScorrimentoOrizzontale(page);
    }
    expect(fuori).toEqual({});
  });
}

// Accanto al contenuto la copertina resta ferma: un titolo più alto della
// finestra non si leggerebbe nemmeno scorrendo.
for (const [width, height] of [[1366, 768], [1280, 720], [1366, 600], [1024, 576], [900, 400]] as const) {
  test(`a ${width}x${height}, con più spaziatura, il titolo si vede tutto senza scorrere e la foto resta`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await serviLaBuild(page, dist);
    const difetti: Record<string, string> = {};
    for (const tema of readdirSync(join(dist, 'temi'))) {
      await page.goto(`${ORIGINE_DELLA_BUILD}/temi/${tema}/`);
      await page.evaluate(() => document.fonts.ready);
      await conPiuSpaziatura(page);
      const { sotto, foto } = await page.evaluate(() => {
        const zona = document.createRange();
        zona.selectNodeContents(document.querySelector('h1')!);
        const fascia = document.querySelector('.fascia')!.getBoundingClientRect();
        return { sotto: Math.round(zona.getBoundingClientRect().bottom - innerHeight), foto: Math.round(fascia.top - document.querySelector('.foto')!.getBoundingClientRect().top) };
      });
      if (sotto > 0 || foto < height / 10) difetti[tema] = `titolo ${sotto}px oltre il bordo, foto visibile ${foto}px`;
    }
    expect(difetti).toEqual({});
  });
}

// DESIGN.md, "Layout": su telefono le due colonne sono larghe da 128px. Le coppie
// scelte mostrano una volta almeno le schede di tutti i 9 partiti.
test('nel confronto a due colonne nessun titolo di scheda spezza una parola, da 320 a 390px', async ({ page }) => {
  await serviLaBuild(page, dist);
  const spezzate: Record<string, string[]> = {};
  for (const tema of readdirSync(join(dist, 'confronto'))) {
    for (const coppia of ['avs-piu-europa', 'azione-fdi', 'fi-iv', 'lega-m5s', 'avs-pd']) {
      await page.goto(`${ORIGINE_DELLA_BUILD}/confronto/${tema}/${coppia}/`);
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320, 344, 360, 375, 390]) {
        await page.setViewportSize({ width, height: 844 });
        const parole = await paroleSpezzate(page.locator('article .titolo'));
        if (parole.length) (spezzate[width] ??= []).push(...parole);
      }
    }
  }
  expect(spezzate).toEqual({});
});

// Su telefono il titolo del pop-up divide la riga con contrassegno e "Chiudi".
test.describe('pop-up della mappa', () => {
  test.use({ javaScriptEnabled: true });

  test('il titolo non spezza le parole di nessuna questione, da 320 a 390px', async ({ page }) => {
    await serviLaBuild(page, dist);
    const spezzate: Record<string, string[]> = {};
    let questioni = 0;
    for (const tema of readdirSync(join(dist, 'temi'))) {
      await page.goto(`${ORIGINE_DELLA_BUILD}/temi/${tema}/`);
      for (const riga of await page.locator('[data-riga]').all()) {
        await riga.locator('a[data-questione]').first().click();
        const titolo = page.getByRole('dialog').locator('[data-titolo]');
        await expect(titolo).toHaveText((await riga.getAttribute('data-riga'))!);
        await page.evaluate(() => document.fonts.ready);
        questioni++;
        for (const width of [320, 344, 360, 375, 390]) {
          await page.setViewportSize({ width, height: 844 });
          const parole = await paroleSpezzate(titolo);
          if (parole.length) (spezzate[width] ??= []).push(...parole);
        }
        await page.keyboard.press('Escape');
      }
    }
    expect(questioni).toBeGreaterThan(12);
    expect(spezzate).toEqual({});
  });
});
