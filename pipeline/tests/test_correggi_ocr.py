"""`pipeline correggi-ocr`: le correzioni OCR si applicano al testo estratto (#91)."""

import datetime
import json

import yaml
from conftest import FONTE

from elezio_pipeline import estrai
from elezio_pipeline.__main__ import main
from elezio_pipeline.estrai import Riga


def _correzioni(progetto, *voci):
    righe = [{"pagina": p, "ocr": o, "corretto": c, "revisore": "maintainer", "data": datetime.date(2026, 12, 1)}
             for p, o, c in voci]
    (progetto.fonti_dir / "testo" / f"{FONTE}.correzioni-ocr.yaml").write_text(
        yaml.safe_dump(righe, allow_unicode=True), encoding="utf-8")


def _testo(progetto):
    return (progetto.fonti_dir / "testo" / f"{FONTE}.txt").read_text(encoding="utf-8")


def test_corregge_il_testo_estratto_alla_pagina_indicata(progetto):
    _correzioni(progetto, (2, "psicologo di base", "psicologo delle cure primarie"))
    assert not main(["correggi-ocr", "--fonte", FONTE])
    assert "Uno psicologo delle cure primarie in ogni distretto." in _testo(progetto)
    assert "psicologo di base" not in _testo(progetto)


def test_corregge_i_passaggi_senza_perdere_id_e_classificazione(progetto):
    progetto.scrivi_passaggi([dict(p, punteggi={"sanita": 0.9}, temi=["sanita"]) for p in progetto.passaggi()])
    registro = progetto.registra_classificazione()
    prima = progetto.passaggi()
    _correzioni(progetto, (2, "psicologo di base", "psicologo delle cure primarie"))
    assert not main(["correggi-ocr", "--fonte", FONTE])
    dopo = progetto.passaggi()
    assert [p["testo"] for p in dopo] == [
        "Introduzione generale al programma.",
        "AUMENTO DELLE RETRIBUZIONI PER IL PERSONALE SANITARIO",
        "Uno psicologo delle cure primarie in ogni distretto.",
        "Riforma dell'Irpef con tre aliquote.",
    ]
    assert [{k: v for k, v in p.items() if k != "testo"} for p in dopo] == [
        {k: v for k, v in p.items() if k != "testo"} for p in prima]
    assert json.loads((progetto.percorso_passaggi.parent / "classificazione.json").read_text(encoding="utf-8")) == registro


def test_rilanciare_non_cambia_nulla(progetto):
    _correzioni(progetto, (2, "psicologo di base", "psicologo delle cure primarie"))
    assert not main(["correggi-ocr", "--fonte", FONTE])
    testo, passaggi = _testo(progetto), progetto.passaggi()
    assert not main(["correggi-ocr", "--fonte", FONTE])
    assert (_testo(progetto), progetto.passaggi()) == (testo, passaggi)


def test_senza_passaggi_si_ferma_senza_toccare_il_testo(progetto, capsys):
    progetto.percorso_passaggi.unlink()
    testo = _testo(progetto)
    _correzioni(progetto, (2, "psicologo di base", "psicologo delle cure primarie"))
    assert main(["correggi-ocr", "--fonte", FONTE]) == 1
    assert _testo(progetto) == testo
    assert "mancano i passaggi" in capsys.readouterr().out


def test_una_voce_introvabile_non_scrive_nulla_neanche_le_altre(progetto, capsys):
    testo, passaggi = _testo(progetto), progetto.passaggi()
    _correzioni(progetto, (2, "psicologo di base", "psicologo delle cure primarie"),
              (3, "quattro aliquote", "cinque aliquote"))
    assert main(["correggi-ocr", "--fonte", FONTE]) == 1
    assert _testo(progetto) == testo
    assert progetto.passaggi() == passaggi
    assert f"{FONTE}: pagina 3: «quattro aliquote» non si trova" in capsys.readouterr().out


def test_voce_senza_revisore_o_con_la_pagina_sbagliata_si_ferma(progetto, capsys):
    (progetto.fonti_dir / "testo" / f"{FONTE}.correzioni-ocr.yaml").write_text(yaml.safe_dump([
        {"pagina": 2, "ocr": "di base", "corretto": "primario", "data": datetime.date(2026, 12, 1)},
        {"pagina": "2", "ocr": "di base", "corretto": "primario", "revisore": "m", "data": datetime.date(2026, 12, 1)},
    ]), encoding="utf-8")
    testo = _testo(progetto)
    assert main(["correggi-ocr", "--fonte", FONTE]) == 1
    assert _testo(progetto) == testo
    uscita = capsys.readouterr().out
    assert "voce 1: manca revisore" in uscita
    assert "voce 2: pagina non è un numero" in uscita


def test_senza_correzioni_non_cambia_nulla(progetto, capsys):
    testo, passaggi = _testo(progetto), progetto.passaggi()
    assert not main(["correggi-ocr", "--fonte", FONTE])
    assert (_testo(progetto), progetto.passaggi()) == (testo, passaggi)
    assert "nessuna correzione OCR" in capsys.readouterr().out


def _pdf_finto(monkeypatch):
    """Il PDF di prova non è un PDF: le righe arrivano già lette, con l'errore OCR di nuovo dentro."""
    monkeypatch.setattr(estrai, "leggi_righe", lambda _: [
        Riga(1, "Introduzione generale al programma.", 400, 100, 10),
        Riga(2, "Uno psicologo di base in ogni distretto.", 400, 100, 10),
    ])


def test_estrai_riapplica_le_correzioni(progetto, monkeypatch):
    _pdf_finto(monkeypatch)
    _correzioni(progetto, (2, "psicologo di base", "psicologo delle cure primarie"))
    assert not main(["estrai", "--fonte", FONTE])
    assert "Uno psicologo delle cure primarie in ogni distretto." in _testo(progetto)
    assert "Uno psicologo delle cure primarie in ogni distretto." in " ".join(p["testo"] for p in progetto.passaggi())


def test_estrai_con_una_voce_che_non_si_applica_non_scrive_nulla(progetto, monkeypatch, capsys):
    _pdf_finto(monkeypatch)
    testo, passaggi = _testo(progetto), progetto.passaggi()
    _correzioni(progetto, (3, "tre aliquote", "quattro aliquote"))  # la pagina 3 non c'è più
    assert main(["estrai", "--fonte", FONTE]) == 1
    assert (_testo(progetto), progetto.passaggi()) == (testo, passaggi)
    assert f"{FONTE}: pagina 3: non esiste" in capsys.readouterr().out
