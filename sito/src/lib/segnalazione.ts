// L'email di «Segnala un errore» (/segnala/, #55). La usano la build, per il
// link che funziona anche senza JavaScript, e il browser, che ci aggiunge la
// pagina da cui si arriva.
import { CONTATTO } from './progetto';

/** Il link che apre l'email alla casella del progetto, con le domande già scritte. */
export function emailDiSegnalazione(pagina = ''): string {
  const testo = [
    `Pagina: ${pagina}`,
    'Cosa non va: ',
    '',
    'Se riguarda un programma, anche:',
    'Partito: ',
    'Cosa dice il documento, e a che pagina: ',
  ].join('\r\n');
  // encodeURIComponent e non URLSearchParams: in un mailto gli spazi sono %20 (RFC 6068)
  return `mailto:${CONTATTO}?subject=${encodeURIComponent('Segnalazione su elezio')}&body=${encodeURIComponent(testo)}`;
}
