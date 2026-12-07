import { expect, type Locator, type Page } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Controlli comuni alle pagine, come in smoke.spec.ts.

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
 * Costruisce il sito da una copia dei contenuti di prova modificata da
 * `modifica`, come in partiti.spec.ts. Restituisce l'esito della build, la sua
 * uscita senza i colori del terminale e una funzione per leggere una pagina
 * costruita. La copia si cancella con `pulisci`.
 */
export function buildDaUnaCopia(modifica: (contenuti: string) => void, ambiente: Record<string, string> = {}) {
  const cartella = mkdtempSync(join(tmpdir(), 'elezio-copia-'));
  const contenuti = join(cartella, 'contenuti');
  const dist = join(cartella, 'dist');
  cpSync('tests/contenuti-prova', contenuti, { recursive: true });
  modifica(contenuti);
  const build = spawnSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', dist], {
    env: { ...process.env, ...ambiente, ELEZIO_CONTENUTI: contenuti },
    encoding: 'utf8',
  });
  return {
    riuscita: build.status === 0,
    uscita: (build.stdout + build.stderr).replace(/\x1b\[[0-9;]*m/g, ''),
    dist,
    pulisci: () => rmSync(cartella, { recursive: true, force: true }),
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
