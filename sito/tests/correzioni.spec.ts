import { expect, test } from '@playwright/test';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { leggiRegistro, registroValidato, voceCorrezione } from '../src/lib/correzioni.mjs';
import { buildDaUnaCopia, senzaScorrimentoOrizzontale } from './aiuti';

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

test.describe('registro validato', () => {
  test('le voci valide escono nell’ordine del file, con la loro posizione', () => {
    const voci = registroValidato(`
- data: 2027-01-20
  scheda: 2022/pd/sanita
  motivo: Primo motivo.
- data: 2027-02-03
  scheda: 2022/avs/scuola
  motivo: Secondo motivo.
  segnalazione: https://github.com/simones99/elezio/issues/1
`);
    expect(voci.map((v) => [v.posizione, v.scheda])).toEqual([
      [1, '2022/pd/sanita'],
      [2, '2022/avs/scuola'],
    ]);
  });

  test('una voce sbagliata ferma tutto, con la sua posizione e il campo', () => {
    const testo = '- data: 2027-01-20\n  scheda: 2022/pd/sanita\n  motivo: Va bene.\n- data: 2027-02-30\n  scheda: 2022/pd/sanita\n';
    expect(() => registroValidato(testo)).toThrow(/correzioni\.yaml, voce 2: data: data inesistente; motivo: /);
  });
});

test.describe('pagina /correzioni/', () => {
  // tests/contenuti-prova/correzioni.yaml: due voci, su Alfa e Beta in Sanità.
  test('elenca le correzioni dalla più recente, con data, scheda e motivo', async ({ page }) => {
    await page.goto('/correzioni/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Registro delle correzioni');
    const voci = page.locator('.registro > li');
    await expect(voci).toHaveCount(2);

    const [beta, alfa] = [voci.nth(0), voci.nth(1)];
    await expect(beta.locator('time')).toHaveText('25 novembre 2026');
    await expect(beta.locator('time')).toHaveAttribute('datetime', '2026-11-25');
    await expect(beta).toContainText('Beta · Sanità · Politiche 2022');
    await expect(beta).toContainText('il programma non tratta la sanità');

    await expect(alfa.locator('time')).toHaveText('20 novembre 2026');
    await expect(alfa).toContainText('La sintesi diceva trenta giorni di attesa massima, la citazione dice sessanta.');
  });

  test('ogni voce porta alla scheda corretta e, se c’è, alla segnalazione', async ({ page }) => {
    await page.goto('/correzioni/');
    const alfa = page.locator('.registro > li').filter({ hasText: 'Alfa' });
    await expect(alfa.getByRole('link', { name: 'Vai alla scheda' })).toHaveAttribute('href', '/temi/sanita/#scheda-2022-alfa-sanita');
    await expect(alfa.getByRole('link', { name: 'Leggi la segnalazione' })).toHaveAttribute(
      'href',
      'https://github.com/simones99/elezio/issues/9999',
    );
    const beta = page.locator('.registro > li').filter({ hasText: 'Beta' });
    await expect(beta.getByRole('link', { name: 'Leggi la segnalazione' })).toHaveCount(0);

    await alfa.getByRole('link', { name: 'Vai alla scheda' }).click();
    await expect(page.locator('#scheda-2022-alfa-sanita')).toBeVisible();
  });

  test('chi trova un errore va alla pagina che non chiede un account', async ({ page }) => {
    await page.goto('/correzioni/');
    await expect(page.getByRole('main').getByRole('link', { name: 'segnalacelo' })).toHaveAttribute('href', '/segnala/');
    // l'avviso lo mette il revisore (GLOSSARY.md, stato contestata): qui non lo si promette a chi scrive
    await expect(page.getByRole('main')).toContainText('Se la scheda è sbagliata la correggiamo e lo scriviamo qui.');
    await expect(page.getByRole('main')).not.toContainText('avviso');
  });

  test('si legge da telefono senza scorrimento orizzontale', async ({ page }) => {
    await page.goto('/correzioni/');
    await senzaScorrimentoOrizzontale(page);
  });
});

test.describe('registro e build', () => {
  test.describe.configure({ timeout: 120_000 });

  test('un registro vuoto dice che non ci sono correzioni', () => {
    const copia = buildDaUnaCopia((contenuti) => writeFileSync(join(contenuti, 'correzioni.yaml'), '# vuoto\n[]\n'));
    try {
      expect(copia.riuscita, copia.uscita).toBe(true);
      expect(copia.uscita, 'un registro vuoto non è un avviso').not.toMatch(/WARN.*correzioni/);
      const html = readFileSync(join(copia.dist, 'correzioni', 'index.html'), 'utf8');
      expect(html).toContain('Nessuna scheda è stata corretta dopo la pubblicazione.');
      expect(html).not.toContain('class="registro"');
    } finally {
      copia.pulisci();
    }
  });

  test('la build rifiuta una voce senza motivo', () => {
    const copia = buildDaUnaCopia((contenuti) => {
      const file = join(contenuti, 'correzioni.yaml');
      writeFileSync(file, readFileSync(file, 'utf8').replace(/^  motivo: La sintesi.*\n/m, ''));
    });
    try {
      expect(copia.riuscita, 'la build doveva fallire').toBe(false);
      expect(copia.uscita).toMatch(/correzioni\.yaml, voce 1: motivo: /);
    } finally {
      copia.pulisci();
    }
  });

  test('la build rifiuta una data che non esiste', () => {
    const copia = buildDaUnaCopia((contenuti) => {
      const file = join(contenuti, 'correzioni.yaml');
      writeFileSync(file, readFileSync(file, 'utf8').replace('data: 2026-11-25', 'data: 2026-11-31'));
    });
    try {
      expect(copia.riuscita, 'la build doveva fallire').toBe(false);
      expect(copia.uscita).toContain('correzioni.yaml, voce 2: data: data inesistente');
    } finally {
      copia.pulisci();
    }
  });

  test('la build rifiuta un registro scritto male', () => {
    const copia = buildDaUnaCopia((contenuti) => writeFileSync(join(contenuti, 'correzioni.yaml'), '- data: 2026-11-20\n  motivo: "non chiuso\n'));
    try {
      expect(copia.riuscita, 'la build doveva fallire').toBe(false);
      expect(copia.uscita).toContain('correzioni.yaml: Missing closing');
    } finally {
      copia.pulisci();
    }
  });

  test('la build rifiuta una voce su una scheda che non esiste', () => {
    const copia = buildDaUnaCopia((contenuti) => {
      const file = join(contenuti, 'correzioni.yaml');
      writeFileSync(file, readFileSync(file, 'utf8').replace('scheda: 2022/beta/sanita', 'scheda: 2022/beta/fisco'));
    });
    try {
      expect(copia.riuscita, 'la build doveva fallire').toBe(false);
      expect(copia.uscita).toContain('correzioni.yaml: la scheda 2022/beta/fisco non esiste');
    } finally {
      copia.pulisci();
    }
  });

  test('la build rifiuta contenuti senza registro', () => {
    const copia = buildDaUnaCopia((contenuti) => rmSync(join(contenuti, 'correzioni.yaml')));
    try {
      expect(copia.riuscita, 'la build doveva fallire').toBe(false);
      expect(copia.uscita).toContain('correzioni.yaml');
    } finally {
      copia.pulisci();
    }
  });
});
