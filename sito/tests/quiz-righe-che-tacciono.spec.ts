import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TESI_DI_GAMMA_E_DELTA } from './righe-che-tacciono.mjs';

// Prova di #108: con Open Election Compass invariato (quiz-bundle.spec.ts),
// l'affinità di una riga che tace su qualche affermazione si calcola sul
// massimo della riga, con il getter `parties/results` sostituito da
// src/lib/quiz/installa-massimo.ts.
//
// Il quarto server di playwright.config.ts costruisce il sito dai contenuti di
// tests/righe-che-tacciono.mjs: Beta tace su 10 affermazioni, Gamma e Delta
// rispondono solo a 6.
const QUIZ = 'http://localhost:4332';
const DIST = 'dist-quiz-righe-che-tacciono';

test.use({ baseURL: QUIZ, javaScriptEnabled: true });

// La CSP di /quiz/ in docs/stack.md (codice di GoatCounter ancora finto), come
// in quiz.spec.ts: senza 'unsafe-inline', quindi lo script di
// installa-massimo.ts deve essere un file.
const CSP_DEL_QUIZ =
  "default-src 'self'; script-src 'self' 'unsafe-eval' https://gc.zgo.at; img-src 'self' https://codice.goatcounter.com; " +
  "connect-src 'self' https://codice.goatcounter.com; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'";

/** Apre /quiz/ con la CSP del quiz e raccoglie errori e messaggi di errore in console. */
async function apriIlQuiz(page: Page) {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errori.push(m.text()));
  await page.route('**/quiz/', async (r) => {
    const risposta = await r.fetch();
    await r.fulfill({ response: risposta, headers: { ...risposta.headers(), 'content-security-policy': CSP_DEL_QUIZ } });
  });
  await page.goto('/quiz/');
  await expect(page.getByText('Affermazione 1 / 24', { exact: false })).toBeVisible();
  return errori;
}

/** Risponde a ogni affermazione: «Salta» su quelle di `salta`, «D'accordo» sulle altre. */
async function rispondi(page: Page, salta: number[] = []) {
  for (let i = 0; i < 24; i++) {
    const tesi = page.locator(`[data-section="thesis-${i}"]`);
    const nome = salta.includes(i + 1) ? /^Salta/ : /^D'accordo/;
    await tesi.getByRole('button', { name: nome }).or(tesi.getByRole('checkbox', { name: nome })).first().click();
  }
  const partiti = page.locator('[data-section="party"]');
  for (const nome of ['Partito Alfa di prova', 'Partito Beta di prova', 'Delta, Gamma']) {
    await partiti.getByRole('checkbox', { name: new RegExp(nome) }).click();
  }
  await partiti.getByRole('button', { name: 'Fatto' }).click();
}

/** Le affinità della sezione del risultato, nell'ordine in cui compaiono. */
async function affinita(page: Page): Promise<string[]> {
  const barre = page.locator('[data-section="match"] [role="img"][aria-label^="La tua corrispondenza"]');
  await expect(barre).toHaveCount(3);
  const etichette = await barre.evaluateAll((e) => e.map((x) => x.getAttribute('aria-label') ?? ''));
  return etichette.map((e) => e.replace(/^La tua corrispondenza con il partito '(.*)' e del (.*) %$/, '$1 $2'));
}

/** Le righe nella sezione di confronto di un'affermazione (1, 2, ...), nell'ordine in cui compaiono. */
async function righeNelConfronto(page: Page, affermazione: number): Promise<string[]> {
  return page.locator(`[data-section="compare-thesis-${affermazione - 1}"] .chat-bubble__party`).allInnerTexts();
}

test('il bundle servito è quello di public/vendor/, byte per byte', () => {
  const nome = 'vendor/open-election-compass-2.0.0-alpha.5.umd.min.js';
  expect(readFileSync(join(DIST, nome)).equals(readFileSync(join('public', nome)))).toBe(true);
});

test("l'affinità è sul massimo della riga e le righe sono in ordine di affinità", async ({ page }) => {
  const errori = await apriIlQuiz(page);
  await rispondi(page);

  // Tutte «D'accordo». Punti e massimo di ogni riga:
  // - Delta, Gamma: 10 su 12 (risponde a 6), 83%; con il massimo unico 10 su 48, 21%
  // - Alfa: 32 su 48, 67%
  // - Beta: 16 su 28 (tace su 10), 57%; con il massimo unico 16 su 48, 33%
  // In ordine di punti sarebbero Alfa, Beta, Delta-Gamma.
  expect(await affinita(page)).toEqual(['Delta, Gamma 83', 'Partito Alfa di prova 67', 'Partito Beta di prova 57']);
  // nel confronto, ogni affermazione elenca le righe nello stesso ordine
  for (const n of [1, 2, 24]) expect(await righeNelConfronto(page, n)).toEqual(['Delta-Gamma', 'Alfa', 'Beta']);
  expect(errori).toEqual([]);
});

test('una riga che tace su tutte le affermazioni a cui si è risposto va in fondo, senza NaN', async ({ page }) => {
  const errori = await apriIlQuiz(page);
  // Si saltano proprio le 6 a cui rispondono Gamma e Delta: un quarto, il
  // massimo che Open Election Compass lascia saltare su 24.
  await rispondi(page, TESI_DI_GAMMA_E_DELTA);

  // - Beta: 14 su 16, 88%
  // - Alfa: 30 su 36, 83%
  // - Delta, Gamma: massimo zero, 0 e in fondo
  expect(await affinita(page)).toEqual(['Partito Beta di prova 88', 'Partito Alfa di prova 83', 'Delta, Gamma 0']);
  for (const n of [1, 2, 24]) expect(await righeNelConfronto(page, n)).toEqual(['Beta', 'Alfa', 'Delta-Gamma']);
  expect(await page.locator('[data-section="match"]').textContent()).not.toContain('NaN');
  expect(errori).toEqual([]);
});
