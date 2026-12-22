// Terzo partito del confronto (ADR 0006, #48): `?terzo=<slug>` sulla pagina di
// una coppia. Scheda e righe della mappa vengono dall'HTML della pagina tema,
// che ha già tutti i partiti: così una scheda si disegna in un posto solo
// (Scheda.astro) ed è la stessa ovunque. Senza questo script resta la coppia, e
// ogni partito della scelta è un link alla pagina di scelta.
import { aConfronto, indirizzoDelConfronto, stessoDocumento } from './confronto';
import { annunciaPopUp } from './pop-up-mappa';
import { trova } from './trova';

const PARAMETRO = 'terzo';
const scelta = trova<HTMLElement>(document, '[data-scelta]');
const tema = scelta.dataset['tema']!;
const schede = trova<HTMLElement>(document, '[data-schede]');
const sezioneMappa = trova<HTMLElement>(document, '[data-mappa]');
const mappaDellaCoppia = trova<HTMLElement>(sezioneMappa, '[data-righe]');
const frase = trova<HTMLElement>(document, '[data-frase]');
const documentoComune = trova<HTMLElement>(scelta, '[data-documento-comune]');
const errore = trova<HTMLElement>(scelta, '[role=alert]');
const aggiungi = document.querySelector<HTMLElement>('[data-aggiungi]');

const idDi = (e: Element) => (e as HTMLElement).dataset['partito']!;
/** Un link per partito, in ordine alfabetico per sigla: dà l'ordine a tutto il resto. */
const link = new Map([...scelta.querySelectorAll<HTMLAnchorElement>('a[data-partito]')].map((a) => [idDi(a), a]));
const inOrdine = (ids: string[]) => [...link.keys()].filter((id) => ids.includes(id));
const sigla = (id: string) => link.get(id)!.textContent!.trim();

const coppia = [...schede.querySelectorAll('article')].map(idDi) as [string, string];
const hrefDellaCoppia = new Map(coppia.map((id) => [id, link.get(id)!.href]));
const titolo = document.title;
const fraseDellaCoppia = frase.textContent!;

let terzo: string | undefined;
let paginaTema: Promise<Document> | undefined;

function caricaTema(): Promise<Document> {
  paginaTema ??= fetch(`/temi/${tema}/`).then(async (r) => {
    if (!r.ok) throw new Error(`/temi/${tema}/: ${r.status}`);
    return new DOMParser().parseFromString(await r.text(), 'text/html');
  });
  // un errore non resta in memoria: il tocco successivo riprova
  paginaTema.catch(() => (paginaTema = undefined));
  return paginaTema;
}

/** La mappa della pagina tema con le sole colonne di `ids`. */
function mappaDi(pagina: Document, ids: string[]): HTMLElement {
  const mappa = document.importNode(trova<HTMLElement>(pagina, '[data-righe]'), true);
  for (const e of mappa.querySelectorAll('[data-partito]')) if (!ids.includes(idDi(e))) e.remove();
  // "Altro nel tema" c'è solo se uno dei partiti ne ha, come in righeDellaMappa
  for (const riga of mappa.querySelectorAll('[data-riga]')) if (!riga.querySelector('a[data-questione]')) riga.remove();
  mappa.style.setProperty('--partiti', String(ids.length));
  return mappa;
}

function mettiLaMappa(nuova: HTMLElement) {
  const attuale = trova<HTMLElement>(sezioneMappa, '[data-righe]');
  const riga = (e: Element) => e.closest<HTMLElement>('[data-riga]')!.dataset['riga'];
  const aperte = [...attuale.querySelectorAll('details[open]')].map(riga);
  for (const d of nuova.querySelectorAll('details')) d.open = aperte.includes(riga(d));
  attuale.replaceWith(nuova);
  annunciaPopUp(sezioneMappa);
}

function aggiornaLaScelta() {
  const scelti = terzo ? [...coppia, terzo] : coppia;
  if (aggiungi) aggiungi.hidden = Boolean(terzo);
  for (const [id, a] of link) {
    const scelto = scelti.includes(id);
    a.classList.toggle('scelto', scelto);
    a.removeAttribute('aria-disabled');
    a.removeAttribute('role');
    if (id === terzo) a.href = location.pathname;
    else if (scelto && terzo) a.href = indirizzoDelConfronto(tema, terzo, coppia.find((c) => c !== id)!);
    else if (scelto) a.href = hrefDellaCoppia.get(id)!;
    else if (!terzo) a.href = `?${PARAMETRO}=${id}`;
    else {
      // già tre: senza href non è un link attivo, il ruolo dice che lo è di solito
      a.removeAttribute('href');
      a.setAttribute('role', 'link');
      a.setAttribute('aria-disabled', 'true');
    }
    const azione = scelto ? (terzo ? 'nel confronto. Togli' : 'nel confronto. Cambia') : terzo ? 'per aggiungerlo togline uno' : 'aggiungi al confronto';
    a.setAttribute('aria-label', `${sigla(id)}, ${azione}`);
  }
}

/** Senza argomento torna alla coppia. */
function disegna(aggiunto?: { id: string; pagina: Document }) {
  for (const li of schede.querySelectorAll('[data-terzo]')) li.remove();
  terzo = aggiunto?.id;
  const ids = inOrdine(terzo ? [...coppia, terzo] : coppia);
  if (aggiunto) {
    const { id, pagina } = aggiunto;
    const li = schede.firstElementChild!.cloneNode(false) as HTMLElement;
    li.dataset['terzo'] = '';
    li.append(document.importNode(trova(pagina, `article[data-partito="${id}"]`), true));
    schede.insertBefore(li, schede.children[ids.indexOf(id)] ?? null);
    mettiLaMappa(mappaDi(pagina, ids));
  } else {
    mettiLaMappa(mappaDellaCoppia);
  }
  frase.textContent = aConfronto(ids.map(sigla));
  const documenti = [...schede.querySelectorAll<HTMLElement>('article')].map((e) => ({ sigla: sigla(idDi(e)), documenti: e.dataset['documenti']! }));
  documentoComune.textContent = stessoDocumento(documenti);
  documentoComune.hidden = documentoComune.textContent === '';
  document.title = titolo.replace(fraseDellaCoppia, frase.textContent);
  aggiornaLaScelta();
}

/** L'ultima richiesta: una risposta arrivata dopo un altro tocco non conta. */
let ultima = 0;

/** Vero se la pagina ora mostra `nuovo` (nessun terzo partito se è undefined). */
async function mostra(nuovo: string | undefined): Promise<boolean> {
  const questa = ++ultima;
  errore.hidden = true;
  if (nuovo === terzo) return true;
  if (!nuovo) {
    disegna();
    return true;
  }
  try {
    const pagina = await caricaTema();
    if (questa !== ultima) return false;
    disegna({ id: nuovo, pagina });
    return true;
  } catch {
    if (questa !== ultima) return false;
    errore.textContent = `La scheda di ${sigla(nuovo)} non si è caricata. Riprova.`;
    errore.hidden = false;
    return false;
  }
}

/** Mostra quello che dice l'indirizzo; un terzo partito che non vale sparisce. */
function dallIndirizzo() {
  const chiesto = new URLSearchParams(location.search).get(PARAMETRO);
  const valido = chiesto !== null && link.has(chiesto) && !coppia.includes(chiesto);
  if (chiesto !== null && !valido) history.replaceState(null, '', location.pathname);
  void mostra(valido ? chiesto : undefined);
}

scelta.addEventListener('click', async (evento) => {
  const a = (evento.target as Element).closest<HTMLAnchorElement>('a[data-partito]');
  // Ctrl, Cmd e Maiusc aprono il link altrove, come ogni link.
  if (!a?.hasAttribute('href') || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
  const id = idDi(a);
  if (coppia.includes(id)) return; // un'altra pagina
  evento.preventDefault();
  const nuovo = id === terzo ? undefined : id;
  if (!(await mostra(nuovo))) return;
  // l'indirizzo può già dirlo: un link condiviso che non si era caricato
  if (nuovo && new URLSearchParams(location.search).get(PARAMETRO) === nuovo) return;
  history.pushState(null, '', nuovo ? `?${PARAMETRO}=${nuovo}` : location.pathname);
});

window.addEventListener('popstate', dallIndirizzo);
aggiornaLaScelta();
dallIndirizzo();
