// Recapiti del progetto, usati da più pagine (#54).

/** Casella del progetto su Proton (ticket #19 e #21, CREDITS.md, playbook-fase-2.md). */
export const CONTATTO = 'elezio.contatti@proton.me';

export const REPOSITORY = 'https://github.com/simones99/elezio';

/** Template "segnalazione" delle issue (CONTRIBUTING.md). Chiede un account GitHub: per tutti c'è /segnala/ (#55). */
export const SEGNALAZIONE = `${REPOSITORY}/issues/new?template=segnalazione.yml`;

/** Un file del repository su GitHub, ramo main. */
export const fileNelRepository = (percorso: string) => `${REPOSITORY}/blob/main/${percorso}`;

/**
 * Codice del sito su GoatCounter, cioè il sottodominio di `goatcounter.com`
 * (#52): le statistiche sono su `elezio.goatcounter.com`. Vuoto: il sito non conta le visite. Lo stesso codice sta nelle CSP di
 * `public/_headers` (tests/statistiche.spec.ts).
 */
export const GOATCOUNTER: string = 'elezio';
