import { expect, test } from '@playwright/test';
import {
  jsonPerScriptInline,
  partitiDelQuiz,
  quizDaPubblicare,
  testoPerVueI18n,
  type DatiQuiz,
  type QuizAttivo,
} from '../src/lib/quiz/genera';
import { REGOLE_QUIZ } from '../src/lib/quiz/regole';
import { readFileSync } from 'node:fs';

// Generazione del JSON di Open Election Compass (docs/quiz.md, «Mappatura sul
// JSON di Open Election Compass», «Regole di pubblicazione»), senza browser:
// sono funzioni pure sui dati delle collezioni.

const temi = Array.from({ length: 12 }, (_, i) => ({ id: `tema-${i + 1}`, nome: `Tema ${i + 1}` }));

type Affermazione = DatiQuiz['affermazioni'][number];
type Scheda = DatiQuiz['schede'][number];

/** Alfa e Beta con un programma, Gamma e Delta con un accordo, Epsilon con un documento programmatico. */
function dati(n = 20, cambia: (a: Affermazione, i: number) => void = () => {}): DatiQuiz {
  const fonti: DatiQuiz['fonti'] = [
    { id: '2022-alfa-programma', tipo: 'programma', elezione: 2022, partiti: ['alfa'] },
    { id: '2022-beta-programma', tipo: 'programma', elezione: 2022, partiti: ['beta'] },
    { id: '2022-gd-accordo', tipo: 'accordo_coalizione', elezione: 2022, partiti: ['gamma', 'delta'] },
    { id: '2022-epsilon-programmatico', tipo: 'documento_programmatico', elezione: 2022, partiti: ['epsilon'] },
  ];
  const fonteDi: Record<string, string> = {
    alfa: '2022-alfa-programma',
    beta: '2022-beta-programma',
    gamma: '2022-gd-accordo',
    delta: '2022-gd-accordo',
  };
  // Gamma e Delta citano lo stesso accordo, con le stesse parole.
  const chi = (partito: string) => (fonteDi[partito] === '2022-gd-accordo' ? "l'accordo" : partito);
  const schede: Scheda[] = Object.entries(fonteDi).flatMap(([partito, fonte]) =>
    temi.map((t) => ({
      partito,
      tema: t.id,
      elezione: 2022,
      stato: 'verificata' as const,
      citazioni: [
        { id: 'prima', fonte, pagina: 3, testo: `Prima citazione di ${chi(partito)}.` },
        { id: 'seconda', fonte, pagina: '8-9', testo: `Seconda citazione di ${chi(partito)}.` },
      ],
    })),
  );
  const affermazioni = Array.from({ length: n }, (_, i): Affermazione => {
    const accordo = (p: string) =>
      ({ alfa: i % 2 === 0, beta: i % 2 === 1, gamma: i % 3 === 0, delta: i % 3 === 0 })[p] ? 'accordo' : 'disaccordo';
    const a: Affermazione = {
      id: `2022/affermazione-${i + 1}`,
      elezione: 2022,
      tema: temi[i % 12]!.id,
      ordine: i + 1,
      testo: `Affermazione di prova ${i + 1}.`,
      stato: 'verificata',
      risposte: Object.fromEntries(
        Object.keys(fonteDi).map((p) => [p, { risposta: accordo(p), citazione: i < 12 ? 'prima' : 'seconda' }]),
      ) as Affermazione['risposte'],
    };
    cambia(a, i);
    return a;
  });
  return {
    temi,
    partiti: ['alfa', 'beta', 'gamma', 'delta', 'epsilon'].map((id) => ({
      id,
      nome: `Partito ${id[0]!.toUpperCase()}${id.slice(1)} di prova`,
      sigla: `${id[0]!.toUpperCase()}${id.slice(1)}`,
      logo: `/_astro/${id}.svg`,
    })),
    fonti,
    schede,
    affermazioni,
  };
}

function attivo(d: DatiQuiz): QuizAttivo {
  const quiz = quizDaPubblicare(d);
  expect(quiz.stato).toBe('attivo');
  return quiz as QuizAttivo;
}

const sospeso = (d: DatiQuiz) => expect(quizDaPubblicare(d).stato).toBe('sospeso');

test.describe('partiti del quiz', () => {
  test('entrano solo i partiti con programma, programma esteso o accordo di quella elezione', () => {
    const d = dati();
    d.fonti.push({ id: '2027-zeta-programma', tipo: 'programma', elezione: 2027, partiti: ['zeta'] });
    d.fonti.push({ id: '2022-beta-esteso', tipo: 'programma_esteso', elezione: 2022, partiti: ['beta'] });
    expect(partitiDelQuiz(d, 2022)).toEqual(['alfa', 'beta', 'delta', 'gamma']);
  });

  test('un partito con solo un documento programmatico resta fuori, anche dal JSON', () => {
    const quiz = attivo(dati());
    const testo = JSON.stringify(quiz.configurazione);
    expect(testo).not.toContain('epsilon');
    expect(testo).not.toContain('Epsilon');
  });
});

test.describe('regole di pubblicazione', () => {
  test(`sotto le ${REGOLE_QUIZ.minimoAffermazioni} affermazioni pubblicabili il quiz è sospeso`, () => {
    expect(REGOLE_QUIZ.minimoAffermazioni).toBe(20);
    sospeso(dati(19));
    expect(attivo(dati(20)).configurazione.theses).toHaveLength(20);
  });

  test('senza affermazioni il quiz è sospeso', () => {
    sospeso(dati(0));
  });

  for (const stato of ['bozza', 'contestata'] as const) {
    test(`un'affermazione ${stato} non entra`, () => {
      sospeso(dati(20, (a, i) => i === 0 && (a.stato = stato)));
    });
  }

  test('un\'affermazione senza la risposta di un partito del quiz non entra', () => {
    sospeso(dati(20, (a, i) => i === 0 && delete a.risposte['delta']));
  });

  test('una citazione che non è nella scheda tiene fuori l\'affermazione', () => {
    sospeso(dati(20, (a, i) => i === 0 && (a.risposte['beta']!.citazione = 'inesistente')));
  });

  for (const stato of ['bozza', 'contestata'] as const) {
    test(`una scheda citata in stato ${stato} tiene fuori l'affermazione`, () => {
      const d = dati(21);
      d.schede.find((s) => s.partito === 'alfa' && s.tema === 'tema-1')!.stato = stato;
      // tema-1 ha le affermazioni 1 e 13: ne restano 19
      sospeso(d);
    });
  }

  test('una scheda citata che non esiste tiene fuori l\'affermazione', () => {
    const d = dati(20);
    d.schede = d.schede.filter((s) => !(s.partito === 'gamma' && s.tema === 'tema-2'));
    sospeso(d);
  });

  test('vale il quiz dell\'elezione più recente con abbastanza affermazioni', () => {
    const d = dati(20);
    d.fonti.push({ id: '2027-alfa-programma', tipo: 'programma', elezione: 2027, partiti: ['alfa'] });
    d.affermazioni.push({ ...d.affermazioni[0]!, id: '2027/sola', elezione: 2027 });
    const quiz = attivo(d);
    expect(quiz.elezione).toBe(2022);
    expect(quiz.configurazione.subtitle).toEqual({ it: 'Politiche 2022' });
  });

  test('con la regola rilassata (piano di riserva) una risposta mancante diventa skip', () => {
    const d = dati(20, (a, i) => i === 0 && delete a.risposte['delta']);
    const quiz = quizDaPubblicare(d, { ...REGOLE_QUIZ, ogniPartitoDeveRispondere: false });
    expect(quiz.stato).toBe('attivo');
    const tesi = (quiz as QuizAttivo).configurazione.theses[0]!;
    expect(tesi.positions['delta']).toEqual({ position: 'skip' });
  });
});

test.describe('raggruppamenti', () => {
  test('partiti con le stesse risposte dalla stessa fonte condivisa sono una riga sola', () => {
    const { parties } = attivo(dati()).configurazione;
    expect(parties.map((p) => p.alias)).toEqual(['alfa', 'beta', 'delta-gamma']);
    const gruppo = parties[2]!;
    expect(gruppo.name).toEqual({ it: 'Delta, Gamma' });
    expect(gruppo.short).toEqual({ it: 'Delta-Gamma' });
    expect(gruppo.description).toEqual({ it: 'Accordo di coalizione depositato per le politiche 2022' });
  });

  test('una risposta diversa scioglie il raggruppamento', () => {
    const d = dati(20, (a, i) => {
      if (i === 5) a.risposte['delta']!.risposta = a.risposte['delta']!.risposta === 'accordo' ? 'disaccordo' : 'accordo';
    });
    expect(attivo(d).configurazione.parties.map((p) => p.alias)).toEqual(['alfa', 'beta', 'delta', 'gamma']);
  });

  test('risposte uguali da fonti diverse non fanno un raggruppamento', () => {
    const d = dati(20, (a) => (a.risposte['beta']!.risposta = a.risposte['alfa']!.risposta));
    expect(attivo(d).configurazione.parties.map((p) => p.alias)).toEqual(['alfa', 'beta', 'delta-gamma']);
  });

  test('un partito solo ha nome, sigla, descrizione e contrassegno', () => {
    const d = dati(20, (a, i) => {
      if (i === 5) a.risposte['delta']!.risposta = a.risposte['delta']!.risposta === 'accordo' ? 'disaccordo' : 'accordo';
    });
    const alfa = attivo(d).configurazione.parties[0]!;
    expect(alfa).toEqual({
      alias: 'alfa',
      name: { it: 'Partito Alfa di prova' },
      short: { it: 'Alfa' },
      description: { it: 'Programma depositato per le politiche 2022' },
      logo: '/_astro/alfa.svg',
    });
  });

  test('se una riga è un raggruppamento nessuna riga ha il contrassegno', () => {
    for (const p of attivo(dati()).configurazione.parties) expect(p).not.toHaveProperty('logo');
  });
});

test.describe('mappatura sul JSON di Open Election Compass', () => {
  test('intestazione, lingua, algoritmo, introduzione e link del piede', () => {
    const c = attivo(dati()).configurazione;
    expect(c.version).toBe('1');
    expect(c.algorithm).toBe('cityblock/approve-neutral-reject');
    expect(c.title).toEqual({ it: 'Quiz sui programmi' });
    expect(c.subtitle).toEqual({ it: 'Politiche 2022' });
    expect(c.languages).toHaveLength(1);
    expect(c.languages[0]!.name).toBe('Italiano');
    expect(c.languages[0]!.code).toBe('it');
    // le stringhe italiane di Open Election Compass: il bundle ha solo l'inglese
    expect(c.languages[0]!['load-from-tag']).toBe('#lingua-it');
    expect(c.introduction.text).toEqual({
      it:
        'Il quiz confronta le tue risposte con i programmi depositati per le politiche 2022. ' +
        "Per ogni affermazione scegli d'accordo, neutro o in disaccordo, oppure saltala. Non è un consiglio di voto.",
    });
    expect(c['footer-links'].map((l) => [l.text.it, l.href.it])).toEqual([
      ['Metodologia', '/metodologia/'],
      ['Temi', '/'],
      ['Crediti', '/crediti/'],
      ['Privacy', '/privacy/'],
    ]);
    expect(c).not.toHaveProperty('analysis');
  });

  test('la formula sostituisce la spiegazione del risultato', () => {
    const c = attivo(dati()).configurazione;
    expect(c.languages[0]!.overwrites.views.home.match.section.explanation).toBe(
      '2 punti se la tua risposta coincide con quella del partito, 1 se una delle due è neutra, 0 se sono opposte. ' +
        'Le affermazioni che segni come importanti valgono doppio, quelle saltate non contano. ' +
        "L'affinità è la percentuale sul massimo possibile.",
    );
  });

  test("le stringhe italiane di Open Election Compass sono corrette e i pulsanti dicono d'accordo, neutro, in disaccordo", () => {
    const { overwrites } = attivo(dati()).configurazione.languages[0]!;
    // «Selezione le parti» nel file italiano di Open Election Compass
    expect(overwrites.elements['guide-button'].party).toBe('Seleziona i partiti');
    // «Favorevole / Neutrale / Respinta»: le stesse parole dell'introduzione
    expect(overwrites.algorithm.options.approve).toEqual({
      button: "D'accordo",
      'button-aria': "D'accordo: clicca qui se sei d'accordo con questa affermazione.",
      badge: "D'accordo",
      'badge-aria': "Hai risposto d'accordo a questa affermazione.",
      status: "d'accordo",
      'answer-aria': "Il partito '{party}' è d'accordo con questa affermazione e fornisce la seguente risposta: {answer}",
    });
    expect(overwrites.algorithm.options.neutral).toEqual({
      button: 'Neutro',
      'button-aria': 'Neutro: clicca qui per restare neutro su questa affermazione.',
      badge: 'Neutro',
      'badge-aria': 'Hai risposto neutro a questa affermazione.',
      status: 'neutro',
      'answer-aria': "Il partito '{party}' è neutro su questa affermazione e fornisce la seguente risposta: {answer}",
    });
    expect(overwrites.algorithm.options.reject).toEqual({
      button: 'In disaccordo',
      'button-aria': 'In disaccordo: clicca qui se sei in disaccordo con questa affermazione.',
      badge: 'In disaccordo',
      'badge-aria': 'Hai risposto in disaccordo a questa affermazione.',
      status: 'in disaccordo',
      'answer-aria': "Il partito '{party}' è in disaccordo con questa affermazione e fornisce la seguente risposta: {answer}",
    });
  });

  test('il contatore dice «Affermazione», non «Dichiarazione»', () => {
    const { overwrites } = attivo(dati()).configurazione.languages[0]!;
    // messaggio di vue-i18n con {count} e {total} da interpolare
    expect(overwrites.views.home.theses['statement-text'].thesis).toBe('Affermazione {count} / {total}');
  });

  test('con le sostituzioni nessuna stringa italiana di Open Election Compass dice «dichiarazione»', () => {
    type Messaggi = { [chiave: string]: string | Messaggi };
    const file = new URL('../public/vendor/open-election-compass-2.0.0-alpha.5.it.json', import.meta.url);
    const originale = JSON.parse(readFileSync(file, 'utf8')) as Messaggi;
    // come mergeLocaleMessage di vue-i18n: le sostituzioni vincono, chiave per chiave
    const fondi = (base: Messaggi, sopra: Messaggi): Messaggi => {
      const uscita: Messaggi = { ...base };
      for (const [k, v] of Object.entries(sopra)) {
        const b = base[k];
        uscita[k] = typeof v === 'object' && typeof b === 'object' ? fondi(b, v) : v;
      }
      return uscita;
    };
    const stringhe = (m: Messaggi, percorso = ''): [string, string][] =>
      Object.entries(m).flatMap(([k, v]) => (typeof v === 'string' ? [[`${percorso}${k}`, v] as [string, string]] : stringhe(v, `${percorso}${k}.`)));
    const { overwrites } = attivo(dati()).configurazione.languages[0]!;

    expect(stringhe(originale).filter(([, v]) => /dichiaraz/i.test(v)).length).toBeGreaterThan(0);
    expect(stringhe(fondi(originale, overwrites as unknown as Messaggi)).filter(([, v]) => /dichiaraz/i.test(v))).toEqual([]);
    // plurali di vue-i18n (`|`) e interpolazioni restano sintassi, senza escape
    expect(overwrites.views.home.theses['skip-button']['too-many-skip']).toBe(
      'Ci sono solo poche affermazioni, non ne puoi saltare. | ' +
        'Per favore non saltare più di 1 affermazione per ottenere un risultato significativo! | ' +
        'Per favore non saltare più di {count} affermazioni per ottenere un risultato significativo!',
    );
    expect(overwrites.elements['main-navigation'].thesis).toBe('Affermazioni {count}');
    expect(overwrites.elements['guide-button'].thesis).toBe("Procedi all'affermazione successiva");
  });

  test('le affermazioni seguono ordine, con il nome del tema e le posizioni di ogni riga', () => {
    const d = dati(20);
    d.affermazioni.reverse();
    const { theses } = attivo(d).configurazione;
    expect(theses.map((t) => t.statement.it)).toEqual(Array.from({ length: 20 }, (_, i) => `Affermazione di prova ${i + 1}.`));
    expect(theses[0]!.title).toEqual({ it: 'Tema 1' });
    expect(theses[1]!.title).toEqual({ it: 'Tema 2' });
    expect(Object.keys(theses[0]!.positions)).toEqual(['alfa', 'beta', 'delta-gamma']);
    expect(theses[0]!.positions['alfa']!.position).toBe('approve');
    expect(theses[0]!.positions['beta']!.position).toBe('reject');
  });

  test('la spiegazione è la citazione con documento e pagina', () => {
    const { theses } = attivo(dati()).configurazione;
    expect(theses[0]!.positions['alfa']!.explanation).toEqual({ it: '«Prima citazione di alfa.» (Programma 2022, p. 3)' });
    expect(theses[12]!.positions['delta-gamma']!.explanation).toEqual({
      it: "«Seconda citazione di l'accordo.» (Accordo di coalizione 2022, pp. 8-9)",
    });
  });

  test('in un raggruppamento citazioni diverse della stessa fonte si mostrano tutte', () => {
    const d = dati();
    d.schede.find((s) => s.partito === 'gamma' && s.tema === 'tema-1')!.citazioni[0]!.testo = 'Parole di Gamma.';
    const { theses } = attivo(d).configurazione;
    expect(theses[0]!.positions['delta-gamma']!.explanation).toEqual({
      it: "«Prima citazione di l'accordo.» (Accordo di coalizione 2022, p. 3) «Parole di Gamma.» (Accordo di coalizione 2022, p. 3)",
    });
  });
});

test.describe('escape per vue-i18n', () => {
  test('i caratteri della sintassi dei messaggi diventano interpolazioni letterali', () => {
    expect(testoPerVueI18n('a {b} c@d e|f 10% $g')).toBe("a {'{'}b{'}'} c{'@'}d e{'|'}f 10{'%'} {'$'}g");
    expect(testoPerVueI18n("Un testo semplice, con l'apostrofo.")).toBe("Un testo semplice, con l'apostrofo.");
  });

  test('vale per citazioni e nomi dei partiti nel JSON', () => {
    const d = dati();
    d.schede.find((s) => s.partito === 'alfa' && s.tema === 'tema-1')!.citazioni[0]!.testo = 'Scrivi a info@alfa.it {subito}';
    d.partiti.find((p) => p.id === 'alfa')!.nome = 'Alfa | prova';
    const c = attivo(d).configurazione;
    expect(c.theses[0]!.positions['alfa']!.explanation?.it).toBe(
      "«Scrivi a info{'@'}alfa.it {'{'}subito{'}'}» (Programma 2022, p. 3)",
    );
    expect(c.parties[0]!.name.it).toBe("Alfa {'|'} prova");
  });
});

test('il JSON in uno script inline non può chiudere il tag', () => {
  const testo = jsonPerScriptInline({ a: '</script><script>alert(1)</script>', b: '<!--' });
  expect(testo).not.toContain('<');
  expect(JSON.parse(testo)).toEqual({ a: '</script><script>alert(1)</script>', b: '<!--' });
});
