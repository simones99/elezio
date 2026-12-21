import { expect, test } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDaUnaCopia } from './aiuti';

// docs/schema-scheda.md, "Vincoli verificati in build": ogni partito in
// `partiti/` ha `inclusione` compilata (ticket #43). Il test costruisce il
// sito da una copia dei contenuti di prova in cui un partito non la ha.

test('la build rifiuta un partito senza inclusione', () => {
  test.setTimeout(120_000);
  const copia = buildDaUnaCopia((contenuti) => {
    const fileAlfa = join(contenuti, 'partiti', 'alfa.yaml');
    const senzaInclusione = readFileSync(fileAlfa, 'utf8').replace(/^inclusione:\n(?:[ ]+.*\n)+/m, '');
    expect(senzaInclusione, 'il file di prova deve avere un blocco inclusione da togliere').not.toContain('inclusione');
    writeFileSync(fileAlfa, senzaInclusione);
  });
  copia.pulisci();
  expect(copia.riuscita, 'la build doveva fallire').toBe(false);
  expect(copia.uscita).toContain('partiti → alfa data does not match collection schema');
  expect(copia.uscita).toMatch(/inclusione: Required/);
});
