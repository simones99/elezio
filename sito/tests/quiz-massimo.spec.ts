import { expect, test } from '@playwright/test';
import { risultati, type Affermazione, type Algoritmo, type Risposta } from '../src/lib/quiz/massimo';

// Affinità sul massimo della singola riga del quiz (#108), senza browser: la
// funzione che sostituisce il getter `parties/results` di Open Election Compass.

// cityblock/approve-neutral-reject, come in docs/quiz.md: 2 punti se le
// risposte coincidono, 1 se una delle due è neutra, 0 se sono opposte.
const ALGORITMO: Algoritmo = {
  options: [{ alias: 'approve' }, { alias: 'neutral' }, { alias: 'reject' }],
  points: [
    [2, 1, 0],
    [1, 2, 1],
    [0, 1, 2],
  ],
};

/** Un'affermazione con la risposta di chi fa il quiz e quelle delle righe. */
const affermazione = (status: Risposta, positions: Record<string, Risposta>, factor = 1): Affermazione => ({ status, factor, positions });

const riga = (alias: string) => ({ alias });

test("l'affinità di una riga che tace è sul suo massimo, non su quello di tutte le affermazioni", () => {
  const affermazioni = [
    affermazione('approve', { alfa: 'approve', beta: 'approve' }),
    affermazione('approve', { alfa: 'reject', beta: 'skip' }),
  ];
  const [alfa, beta] = [riga('alfa'), riga('beta')];
  const r = risultati([alfa, beta], affermazioni, ALGORITMO);
  // alfa: 2 punti su 4; beta tace sulla seconda: 2 su 2, non 2 su 4
  expect(r.find((x) => x.party === beta)).toMatchObject({ points: 2, percentage: 1 });
  expect(r.find((x) => x.party === alfa)).toMatchObject({ points: 2, percentage: 0.5 });
});

test('le righe sono in ordine di affinità, non di punti', () => {
  const affermazioni = [
    affermazione('approve', { alfa: 'approve', beta: 'skip' }),
    affermazione('approve', { alfa: 'approve', beta: 'skip' }),
    affermazione('approve', { alfa: 'reject', beta: 'approve' }),
    affermazione('approve', { alfa: 'reject', beta: 'skip' }),
  ];
  const [alfa, beta] = [riga('alfa'), riga('beta')];
  // alfa ha più punti (4 contro 2) ma affinità minore (50% contro 100%)
  const r = risultati([alfa, beta], affermazioni, ALGORITMO);
  expect(r.map((x) => [x.party.alias, x.points, x.percentage])).toEqual([
    ['beta', 2, 1],
    ['alfa', 4, 0.5],
  ]);
});

test('una riga che tace su tutte le affermazioni a cui chi fa il quiz risponde va in fondo, senza NaN', () => {
  const affermazioni = [
    affermazione('reject', { alfa: 'skip', beta: 'approve', gamma: 'reject' }),
    affermazione('skip', { alfa: 'approve', beta: 'approve', gamma: 'approve' }),
    affermazione('reject', { alfa: 'skip', beta: 'approve', gamma: 'approve' }),
  ];
  // alfa per prima: deve finire in fondo anche se viene prima nell'elenco
  const r = risultati([riga('alfa'), riga('beta'), riga('gamma')], affermazioni, ALGORITMO);
  expect(r.map((x) => [x.party.alias, x.points, x.percentage])).toEqual([
    ['gamma', 2, 0.5],
    ['beta', 0, 0],
    ['alfa', 0, 0],
  ]);
});

test("un'affermazione importante vale doppio nei punti e nel massimo della riga", () => {
  const affermazioni = [
    affermazione('approve', { alfa: 'approve', beta: 'skip' }, 2),
    affermazione('approve', { alfa: 'reject', beta: 'approve' }),
  ];
  // alfa: 4 punti su 6 (4 + 2); beta tace sull'importante: 2 su 2
  const r = risultati([riga('alfa'), riga('beta')], affermazioni, ALGORITMO);
  expect(r.map((x) => [x.party.alias, x.points, x.percentage])).toEqual([
    ['beta', 2, 1],
    ['alfa', 4, 4 / 6],
  ]);
});

test('una risposta neutra vale 1 punto su 2, di chi fa il quiz o della riga', () => {
  const affermazioni = [
    affermazione('neutral', { alfa: 'approve', beta: 'neutral' }),
    affermazione('reject', { alfa: 'neutral', beta: 'skip' }),
  ];
  // alfa: 1 + 1 su 4; beta: 2 su 2 (neutro con neutro), tace sulla seconda
  const r = risultati([riga('alfa'), riga('beta')], affermazioni, ALGORITMO);
  expect(r.map((x) => [x.party.alias, x.points, x.percentage])).toEqual([
    ['beta', 2, 1],
    ['alfa', 2, 0.5],
  ]);
});
