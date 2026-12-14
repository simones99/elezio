import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { linkDa44px, senzaScorrimentoOrizzontale } from './aiuti';

// public/_headers (#40): gli header che Cloudflare Pages manda con ogni
// pagina. Qui si legge il file vero, così la CSP provata sul quiz è quella
// che va online, e si controlla la pagina 404.

/** Le regole di _headers: percorso → righe degli header, commenti esclusi. */
function regole(): Map<string, string[]> {
  const mappa = new Map<string, string[]>();
  let percorso = '';
  for (const riga of readFileSync('public/_headers', 'utf8').split(/\r?\n/)) {
    if (!riga.trim() || riga.trimStart().startsWith('#')) continue;
    if (/^\S/.test(riga)) mappa.set((percorso = riga.trim()), []);
    else mappa.get(percorso)?.push(riga.trim());
  }
  return mappa;
}

function csp(percorso: string): string {
  const riga = regole().get(percorso)?.find((r) => r.startsWith('Content-Security-Policy:'));
  expect(riga, `CSP di ${percorso} in _headers`).toBeTruthy();
  return riga!.slice('Content-Security-Policy:'.length).trim();
}

test.describe('_headers', () => {
  test('ogni pagina ha CSP, nosniff e Referrer-Policy', () => {
    const tutte = regole().get('/*') ?? [];
    expect(tutte).toContain('X-Content-Type-Options: nosniff');
    expect(tutte).toContain('Referrer-Policy: strict-origin-when-cross-origin');
    expect(csp('/*')).not.toContain('unsafe-eval');
  });

  test("/quiz/ toglie la CSP generale e ne mette una con in più solo 'unsafe-eval'", () => {
    expect(regole().get('/quiz/*')?.[0]).toBe('! Content-Security-Policy');
    expect(csp('/quiz/*')).toBe(csp('/*').replace("script-src 'self'", "script-src 'self' 'unsafe-eval'"));
  });
});

test.describe('il quiz con la CSP di _headers', () => {
  // contenuti del quiz di prova (terzo server di playwright.config.ts): con i
  // contenuti veri il quiz è sospeso e il bundle non si carica
  test.use({ baseURL: 'http://localhost:4331', javaScriptEnabled: true });

  /** Apre /quiz/ con la CSP data e raccoglie errori e violazioni della CSP. */
  async function conCsp(page: Page, politica: string) {
    const errori: string[] = [];
    page.on('pageerror', (e) => errori.push(e.message));
    page.on('console', (m) => {
      if (/Content Security Policy/i.test(m.text())) errori.push(m.text());
    });
    await page.route('**/quiz/', async (r) => {
      const risposta = await r.fetch();
      await r.fulfill({ response: risposta, headers: { ...risposta.headers(), 'content-security-policy': politica } });
    });
    await page.goto('/quiz/');
    return errori;
  }

  test('con la CSP di /quiz/* parte, senza violazioni', async ({ page }) => {
    const errori = await conCsp(page, csp('/quiz/*'));
    const prima = page.locator('[data-section="thesis-0"]');
    await expect(prima.getByRole('checkbox', { name: /^D'accordo/ })).toBeVisible();
    expect(errori).toEqual([]);
  });

  test('con la CSP del resto del sito non parte', async ({ page }) => {
    const errori = await conCsp(page, csp('/*'));
    await expect.poll(() => errori.join(' ')).toContain('unsafe-eval');
    await expect(page.getByRole('checkbox', { name: /^D'accordo/ })).toHaveCount(0);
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
