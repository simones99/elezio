import { expect, test } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { esitoSegnaposti, segnapostiNellHtml } from '../src/lib/segnaposti.mjs';
import { buildDaUnaCopia } from './aiuti';

// Segnaposti (#54): un dato che manca nei documenti del repository (un costo
// non ancora sommato, per esempio) non si inventa. Nella pagina resta un
// segnaposto visibile, `<DaCompilare>`; ogni build lo elenca e la build di
// produzione, con ELEZIO_PRODUZIONE=1, si ferma.

const SEGNAPOSTO = '<mark class="da-compilare" data-da-compilare>Da compilare: costo OCR 2022</mark>';

test('trova i segnaposti in una pagina, con il loro testo', () => {
  expect(segnapostiNellHtml(`<p>Totale: ${SEGNAPOSTO}.</p>`)).toEqual(['costo OCR 2022']);
  expect(segnapostiNellHtml('<p>Nessun segnaposto, nemmeno <mark>evidenziato</mark>.</p>')).toEqual([]);
});

test('senza segnaposti la build va avanti senza dire nulla', () => {
  expect(esitoSegnaposti([], {})).toEqual({ ferma: false, messaggio: undefined });
  expect(esitoSegnaposti([], { ELEZIO_PRODUZIONE: '1' })).toEqual({ ferma: false, messaggio: undefined });
});

test('con dei segnaposti la build li elenca, e solo in produzione si ferma', () => {
  const trovati = [{ pagina: 'metodologia/index.html', testo: 'costo OCR 2022' }];
  const anteprima = esitoSegnaposti(trovati, {});
  expect(anteprima.ferma).toBe(false);
  expect(anteprima.messaggio).toContain('metodologia/index.html: costo OCR 2022');

  const produzione = esitoSegnaposti(trovati, { ELEZIO_PRODUZIONE: '1' });
  expect(produzione.ferma).toBe(true);
  expect(produzione.messaggio).toContain('metodologia/index.html: costo OCR 2022');
});

test.describe('build con un segnaposto in una pagina', () => {
  test.describe.configure({ timeout: 120_000 });

  // Il segnaposto entra dalla sintesi di una scheda di prova, che è HTML in Markdown.
  const conSegnaposto = (contenuti: string) => {
    const file = join(contenuti, 'schede', '2022', 'alfa', 'sanita.md');
    writeFileSync(file, `${readFileSync(file, 'utf8')}\n${SEGNAPOSTO}\n`);
  };

  test('in anteprima la build passa e lo elenca', () => {
    const copia = buildDaUnaCopia(conSegnaposto);
    try {
      expect(copia.riuscita, copia.uscita).toBe(true);
      expect(copia.uscita).toContain('temi/sanita/index.html: costo OCR 2022');
    } finally {
      copia.pulisci();
    }
  });

  test('in produzione la build si ferma', () => {
    const copia = buildDaUnaCopia(conSegnaposto, { ELEZIO_PRODUZIONE: '1' });
    try {
      expect(copia.riuscita, 'la build doveva fallire').toBe(false);
      expect(copia.uscita).toContain('temi/sanita/index.html: costo OCR 2022');
    } finally {
      copia.pulisci();
    }
  });
});
