import { expect, test } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { distDiUnaBuild } from './aiuti';

// Controlli sulla build dei contenuti veri (../contenuti), una sola per tutto il file.

test.describe.configure({ mode: 'serial' });

let dist: string;

test.beforeAll(() => {
  test.setTimeout(180_000);
  dist = distDiUnaBuild();
  const ambiente = { ...process.env };
  delete ambiente['ELEZIO_CONTENUTI'];
  const build = spawnSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', dist], {
    env: ambiente,
    encoding: 'utf8',
  });
  expect(build.status, build.stdout + build.stderr).toBe(0);
});

test.afterAll(() => rmSync(dist, { recursive: true, force: true }));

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

// DESIGN.md, "Peso e caricamento": 250 KB per l'intera pagina tema, font
// compresi. HTML, CSS e JavaScript contano compressi, come li manda il server.
test('ogni pagina tema sta nel budget di 250 KB', () => {
  const file = (percorso: string) => readFileSync(join(dist, percorso));
  const pesi = readdirSync(join(dist, 'temi')).map((tema) => {
    const html = file(`temi/${tema}/index.html`);
    const collegati = new Set([...html.toString().matchAll(/(?:src|href)="(\/_astro\/[^"]+)"/g)].map((m) => m[1]!));
    // I font stanno nel CSS, che Astro mette in parte in un file e in parte nella pagina.
    const css = [html, ...[...collegati].filter((f) => f.endsWith('.css')).map(file)];
    for (const testo of css) for (const m of testo.toString().matchAll(/url\(["']?(\/[^)"']+)/g)) collegati.add(m[1]!);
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
