// Correzioni al file italiano di Open Election Compass 2.0.0-alpha.5
// (public/vendor/open-election-compass-2.0.0-alpha.5.it.json). Il file resta
// com'è, con lo SHA-256 controllato: queste stringhe vanno in
// `languages[].overwrites` e vue-i18n le fonde sopra l'originale (docs/quiz.md,
// «Testi»).
//
// - I pulsanti dicono «d'accordo / neutro / in disaccordo», come l'introduzione,
//   al posto di «Favorevole / Neutrale / Respinta».
// - «Affermazione» al posto di «dichiarazione», come nel resto del quiz e in
//   GLOSSARY.md. Un test fonde queste stringhe sul file e controlla che non resti
//   nessuna «dichiarazione».
// - «Selezione le parti» diventa «Seleziona i partiti».
// - Una riga che tace (`skip`, ADR 0008) ha il badge «non ne parla» al posto di
//   «sconosciuto» e una frase fissa, senza nota per affermazione.
//
// Sono messaggi di vue-i18n: `{count}`, `{total}`, `{party}`, `{answer}`,
// `{statement}` sono interpolazioni e `|` separa le forme del plurale. Per questo
// non passano da testoPerVueI18n.

type Opzione = Record<'button' | 'button-aria' | 'badge' | 'badge-aria' | 'status' | 'answer-aria', string>;

const maiuscola = (testo: string) => testo.charAt(0).toUpperCase() + testo.slice(1);

/** Una risposta dell'algoritmo: `nome` è la parola del pulsante, minuscola. */
const opzione = (nome: string, aria: string, partito: string): Opzione => ({
  button: maiuscola(nome),
  'button-aria': `${maiuscola(nome)}: ${aria}`,
  badge: maiuscola(nome),
  'badge-aria': `Hai risposto ${nome} a questa affermazione.`,
  status: nome,
  'answer-aria': `Il partito '{party}' è ${partito} e fornisce la seguente risposta: {answer}`,
});

/** Solo il testo per lo screen reader: l'algoritmo del quiz non le usa. */
const opzioneNonUsata = (badge: string, partito: string) => ({
  'badge-aria': `${badge} a questa affermazione.`,
  'answer-aria': `Il partito '{party}' è ${partito} e fornisce la seguente risposta: {answer}`,
});

export const CORREZIONI_ITALIANO = {
  elements: {
    'guide-button': {
      party: 'Seleziona i partiti',
      'first-thesis': 'Inizia con la prima affermazione',
      thesis: "Procedi all'affermazione successiva",
    },
    'main-navigation': {
      thesis: 'Affermazioni {count}',
      links: { theses: 'Affermazioni', compare: 'Affermazioni' },
    },
  },
  views: {
    home: {
      theses: {
        'important-button': {
          'important-aria': 'Importante: segna questa affermazione come importante per te.',
          'too-many-important':
            'Ci sono solo poche affermazioni, non puoi segnarne una come importante. | ' +
            'Per favore non segnare più di 1 affermazione come importante per ottenere un risultato significativo! | ' +
            'Per favore non segnare più di {count} affermazioni come importanti per ottenere un risultato significativo!',
        },
        'skip-button': {
          'skip-aria': 'Salta: salta questa affermazione, che non verrà conteggiata.',
          'too-many-skip':
            'Ci sono solo poche affermazioni, non ne puoi saltare. | ' +
            'Per favore non saltare più di 1 affermazione per ottenere un risultato significativo! | ' +
            'Per favore non saltare più di {count} affermazioni per ottenere un risultato significativo!',
        },
        'statement-text': {
          thesis: 'Affermazione {count} / {total}',
          'statement-aria': "L'affermazione è: '{statement}'",
          'statement-badge': {
            'skip-aria': 'Hai saltato questa affermazione.',
            'important-aria': 'Hai segnato questa affermazione come importante.',
          },
        },
        'statement-wrapper': {
          'role-aria': 'Affermazione',
          'region-aria': 'Affermazione {count} di {total}',
        },
      },
      compare: {
        'additional-analysis': {
          fields: {
            age: {
              description:
                'La tua età è importante per capire cosa pensano di queste affermazioni e di questi partiti persone di età diverse.',
            },
          },
        },
        answer: {
          skip: { 'status-text': 'non ne parla', content: 'Il documento di {party} non parla di questa proposta.' },
          empty: { content: "Il partito '{party}' non ha spiegato la sua risposta su questa affermazione." },
        },
        section: {
          explanation:
            'Per ogni affermazione trovi la risposta di ogni partito e la citazione del documento da cui viene. ' +
            'Leggere le citazioni aiuta a capire perché un partito ha risposto così.',
          'region-aria': 'Affermazione {count} di {total}',
        },
      },
    },
  },
  algorithm: {
    options: {
      approve: opzione("d'accordo", "clicca qui se sei d'accordo con questa affermazione.", "d'accordo con questa affermazione"),
      neutral: opzione('neutro', 'clicca qui per restare neutro su questa affermazione.', 'neutro su questa affermazione'),
      reject: opzione(
        'in disaccordo',
        'clicca qui se sei in disaccordo con questa affermazione.',
        'in disaccordo con questa affermazione',
      ),
      'strongly-approve': opzioneNonUsata("Hai risposto molto d'accordo", "molto d'accordo con questa affermazione"),
      partly: {
        'button-aria': "In parte: clicca qui se sei in parte d'accordo con questa affermazione.",
        ...opzioneNonUsata("Hai risposto in parte d'accordo", "in parte d'accordo con questa affermazione"),
      },
      'strongly-reject': opzioneNonUsata('Hai risposto molto in disaccordo', 'molto in disaccordo con questa affermazione'),
    },
  },
};
