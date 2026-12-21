import { expect, test } from '@playwright/test';
import { righeDellaMappa } from '../src/lib/mappa';

// Le righe della mappa "chi parla di cosa" (docs/schema-scheda.md, "Campi
// derivati in build"; DESIGN.md, "Mappa"), senza browser.

const QUESTIONI = ['Medicina territoriale', 'Salute mentale'];
const scheda = (id: string, ...sottoQuestioni: (string | undefined)[]) => ({
  id,
  citazioni: sottoQuestioni.map((sottoQuestione, i) => ({ sottoQuestione, testo: `${id} ${i + 1}` })),
});
const segni = (righe: ReturnType<typeof righeDellaMappa>) => righe.map((r) => [r.nome, ...r.celle.map((c) => c.segno)]);

test('il punto è pieno se una citazione della scheda ha quella sotto-questione, altrimenti è vuoto', () => {
  const righe = righeDellaMappa(QUESTIONI, [scheda('alfa', 'Salute mentale'), scheda('beta', 'Medicina territoriale', 'Salute mentale')]);
  expect(segni(righe)).toEqual([
    ['Medicina territoriale', 'vuoto', 'pieno'],
    ['Salute mentale', 'pieno', 'pieno'],
  ]);
});

test('ogni cella porta tutte e sole le citazioni di quel partito su quella questione', () => {
  const [territoriale] = righeDellaMappa(QUESTIONI, [scheda('alfa', 'Medicina territoriale', 'Salute mentale', 'Medicina territoriale')]);
  expect(territoriale?.celle[0]?.citazioni.map((c) => c.testo)).toEqual(['alfa 1', 'alfa 3']);
});

test('una posizione assente ha un cerchio vuoto in ogni questione', () => {
  expect(segni(righeDellaMappa(QUESTIONI, [scheda('beta')]))).toEqual([
    ['Medicina territoriale', 'vuoto'],
    ['Salute mentale', 'vuoto'],
  ]);
});

test('le citazioni senza sotto-questione stanno in "Altro nel tema", dove chi non ne ha ha un trattino', () => {
  const righe = righeDellaMappa(QUESTIONI, [scheda('alfa', undefined), scheda('beta', 'Salute mentale')]);
  expect(segni(righe).at(-1)).toEqual(['Altro nel tema', 'pieno', 'niente']);
});

test('una sotto-questione che non è del tema ferma la build, invece di sparire dalla mappa', () => {
  expect(() => righeDellaMappa(QUESTIONI, [scheda('2022/alfa/sanita', 'Salute mentalle')])).toThrow(
    '2022/alfa/sanita: "Salute mentalle" non è una sotto-questione del tema',
  );
});
