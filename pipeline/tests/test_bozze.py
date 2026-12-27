"""`pipeline bozze`: dal JSON del modello al file scheda (docs/pipeline.md, ADR 0005)."""

import datetime
import json

from conftest import FONTE, SENZA_CONTENUTO, TRONCATA

from elezio_pipeline.__main__ import main
from elezio_pipeline.llm import MAX_TOKEN_RISPOSTA

CITAZIONE_VERA = "Uno psicologo di base in ogni distretto."
CITAZIONE_VERA_2 = "AUMENTO DELLE RETRIBUZIONI PER IL PERSONALE SANITARIO"
INVENTATA = "Uno psichiatra in ogni condominio."


def _classificati(progetto):
    passaggi = progetto.passaggi()
    for p in passaggi:
        tema = "sanita" if p["sezione"] == "SALUTE" else "fisco" if p["sezione"] else None
        p["punteggi"] = {"sanita": 0, "fisco": 0} | ({tema: 0.9} if tema else {})
        p["temi"] = [tema] if tema else []
    progetto.scrivi_passaggi(passaggi)
    progetto.registra_classificazione()


def _senza_temi(progetto):
    """Tutti i passaggi completi, nessuno assegnato."""
    passaggi = progetto.passaggi()
    for p in passaggi:
        p["punteggi"], p["temi"] = {"sanita": 0, "fisco": 0}, []
    progetto.scrivi_passaggi(passaggi)
    progetto.registra_classificazione()


def _togli_punteggio(progetto, numero, tema):
    """Il passaggio resta senza il punteggio del tema, come dopo un nuovo tentativo fallito."""
    passaggi = progetto.passaggi()
    del passaggi[numero - 1]["punteggi"][tema]
    progetto.scrivi_passaggi(passaggi)


def _dichiarata(*citazioni, sintesi="Il partito propone più psicologi nei distretti."):
    """Citazioni come (pagina, testo) o (pagina, testo, sotto-questione); senza, la sotto-questione è "altro"."""
    return {"posizione": "dichiarata", "titolo": "Più psicologi nei distretti", "sintesi": sintesi,
            "citazioni": [{"pagina": c[0], "sotto_questione": c[2] if len(c) > 2 else "altro", "testo": c[1]}
                          for c in citazioni]}


ASSENTE = {"posizione": "assente", "titolo": "", "sintesi": "", "citazioni": []}


def _bozze(*opzioni):
    return main(["bozze", "--fonte", FONTE, "--tema", "sanita", *opzioni])


def test_bozza_scrive_la_scheda_con_citazioni_verificate(progetto, modello):
    _classificati(progetto)
    modello.risposte.append(_dichiarata((2, CITAZIONE_VERA)))
    assert not _bozze()
    fronte, corpo = progetto.leggi_scheda()
    assert fronte["partito"] == "prova"
    assert fronte["tema"] == "sanita"
    assert fronte["elezione"] == 2022
    assert fronte["posizione"] == "dichiarata"
    assert fronte["titolo"] == "Più psicologi nei distretti"
    assert fronte["stato"] == "bozza"
    assert fronte["citazioni"] == [{"fonte": FONTE, "pagina": 2, "testo": CITAZIONE_VERA}]
    assert fronte["aggiornata_il"] == datetime.date.today()
    assert fronte["bozza_da"] == {"modello": "finto/sintesi", "prompt": "bozza-v4.md"}
    assert "note" not in fronte
    assert corpo == "Il partito propone più psicologi nei distretti."


def test_lo_schema_chiede_una_sotto_questione_del_tema_o_altro(progetto, modello):
    _classificati(progetto)
    modello.risposte.append(_dichiarata((2, CITAZIONE_VERA)))
    assert not _bozze()
    schema = modello.richieste[0]["response_format"]["json_schema"]["schema"]
    citazione = schema["properties"]["citazioni"]["items"]
    assert citazione["properties"]["sotto_questione"]["enum"] == ["Personale sanitario", "Salute mentale", "altro"]
    assert "sotto_questione" in citazione["required"]


def test_la_sotto_questione_entra_nella_citazione_e_altro_resta_fuori(progetto, modello):
    _classificati(progetto)
    modello.risposte.append(_dichiarata((2, CITAZIONE_VERA, "Salute mentale"), (2, CITAZIONE_VERA_2)))
    assert not _bozze()
    fronte, _ = progetto.leggi_scheda()
    assert fronte["citazioni"] == [
        {"fonte": FONTE, "pagina": 2, "sotto_questione": "Salute mentale", "testo": CITAZIONE_VERA},
        {"fonte": FONTE, "pagina": 2, "testo": CITAZIONE_VERA_2}]
    assert list(fronte["citazioni"][0]) == ["fonte", "pagina", "sotto_questione", "testo"]
    assert "note" not in fronte


def test_sotto_questione_sconosciuta_si_toglie_con_una_nota(progetto, modello):
    _classificati(progetto)
    modello.risposte.append(_dichiarata((2, CITAZIONE_VERA, "Imposte sul reddito")))
    assert not _bozze()
    fronte, _ = progetto.leggi_scheda()
    assert fronte["citazioni"] == [{"fonte": FONTE, "pagina": 2, "testo": CITAZIONE_VERA}]
    assert "sotto-questione «Imposte sul reddito» non è del tema" in fronte["note"]


def test_al_modello_arrivano_solo_i_passaggi_del_tema_con_la_pagina(progetto, modello):
    _classificati(progetto)
    modello.risposte.append(_dichiarata((2, CITAZIONE_VERA)))
    assert not _bozze()
    richiesta = modello.richieste[0]
    assert richiesta["model"] == "finto/sintesi"
    testo = json.dumps(richiesta["messages"], ensure_ascii=False)
    assert CITAZIONE_VERA in testo
    assert "Riforma dell'Irpef con tre aliquote" not in testo
    assert "pagina 2" in testo
    assert "Salute mentale" in testo


def test_la_risposta_del_modello_ha_un_tetto_ai_token(progetto, modello):
    # un ciclo di ragionamento ha prodotto 131.072 token senza risposta: 0,28 dollari e 18 minuti (#46)
    _classificati(progetto)
    modello.risposte.append(_dichiarata((2, CITAZIONE_VERA)))
    assert not _bozze()
    assert modello.richieste[0]["max_tokens"] == MAX_TOKEN_RISPOSTA


def test_salva_il_json_della_bozza_e_il_log_nel_repo_privato(progetto, modello):
    _classificati(progetto)
    risposta = _dichiarata((2, CITAZIONE_VERA))
    modello.risposte.append(risposta)
    assert not _bozze()
    salvato = progetto.fonti_dir / "lavoro" / FONTE / "bozze" / "sanita" / "prova.json"
    assert json.loads(salvato.read_text(encoding="utf-8"))["risposta"] == risposta
    log = list((progetto.fonti_dir / "lavoro" / "log").glob("*bozze*.jsonl"))
    assert len(log) == 1
    assert json.loads(log[0].read_text(encoding="utf-8").splitlines()[0])["usage"]["cost"] == 0.001


def test_pagina_adiacente_viene_corretta_nella_scheda(progetto, modello):
    _classificati(progetto)
    modello.risposte.append(_dichiarata((3, CITAZIONE_VERA)))
    assert not _bozze()
    fronte, _ = progetto.leggi_scheda()
    assert fronte["citazioni"][0]["pagina"] == 2


def test_citazione_a_cavallo_di_due_pagine_entra_nella_scheda_con_l_intervallo(progetto, modello):
    _classificati(progetto)
    a_cavallo = "Uno psicologo di base in ogni distretto. Riforma dell'Irpef"  # fine di pagina 2, inizio di 3
    modello.risposte.append(_dichiarata((2, a_cavallo)))
    assert not _bozze()
    assert len(modello.richieste) == 1  # nessun secondo tentativo: la citazione non è stata scartata
    fronte, _ = progetto.leggi_scheda()
    assert fronte["citazioni"][0]["pagina"] == "2-3"


def test_citazione_falsa_si_scarta_e_il_modello_riprova_una_volta(progetto, modello):
    _classificati(progetto)
    modello.risposte += [_dichiarata((2, CITAZIONE_VERA), (2, INVENTATA)),
                         _dichiarata((2, CITAZIONE_VERA), (2, CITAZIONE_VERA_2))]
    assert not _bozze()
    assert len(modello.richieste) == 2
    secondo = json.dumps(modello.richieste[1]["messages"], ensure_ascii=False)
    assert INVENTATA in secondo
    fronte, _ = progetto.leggi_scheda()
    assert [c["testo"] for c in fronte["citazioni"]] == [CITAZIONE_VERA, CITAZIONE_VERA_2]
    assert "note" not in fronte


def test_il_record_conserva_la_risposta_scartata_al_primo_tentativo(progetto, modello):
    _classificati(progetto)
    scartata = _dichiarata((2, CITAZIONE_VERA), (2, INVENTATA))
    modello.risposte += [scartata, _dichiarata((2, CITAZIONE_VERA))]
    assert not _bozze()
    salvato = progetto.fonti_dir / "lavoro" / FONTE / "bozze" / "sanita" / "prova.json"
    record = json.loads(salvato.read_text(encoding="utf-8"))
    assert [c["testo"] for c in record["risposta_scartata"]["citazioni"]] == [CITAZIONE_VERA, INVENTATA]
    assert [c["testo"] for c in record["risposta"]["citazioni"]] == [CITAZIONE_VERA]


def test_il_record_conserva_il_testo_della_prima_risposta_non_json(progetto, modello):
    _classificati(progetto)
    modello.risposte += ["non è json", _dichiarata((2, CITAZIONE_VERA))]
    assert not _bozze()
    salvato = progetto.fonti_dir / "lavoro" / FONTE / "bozze" / "sanita" / "prova.json"
    assert json.loads(salvato.read_text(encoding="utf-8"))["risposta_scartata"] == "non è json"


def test_il_record_distingue_una_prima_risposta_vuota_da_una_chiamata_sola(progetto, modello):
    # contenuto nullo: rifiuto o risposta troncata dal tetto ai token
    _classificati(progetto)
    modello.risposte += [SENZA_CONTENUTO, _dichiarata((2, CITAZIONE_VERA))]
    assert not _bozze()
    salvato = progetto.fonti_dir / "lavoro" / FONTE / "bozze" / "sanita" / "prova.json"
    assert json.loads(salvato.read_text(encoding="utf-8"))["risposta_scartata"] == ""


def test_senza_secondo_tentativo_il_record_non_ha_risposta_scartata(progetto, modello):
    _classificati(progetto)
    modello.risposte.append(_dichiarata((2, CITAZIONE_VERA)))
    assert not _bozze()
    salvato = progetto.fonti_dir / "lavoro" / FONTE / "bozze" / "sanita" / "prova.json"
    assert json.loads(salvato.read_text(encoding="utf-8"))["risposta_scartata"] is None


def test_se_fallisce_ancora_resta_bozza_senza_la_citazione_e_con_la_nota(progetto, modello):
    _classificati(progetto)
    modello.risposte += [_dichiarata((2, CITAZIONE_VERA), (2, INVENTATA))] * 2
    assert not _bozze()
    assert len(modello.richieste) == 2
    fronte, _ = progetto.leggi_scheda()
    assert fronte["stato"] == "bozza"
    assert [c["testo"] for c in fronte["citazioni"]] == [CITAZIONE_VERA]
    assert INVENTATA in fronte["note"]


def test_se_non_resta_nessuna_citazione_la_posizione_non_diventa_assente(progetto, modello, capsys):
    _classificati(progetto)
    modello.risposte += [_dichiarata((2, INVENTATA))] * 2
    assert not _bozze()
    fronte, _ = progetto.leggi_scheda()
    assert fronte["posizione"] == "dichiarata"
    assert fronte["citazioni"] == []
    assert INVENTATA in fronte["note"]
    capsys.readouterr()
    assert main(["verifica"]) == 1
    assert "senza citazioni" in capsys.readouterr().out


def test_il_modello_dice_assente(progetto, modello):
    _classificati(progetto)
    modello.risposte.append(ASSENTE)
    assert not _bozze()
    fronte, corpo = progetto.leggi_scheda()
    assert fronte["posizione"] == "assente"
    assert fronte["citazioni"] == []
    assert "titolo" not in fronte
    assert "non tratta" in corpo


def test_nessun_passaggio_del_tema_assente_senza_chiamare_il_modello(progetto, modello):
    _senza_temi(progetto)
    assert not _bozze()
    assert modello.richieste == []
    fronte, _ = progetto.leggi_scheda()
    assert fronte["posizione"] == "assente"
    assert "classificatore" in fronte["note"]
    assert "bozza_da" not in fronte


def test_nessun_passaggio_del_tema_e_uno_senza_punteggio_non_scrive_assente(progetto, modello, capsys):
    _senza_temi(progetto)
    _togli_punteggio(progetto, 4, "sanita")
    assert _bozze() == 1
    assert modello.richieste == []
    assert not progetto.scheda().exists()
    uscita = capsys.readouterr().out
    assert f"{FONTE}-0004" in uscita and f"{FONTE}-0003" not in uscita


def test_nessun_passaggio_del_tema_e_uno_senza_punteggio_lascia_intatta_la_scheda(progetto, modello):
    fronte = {"partito": "prova", "tema": "sanita", "elezione": 2022, "posizione": "dichiarata", "titolo": "Vecchia",
              "citazioni": [{"fonte": FONTE, "pagina": 2, "testo": CITAZIONE_VERA}], "stato": "bozza",
              "aggiornata_il": datetime.date(2026, 11, 2)}
    progetto.scrivi_scheda(fronte)
    _senza_temi(progetto)
    _togli_punteggio(progetto, 4, "sanita")
    assert _bozze("--rigenera") == 1
    assert progetto.leggi_scheda()[0]["titolo"] == "Vecchia"


def test_passaggio_senza_il_campo_punteggi_vale_come_senza_punteggio(progetto, modello, capsys):
    _senza_temi(progetto)
    passaggi = progetto.passaggi()
    del passaggi[3]["punteggi"]
    progetto.scrivi_passaggi(passaggi)
    assert _bozze() == 1
    assert not progetto.scheda().exists()
    assert f"{FONTE}-0004" in capsys.readouterr().out


def test_con_tutte_le_schede_gia_verificate_il_punteggio_mancante_non_ferma(progetto, modello, capsys):
    _senza_temi(progetto)
    _togli_punteggio(progetto, 4, "sanita")
    progetto.scrivi_scheda({
        "partito": "prova", "tema": "sanita", "elezione": 2022, "posizione": "dichiarata", "titolo": "A mano",
        "citazioni": [{"fonte": FONTE, "pagina": 2, "testo": CITAZIONE_VERA}], "stato": "verificata",
        "verificata_il": datetime.date(2026, 11, 2), "revisore": "revisore", "aggiornata_il": datetime.date(2026, 11, 2),
    })
    assert not _bozze()
    assert modello.richieste == []
    assert progetto.leggi_scheda()[0]["titolo"] == "A mano"


def test_passaggio_senza_il_punteggio_di_un_altro_tema_non_blocca_assente(progetto, modello):
    _senza_temi(progetto)
    _togli_punteggio(progetto, 4, "fisco")
    assert not _bozze()
    fronte, _ = progetto.leggi_scheda()
    assert fronte["posizione"] == "assente"
    assert "0004" not in fronte["note"]


def test_dichiarata_con_un_passaggio_senza_punteggio_ha_la_nota(progetto, modello):
    _classificati(progetto)
    _togli_punteggio(progetto, 4, "sanita")
    modello.risposte.append(_dichiarata((2, CITAZIONE_VERA)))
    assert not _bozze()
    fronte, _ = progetto.leggi_scheda()
    assert fronte["posizione"] == "dichiarata"
    assert f"{FONTE}-0004" in fronte["note"]
    assert f"{FONTE}-0003" not in fronte["note"]


def test_assente_del_modello_con_un_passaggio_senza_punteggio_ha_la_nota(progetto, modello):
    _classificati(progetto)
    _togli_punteggio(progetto, 4, "sanita")
    modello.risposte.append(ASSENTE)
    assert not _bozze()
    fronte, _ = progetto.leggi_scheda()
    assert fronte["posizione"] == "assente"
    assert f"{FONTE}-0004" in fronte["note"]


def test_nota_sul_punteggio_si_aggiunge_a_quella_delle_citazioni(progetto, modello):
    _classificati(progetto)
    _togli_punteggio(progetto, 4, "sanita")
    modello.risposte += [_dichiarata((2, CITAZIONE_VERA), (2, INVENTATA))] * 2
    assert not _bozze()
    note = progetto.leggi_scheda()[0]["note"]
    assert INVENTATA in note and f"{FONTE}-0004" in note


def test_le_note_sono_frasi_con_l_etichetta_da_controllare(progetto, modello):
    _classificati(progetto)
    _togli_punteggio(progetto, 4, "sanita")
    modello.risposte += [_dichiarata((2, CITAZIONE_VERA), (2, INVENTATA))] * 2
    assert not _bozze()
    assert progetto.leggi_scheda()[0]["note"] == (
        "Da controllare: citazione scartata, non trovata a pagina 2 né nelle adiacenti: "
        "«Uno psichiatra in ogni condominio.»; le parole «psichiatra», «condominio» "
        "non ci sono nel testo delle pagine 1-3. "
        f"Da controllare: passaggi senza il punteggio del tema: {FONTE}-0004.")


def test_il_messaggio_di_correzione_al_modello_non_cambia_con_lo_stile_delle_note(progetto, modello):
    _classificati(progetto)
    modello.risposte += [_dichiarata((2, CITAZIONE_VERA), (2, INVENTATA))] * 2
    assert not _bozze()
    assert modello.richieste[1]["messages"][-1] == {"role": "user", "content": (
        "La risposta non va bene:\n"
        "- citazione scartata, non trovata a pagina 2 né nelle adiacenti: «Uno psichiatra in ogni condominio.»; "
        "le parole «psichiatra», «condominio» non ci sono nel testo delle pagine 1-3\n"
        "Riscrivi tutta la risposta. Ogni citazione va copiata alla lettera da un solo passaggio ricevuto.")}


def test_il_messaggio_di_correzione_dice_dove_la_citazione_si_stacca_dal_testo(progetto, modello):
    # tutte le parole sono a pagina 2, ma non in fila (#101): lo sanno il modello e il revisore
    _classificati(progetto)
    saltata = "Uno psicologo in ogni distretto."
    modello.risposte += [_dichiarata((2, CITAZIONE_VERA), (2, saltata))] * 2
    assert not _bozze()
    dettaglio = "la citazione coincide con il testo fino a «Uno psicologo», poi il testo dice «di base in ogni distretto.»"
    assert f"«{saltata}»; {dettaglio}\n" in modello.richieste[1]["messages"][-1]["content"]
    assert progetto.leggi_scheda()[0]["note"] == (
        f"Da controllare: citazione scartata, non trovata a pagina 2 né nelle adiacenti: «{saltata}»; {dettaglio}.")


def test_la_nota_dell_assente_al_secondo_tentativo_non_ripete_da_controllare(progetto, modello):
    _classificati(progetto)
    modello.risposte += [_dichiarata((2, INVENTATA)), ASSENTE]
    assert not _bozze()
    assert progetto.leggi_scheda()[0]["note"] == (
        "Da controllare: assente solo al secondo tentativo, dopo una risposta scartata: "
        "la posizione potrebbe essere dichiarata.")


def test_passaggio_senza_il_punteggio_di_un_altro_tema_non_mette_la_nota(progetto, modello):
    _classificati(progetto)
    _togli_punteggio(progetto, 4, "fisco")
    modello.risposte.append(_dichiarata((2, CITAZIONE_VERA)))
    assert not _bozze()
    assert "note" not in progetto.leggi_scheda()[0]


def test_assente_dopo_una_citazione_falsa_lo_segnala_al_revisore(progetto, modello):
    _classificati(progetto)
    modello.risposte += [_dichiarata((2, INVENTATA)), ASSENTE]
    assert not _bozze()
    fronte, _ = progetto.leggi_scheda()
    assert fronte["posizione"] == "assente"
    assert "dichiarata" in fronte["note"]


def test_assente_dopo_una_risposta_non_json_lo_segnala_al_revisore(progetto, modello):
    _classificati(progetto)
    modello.risposte += ["non è json", ASSENTE]
    assert not _bozze()
    fronte, _ = progetto.leggi_scheda()
    assert fronte["posizione"] == "assente"
    assert "secondo tentativo" in fronte["note"]


def test_una_scheda_contestata_non_si_sovrascrive_e_non_si_chiama_verificata(progetto, modello, capsys):
    _classificati(progetto)
    progetto.scrivi_scheda({
        "partito": "prova", "tema": "sanita", "elezione": 2022, "posizione": "dichiarata", "titolo": "A mano",
        "citazioni": [{"fonte": FONTE, "pagina": 2, "testo": CITAZIONE_VERA}], "stato": "contestata",
        "verificata_il": datetime.date(2026, 11, 2), "revisore": "revisore", "aggiornata_il": datetime.date(2026, 11, 2),
    })
    assert not _bozze()
    assert modello.richieste == []
    assert progetto.leggi_scheda()[0]["titolo"] == "A mano"
    uscita = capsys.readouterr().out
    assert "contestata" in uscita and "verificata" not in uscita


def test_dichiarata_senza_titolo_o_sintesi_si_ritenta(progetto, modello):
    _classificati(progetto)
    modello.risposte += [dict(_dichiarata((2, CITAZIONE_VERA)), titolo=""), _dichiarata((2, CITAZIONE_VERA))]
    assert not _bozze()
    assert len(modello.richieste) == 2
    assert progetto.leggi_scheda()[0]["titolo"] == "Più psicologi nei distretti"


def test_risposta_non_json_si_ritenta_e_poi_nessun_file(progetto, modello, capsys):
    _classificati(progetto)
    modello.risposte += ["non è json", "ancora no"]
    assert _bozze() == 1
    assert not progetto.scheda().exists()
    assert "non valida" in capsys.readouterr().out


def test_risposta_senza_contenuto_si_ritenta_una_volta(progetto, modello):
    _classificati(progetto)
    modello.risposte += [SENZA_CONTENUTO, _dichiarata((2, CITAZIONE_VERA))]
    assert not _bozze()
    assert len(modello.richieste) == 2
    assert progetto.leggi_scheda()[0]["titolo"] == "Più psicologi nei distretti"


def test_risposta_senza_contenuto_due_volte_non_scrive_nessun_file(progetto, modello, capsys):
    _classificati(progetto)
    modello.risposte += [SENZA_CONTENUTO, SENZA_CONTENUTO]
    assert _bozze() == 1
    assert not progetto.scheda().exists()
    assert "non valida" in capsys.readouterr().out


def test_il_secondo_tentativo_troncato_dal_tetto_dei_token_lo_dice(progetto, modello, capsys):
    # AVS imprese nella misura di #102: 32.000 token, 31.999 di ragionamento, nessuna risposta (#169)
    _classificati(progetto)
    modello.risposte += [_dichiarata((2, INVENTATA)), TRONCATA] * 2
    assert _bozze() == 1
    assert len(modello.richieste) == 4  # la coppia riparte una volta sola
    assert not progetto.scheda().exists()
    uscita = capsys.readouterr().out
    assert f"{FONTE}/sanita: risposta del modello troncata dal tetto di 32.000 token" in uscita
    assert "anche dopo aver rilanciato la coppia" in uscita
    assert "non è JSON valido" not in uscita


def test_dopo_un_secondo_tentativo_troncato_la_coppia_riparte_da_capo(progetto, modello, capsys):
    # rilanciata a mano, AVS imprese ha chiuso alla prima chiamata (#169)
    _classificati(progetto)
    modello.risposte += [_dichiarata((2, INVENTATA)), TRONCATA, _dichiarata((2, CITAZIONE_VERA))]
    assert not _bozze()
    assert len(modello.richieste) == 3
    assert modello.richieste[2]["messages"] == modello.richieste[0]["messages"]  # da capo, senza la correzione
    fronte, _ = progetto.leggi_scheda()
    assert [c["testo"] for c in fronte["citazioni"]] == [CITAZIONE_VERA]
    assert "note" not in fronte
    assert (f"{FONTE}/sanita: risposta del modello troncata dal tetto di 32.000 token in uscita al secondo "
            "tentativo, rilancio la coppia una volta") in capsys.readouterr().out


def test_la_prima_risposta_troncata_si_ritenta_senza_ripartire_da_capo(progetto, modello):
    _classificati(progetto)
    modello.risposte += [TRONCATA, _dichiarata((2, CITAZIONE_VERA))]
    assert not _bozze()
    assert len(modello.richieste) == 2
    assert len(modello.richieste[1]["messages"]) > len(modello.richieste[0]["messages"])  # con la correzione
    log = list((progetto.fonti_dir / "lavoro" / "log").glob("*bozze*.jsonl"))[0]
    fine = [json.loads(riga)["finish_reason"] for riga in log.read_text(encoding="utf-8").splitlines()]
    assert fine == ["length", "stop"]


def test_fonte_condivisa_scrive_la_stessa_bozza_per_ogni_partito(progetto, modello):
    percorso = progetto.contenuti / "fonti" / f"{FONTE}.yaml"
    percorso.write_text(percorso.read_text(encoding="utf-8").replace("- prova", "- prova\n- altro"), encoding="utf-8")
    _classificati(progetto)
    modello.risposte.append(_dichiarata((2, CITAZIONE_VERA)))
    assert not _bozze()
    assert len(modello.richieste) == 1
    a, b = progetto.leggi_scheda(partito="prova"), progetto.leggi_scheda(partito="altro")
    assert a[0]["partito"] == "prova" and b[0]["partito"] == "altro"
    assert a[0]["citazioni"] == b[0]["citazioni"] and a[1] == b[1]


def test_una_scheda_gia_verificata_non_si_sovrascrive(progetto, modello, capsys):
    _classificati(progetto)
    progetto.scrivi_scheda({
        "partito": "prova", "tema": "sanita", "elezione": 2022, "posizione": "dichiarata", "titolo": "A mano",
        "citazioni": [{"fonte": FONTE, "pagina": 2, "testo": CITAZIONE_VERA}], "stato": "verificata",
        "verificata_il": datetime.date(2026, 11, 2), "revisore": "revisore", "aggiornata_il": datetime.date(2026, 11, 2),
    })
    assert not _bozze()
    assert modello.richieste == []
    assert progetto.leggi_scheda()[0]["titolo"] == "A mano"
    assert "verificata" in capsys.readouterr().out


def test_il_tetto_ferma_il_nuovo_tentativo_e_non_scrive_niente(progetto, modello, monkeypatch):
    monkeypatch.setenv("ELEZIO_TETTO_DOLLARI", "0.0000001")
    _classificati(progetto)
    modello.risposte.append(_dichiarata((2, INVENTATA)))
    assert _bozze() == 1
    assert len(modello.richieste) == 1
    assert not progetto.scheda().exists()


def test_endpoint_senza_costo_avvisa_che_il_tetto_non_e_attivo(progetto, modello, capsys):
    modello.costo = None
    _classificati(progetto)
    modello.risposte.append(_dichiarata((2, CITAZIONE_VERA)))
    assert not _bozze()
    assert "il tetto di spesa non è attivo" in capsys.readouterr().out


def test_senza_classificazione_lo_dice_senza_chiamare_il_modello(progetto, modello, capsys):
    assert _bozze() == 1
    assert modello.richieste == []
    assert "classifica" in capsys.readouterr().out


def test_tema_sconosciuto_si_rifiuta(progetto, modello, capsys):
    _classificati(progetto)
    assert main(["bozze", "--fonte", FONTE, "--tema", "inesistente"]) == 1
    assert modello.richieste == []
    assert "inesistente" in capsys.readouterr().out


# Sintesi senza citazione (#92): numeri, sigle e nomi propri che nessuna citazione valida contiene.
SINTESI_SCOPERTA = "Il partito propone uno psicologo di base in ogni distretto, con 500 milioni dal PNRR e la riforma Basaglia."


def test_sintesi_senza_citazione_fa_riprovare_il_modello(progetto, modello):
    _classificati(progetto)
    modello.risposte += [_dichiarata((2, CITAZIONE_VERA), sintesi=SINTESI_SCOPERTA), _dichiarata((2, CITAZIONE_VERA))]
    assert not _bozze()
    assert len(modello.richieste) == 2
    assert modello.richieste[1]["messages"][-1]["content"] == (
        "La risposta non va bene:\n"
        "- nella sintesi o nel titolo ci sono numeri, sigle o nomi che nessuna citazione contiene: "
        "«500», «PNRR», «Basaglia»\n"
        "Riscrivi tutta la risposta. Ogni citazione va copiata alla lettera da un solo passaggio ricevuto.")
    fronte, corpo = progetto.leggi_scheda()
    assert "note" not in fronte
    assert corpo == "Il partito propone più psicologi nei distretti."


def test_sintesi_ancora_senza_citazione_si_scrive_con_la_nota(progetto, modello):
    _classificati(progetto)
    modello.risposte += [_dichiarata((2, CITAZIONE_VERA), sintesi=SINTESI_SCOPERTA)] * 2
    assert not _bozze()
    fronte, corpo = progetto.leggi_scheda()
    assert fronte["stato"] == "bozza"
    assert corpo == SINTESI_SCOPERTA
    assert fronte["note"] == ("Da controllare: nella sintesi o nel titolo ci sono numeri, sigle o nomi "
                              "che nessuna citazione contiene: «500», «PNRR», «Basaglia».")


def test_sintesi_sostenuta_dalle_citazioni_non_fa_riprovare(progetto, modello):
    # PS sciolta in «personale sanitario», Sanità è il nome del tema, la maiuscola a inizio frase non conta
    _classificati(progetto)
    sintesi = "Sanità: più retribuzioni per il PS. Uno psicologo di base in ogni distretto."
    modello.risposte.append(_dichiarata((2, CITAZIONE_VERA), (2, CITAZIONE_VERA_2), sintesi=sintesi))
    assert not _bozze()
    assert len(modello.richieste) == 1
    assert "note" not in progetto.leggi_scheda()[0]


def test_la_parola_della_citazione_scartata_conta_come_senza_citazione(progetto, modello):
    # la sintesi che racconta la citazione scartata (#46): la parola resta senza appoggio
    _classificati(progetto)
    sintesi = "Il partito propone uno psicologo di base e uno psichiatra in ogni condominio Esselunga."
    risposta = _dichiarata((2, CITAZIONE_VERA), (2, INVENTATA + " Esselunga"), sintesi=sintesi)
    modello.risposte += [risposta] * 2
    assert not _bozze()
    note = progetto.leggi_scheda()[0]["note"]
    assert "citazione scartata" in note and "«Esselunga»" in note
