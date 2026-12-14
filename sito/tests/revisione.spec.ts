import { expect, test } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { revisioneAttiva } from '../src/lib/revisione.mjs';

// Strumento di revisione (#66, docs/pipeline.md, "Revisione"): le bozze si
// vedono solo con `astro dev` e ELEZIO_BOZZE=1, mai in una build. Qui la
// build; le pagine del server di sviluppo sono in tests/sviluppo/revisione.spec.ts.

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
