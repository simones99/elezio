import { test } from '@playwright/test';
import { spaziPrimaDegliElementiNelTesto } from './aiuti';

// Pagine di testo di #54: link e nomi di file dentro le frasi non si attaccano
// alla parola prima.
for (const percorso of ['/metodologia/', '/crediti/', '/privacy/', '/correzioni/', '/segnala/']) {
  test(`in ${percorso} i link nel testo sono staccati dalla parola prima`, async ({ page }) => {
    await page.goto(percorso);
    await spaziPrimaDegliElementiNelTesto(page);
  });
}
