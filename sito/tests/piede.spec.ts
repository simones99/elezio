import { expect, test } from '@playwright/test';
import { linkDa44px, senzaScorrimentoOrizzontale } from './aiuti';

// Piede del sito (DESIGN.md, Home, "Dopo la copertina"): da ogni pagina si
// arriva a metodologia, registro delle correzioni, segnalazione, crediti,
// privacy e codice sorgente (#54). La segnalazione è una pagina del sito, non
// il modulo di GitHub: chi non ha un account deve poter scrivere (#55).

const LINK = [
  ['Metodologia', '/metodologia/'],
  ['Registro delle correzioni', '/correzioni/'],
  ['Segnala un errore', '/segnala/'],
  ['Crediti', '/crediti/'],
  ['Privacy', '/privacy/'],
  ['Codice sorgente', 'https://github.com/simones99/elezio'],
] as const;

for (const percorso of ['/', '/temi/sanita/', '/partiti/', '/partiti/alfa/', '/metodologia/', '/crediti/', '/privacy/', '/correzioni/', '/segnala/']) {
  test(`il piede di ${percorso} porta alle pagine di metodo`, async ({ page }) => {
    await page.goto(percorso);
    const piede = page.getByRole('contentinfo');
    await expect(piede.getByRole('link')).toHaveText(LINK.map(([nome]) => nome));
    for (const [nome, href] of LINK) {
      await expect(piede.getByRole('link', { name: nome, exact: true })).toHaveAttribute('href', href);
    }
    await expect(piede).toContainText('Sito indipendente, nessun partito lo finanzia');
    await linkDa44px(piede);
    await senzaScorrimentoOrizzontale(page);
  });
}

test('i link del piede portano a pagine che esistono', async ({ page }) => {
  for (const [nome, href] of LINK.filter(([, href]) => href.startsWith('/'))) {
    const risposta = await page.goto(href);
    expect(risposta?.status(), nome).toBe(200);
  }
});
