---
name: revisione-elezio
description: Apre la pagina locale per rivedere le schede in bozza di elezio, con citazioni, testo estratto e PDF originale accanto, cronometro per tema e scorciatoie, e salva le decisioni nelle schede su un ramo in un worktree a parte. Usala quando l'utente vuole rivedere, verificare o continuare la revisione delle schede di un partito o di un programma di elezio, anche se dice solo "revisione PD" o "riprendiamo le revisioni".
---

# Revisione delle schede di elezio

Una revisione copre un documento fonte, con tutti i suoi temi. Il giudizio è dell'utente: tu apri la pagina e, alla fine, porti il lavoro in un commit.

## 1. Apri

Dalla cartella principale di elezio:

```
python .claude/skills/revisione-elezio/server.py           # cosa resta in bozza su main
python .claude/skills/revisione-elezio/server.py pd        # apre una fonte
```

Il secondo comando resta acceso: lancialo in background e leggi l'uscita finché compare `pagina http://…`. Crea, o riprende, il ramo `task/47-revisione-<fonte>` nel worktree `elezio-revisione-<fonte>`, accanto alla cartella `elezio`. Non cambia ramo nella cartella `elezio`.

Se si ferma per «rami non uniti che toccano le stesse schede», guarda quei rami prima di usare `--ignora-rami`: una revisione già fatta può non essere ancora in `main`.

L'elenco legge `main`: una fonte rivista su un ramo non unito risulta ancora in bozza.

Se l'utente non dice quale fonte, proponi la prima con un worktree di revisione aperto, altrimenti la più corta.

Di' all'utente in due righe le scorciatoie: J/K scorre, R regge, T togli, A allarga alla frase, / cerca, D mostra o nasconde il PDF, P pausa. Per le sotto-questioni vuote: V la prossima, N il passaggio dopo (Maiusc+N quello prima), C resta vuota. Il cronometro parte quando si apre un tema, lettura compresa; si ferma da solo dopo 5 minuti senza clic, tasti o rotella, e quei minuti non li conta.

## 2. Durante

- «Segna verificata» e «Lascia in bozza» scrivono subito i file, per tutti i partiti della fonte, solo se la verifica della pipeline passa.
- Una scheda si può segnare verificata solo quando ogni sotto-questione senza citazioni è stata controllata (`docs/pipeline.md`, #42). La pagina le elenca e ne cerca le parole in tutto il testo estratto, titoli di sezione compresi, non solo nei passaggi assegnati al tema. Un passaggio aggiunto da quella ricerca prende la sotto-questione da solo.
- Le parole cercate stanno in `ricerche.yaml`, per tema e sotto-questione: se l'utente trova una proposta che la ricerca non mostrava, aggiungi lì la parola e ricarica la pagina. Zero passaggi non provano che la proposta non ci sia.
- Giudizi, sotto-questioni controllate e tempi stanno in `revisione-<fonte>.json` nella cartella git del worktree (`git rev-parse --absolute-git-dir`). Sopravvivono al riavvio del server e non entrano nei commit.
- Ogni tema ha nel file anche `registro`: ogni avvio, pausa e stop del cronometro, con ora, motivo (apertura del tema, attività, tasto P, inattività, cambio tema, decisione, chiusura della pagina) e secondi contati fino a lì. Serve a spiegare un tempo che sembra sbagliato.
- Non modificare le schede mentre l'utente lavora: la pagina ripartirebbe dal file e perderebbe i giudizi del tema aperto.

## 3. Chiudi

Quando l'utente dice che ha finito:

1. Dal worktree, in `pipeline/`, lancia `python -m elezio_pipeline verifica`. Riporta le citazioni sovrapposte di quel partito, errori e avvisi: l'utente sceglie il tema che tiene la frase, oppure li tiene tutti e due e tu aggiungi `anche_in` alle due citazioni (`docs/schema-scheda.md`, #132).
2. Leggi `git diff` e segnala, senza correggere: sintesi che parlano di una citazione tolta, citazioni su argomenti che `temi.yaml` esclude, note che dicono ancora «da controllare». Le schede portano il nome dell'utente come revisore, quindi ogni parola cambiata dopo la sua revisione va approvata dall'utente.
3. Commit, push e PR solo se l'utente lo chiede. Una PR per fonte, «Parte di #47», con i tempi presi dal file dei progressi: per tema, media e totale, contro il budget di 10 minuti a scheda, e con l'elenco delle sotto-questioni vuote. Prima di riportare un tempo che sembra strano (pochi secondi, valori uguali tra temi), guarda il suo `registro`.
4. Ferma il server. Rimuovi il worktree solo a ramo unito e dopo averlo chiesto: con lui spariscono i tempi.
