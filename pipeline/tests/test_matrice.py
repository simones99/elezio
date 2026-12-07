"""`pipeline matrice`: sotto-questioni per righe del quiz, calcolata sulle schede (#65, docs/quiz.md)."""

import datetime

import yaml
from conftest import FONTE

from elezio_pipeline.__main__ import main

OGGI = datetime.date(2026, 12, 3)
ALTRA = "2022-altra-accordo"


def scheda(partito="prova", tema="sanita", fonte=FONTE, sotto_questioni=("Personale sanitario",)):
    """Una bozza con una citazione per ogni sotto-questione data; None è una citazione senza."""
    citazioni = [{"fonte": fonte, "pagina": 2, "testo": f"Citazione {n}."} | ({"sotto_questione": sq} if sq else {})
                 for n, sq in enumerate(sotto_questioni)]
    return {"partito": partito, "tema": tema, "elezione": 2022, "posizione": "dichiarata", "titolo": "Un titolo",
            "citazioni": citazioni, "stato": "bozza", "aggiornata_il": OGGI}


def assente(partito="prova", tema="sanita"):
    return {"partito": partito, "tema": tema, "elezione": 2022, "posizione": "assente", "citazioni": [],
            "stato": "bozza", "aggiornata_il": OGGI}


def _matrice(capsys, *argomenti):
    capsys.readouterr()
    codice = main(["matrice", "--elezione", "2022", *argomenti])
    return codice, capsys.readouterr().out


def _righe(uscita):
    """Le righe delle tabelle, {prima cella: altre celle}."""
    celle = [[c.strip() for c in r.strip("|").split("|")] for r in uscita.splitlines() if r.startswith("|")]
    return {c[0]: c[1:] for c in celle}


def _cambia_fonte(progetto, fonte, **valori):
    p = progetto.contenuti / "fonti" / f"{fonte}.yaml"
    p.write_text(yaml.safe_dump(yaml.safe_load(p.read_text(encoding="utf-8")) | valori), encoding="utf-8")


def test_la_cella_conta_le_citazioni_della_sotto_questione(progetto, capsys):
    progetto.scrivi_scheda(scheda(sotto_questioni=("Personale sanitario", "Personale sanitario", None)))
    codice, uscita = _matrice(capsys)
    assert codice == 0, uscita
    righe = _righe(uscita)
    assert righe["Sotto-questione"] == ["prova", "Tutte"]
    assert righe["Personale sanitario"] == ["2", "sì"]
    assert righe["Salute mentale"] == ["–", "no"]


def test_una_scheda_assente_o_mancante_non_copre_niente(progetto, capsys):
    progetto.scrivi_scheda(assente())
    righe = _righe(_matrice(capsys)[1])
    assert righe["Personale sanitario"] == ["–", "no"]
    assert righe["Imposte sul reddito"] == ["–", "no"]


def test_i_partiti_con_la_stessa_fonte_sono_una_riga_sola(progetto, capsys):
    progetto.aggiungi_fonte(ALTRA, ["beta", "alfa"])
    progetto.scrivi_scheda(scheda())
    for partito in ("alfa", "beta"):
        progetto.scrivi_scheda(scheda(partito=partito, fonte=ALTRA, sotto_questioni=("Salute mentale",)))
    righe = _righe(_matrice(capsys)[1])
    assert righe["Sotto-questione"] == ["alfa, beta", "prova", "Tutte"]
    assert righe["Personale sanitario"] == ["–", "1", "no"]
    assert righe["Salute mentale"] == ["1", "–", "no"]


def test_coperta_da_tutte_solo_se_ogni_riga_ha_una_citazione(progetto, capsys):
    progetto.aggiungi_fonte(ALTRA, ["alfa"])
    progetto.scrivi_scheda(scheda(sotto_questioni=("Personale sanitario", "Salute mentale")))
    progetto.scrivi_scheda(scheda(partito="alfa", fonte=ALTRA, sotto_questioni=("Salute mentale",)))
    righe = _righe(_matrice(capsys)[1])
    assert righe["Personale sanitario"] == ["–", "1", "no"]
    assert righe["Salute mentale"] == ["1", "1", "sì"]


def test_un_documento_programmatico_non_fa_una_riga_del_quiz(progetto, capsys):
    progetto.aggiungi_fonte("2022-nuovo-programmatico", ["nuovo"])
    _cambia_fonte(progetto, "2022-nuovo-programmatico", tipo="documento_programmatico")
    righe = _righe(_matrice(capsys)[1])
    assert righe["Sotto-questione"] == ["prova", "Tutte"]


def test_le_fonti_di_un_altra_elezione_non_fanno_righe(progetto, capsys):
    progetto.aggiungi_fonte("2027-alfa-programma", ["alfa"])
    _cambia_fonte(progetto, "2027-alfa-programma", elezione=2027)
    righe = _righe(_matrice(capsys)[1])
    assert righe["Sotto-questione"] == ["prova", "Tutte"]


def test_i_conteggi_per_tema_e_le_affermazioni_possibili(progetto, capsys):
    progetto.scrivi_scheda(scheda(sotto_questioni=("Personale sanitario", "Salute mentale")))
    progetto.scrivi_scheda(scheda(tema="fisco", sotto_questioni=(None,)))
    uscita = _matrice(capsys)[1]
    righe = _righe(uscita)
    assert righe["Tema"] == ["Sotto-questioni", "Coperte da tutte le righe"]
    assert righe["Sanità"] == ["2", "2"]
    assert righe["Fisco"] == ["1", "0"]
    assert "Temi con almeno 2 sotto-questioni coperte da tutte le righe: 1 su 2." in uscita
    assert "Temi con 1: 0." in uscita
    assert "Temi con 0: 1." in uscita
    # due affermazioni per tema, su sotto-questioni diverse (docs/quiz.md)
    assert "Affermazioni possibili, al massimo 2 per tema: 2 su 4." in uscita


def test_con_una_sola_coperta_il_tema_da_una_affermazione(progetto, capsys):
    progetto.scrivi_scheda(scheda(sotto_questioni=("Salute mentale",)))
    progetto.scrivi_scheda(scheda(tema="fisco", sotto_questioni=("Imposte sul reddito",)))
    uscita = _matrice(capsys)[1]
    assert "Temi con almeno 2 sotto-questioni coperte da tutte le righe: 0 su 2." in uscita
    assert "Temi con 1: 2." in uscita
    assert "Affermazioni possibili, al massimo 2 per tema: 2 su 4." in uscita


def test_senza_fonti_del_quiz_per_l_elezione_esce_con_errore(progetto, capsys):
    capsys.readouterr()
    codice = main(["matrice", "--elezione", "2031"])
    assert codice == 1
    assert "nessuna riga del quiz per il 2031" in capsys.readouterr().out
