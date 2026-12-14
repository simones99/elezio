import { expect, type Locator, type Page } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';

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
 * Una cartella nuova per la build di un test, dentro sito/ (`dist-*` è
 * ignorata da git). Con `--outDir` fuori da sito/ Astro mette i file intermedi
 * in sito/.astro/.prerender, la stessa cartella per tutte le build: due test
 * che costruiscono in parallelo se li cancellano a vicenda. Va cancellata dal
 * test, come la copia dei contenuti.
 */
export function distDiUnaBuild(): string {
  return resolve(mkdtempSync('dist-test-'));
}

/**
 * Copia `origine` in una cartella temporanea. Il nome della copia è unico, e
 * con lui la cache di Astro che ne deriva (astro.config.mjs): due copie
 * costruite in parallelo con la stessa cache si scambiano i contenuti. `pulisci`
 * cancella copia e cache.
 */
export function copiaDeiContenuti(origine = 'tests/contenuti-prova') {
  const cartella = mkdtempSync(join(tmpdir(), 'elezio-copia-'));
  const contenuti = join(cartella, `contenuti-${basename(cartella)}`);
  cpSync(origine, contenuti, { recursive: true });
  return {
    contenuti,
    pulisci: () => {
      rmSync(cartella, { recursive: true, force: true });
      rmSync(`node_modules/.astro-${basename(cartella)}`, { recursive: true, force: true });
    },
  };
}

/**
 * Costruisce il sito da una copia dei contenuti di prova modificata da
 * `modifica`, come in partiti.spec.ts. Restituisce l'esito della build, la sua
 * uscita senza i colori del terminale e una funzione per leggere una pagina
 * costruita. La copia si cancella con `pulisci`.
 */
export function buildDaUnaCopia(modifica: (contenuti: string) => void, ambiente: Record<string, string> = {}) {
  const copia = copiaDeiContenuti();
  const { contenuti } = copia;
  const dist = distDiUnaBuild();
  modifica(contenuti);
  const build = spawnSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', dist], {
    env: { ...process.env, ...ambiente, ELEZIO_CONTENUTI: contenuti },
    encoding: 'utf8',
  });
  return {
    riuscita: build.status === 0,
    uscita: (build.stdout + build.stderr).replace(/\x1b\[[0-9;]*m/g, ''),
    dist,
    pulisci: () => {
      copia.pulisci();
      rmSync(dist, { recursive: true, force: true });
    },
  };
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
