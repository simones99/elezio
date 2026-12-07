import { expect, test } from '@playwright/test';
import { leggiCrediti, pezzi } from '../src/lib/crediti.mjs';

// Pagina /crediti/ (#54): si genera in build da CREDITS.md, così una voce
// nuova del file entra nel sito da sola. Prima le prove del lettore del file,
// senza browser, poi la pagina costruita dai contenuti di prova.

const ESEMPIO = `# Crediti

Testo di apertura con le regole per chi aggiunge una voce: non va nella pagina.

- una regola;
- un'altra regola.

## Codice

| Componente | Link | Licenza | Cosa è stato preso | Stato |
| --- | --- | --- | --- | --- |
| Libreria Uno | https://example.org/uno | MIT | Il file \`uno.js\` copiato in \`public/\` | incluso |
| Libreria Due | https://example.org/due | GPL-3.0 | Niente \\| per ora | previsto |

## Servizi

Servizi esterni: si elencano perché il lettore sappia
chi tratta le sue richieste.

| Servizio | Link | Condizioni | Uso | Stato |
| --- | --- | --- | --- | --- |
| Hosting | https://example.org/hosting | Piano gratuito | Il sito | previsto |
`;

test.describe('lettura di CREDITS.md', () => {
  test('una sezione per ogni titolo di secondo livello, senza il testo di apertura', () => {
    const sezioni = leggiCrediti(ESEMPIO);
    expect(sezioni.map((s) => s.titolo)).toEqual(['Codice', 'Servizi']);
    expect(JSON.stringify(sezioni)).not.toContain('regola');
  });

  test('colonne e righe della tabella, con le celle senza spazi ai bordi', () => {
    const [codice] = leggiCrediti(ESEMPIO);
    expect(codice?.colonne).toEqual(['Componente', 'Link', 'Licenza', 'Cosa è stato preso', 'Stato']);
    expect(codice?.righe).toHaveLength(2);
    expect(codice?.righe[0]).toEqual(['Libreria Uno', 'https://example.org/uno', 'MIT', 'Il file `uno.js` copiato in `public/`', 'incluso']);
  });

  test('una barra preceduta da backslash resta dentro la cella', () => {
    const [codice] = leggiCrediti(ESEMPIO);
    expect(codice?.righe[1]?.[3]).toBe('Niente | per ora');
  });

  test('il paragrafo sotto il titolo diventa la nota della sezione, su una riga', () => {
    const [codice, servizi] = leggiCrediti(ESEMPIO);
    expect(codice?.nota).toBeUndefined();
    expect(servizi?.nota).toBe('Servizi esterni: si elencano perché il lettore sappia chi tratta le sue richieste.');
  });

  test('una riga nuova nel file è una voce nuova', () => {
    const conVoceNuova = ESEMPIO.replace(
      '| Hosting |',
      '| Analytics | https://example.org/analytics | EUPL-1.2 | Conteggio delle visite | previsto |\n| Hosting |',
    );
    expect(leggiCrediti(conVoceNuova)[1]?.righe.map((r) => r[0])).toEqual(['Analytics', 'Hosting']);
  });

  test('una riga con un numero di celle diverso dalle colonne ferma la lettura, con la riga', () => {
    const rotto = ESEMPIO.replace('| MIT |', '| MIT | in più |');
    expect(() => leggiCrediti(rotto)).toThrow(/CREDITS\.md, riga 12: 6 celle per 5 colonne/);
  });

  test('una sezione senza tabella ferma la lettura', () => {
    expect(() => leggiCrediti('## Vuota\n\nSolo testo.\n')).toThrow(/CREDITS\.md: la sezione "Vuota" non ha una tabella/);
  });

  test('un file senza sezioni ferma la lettura', () => {
    expect(() => leggiCrediti('# Crediti\n\nNiente.\n')).toThrow(/CREDITS\.md: nessuna sezione/);
  });
});

test('il codice tra apici inversi diventa un pezzo a parte', () => {
  expect(pezzi('Il file `uno.js` copiato in `public/`')).toEqual([
    { testo: 'Il file ', codice: false },
    { testo: 'uno.js', codice: true },
    { testo: ' copiato in ', codice: false },
    { testo: 'public/', codice: true },
  ]);
  expect(pezzi('senza codice')).toEqual([{ testo: 'senza codice', codice: false }]);
});
