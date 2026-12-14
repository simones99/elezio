import { expect, test } from '@playwright/test';
import { cspDi, linkDa44px, regoleDegliHeader, senzaScorrimentoOrizzontale } from './aiuti';

// public/_headers (#40): gli header che Cloudflare Pages manda con ogni
// pagina, letti da aiuti.ts. Il quiz con le due CSP si prova in quiz.spec.ts,
// con le stesse CSP lette dal file. Qui anche la pagina 404.

test.describe('_headers', () => {
  test('ogni pagina ha CSP, nosniff e Referrer-Policy', () => {
    const tutte = regoleDegliHeader().get('/*') ?? [];
    expect(tutte).toContain('X-Content-Type-Options: nosniff');
    expect(tutte).toContain('Referrer-Policy: strict-origin-when-cross-origin');
    expect(cspDi('/*')).not.toContain('unsafe-eval');
  });

  test("/quiz/ toglie la CSP generale e ne mette una con in più solo 'unsafe-eval'", () => {
    expect(regoleDegliHeader().get('/quiz/*')?.[0]).toBe('! Content-Security-Policy');
    expect(cspDi('/quiz/*')).toBe(cspDi('/*').replace("script-src 'self'", "script-src 'self' 'unsafe-eval'"));
  });
});

test('un indirizzo che non esiste risponde 404, con la pagina che riporta al sito', async ({ page }) => {
  const risposta = await page.goto('/pagina-che-non-esiste/');
  expect(risposta?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pagina non trovata');
  await expect(page.getByRole('main').getByRole('link', { name: 'pagina iniziale' })).toHaveAttribute('href', '/');
  await expect(page.getByRole('contentinfo')).toContainText('Sito indipendente');
  await linkDa44px(page.getByRole('banner'));
  await senzaScorrimentoOrizzontale(page);
});
