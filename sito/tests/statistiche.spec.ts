import { expect, test } from '@playwright/test';
import { CSP_DEL_QUIZ, CSP_DEL_SITO } from './aiuti';
import { GOATCOUNTER } from '../src/lib/progetto';
import { goatCounter } from '../src/lib/statistiche';

// Statistiche di visita con GoatCounter (#52, docs/stack.md «Header e
// analytics»). Lo script si carica solo nella build di produzione, quella con
// ELEZIO_PRODUZIONE=1: anteprime delle PR, sviluppo e test non contano visite.

test.describe('goatCounter', () => {
  test('nella build di produzione dà lo script e l’indirizzo del conteggio', () => {
    expect(goatCounter('prova', { ELEZIO_PRODUZIONE: '1' })).toEqual({
      script: 'https://gc.zgo.at/count.js',
      conteggio: 'https://prova.goatcounter.com/count',
    });
  });

  test('fuori dalla produzione non dà niente', () => {
    expect(goatCounter('prova', {})).toBeUndefined();
    expect(goatCounter('prova', { ELEZIO_PRODUZIONE: '0' })).toBeUndefined();
    expect(goatCounter('prova', { ELEZIO_PRODUZIONE: '' })).toBeUndefined();
  });

  test('senza codice non dà niente, neanche in produzione', () => {
    expect(goatCounter('', { ELEZIO_PRODUZIONE: '1' })).toBeUndefined();
  });

  // Il codice finisce in un indirizzo: un valore che non è un sottodominio
  // manderebbe le visite altrove.
  for (const codice of ['prova.altro.example', 'Prova', 'https://prova', 'prova/count', '-prova']) {
    test(`rifiuta il codice «${codice}»`, () => {
      expect(() => goatCounter(codice, { ELEZIO_PRODUZIONE: '1' })).toThrow(/codice GoatCounter/);
      expect(() => goatCounter(codice, {})).toThrow(/codice GoatCounter/);
    });
  }
});

// La CSP è scritta a mano in public/_headers: deve nominare GoatCounter solo
// quando il sito ha un codice, e solo quel codice.
test('la CSP ammette lo script di GoatCounter e il codice del sito, e nient’altro di esterno', () => {
  const esterne = (csp: string, direttiva: string) =>
    (csp.split(';').map((d) => d.trim().split(/\s+/)).find(([nome]) => nome === direttiva) ?? [])
      .slice(1)
      .filter((fonte) => fonte.includes(':'));
  const conteggio = GOATCOUNTER ? [`https://${GOATCOUNTER}.goatcounter.com`] : [];
  for (const csp of [CSP_DEL_SITO, CSP_DEL_QUIZ]) {
    expect(esterne(csp, 'script-src')).toEqual(GOATCOUNTER ? ['https://gc.zgo.at'] : []);
    expect(esterne(csp, 'img-src')).toEqual(conteggio);
    expect(esterne(csp, 'connect-src')).toEqual(conteggio);
    expect(esterne(csp, 'default-src')).toEqual([]);
  }
});

// Il server dei test costruisce il sito senza ELEZIO_PRODUZIONE.
for (const pagina of ['/', '/privacy/', '/quiz/']) {
  test(`fuori dalla produzione ${pagina} non carica GoatCounter`, async ({ page }) => {
    await page.goto(pagina);
    await expect(page.locator('script[data-goatcounter], script[src*="zgo.at"]')).toHaveCount(0);
  });
}
