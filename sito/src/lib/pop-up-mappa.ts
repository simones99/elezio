// Pop-up della mappa "chi parla di cosa" (DESIGN.md, "Pop-up della citazione").
// Un arricchimento: senza questo script il punto è un link alla riga aperta.
// Il contenuto è una copia di quello della riga, che resta l'unica fonte.

function trova<E extends Element>(radice: ParentNode, selettore: string): E {
  const elemento = radice.querySelector<E>(selettore);
  if (!elemento) throw new Error(`mappa: manca ${selettore}`);
  return elemento;
}

/** Dice allo screen reader che i punti aprono il pop-up; da rifare se le righe cambiano (#48). */
export function annunciaPopUp(mappa: ParentNode) {
  for (const punto of mappa.querySelectorAll('a[data-questione]')) punto.setAttribute('aria-haspopup', 'dialog');
}

for (const mappa of document.querySelectorAll<HTMLElement>('[data-mappa]')) {
  const popUp = trova<HTMLDialogElement>(mappa, 'dialog');
  const contrassegno = trova<HTMLImageElement>(popUp, '[data-contrassegno]');
  const sigla = trova<HTMLElement>(popUp, '[data-sigla]');
  const titolo = trova<HTMLElement>(popUp, '[data-titolo]');
  const scorre = trova<HTMLElement>(popUp, '[data-scorre]');
  const corpo = trova<HTMLElement>(popUp, '[data-corpo]');
  const vaiAllaScheda = trova<HTMLAnchorElement>(popUp, '[data-vai]');

  annunciaPopUp(mappa);
  // Un ascolto solo sulla mappa: vale anche per le righe messe dopo dal terzo
  // partito del confronto (src/lib/terzo-partito.ts).
  mappa.addEventListener('click', (evento) => {
    const punto = (evento.target as Element).closest<HTMLAnchorElement>('a[data-questione]');
    // Ctrl, Cmd e Maiusc aprono il link altrove, come ogni link.
    if (!punto || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
    evento.preventDefault();
    const parole = trova<HTMLElement>(mappa, punto.hash);
    contrassegno.src = trova<HTMLImageElement>(parole, 'img').src;
    sigla.textContent = trova(parole, '[data-sigla]').textContent;
    titolo.textContent = punto.dataset['questione'] ?? '';
    corpo.replaceChildren(...trova(parole, '[data-detto]').cloneNode(true).childNodes);
    vaiAllaScheda.hash = punto.dataset['scheda'] ?? '';
    popUp.showModal();
    scorre.scrollTop = 0;
  });

  trova(popUp, '[data-chiudi]').addEventListener('click', () => popUp.close());
  // Il contenuto copre tutto il pop-up: un tocco sul `dialog` stesso è sul velo.
  // Conta dove il tocco comincia: chi seleziona una citazione e finisce sul velo
  // non vuole chiudere.
  let iniziatoSulVelo = false;
  popUp.addEventListener('pointerdown', (evento) => {
    iniziatoSulVelo = evento.target === popUp;
  });
  popUp.addEventListener('click', (evento) => {
    if (evento.target === popUp && iniziatoSulVelo) popUp.close();
  });
  vaiAllaScheda.addEventListener('click', () => popUp.close());
}
