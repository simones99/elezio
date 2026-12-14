import { expect, test } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { copiaDeiContenuti, distDiUnaBuild } from './aiuti';

// docs/schema-scheda.md, "Vincoli verificati in build": ogni partito in
// `partiti/` ha `inclusione` compilata (ticket #43). Il test costruisce il
// sito da una copia dei contenuti di prova in cui un partito non la ha.

test('la build rifiuta un partito senza inclusione', () => {
  test.setTimeout(120_000);
  const copia = copiaDeiContenuti();
  const dist = distDiUnaBuild();
  try {
    const { contenuti } = copia;
    const fileAlfa = join(contenuti, 'partiti', 'alfa.yaml');
    const senzaInclusione = readFileSync(fileAlfa, 'utf8').replace(/^inclusione:\n(?:[ ]+.*\n)+/m, '');
    expect(senzaInclusione, 'il file di prova deve avere un blocco inclusione da togliere').not.toContain('inclusione');
    writeFileSync(fileAlfa, senzaInclusione);

    const build = spawnSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', dist], {
      env: { ...process.env, ELEZIO_CONTENUTI: contenuti },
      encoding: 'utf8',
    });

    expect(build.status, 'la build doveva fallire').not.toBe(0);
    // L'errore di schema di Astro, senza i colori del terminale.
    const uscita = (build.stdout + build.stderr).replace(/\x1b\[[0-9;]*m/g, '');
    expect(uscita).toContain('partiti → alfa data does not match collection schema');
    expect(uscita).toMatch(/inclusione: Required/);
  } finally {
    copia.pulisci();
    rmSync(dist, { recursive: true, force: true });
  }
});
