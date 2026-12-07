import { expect, test } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Le affermazioni di prova (tests/contenuti-quiz) non entrano nella build di
// produzione, che legge solo ../contenuti. Con i contenuti veri di oggi il quiz
// 2022 ha meno di 20 affermazioni pubblicabili: /quiz/ è sospeso e non carica
// Open Election Compass.

test('la build sui contenuti veri ha il quiz sospeso e nessuna affermazione di prova', () => {
  test.setTimeout(180_000);
  const cartella = mkdtempSync(join(tmpdir(), 'elezio-produzione-'));
  try {
    const dist = join(cartella, 'dist');
    const ambiente = { ...process.env };
    delete ambiente['ELEZIO_CONTENUTI'];
    const build = spawnSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', dist], {
      env: ambiente,
      encoding: 'utf8',
    });
    expect(build.status, build.stdout + build.stderr).toBe(0);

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
  } finally {
    rmSync(cartella, { recursive: true, force: true });
  }
});
