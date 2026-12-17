// Livello di una posizione, ricavato dalla fonte citata (docs/schema-scheda.md,
// "Campi derivati in build", deciso in #42).

const elenco = new Intl.ListFormat('it', { type: 'conjunction' });

/**
 * "Partito" se la fonte è di un partito solo, "Coalizione" se è un accordo di
 * coalizione, altrimenti "Lista comune con" e i nomi degli altri partiti.
 */
export function livello(tipo: string, altriPartiti: string[]): string {
  if (altriPartiti.length === 0) return 'Partito';
  if (tipo === 'accordo_coalizione') return 'Coalizione';
  return `Lista comune con ${elenco.format(altriPartiti)}`;
}
