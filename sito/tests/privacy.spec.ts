import { expect, test } from '@playwright/test';
import { senzaScorrimentoOrizzontale } from './aiuti';

// Informativa privacy breve (#54), con i punti decisi in #4: titolare e
// contatto, hosting, analytics senza cookie, quiz che non lascia il
// dispositivo, diritti e reclamo al Garante.

test('l’informativa ha i punti decisi in #4', async ({ page }) => {
  await page.goto('/privacy/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'Chi è il titolare',
    'Cookie',
    'Statistiche di visita',
    'Hosting',
    'Quiz',
    'Link esterni e messaggi',
    'I tuoi diritti',
  ]);
});

test('dice a chi scrivere e rimanda alle informative di GoatCounter, Cloudflare e del Garante', async ({ page }) => {
  await page.goto('/privacy/');
  await expect(page.getByRole('link', { name: 'elezio.contatti@proton.me' }).first()).toHaveAttribute(
    'href',
    'mailto:elezio.contatti@proton.me',
  );
  await expect(page.getByRole('link', { name: 'Informativa di GoatCounter' })).toHaveAttribute(
    'href',
    'https://www.goatcounter.com/help/privacy',
  );
  await expect(page.getByRole('link', { name: 'Informativa di Cloudflare' })).toHaveAttribute(
    'href',
    'https://www.cloudflare.com/privacypolicy/',
  );
  await expect(page.getByRole('link', { name: 'Garante per la protezione dei dati personali' })).toHaveAttribute(
    'href',
    'https://www.garanteprivacy.it/',
  );
});

test('dice che le risposte del quiz non arrivano agli analytics', async ({ page }) => {
  await page.goto('/privacy/');
  const quiz = page.locator('section', { has: page.getByRole('heading', { name: 'Quiz' }) });
  await expect(quiz).toContainText('non lasciano il tuo dispositivo');
  await expect(quiz).toContainText('GoatCounter');
});

test('l’informativa si legge da telefono senza scorrimento orizzontale', async ({ page }) => {
  await page.goto('/privacy/');
  await senzaScorrimentoOrizzontale(page);
});
