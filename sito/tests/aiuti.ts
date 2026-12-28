import { expect, type Locator, type Page } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import sharp from 'sharp';

// Controlli comuni alle pagine, come in smoke.spec.ts.

/**
 * Le regole di public/_headers, il file che Cloudflare Pages applica al sito
 * online (#40): percorso → righe degli header, commenti esclusi.
 */
export function regoleDegliHeader(): Map<string, string[]> {
  const regole = new Map<string, string[]>();
  let percorso = '';
  for (const riga of readFileSync('public/_headers', 'utf8').split(/\r?\n/)) {
    if (!riga.trim() || riga.trimStart().startsWith('#')) continue;
    if (/^\S/.test(riga)) regole.set((percorso = riga.trim()), []);
    else regole.get(percorso)?.push(riga.trim());
  }
  return regole;
}

/** La CSP che _headers dà a una regola, per esempio `/*` o `/quiz/*`. */
export function cspDi(percorso: string): string {
  const prefisso = 'Content-Security-Policy:';
  const riga = regoleDegliHeader()
    .get(percorso)
    ?.find((r) => r.startsWith(prefisso));
  if (!riga) throw new Error(`nessuna Content-Security-Policy per ${percorso} in public/_headers`);
  return riga.slice(prefisso.length).trim();
}

/** La CSP del sito, letta da _headers: i test provano quella che va online. */
export const CSP_DEL_SITO = cspDi('/*');
/** La CSP di /quiz/: in più solo 'unsafe-eval', per vue-i18n. Niente 'unsafe-inline'. */
export const CSP_DEL_QUIZ = cspDi('/quiz/*');

export async function senzaScorrimentoOrizzontale(page: Page) {
  const { larghezza, visibile } = await page.evaluate(() => ({
    larghezza: document.documentElement.scrollWidth,
    visibile: document.documentElement.clientWidth,
  }));
  expect(larghezza, 'la pagina scorre in orizzontale').toBeLessThanOrEqual(visibile);
}

/** Le parole che vanno a capo a metà. Un trattino o una barra dentro la parola è un punto giusto per andare a capo. */
export const paroleSpezzate = (testi: Locator) =>
  testi.evaluateAll((elementi) =>
    elementi.flatMap((e) => {
      const spezzate: string[] = [];
      const nodi = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      while (nodi.nextNode()) {
        const testo = nodi.currentNode as Text;
        for (const { 0: parola, index } of testo.data.matchAll(/[^\s/-]+/g)) {
          const zona = document.createRange();
          zona.setStart(testo, index);
          zona.setEnd(testo, index + parola.length);
          const righe = new Set([...zona.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)));
          if (righe.size > 1) spezzate.push(parola);
        }
      }
      return spezzate;
    }),
  );

// DESIGN.md: ogni elemento toccabile almeno 44px. I link dentro una frase
// sono esclusi, come nel criterio 2.5.8 delle WCAG 2.2: qui si controllano
// solo i link di navigazione.
export async function linkDa44px(zona: Locator) {
  const bassi = await zona.locator('a').evaluateAll((elementi) =>
    elementi
      .map((e) => ({ testo: e.textContent?.trim() ?? '', altezza: e.getBoundingClientRect().height }))
      .filter((e) => e.altezza > 0 && e.altezza < 44),
  );
  expect(bassi, 'link sotto i 44px').toEqual([]);
}

/**
 * Costruisce il sito da una copia di `sito/`, in una cartella sua (`dist-test-*`,
 * ignorata da git). Astro scrive i file dei contenuti, con la mappa delle
 * immagini, in `.astro/` dentro la radice del sito, e nessuna opzione la
 * sposta: due build in parallelo sulla stessa radice se li scambiano, e un
 * contrassegno può arrivare alla pagina come testo invece che come immagine
 * (#45, come in #108). I pacchetti si trovano risalendo a `sito/node_modules`.
 * Senza `contenuti` si usano quelli veri. Tutto si cancella con `pulisci`.
 */
export function costruisci(contenuti?: string, ambiente: Record<string, string> = {}) {
  const cartella = resolve(mkdtempSync('dist-test-'));
  const radice = join(cartella, 'sito');
  for (const parte of ['src', 'public', 'astro.config.mjs', 'package.json', 'tsconfig.json']) {
    cpSync(parte, join(radice, parte), { recursive: true });
  }
  cpSync('../CREDITS.md', join(cartella, 'CREDITS.md'));
  if (!contenuti) cpSync('../contenuti', join(cartella, 'contenuti'), { recursive: true });

  const env: NodeJS.ProcessEnv = { ...process.env, ...ambiente };
  if (contenuti) env['ELEZIO_CONTENUTI'] = resolve(contenuti);
  else delete env['ELEZIO_CONTENUTI'];
  const dist = join(radice, 'dist');
  const build = spawnSync(process.execPath, [resolve('node_modules/astro/bin/astro.mjs'), 'build', '--outDir', dist], {
    cwd: radice,
    env,
    encoding: 'utf8',
  });
  return {
    riuscita: build.status === 0,
    /** Uscita della build, senza i colori del terminale. */
    uscita: (build.stdout + build.stderr).replace(/\x1b\[[0-9;]*m/g, ''),
    dist,
    pulisci: () => rmSync(cartella, { recursive: true, force: true }),
  };
}

/** Come `costruisci`, da una copia dei contenuti di `origine` cambiata da `modifica`. */
export function buildDaUnaCopia(
  modifica: (contenuti: string) => void,
  ambiente: Record<string, string> = {},
  origine = 'tests/contenuti-prova',
) {
  const cartella = mkdtempSync(join(tmpdir(), 'elezio-copia-'));
  try {
    const contenuti = join(cartella, 'contenuti-copia');
    cpSync(origine, contenuti, { recursive: true });
    modifica(contenuti);
    return costruisci(contenuti, ambiente);
  } finally {
    rmSync(cartella, { recursive: true, force: true });
  }
}

const TIPI: Record<string, string> = {
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
};

/** Origine finta a cui `serviLaBuild` risponde. */
export const ORIGINE_DELLA_BUILD = 'http://build.test';

/** Risponde a ORIGINE_DELLA_BUILD con i file di una build e la CSP che va online, senza un server. */
export async function serviLaBuild(page: Page, dist: string) {
  // I conteggi di GoatCounter (#52) non escono in rete: risponde il test.
  await page.route('https://*.goatcounter.com/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.route(`${ORIGINE_DELLA_BUILD}/**`, (r) => {
    const percorso = new URL(r.request().url()).pathname;
    const file = join(dist, percorso.endsWith('/') ? `${percorso}index.html` : percorso);
    if (!existsSync(file)) return r.fulfill({ status: 404, body: 'non trovata' });
    return r.fulfill({
      body: readFileSync(file),
      contentType: TIPI[extname(file)] ?? 'text/html',
      headers: { 'content-security-policy': CSP_DEL_SITO },
    });
  });
}

// Un link o un nome di file dentro una frase ha uno spazio prima: il
// compilatore di Astro toglie l'a capo tra una parola e un elemento.
export async function spaziPrimaDegliElementiNelTesto(page: Page) {
  const attaccati = await page.locator('main :is(p, li, dd) > :is(a, code)').evaluateAll((elementi) =>
    elementi
      .map((e) => ({ prima: e.previousSibling?.nodeType === Node.TEXT_NODE ? (e.previousSibling.textContent ?? '') : '', testo: e.textContent ?? '' }))
      .filter((e) => /[\p{L}\p{N},.;:]$/u.test(e.prima))
      .map((e) => `${e.prima.slice(-12)}|${e.testo}`),
  );
  expect(attaccati, 'elementi attaccati alla parola prima').toEqual([]);
}

/**
 * Un'anteprima social è un PNG da 1200x630 in cui niente esce dai margini: una
 * cornice di 60px e la fascia tra il filetto e il nome sono carta pulita.
 */
export async function anteprimaComposta(png: Buffer, nome: string) {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  expect([info.format, info.width, info.height, info.channels], nome).toEqual(['raw', 1200, 630, 3]);
  let inchiostro = 0;
  let fuori = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 3;
      if (data[i] === 0xfa && data[i + 1] === 0xf8 && data[i + 2] === 0xf1) continue;
      inchiostro++;
      if (x < 60 || x >= 1140 || y < 60 || y >= 595 || (y > 140 && y < 170 && nome !== 'elezio')) fuori++;
    }
  }
  expect(inchiostro, `${nome} è vuota`).toBeGreaterThan(5000);
  expect(fuori, `${nome}: pixel fuori dai margini`).toBe(0);
}

const luminanza = (rgb: readonly number[]) => {
  const [r = 0, g = 0, b = 0] = rgb.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/**
 * Le lettere del titolo che non si leggono, misurate su quello che il browser
 * mostra: ritaglio, testata e ogni altra cosa davanti o dietro comprese. Una
 * lettera si perde se almeno un terzo del fondo che tocca il suo segno sta
 * sotto 3:1 con il colore del titolo, o se è coperta o tagliata.
 */
export async function lettereIlleggibili(page: Page): Promise<string[]> {
  const h1 = page.locator('h1');
  const { clip, lettere, colore } = await h1.evaluate((e) => {
    const testo = e.firstChild as Text;
    const zona = document.createRange();
    const lettere = [...testo.data].flatMap((lettera, i) => {
      if (/\s/.test(lettera)) return [];
      zona.setStart(testo, i);
      zona.setEnd(testo, i + 1);
      const { left, top, right, bottom } = zona.getBoundingClientRect();
      return [{ lettera, left, top, right, bottom }];
    });
    const { left, top, right, bottom } = e.getBoundingClientRect();
    // solo la zona del titolo, dentro lo schermo: su quelli grandi l'immagine intera pesa
    const x = Math.max(0, Math.floor(left) - 4);
    const y = Math.max(0, Math.floor(top) - 4);
    const clip = { x, y, width: Math.min(innerWidth, Math.ceil(right) + 4) - x, height: Math.min(innerHeight, Math.ceil(bottom) + 4) - y };
    for (const l of lettere) {
      l.left -= x;
      l.right -= x;
      l.top -= y;
      l.bottom -= y;
    }
    return { clip, lettere, colore: getComputedStyle(e).color.match(/\d+/g)!.slice(0, 3).map(Number) };
  });
  const con = async (tinta: string) => {
    await h1.evaluate((e, c) => (e.style.color = c), tinta);
    return sharp(await page.screenshot({ scale: 'css', clip })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  };
  const { data: fondo, info } = await con('transparent');
  // il segno è dove due tinte lontane da ogni tono del sito cambiano il fondo
  const { data: segno } = await con('rgb(255 0 255)');
  await h1.evaluate((e) => (e.style.color = ''));

  const px = (d: Buffer, x: number, y: number) => [0, 1, 2].map((c) => d[(y * info.width + x) * 3 + c]!);
  const nelSegno = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= info.width || y >= info.height) return false;
    const [a, b] = [px(fondo, x, y), px(segno, x, y)];
    return a.some((v, c) => Math.abs(v - b[c]!) > 40);
  };
  const L = luminanza(colore);
  return lettere.flatMap(({ lettera, left, top, right, bottom }) => {
    let [tocca, sotto] = [0, 0];
    for (let y = Math.max(0, Math.floor(top)); y < Math.min(info.height, bottom); y++) {
      for (let x = Math.max(0, Math.floor(left)); x < Math.min(info.width, right); x++) {
        if (![[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([dx, dy]) => nelSegno(x + dx!, y + dy!))) continue;
        tocca++;
        const l = luminanza(px(fondo, x, y));
        if ((Math.max(l, L) + 0.05) / (Math.min(l, L) + 0.05) < 3) sotto++;
      }
    }
    if (!tocca) return [`${lettera} non si vede`];
    return sotto / tocca >= 1 / 3 ? [`${lettera} ${Math.round((100 * sotto) / tocca)}%`] : [];
  });
}

/**
 * La spaziatura del testo che WCAG 2.2 (1.4.12) chiede di reggere. Passa da
 * `adoptedStyleSheets` perché la CSP del sito non ammette stili inline.
 */
export const conPiuSpaziatura = (page: Page) =>
  page.evaluate(() => {
    const stile = new CSSStyleSheet();
    stile.replaceSync('* { letter-spacing: 0.12em !important; word-spacing: 0.16em !important; line-height: 1.5 !important }');
    document.adoptedStyleSheets = [stile];
  });

/** Il testo ingrandito al 200% che WCAG 2.2 (1.4.4) chiede di reggere, come fa un browser che ingrandisce solo il testo. */
export const conTestoDoppio = (page: Page) =>
  page.evaluate(() => {
    const elementi = [...document.body.querySelectorAll<HTMLElement>('*')];
    const corpi = elementi.map((e) => parseFloat(getComputedStyle(e).fontSize));
    elementi.forEach((e, i) => (e.style.fontSize = `${corpi[i]! * 2}px`));
  });

/** Le lettere del titolo che escono dal riquadro dato, per esempio la fascia della copertina. */
export const lettereFuoriDa = (page: Page, riquadro: string) =>
  page.locator('h1').evaluate((e, riquadro) => {
    const zona = e.closest(riquadro)!.getBoundingClientRect();
    const testo = e.firstChild as Text;
    const una = document.createRange();
    return [...testo.data].filter((_, i) => {
      una.setStart(testo, i);
      una.setEnd(testo, i + 1);
      const r = una.getBoundingClientRect();
      return r.width > 0 && (r.left < zona.left || r.right > zona.right + 0.5 || r.top < zona.top || r.bottom > zona.bottom + 0.5);
    });
  }, riquadro);
