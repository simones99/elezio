import { expect, test } from '@playwright/test';
import { CSP_DEL_SITO, senzaScorrimentoOrizzontale } from './aiuti';

// Informativa privacy breve (#54), con i punti decisi in #4: titolare e
// contatto, hosting, statistiche di visita, quiz che non lascia il
// dispositivo, diritti e reclamo al Garante.

test('l’informativa ha i punti decisi in #4', async ({ page }) => {
  await page.goto('/privacy/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'Chi è il titolare',
    'Cookie',
    'Statistiche di visita',
    'Hosting',
    'Quiz',
    'Link esterni e messaggi',
    'I tuoi diritti',
  ]);
});

test('dice a chi scrivere e rimanda alle informative di Cloudflare e del Garante', async ({ page }) => {
  await page.goto('/privacy/');
  await expect(page.getByRole('link', { name: 'elezio.contatti@proton.me' }).first()).toHaveAttribute(
    'href',
    'mailto:elezio.contatti@proton.me',
  );
  await expect(page.getByRole('link', { name: 'Informativa di Cloudflare' })).toHaveAttribute(
    'href',
    'https://www.cloudflare.com/privacypolicy/',
  );
  await expect(page.getByRole('link', { name: 'Informativa di Proton Mail' })).toHaveAttribute(
    'href',
    'https://proton.me/mail/privacy-policy',
  );
  await expect(page.getByRole('link', { name: 'Garante per la protezione dei dati personali' })).toHaveAttribute(
    'href',
    'https://www.garanteprivacy.it/',
  );
});

// #55: chi segnala scrive una email, e il testo ha già la pagina da cui arriva.
test('dice che cosa contiene l’email di una segnalazione e dove si apre il modulo pubblico', async ({ page }) => {
  await page.goto('/privacy/');
  const messaggi = page.locator('section', { has: page.getByRole('heading', { name: 'Link esterni e messaggi' }) });
  await expect(messaggi.getByRole('link', { name: 'Segnala un errore' })).toHaveAttribute('href', '/segnala/');
  await expect(messaggi).toContainText("di solito contiene già il link alla pagina di elezio da cui arrivi");
  await expect(messaggi).toContainText('il modulo per le segnalazioni pubbliche si apre su GitHub');
  // la pagina delle segnalazioni promette lo stesso uso dell'indirizzo
  await expect(messaggi).toContainText('servono solo a controllare quello che segnali e a risponderti');
  await page.goto('/segnala/');
  await expect(page.getByRole('main')).toContainText('Il tuo indirizzo email serve solo a risponderti');
});

// Articolo 13 del GDPR: durata, base giuridica e trasferimenti fuori dall'UE. I
// 6 mesi li ha decisi il maintainer, che cancella le email a mano.
test('dice per quanto tempo restano le email, perché si possono usare e quali dati escono dall’UE', async ({ page }) => {
  await page.goto('/privacy/');
  const sezione = (titolo: string) => page.locator('section', { has: page.getByRole('heading', { name: titolo }) });
  const messaggi = sezione('Link esterni e messaggi');
  await expect(messaggi).toContainText('Cancelliamo le email entro 6 mesi dalla chiusura della segnalazione.');
  await expect(messaggi).toContainText('legittimo interesse a correggere gli errori (articolo 6.1.f del GDPR)');
  await expect(messaggi).toContainText('Non serve dirci per chi voti.');
  await expect(messaggi).toContainText('Proton ha sede in Svizzera');
  await expect(messaggi.getByRole('link', { name: 'considera adeguato per la protezione dei dati' })).toHaveAttribute(
    'href',
    'https://commission.europa.eu/law/law-topic/data-protection/international-dimension-data-protection/adequacy-decisions_en',
  );
  await expect(sezione('Hosting')).toContainText('Cloudflare può trasferire dati negli Stati Uniti, in base al Data Privacy Framework.');
});

// Le email restano nella casella: «non conserva dati» vale solo per le visite.
test('sui diritti distingue le visite dalle email ricevute', async ({ page }) => {
  await page.goto('/privacy/');
  const diritti = page.locator('section', { has: page.getByRole('heading', { name: 'I tuoi diritti' }) });
  await expect(diritti).toContainText('Vale anche per le email che ci hai mandato');
  await expect(diritti).toContainText('Delle visite elezio non conserva dati con cui riconoscerti');
});

test('dice che le risposte del quiz non lasciano il dispositivo', async ({ page }) => {
  await page.goto('/privacy/');
  const quiz = page.locator('section', { has: page.getByRole('heading', { name: 'Quiz' }) });
  await expect(quiz).toContainText('non lasciano il tuo dispositivo');
});

// La CSP decide che cosa il sito può caricare: finché non ammette GoatCounter
// le visite non si contano, e l'informativa non può dire il contrario. Quando
// #52 lo collega, questo test chiede di descriverlo qui.
test('parla di GoatCounter solo se il sito lo può caricare', async ({ page }) => {
  const collegato = /goatcounter|zgo\.at/.test(CSP_DEL_SITO);
  await page.goto('/privacy/');
  const testo = await page.locator('main').innerText();
  expect(/goatcounter|zgo\.at/i.test(testo), 'l’informativa nomina GoatCounter').toBe(collegato);
  if (!collegato) expect(testo).toContain('non raccoglie statistiche di visita');
});

// #52: con GoatCounter collegato il sito fa richieste a un altro dominio e conta
// i quiz completati. L'informativa dice tutte e due le cose.
test('dice che cosa riceve GoatCounter, l’unico altro sito chiamato, e che del quiz si conta solo il completamento', async ({ page }) => {
  test.skip(!/goatcounter|zgo\.at/.test(CSP_DEL_SITO), 'GoatCounter non è collegato');
  await page.goto('/privacy/');
  const sezione = (titolo: string) => page.locator('section', { has: page.getByRole('heading', { name: titolo }) });
  await expect(sezione('Statistiche di visita')).toContainText('Lo script che conta sta su elezio.pages.dev');
  await expect(sezione('Statistiche di visita')).toContainText("l'indirizzo della pagina, la pagina da cui arrivi, il titolo e le dimensioni dello schermo");
  await expect(page.locator('main')).not.toContainText('gc.zgo.at');
  // https://www.goatcounter.com/help/privacy, «What GoatCounter stores»
  await expect(sezione('Statistiche di visita')).toContainText("tiene in memoria, fino a 8 ore, il sito, l'indirizzo IP e il browser");
  await expect(sezione('Statistiche di visita')).toContainText("l'indirizzo IP non viene mai salvato");
  for (const dato of ['browser', 'sistema operativo', 'larghezza dello schermo', 'Paese', 'regione']) {
    await expect(sezione('Statistiche di visita').getByText('GoatCounter salva solo conteggi')).toContainText(dato);
  }
  await expect(sezione('Statistiche di visita')).toContainText('quanti quiz vengono completati');
  await expect(sezione('Statistiche di visita')).toContainText('senza le risposte e senza il risultato');
  await expect(sezione('Hosting')).toContainText('tranne il conteggio mandato a GoatCounter');
  // l'header nel, che aggiunge Cloudflare
  await expect(sezione('Hosting')).toContainText('un errore di rete');
  await expect(page.locator('main')).not.toContainText('non fanno richieste ad altri siti.');
});

test('l’informativa si legge da telefono senza scorrimento orizzontale', async ({ page }) => {
  await page.goto('/privacy/');
  await senzaScorrimentoOrizzontale(page);
});
