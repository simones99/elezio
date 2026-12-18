"""`pipeline verifica` sulle schede: i vincoli di docs/schema-scheda.md controllabili fuori dal sito."""

import datetime

import pytest
from conftest import FONTE

from elezio_pipeline.__main__ import main

CITAZIONE = "Uno psicologo di base in ogni distretto."
OGGI = datetime.date(2026, 11, 2)


def scheda(**cambi):
    base = {
        "partito": "prova", "tema": "sanita", "elezione": 2022, "posizione": "dichiarata",
        "titolo": "Più psicologi", "citazioni": [{"fonte": FONTE, "pagina": 2, "testo": CITAZIONE}],
        "stato": "bozza", "aggiornata_il": OGGI,
    }
    return {k: v for k, v in (base | cambi).items() if v is not None}


def _verifica(capsys):
    capsys.readouterr()
    codice = main(["verifica"])
    return codice, capsys.readouterr().out


def test_scheda_corretta_passa(progetto, capsys):
    progetto.scrivi_scheda(scheda())
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita
    assert "schede: ok" in uscita


@pytest.mark.parametrize("note", [
    "Da controllare: una citazione da rivedere.",
    "Da controllare (#46): la citazione di pagina 3. Sintesi corretta a mano (#46): tolta una frase.",
    "Da controllare: citazione scartata: «Uno psichiatra in ogni condominio.».",
])
def test_note_a_frasi_passano(progetto, capsys, note):
    progetto.scrivi_scheda(scheda(note=note))
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita


def test_senza_schede_passa(progetto, capsys):
    assert _verifica(capsys)[0] == 0


def test_citazione_alterata_a_mano_fa_fallire(progetto, capsys):
    progetto.scrivi_scheda(scheda(citazioni=[{"fonte": FONTE, "pagina": 2, "testo": "Uno psicologo in ogni condominio."}]))
    codice, uscita = _verifica(capsys)
    assert codice == 1
    assert "2022/prova/sanita.md" in uscita
    assert "non trovata" in uscita


def test_citazione_oltre_la_pagina_adiacente_fa_fallire(progetto, capsys):
    pagine = progetto.fonti_dir / "testo" / f"{FONTE}.txt"
    pagine.write_text(pagine.read_text(encoding="utf-8") + "\n=== pagina 4 ===\nAltro.\n", encoding="utf-8")
    progetto.scrivi_scheda(scheda(citazioni=[{"fonte": FONTE, "pagina": 4, "testo": CITAZIONE}]))
    assert _verifica(capsys)[0] == 1


@pytest.mark.parametrize("cambi, errore", [
    ({"citazioni": []}, "senza citazioni"),
    ({"titolo": None}, "titolo"),
    ({"posizione": "assente", "titolo": None}, "assente"),
    ({"posizione": "assente", "titolo": "Un titolo", "citazioni": []}, "titolo"),
    ({"posizione": "inferita"}, "posizione"),
    ({"stato": "pubblicata"}, "stato"),
    ({"aggiornata_il": None}, "aggiornata_il"),
    ({"stato": "verificata"}, "verificata_il"),
    ({"stato": "verificata", "verificata_il": OGGI}, "revisore"),
    ({"tema": "fisco"}, "tema"),
    ({"partito": "altro"}, "partito"),
    ({"elezione": 2027}, "elezione"),
    ({"citazioni": [{"fonte": "2022-inesistente", "pagina": 2, "testo": CITAZIONE}]}, "2022-inesistente"),
    ({"citazioni": [{"fonte": FONTE, "testo": CITAZIONE}]}, "pagina"),
    ({"campo_nuovo": 1}, "campo_nuovo"),
    ({"note": "citazione scartata; passaggi senza il punteggio del tema"}, "note non è a frasi"),
    ({"note": "Da controllare: una citazione da rivedere"}, "note non è a frasi"),
])
def test_scheda_non_valida_fa_fallire(progetto, capsys, cambi, errore):
    progetto.scrivi_scheda(scheda(**cambi), partito="prova", tema="sanita", elezione=2022)
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert errore in uscita


def test_fonte_che_non_include_il_partito_fa_fallire(progetto, capsys):
    progetto.scrivi_scheda(scheda(partito="altro"))
    codice, uscita = _verifica(capsys)
    assert codice == 1
    assert "non include" in uscita


def test_fonte_di_un_altra_elezione_fa_fallire(progetto, capsys):
    progetto.scrivi_scheda(scheda(elezione=2027))
    codice, uscita = _verifica(capsys)
    assert codice == 1
    assert "elezione" in uscita


def test_tema_che_non_esiste_fa_fallire(progetto, capsys):
    progetto.scrivi_scheda(scheda(tema="inesistente"))
    codice, uscita = _verifica(capsys)
    assert codice == 1
    assert "inesistente" in uscita


def test_oltre_300_parole_di_citazioni_fa_fallire(progetto, capsys):
    lunga = " ".join(["parola"] * 301)
    pagine = progetto.fonti_dir / "testo" / f"{FONTE}.txt"
    pagine.write_text(pagine.read_text(encoding="utf-8") + f"\n{lunga}\n", encoding="utf-8")
    progetto.scrivi_scheda(scheda(citazioni=[{"fonte": FONTE, "pagina": 3, "testo": lunga}]))
    codice, uscita = _verifica(capsys)
    assert codice == 1
    assert "300" in uscita


def test_file_senza_frontmatter_fa_fallire(progetto, capsys):
    p = progetto.scheda()
    p.parent.mkdir(parents=True)
    p.write_text("solo testo\n", encoding="utf-8")
    codice, uscita = _verifica(capsys)
    assert codice == 1
    assert "frontmatter" in uscita


def test_id_di_citazione_duplicato_fa_fallire(progetto, capsys):
    c = {"id": "uno", "fonte": FONTE, "pagina": 2, "testo": CITAZIONE}
    progetto.scrivi_scheda(scheda(citazioni=[c, c]))
    codice, uscita = _verifica(capsys)
    assert codice == 1
    assert "uno" in uscita


def test_sotto_questione_del_tema_passa(progetto, capsys):
    progetto.scrivi_scheda(scheda(citazioni=[
        {"fonte": FONTE, "pagina": 2, "sotto_questione": "Salute mentale", "testo": CITAZIONE}]))
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita


def test_sotto_questione_che_il_tema_non_ha_fa_fallire(progetto, capsys):
    progetto.scrivi_scheda(scheda(citazioni=[
        {"fonte": FONTE, "pagina": 2, "sotto_questione": "Imposte sul reddito", "testo": CITAZIONE}]))
    codice, uscita = _verifica(capsys)
    assert codice == 1
    assert "sotto-questione «Imposte sul reddito» non è del tema sanita" in uscita


def test_corpo_vuoto_fa_fallire(progetto, capsys):
    progetto.scrivi_scheda(scheda(), corpo="")
    codice, uscita = _verifica(capsys)
    assert codice == 1
    assert "sintesi" in uscita


def test_senza_il_repo_privato_controlla_lo_schema_e_lo_dice(progetto, capsys, monkeypatch, tmp_path):
    monkeypatch.setenv("ELEZIO_FONTI", str(tmp_path / "non-esiste"))
    progetto.scrivi_scheda(scheda(citazioni=[{"fonte": FONTE, "pagina": 2, "testo": "Non controllabile qui."}]))
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita
    assert "senza elezio-fonti" in uscita
    progetto.scrivi_scheda(scheda(citazioni=[]))
    assert _verifica(capsys)[0] == 1


# Citazioni sovrapposte in temi diversi dello stesso partito (#92, #132): sono ammesse solo se
# tutte e due le citazioni lo dichiarano con `anche_in`; altrimenti errore, avviso se le due
# schede sono tutte e due in bozza.
TESTO_CITATO = "Un fondo europeo per energia finanziato con debito comune per famiglie e imprese."
PRIMA_PARTE = "Un fondo europeo per energia finanziato con debito comune"  # parole 1-9
OTTO_IN_COMUNE = "fondo europeo per energia finanziato con debito comune per famiglie e imprese."  # 2-13
SETTE_IN_COMUNE = "europeo per energia finanziato con debito comune per famiglie e imprese."  # 3-13
VERIFICATA = {"stato": "verificata", "verificata_il": OGGI, "revisore": "prova"}


def _con_il_testo_citato(progetto, partiti=("prova",)):
    pagine = progetto.fonti_dir / "testo" / f"{FONTE}.txt"
    pagine.write_text(pagine.read_text(encoding="utf-8") + TESTO_CITATO + "\n", encoding="utf-8")
    fonte = progetto.contenuti / "fonti" / f"{FONTE}.yaml"
    fonte.write_text(fonte.read_text(encoding="utf-8").replace("- prova", "\n".join(f"- {p}" for p in partiti)),
                     encoding="utf-8")


def _cita(testo, pagina=3, anche_in=None):
    c = {"fonte": FONTE, "pagina": pagina, "testo": testo}
    return [c | {"anche_in": anche_in} if anche_in else c]


def test_citazioni_sovrapposte_non_dichiarate_fanno_fallire(progetto, capsys):
    _con_il_testo_citato(progetto)
    progetto.scrivi_scheda(scheda(citazioni=_cita(PRIMA_PARTE)))
    progetto.scrivi_scheda(scheda(tema="fisco", citazioni=_cita(OTTO_IN_COMUNE), **VERIFICATA))
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "schede: ok" in uscita
    assert ("2022/prova: citazioni sovrapposte in fisco (pagina 3) e in sanita (pagina 3) senza anche_in: "
            "«fondo europeo per energia finanziato con debito comune per famiglie e imprese.»") in uscita
    assert "sovrapposte: errori" in uscita


def test_citazioni_sovrapposte_in_due_bozze_avvisano_senza_far_fallire(progetto, capsys):
    _con_il_testo_citato(progetto)
    progetto.scrivi_scheda(scheda(citazioni=_cita(PRIMA_PARTE)))
    progetto.scrivi_scheda(scheda(tema="fisco", citazioni=_cita(OTTO_IN_COMUNE)))
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita
    assert "avviso: 2022/prova: citazioni sovrapposte in fisco (pagina 3) e in sanita (pagina 3) senza anche_in" in uscita
    assert "sovrapposte: ok" in uscita
    assert "avvisi: 1," in uscita


def test_citazioni_sovrapposte_dichiarate_dalle_due_parti_passano_in_silenzio(progetto, capsys):
    _con_il_testo_citato(progetto)
    progetto.scrivi_scheda(scheda(citazioni=_cita(PRIMA_PARTE, anche_in="fisco"), **VERIFICATA))
    progetto.scrivi_scheda(scheda(tema="fisco", citazioni=_cita(OTTO_IN_COMUNE, anche_in="sanita"), **VERIFICATA))
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita
    assert "sovrapposte: ok" in uscita
    assert "senza anche_in" not in uscita and "non la cita" not in uscita
    assert "avvisi: nessuno" in uscita


def test_anche_in_da_una_parte_sola_fa_fallire(progetto, capsys):
    _con_il_testo_citato(progetto)
    progetto.scrivi_scheda(scheda(citazioni=_cita(PRIMA_PARTE, anche_in="fisco"), **VERIFICATA))
    progetto.scrivi_scheda(scheda(tema="fisco", citazioni=_cita(OTTO_IN_COMUNE), **VERIFICATA))
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "citazioni sovrapposte in fisco (pagina 3) e in sanita (pagina 3) senza anche_in" in uscita


def test_anche_in_senza_la_citazione_nell_altro_tema_fa_fallire(progetto, capsys):
    _con_il_testo_citato(progetto)
    progetto.scrivi_scheda(scheda(citazioni=_cita(PRIMA_PARTE, anche_in="fisco"), **VERIFICATA))
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert ("2022/prova: la citazione di sanita (pagina 3) dichiara anche_in: fisco, "
            "ma fisco non la cita: «Un fondo europeo per energia finanziato con debito comune»") in uscita


@pytest.mark.parametrize("anche_in, errore", [
    ("sanita", "anche_in: sanita è il tema della scheda"),
    ("oroscopo", "anche_in: oroscopo non è un tema"),
])
def test_anche_in_sul_proprio_tema_o_su_un_tema_inesistente_fa_fallire(progetto, capsys, anche_in, errore):
    progetto.scrivi_scheda(scheda(citazioni=[{"fonte": FONTE, "pagina": 2, "testo": CITAZIONE, "anche_in": anche_in}]))
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert f"2022/prova/sanita.md: {errore}" in uscita


def test_sette_parole_in_comune_non_sono_sovrapposte(progetto, capsys):
    _con_il_testo_citato(progetto)
    progetto.scrivi_scheda(scheda(citazioni=_cita(PRIMA_PARTE), **VERIFICATA))
    progetto.scrivi_scheda(scheda(tema="fisco", citazioni=_cita(SETTE_IN_COMUNE), **VERIFICATA))
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita
    assert "avvisi: nessuno" in uscita


def test_citazioni_sovrapposte_in_partiti_diversi_non_contano(progetto, capsys):
    _con_il_testo_citato(progetto, partiti=("prova", "altro"))
    progetto.scrivi_scheda(scheda(citazioni=_cita(PRIMA_PARTE), **VERIFICATA))
    progetto.scrivi_scheda(scheda(partito="altro", tema="fisco", citazioni=_cita(OTTO_IN_COMUNE), **VERIFICATA))
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita
    assert "sovrapposte: ok" in uscita


def test_fonte_condivisa_si_dice_una_volta_con_tutti_i_partiti(progetto, capsys):
    _con_il_testo_citato(progetto, partiti=("prova", "altro"))
    for partito in ("prova", "altro"):
        progetto.scrivi_scheda(scheda(partito=partito, citazioni=_cita(PRIMA_PARTE)))
        progetto.scrivi_scheda(scheda(partito=partito, tema="fisco", citazioni=_cita(OTTO_IN_COMUNE)))
    _, uscita = _verifica(capsys)
    assert "avviso: 2022/altro, prova: citazioni sovrapposte" in uscita
    assert "avvisi: 1," in uscita


def test_l_avviso_non_toglie_l_errore(progetto, capsys):
    _con_il_testo_citato(progetto)
    progetto.scrivi_scheda(scheda(citazioni=_cita(PRIMA_PARTE), titolo=None))
    progetto.scrivi_scheda(scheda(tema="fisco", citazioni=_cita(OTTO_IN_COMUNE)))
    codice, uscita = _verifica(capsys)
    assert codice == 1
    assert "avvisi: 1," in uscita
