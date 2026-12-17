import { expect, test } from '@playwright/test';
import { livello } from '../src/lib/livello';

// #42: una lista sola non è una coalizione.
test('il livello della posizione distingue partito, coalizione e lista comune', () => {
  expect(livello('programma', [])).toBe('Partito');
  expect(livello('accordo_coalizione', ['Lega', 'Forza Italia'])).toBe('Coalizione');
  expect(livello('programma', ['Italia Viva'])).toBe('Lista comune con Italia Viva');
  expect(livello('programma', ['Beta', 'Gamma'])).toBe('Lista comune con Beta e Gamma');
});
