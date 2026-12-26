// Nel browser, dopo il bundle di Open Election Compass 2.0.0-alpha.5, che resta
// invariato: sostituisce il getter `parties/results` con il calcolo di
// massimo.ts, sul massimo della singola riga del quiz (#108).
//
// Lo store Vuex si raggiunge dall'app Vue montata su #open-election-compass
// (`__vue_app__`, `config.globalProperties.$store`), API pubbliche di Vue 3 e
// Vuex 4. `store.hotUpdate` sostituisce tutto l'oggetto `getters` del modulo e
// anche `namespaced`: per questo si ripassano `namespaced` e gli altri tre
// getter del modulo, copiati dal sorgente della 2.0.0-alpha.5. Lo script
// parte dopo il bundle, che monta il quiz in modo sincrono: i componenti sono
// già montati, e quando calcolano il risultato leggono il getter nuovo
// (tests/quiz-righe-che-tacciono.spec.ts). Non è provato il caso di un
// risultato già calcolato prima di `hotUpdate`, che con lo script al
// caricamento della pagina non capita.
import { risultati, type Affermazione, type Algoritmo } from './massimo';

interface Riga {
  alias: string;
  selected: boolean;
}

interface StatoPartiti {
  parties: Riga[];
  chosen: boolean;
}

interface Store {
  hotUpdate(modulo: unknown): void;
  watch<T>(valore: (stato: { parties: StatoPartiti }) => T, quando: (nuovo: T) => void): void;
}

/** Lo store di Open Election Compass, oppure un errore se il quiz non è montato. */
export function storeDelQuiz(contenitore: Element | null): Store {
  const app = (contenitore as { __vue_app__?: { config: { globalProperties: { $store?: Store } } } } | null)?.__vue_app__;
  const store = app?.config.globalProperties.$store;
  if (!store) throw new Error('quiz: Open Election Compass non è montato su #open-election-compass');
  return store;
}

export function installaMassimoPerRiga(store: Store) {
  store.hotUpdate({
    modules: {
      parties: {
        namespaced: true,
        getters: {
          parties: (s: StatoPartiti) => s.parties,
          selectedParties: (s: StatoPartiti) => s.parties.filter((p) => p.selected),
          chosen: (s: StatoPartiti) => s.chosen,
          results: (_s: StatoPartiti, g: { selectedParties: Riga[] }, _rs: unknown, rg: Record<string, unknown>) =>
            risultati(g.selectedParties, rg['theses/theses'] as Affermazione[], rg['algorithm/algorithm'] as Algoritmo),
        },
      },
    },
  });
}
