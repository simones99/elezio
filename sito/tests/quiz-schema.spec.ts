import { expect, test } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDaUnaCopia } from './aiuti';

// Schema zod delle affermazioni (docs/quiz.md, «Controlli»): un file sbagliato
// ferma la build. Ogni test costruisce il sito da una copia dei contenuti del
// quiz di prova in cui una sola affermazione è rotta.

const ORIGINALE = 'tests/contenuti-quiz/quiz/2022/prova-01.yaml';

function buildCon(cambia: (yaml: string) => string): string {
  const copia = buildDaUnaCopia(
    (contenuti) => {
      const prima = readFileSync(ORIGINALE, 'utf8');
      const dopo = cambia(prima);
      expect(dopo, 'il cambio deve toccare il file').not.toBe(prima);
      writeFileSync(join(contenuti, 'quiz', '2022', 'prova-01.yaml'), dopo);
    },
    {},
    'tests/contenuti-quiz',
  );
  copia.pulisci();
  expect(copia.riuscita, 'la build doveva fallire').toBe(false);
  return copia.uscita;
}

const testo = (nuovo: string) => (y: string) => y.replace(/^testo: .*$/m, `testo: '${nuovo}'`);

test.describe('la build rifiuta un\'affermazione', () => {
  test.setTimeout(120_000);

  for (const c of ['[', ']', '<', '>', '{', '}', '@', '|']) {
    test(`con «${c}» nel testo`, () => {
      const uscita = buildCon(testo(`Serve una legge ${c} di prova.`));
      expect(uscita).toContain('affermazioni → 2022/prova-01 data does not match collection schema');
      expect(uscita).toContain('testo: senza i caratteri [ ] < > { } @ |');
    });
  }

  test('con più di 20 parole', () => {
    const uscita = buildCon(testo(Array.from({ length: 21 }, (_, i) => `parola${i}`).join(' ')));
    expect(uscita).toContain('testo: al massimo 20 parole');
  });

  test("con un'elezione diversa dalla cartella", () => {
    const uscita = buildCon((y) => y.replace('elezione: 2022', 'elezione: 2027'));
    expect(uscita).toContain('2022/prova-01.yaml: elezione "2027" ≠ cartella "2022"');
  });

  test('con una risposta neutra', () => {
    const uscita = buildCon((y) => y.replace('risposta: accordo', 'risposta: neutro'));
    expect(uscita).toContain('affermazioni → 2022/prova-01 data does not match collection schema');
    expect(uscita).toMatch(/risposte\.alfa\.risposta/);
  });

  test('con una risposta assente che ha una citazione', () => {
    const uscita = buildCon((y) => y.replace('risposta: accordo', 'risposta: assente'));
    expect(uscita).toContain('affermazioni → 2022/prova-01 data does not match collection schema');
    expect(uscita).toMatch(/risposte\.alfa/);
  });

  test('con una risposta accordo senza citazione', () => {
    const uscita = buildCon((y) => y.replace(/^(  alfa:\n    risposta: .*\n)    citazione: .*\n/m, '$1'));
    expect(uscita).toContain('affermazioni → 2022/prova-01 data does not match collection schema');
    expect(uscita).toMatch(/risposte\.alfa\.citazione/);
  });

  test('con un tema che non esiste', () => {
    const uscita = buildCon((y) => y.replace('tema: fisco', 'tema: inesistente'));
    expect(uscita).toContain('inesistente');
    expect(uscita).toMatch(/tema/);
  });

  test('verificata senza revisore', () => {
    const uscita = buildCon((y) => y.replace(/^revisore: .*\n/m, ''));
    expect(uscita).toContain('revisore: stato verificata senza revisore');
  });

  test('con un campo sconosciuto', () => {
    const uscita = buildCon((y) => `${y}colore: rosso\n`);
    expect(uscita).toContain('affermazioni → 2022/prova-01 data does not match collection schema');
    expect(uscita).toContain('colore');
  });
});
