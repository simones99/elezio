// Pop-up della mappa "chi parla di cosa" (DESIGN.md, "Pop-up della citazione").
// Un arricchimento: senza questo script il punto è un link alla riga aperta.
// Il contenuto è una copia di quello della riga, che resta l'unica fonte.

import { trova } from './trova';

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

  const apri = (punto: HTMLAnchorElement) => {
    const parole = trova<HTMLElement>(mappa, punto.hash);
    contrassegno.src = trova<HTMLImageElement>(parole, 'img').src;
    sigla.textContent = trova(parole, '[data-sigla]').textContent;
    titolo.textContent = punto.dataset['questione'] ?? '';
    corpo.replaceChildren(...trova(parole, '[data-detto]').cloneNode(true).childNodes);
    // non `.hash`: fisserebbe l'indirizzo di ora, e ?terzo= del confronto cambia
    vaiAllaScheda.setAttribute('href', `#${punto.dataset['scheda'] ?? ''}`);
    popUp.showModal();
    scorre.scrollTop = 0;
  };

  annunciaPopUp(mappa);
  // Un ascolto solo sulla mappa: vale anche per le righe messe dopo dal terzo
  // partito del confronto (src/lib/terzo-partito.ts).
  mappa.addEventListener('click', (evento) => {
    const punto = (evento.target as Element).closest<HTMLAnchorElement>('a[data-questione]');
    // Ctrl, Cmd e Maiusc aprono il link altrove, come ogni link.
    if (!punto || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
    evento.preventDefault();
    apri(punto);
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

  // Un punto toccato prima di questo script ha seguito il suo link: la riga è
  // aperta e l'indirizzo la nomina. Si torna a prima del tocco e si apre il pop-up.
  const giaToccato = [...mappa.querySelectorAll<HTMLAnchorElement>('a[data-questione]')].find((p) => p.hash === location.hash);
  if (giaToccato) {
    history.replaceState(history.state, '', location.pathname + location.search);
    trova<HTMLElement>(mappa, giaToccato.hash).closest('details')!.open = false;
    giaToccato.focus();
    apri(giaToccato);
    // Alla chiusura e non ora: finché la pagina si carica il browser la sposta
    // ancora. Con un # nell'indirizzo si è scelto di andare alla scheda.
    popUp.addEventListener('close', () => location.hash || giaToccato.scrollIntoView({ block: 'center' }), { once: true });
  }
}
