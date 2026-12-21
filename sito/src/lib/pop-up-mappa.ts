// Pop-up della mappa "chi parla di cosa" (DESIGN.md, "Pop-up della citazione").
// Un arricchimento: senza questo script il punto è un link alla riga aperta.
// Il contenuto è una copia di quello della riga, che resta l'unica fonte.

function trova<E extends Element>(radice: ParentNode, selettore: string): E {
  const elemento = radice.querySelector<E>(selettore);
  if (!elemento) throw new Error(`mappa: manca ${selettore}`);
  return elemento;
}

for (const mappa of document.querySelectorAll<HTMLElement>('[data-mappa]')) {
  const popUp = trova<HTMLDialogElement>(mappa, 'dialog');
  const contrassegno = trova<HTMLImageElement>(popUp, '[data-contrassegno]');
  const sigla = trova<HTMLElement>(popUp, '[data-sigla]');
  const titolo = trova<HTMLElement>(popUp, '[data-titolo]');
  const corpo = trova<HTMLElement>(popUp, '[data-corpo]');
  const vaiAllaScheda = trova<HTMLAnchorElement>(popUp, '[data-vai]');

  for (const punto of mappa.querySelectorAll<HTMLAnchorElement>('a[data-questione]')) {
    punto.setAttribute('aria-haspopup', 'dialog');
    punto.addEventListener('click', (evento) => {
      // Ctrl, Cmd e Maiusc aprono il link altrove, come ogni link.
      if (evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
      evento.preventDefault();
      const parole = trova<HTMLElement>(mappa, punto.hash);
      contrassegno.src = trova<HTMLImageElement>(parole, 'img').src;
      sigla.textContent = trova(parole, '[data-sigla]').textContent;
      titolo.textContent = punto.dataset['questione'] ?? '';
      corpo.replaceChildren(...trova(parole, '[data-detto]').cloneNode(true).childNodes);
      vaiAllaScheda.hash = punto.dataset['scheda'] ?? '';
      popUp.showModal();
      popUp.scrollTop = 0;
    });
  }

  popUp.addEventListener('click', (evento) => {
    // Il contenuto copre tutto il pop-up: un tocco sul `dialog` stesso è sul velo.
    const suChiudi = evento.target instanceof Element && evento.target.closest('[data-chiudi]');
    if (evento.target === popUp || suChiudi) popUp.close();
  });
  vaiAllaScheda.addEventListener('click', () => popUp.close());
}
