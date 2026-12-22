/** L'elemento che la pagina deve avere; se manca è un errore del sito, non un caso da gestire. */
export function trova<E extends Element>(radice: ParentNode, selettore: string): E {
  const elemento = radice.querySelector<E>(selettore);
  if (!elemento) throw new Error(`manca ${selettore}`);
  return elemento;
}
