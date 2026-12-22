// Le date dei contenuti sono giorni senza ora, letti in UTC.
const formato = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** "13 novembre 2026". */
export const giorno = (data: Date) => formato.format(data);
