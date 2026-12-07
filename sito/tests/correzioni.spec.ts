import { expect, test } from '@playwright/test';
import { leggiRegistro, voceCorrezione } from '../src/lib/correzioni.mjs';

// Registro delle correzioni (#54, GLOSSARY.md): `contenuti/correzioni.yaml`,
// una voce per ogni modifica a una scheda dopo la pubblicazione, con data e
// motivo. Prima le prove del lettore e dello schema, senza browser.

const VOCE = {
  data: '2027-01-20',
  scheda: '2022/pd/sanita',
  motivo: 'La sintesi attribuiva al partito un aumento del Fondo sanitario già fatto al governo.',
  segnalazione: 'https://github.com/simones99/elezio/issues/123',
};

test.describe('lettura del registro', () => {
  test('una lista vuota, o un file con soli commenti, è un registro vuoto', () => {
    expect(leggiRegistro('[]\n')).toEqual([]);
    expect(leggiRegistro('# nessuna correzione finora\n[]\n')).toEqual([]);
    expect(leggiRegistro('# solo commenti\n')).toEqual([]);
  });

  test('le voci restano nell’ordine del file e le date restano testo', () => {
    const voci = leggiRegistro(`
- data: 2027-01-20
  scheda: 2022/pd/sanita
  motivo: Primo motivo.
- data: 2027-02-03
  scheda: 2022/avs/scuola
  motivo: Secondo motivo.
`);
    expect(voci).toEqual([
      { data: '2027-01-20', scheda: '2022/pd/sanita', motivo: 'Primo motivo.' },
      { data: '2027-02-03', scheda: '2022/avs/scuola', motivo: 'Secondo motivo.' },
    ]);
  });

  test('un YAML scritto male ferma la lettura, invece di dare un registro vuoto', () => {
    expect(() => leggiRegistro('- data: 2027-01-20\n  motivo: "non chiuso\n')).toThrow(/correzioni\.yaml/);
  });

  test('un file che non è una lista ferma la lettura', () => {
    expect(() => leggiRegistro('data: 2027-01-20\n')).toThrow(/correzioni\.yaml: il registro deve essere una lista/);
  });
});

test.describe('schema di una voce', () => {
  test('una voce completa passa, la segnalazione è facoltativa', () => {
    expect(voceCorrezione.safeParse(VOCE).success).toBe(true);
    const { segnalazione: _, ...senzaSegnalazione } = VOCE;
    expect(voceCorrezione.safeParse(senzaSegnalazione).success).toBe(true);
  });

  for (const campo of ['data', 'scheda', 'motivo'] as const) {
    test(`senza ${campo} la voce non passa`, () => {
      const { [campo]: _, ...senza } = VOCE;
      const esito = voceCorrezione.safeParse(senza);
      expect(esito.success).toBe(false);
      expect(esito.error?.issues.map((i) => i.path.join('.'))).toContain(campo);
    });
  }

  test('un motivo vuoto non passa', () => {
    expect(voceCorrezione.safeParse({ ...VOCE, motivo: '   ' }).success).toBe(false);
  });

  for (const data of ['2027-02-30', '2027-13-01', '20-01-2027', '2027-1-20', 'ieri']) {
    test(`la data "${data}" non è valida`, () => {
      expect(voceCorrezione.safeParse({ ...VOCE, data }).success).toBe(false);
    });
  }

  for (const scheda of ['pd/sanita', '2022/PD/sanita', '2022/pd/sanita.md', 'schede/2022/pd/sanita']) {
    test(`la scheda "${scheda}" non è nella forma <elezione>/<partito>/<tema>`, () => {
      expect(voceCorrezione.safeParse({ ...VOCE, scheda }).success).toBe(false);
    });
  }

  test('la segnalazione deve essere un indirizzo web', () => {
    expect(voceCorrezione.safeParse({ ...VOCE, segnalazione: 'issue 123' }).success).toBe(false);
  });

  test('un campo sconosciuto, per esempio scritto male, non passa', () => {
    const { motivo, ...resto } = VOCE;
    expect(voceCorrezione.safeParse({ ...resto, motvio: motivo }).success).toBe(false);
  });
});
