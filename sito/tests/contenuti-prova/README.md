# Contenuti di prova

Contenuti finti per il test di fumo Playwright (`tests/smoke.spec.ts`): il sito si costruisce da qui con `ELEZIO_CONTENUTI=tests/contenuti-prova`. Partiti, documenti, citazioni e schede sono inventati e non vanno mai pubblicati; il sito vero legge solo `../contenuti`.

Copre i casi che il test controlla: una scheda verificata con due citazioni (Alfa), una posizione assente verificata (Beta), una bozza che non deve comparire (Gamma), con nota, `bozza_da` e sotto-questione per lo strumento di revisione (`tests/revisione.spec.ts`). Alfa ha anche una bozza con posizione assente su Ambiente. I temi sono copiati da `contenuti/temi.yaml`, con Ambiente dopo Sanità come nel file vero, così l'ordine del file è diverso da quello alfabetico.
