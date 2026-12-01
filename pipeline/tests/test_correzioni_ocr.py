"""Regole delle correzioni OCR (#91): quando una voce si applica, si salta o si ferma."""

import pytest

from elezio_pipeline.correzioni_ocr import CorrezioneImpossibile, applica

TESTO = """=== pagina 1 ===
Approveremo una legge sul consumo di suolo.

=== pagina 2 ===
Centrali da smobilare entro pochi anni.
"""

PASSAGGI = [
    {"id": "f-0001", "pagina": 1, "pagina_fine": 1, "testo": "Approveremo una legge sul consumo di suolo.", "temi": ["ambiente"]},
    {"id": "f-0002", "pagina": 2, "pagina_fine": 2, "testo": "Centrali da smobilare entro pochi anni.", "temi": []},
]


def _voce(pagina, ocr, corretto):
    return {"pagina": pagina, "ocr": ocr, "corretto": corretto}


def test_rilanciare_non_cambia_nulla_se_il_testo_ocr_sta_dentro_il_corretto():
    voci = [_voce(1, "legge", "leggere")]
    testo, passaggi, avvisi = applica(TESTO, PASSAGGI, voci)
    assert "Approveremo una leggere sul consumo" in testo
    assert avvisi == []
    assert applica(testo, passaggi, voci) == (testo, passaggi, [])


def test_rilanciare_non_cambia_nulla_se_il_corretto_sta_dentro_il_testo_ocr():
    voci = [_voce(2, "smobilare", "smobilitare")]
    testo, passaggi, _ = applica(TESTO, PASSAGGI, voci)
    assert passaggi[1]["testo"] == "Centrali da smobilitare entro pochi anni."
    assert applica(testo, passaggi, voci) == (testo, passaggi, [])


def test_testo_ocr_presente_piu_volte_nella_pagina_e_ambiguo():
    with pytest.raises(CorrezioneImpossibile, match=r"pagina 1.*«su».*3 volte"):
        applica(TESTO, PASSAGGI, [_voce(1, "su", "giù")])  # in «consumo», «sul» e «suolo»


def test_passaggio_su_due_pagine_con_il_testo_ocr_in_entrambe_e_ambiguo():
    testo = TESTO.replace("smobilare entro", "smobilare per legge entro")
    passaggi = [{"id": "f-0001", "pagina": 1, "pagina_fine": 2,
                 "testo": "Approveremo una legge sul consumo di suolo. Centrali da smobilare per legge entro pochi anni."}]
    with pytest.raises(CorrezioneImpossibile, match=r"pagina 2.*«legge».*2 volte nei passaggi"):
        applica(testo, passaggi, [_voce(2, "legge", "leggere")])  # unica a pagina 2, doppia nel passaggio


def test_testo_ocr_che_manca_nei_passaggi_corregge_il_testo_e_lo_dice():
    passaggi = [dict(PASSAGGI[0]), dict(PASSAGGI[1], testo="Centrali da smobi- lare entro pochi anni.")]
    testo, nuovi, avvisi = applica(TESTO, passaggi, [_voce(2, "smobilare", "smobilitare")])
    assert "smobilitare" in testo
    assert nuovi == passaggi
    assert avvisi == ["pagina 2: «smobilare» corretto nel testo estratto ma non trovato nei passaggi, "
                      "che restano come sono"]


def test_voce_ne_da_applicare_ne_applicata_si_ferma():
    with pytest.raises(CorrezioneImpossibile, match=r"pagina 2.*«smobilati».*non si trova"):
        applica(TESTO, PASSAGGI, [_voce(2, "smobilati", "smobilitati")])


def test_pagina_che_non_esiste_si_ferma():
    with pytest.raises(CorrezioneImpossibile, match=r"pagina 9.*non esiste"):
        applica(TESTO, PASSAGGI, [_voce(9, "legge", "leggere")])
