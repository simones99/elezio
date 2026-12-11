import { expect, test } from '@playwright/test';
import { risultati, type Algoritmo, type Tesi } from '../src/lib/quiz/massimo';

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

type Posizione = Tesi['status'];

/** Una tesi con la risposta di chi fa il quiz e quelle delle righe. */
const tesi = (status: Posizione, positions: Record<string, Posizione>, factor = 1): Tesi => ({ status, factor, positions });

const riga = (alias: string) => ({ alias });

test("l'affinità di una riga che tace è sul suo massimo, non su quello di tutte le affermazioni", () => {
  const elenco = [
    tesi('approve', { alfa: 'approve', beta: 'approve' }),
    tesi('approve', { alfa: 'reject', beta: 'skip' }),
  ];
  const [alfa, beta] = [riga('alfa'), riga('beta')];
  const r = risultati([alfa, beta], elenco, ALGORITMO);
  // alfa: 2 punti su 4; beta tace sulla seconda: 2 su 2, non 2 su 4
  expect(r.find((x) => x.party === beta)).toMatchObject({ points: 2, percentage: 1 });
  expect(r.find((x) => x.party === alfa)).toMatchObject({ points: 2, percentage: 0.5 });
});

test('le righe sono in ordine di affinità, non di punti', () => {
  const elenco = [
    tesi('approve', { alfa: 'approve', beta: 'skip' }),
    tesi('approve', { alfa: 'approve', beta: 'skip' }),
    tesi('approve', { alfa: 'reject', beta: 'approve' }),
    tesi('approve', { alfa: 'reject', beta: 'skip' }),
  ];
  const [alfa, beta] = [riga('alfa'), riga('beta')];
  // alfa ha più punti (4 contro 2) ma affinità minore (50% contro 100%)
  const r = risultati([alfa, beta], elenco, ALGORITMO);
  expect(r.map((x) => [x.party.alias, x.points, x.percentage])).toEqual([
    ['beta', 2, 1],
    ['alfa', 4, 0.5],
  ]);
});

test('una riga che tace su tutte le affermazioni a cui chi fa il quiz risponde va in fondo, senza NaN', () => {
  const elenco = [
    tesi('reject', { alfa: 'skip', beta: 'approve', gamma: 'reject' }),
    tesi('skip', { alfa: 'approve', beta: 'approve', gamma: 'approve' }),
    tesi('reject', { alfa: 'skip', beta: 'approve', gamma: 'approve' }),
  ];
  // alfa per prima: deve finire in fondo anche se viene prima nell'elenco
  const r = risultati([riga('alfa'), riga('beta'), riga('gamma')], elenco, ALGORITMO);
  expect(r.map((x) => [x.party.alias, x.points, x.percentage])).toEqual([
    ['gamma', 2, 0.5],
    ['beta', 0, 0],
    ['alfa', 0, 0],
  ]);
});
