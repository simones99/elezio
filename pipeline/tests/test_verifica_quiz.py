"""`pipeline verifica` sulle affermazioni del quiz: gli incroci tra file di docs/quiz.md, «Controlli».

Il quiz di prova ha 12 temi da 3 sotto-questioni e 24 affermazioni, 2 per tema, con i temi
alternati. I partiti del quiz sono Alfa e Beta (programma) e Gamma e Delta (accordo di
coalizione); Epsilon ha solo un documento programmatico e resta fuori, come Futuro
Nazionale nel 2022. Le risposte rispettano tutti i controlli: ogni test ne rompe uno.
"""

import datetime

import pytest
import yaml
from conftest import FONTE

from elezio_pipeline.__main__ import main

OGGI = datetime.date(2026, 12, 7)
TEMI = [{"id": f"tema-{n:02d}", "nome": f"Tema {n}", "definizione": "Un tema di prova.",
         "sotto_questioni": [f"Questione {n}A", f"Questione {n}B", f"Questione {n}C"],
         "dentro": ["Qualcosa"], "altrove": ["Altro (altrove)"]} for n in range(1, 13)]
FONTI = {
    "2022-alfa-programma": ("programma", ["alfa"]),
    "2022-beta-programma": ("programma", ["beta"]),
    "2022-gd-accordo": ("accordo_coalizione", ["delta", "gamma"]),
    "2022-epsilon-programmatico": ("documento_programmatico", ["epsilon"]),
}
FONTE_DEL_PARTITO = {"alfa": "2022-alfa-programma", "beta": "2022-beta-programma",
                     "gamma": "2022-gd-accordo", "delta": "2022-gd-accordo"}


def _risposta(partito, i):
    """Alfa e Beta sono sempre opposti, quindi nessuna affermazione è unanime; 12 accordi a testa."""
    accordo = {"alfa": i % 2 == 0, "beta": i % 2 == 1, "gamma": i % 4 < 2, "delta": i % 4 < 2}[partito]
    return {"risposta": "accordo" if accordo else "disaccordo", "citazione": f"c{i // 12 + 1}"}


def affermazione(i, **cambi):
    tema = TEMI[i % 12]
    base = {
        "elezione": 2022, "tema": tema["id"], "sotto_questione": tema["sotto_questioni"][i // 12],
        "ordine": i + 1, "testo": f"Affermazione di prova numero {i + 1}.",
        "risposte": {p: _risposta(p, i) for p in FONTE_DEL_PARTITO},
        "stato": "verificata", "verificata_il": OGGI, "revisore": "revisore-di-prova", "aggiornata_il": OGGI,
    }
    return {k: v for k, v in (base | cambi).items() if v is not None}


class Quiz:
    def __init__(self, progetto):
        self.progetto = progetto
        self.cartella = progetto.contenuti / "quiz" / "2022"

    def scrivi(self, slug, dati):
        self.cartella.mkdir(parents=True, exist_ok=True)
        (self.cartella / f"{slug}.yaml").write_text(yaml.safe_dump(dati, sort_keys=False, allow_unicode=True),
                                                     encoding="utf-8")

    def scrivi_tutte(self, cambi=None):
        """Le 24 affermazioni; `cambi` è {indice: campi da cambiare}."""
        for i in range(24):
            self.scrivi(f"affermazione-{i + 1:02d}", affermazione(i, **(cambi or {}).get(i, {})))

    def leggi(self, i):
        return yaml.safe_load((self.cartella / f"affermazione-{i + 1:02d}.yaml").read_text(encoding="utf-8"))

    def cambia_risposta(self, i, partito, risposta):
        dati = self.leggi(i)
        dati["risposte"][partito]["risposta"] = risposta
        self.scrivi(f"affermazione-{i + 1:02d}", dati)


@pytest.fixture
def quiz(progetto, monkeypatch, tmp_path):
    """Temi, fonti e schede verificate del quiz di prova, senza il repo privato (solo schema)."""
    monkeypatch.setenv("ELEZIO_FONTI", str(tmp_path / "senza-elezio-fonti"))
    contenuti = progetto.contenuti
    (contenuti / "temi.yaml").write_text(yaml.safe_dump(TEMI, allow_unicode=True), encoding="utf-8")
    (contenuti / "fonti" / f"{FONTE}.yaml").unlink()  # il partito `prova` non è del quiz
    for id_, (tipo, partiti) in FONTI.items():
        (contenuti / "fonti" / f"{id_}.yaml").write_text(yaml.safe_dump({
            "id": id_, "titolo": f"Documento di prova {id_}", "tipo": tipo, "elezione": 2022,
            "partiti": partiti, "url": f"https://esempio.invalid/{id_}.pdf", "hash": "a" * 64,
            "acquisito_il": OGGI, "pagine": 3, "testo_estratto": f"testo/{id_}.txt",
        }), encoding="utf-8")
    for partito, fonte in FONTE_DEL_PARTITO.items():
        for t in TEMI:
            progetto.scrivi_scheda({
                "partito": partito, "tema": t["id"], "elezione": 2022, "posizione": "dichiarata",
                "titolo": "Un titolo di prova",
                "citazioni": [{"id": f"c{n}", "fonte": fonte, "pagina": n, "testo": f"Citazione di prova {n}."}
                              for n in (1, 2)],
                "stato": "verificata", "verificata_il": OGGI, "revisore": "revisore-di-prova",
                "aggiornata_il": OGGI,
            })
    return Quiz(progetto)


def _verifica(capsys):
    capsys.readouterr()
    codice = main(["verifica"])
    return codice, capsys.readouterr().out


def test_senza_affermazioni_il_quiz_passa(quiz, capsys):
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita
    assert "quiz: ok" in uscita


def test_quiz_corretto_passa(quiz, capsys):
    quiz.scrivi_tutte()
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita
    assert "quiz: ok" in uscita


def test_sotto_questione_di_un_altro_tema_fa_fallire(quiz, capsys):
    quiz.scrivi_tutte({0: {"sotto_questione": "Questione 2C"}})
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "quiz/2022/affermazione-01.yaml: sotto-questione «Questione 2C» non è del tema tema-01" in uscita
    assert "quiz: errori" in uscita


def test_tema_inesistente_fa_fallire(quiz, capsys):
    quiz.scrivi_tutte({0: {"tema": "tema-99"}})
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "affermazione-01.yaml: tema tema-99 inesistente" in uscita


def test_citazione_assente_dalla_scheda_fa_fallire(quiz, capsys):
    quiz.scrivi_tutte()
    dati = quiz.leggi(0)
    dati["risposte"]["beta"]["citazione"] = "c9"
    quiz.scrivi("affermazione-01", dati)
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "affermazione-01.yaml: beta: la citazione c9 non è in schede/2022/beta/tema-01.md" in uscita


def test_scheda_mancante_fa_fallire(quiz, capsys):
    quiz.scrivi_tutte()
    quiz.progetto.scheda("beta", "tema-01").unlink()
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "affermazione-01.yaml: beta: manca la scheda schede/2022/beta/tema-01.md" in uscita


def test_risposta_di_un_partito_fuori_dal_quiz_fa_fallire(quiz, capsys):
    """Epsilon ha solo un documento programmatico, come Futuro Nazionale nel 2022."""
    quiz.scrivi_tutte()
    dati = quiz.leggi(0)
    dati["risposte"]["epsilon"] = {"risposta": "accordo", "citazione": "c1"}
    quiz.scrivi("affermazione-01", dati)
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "affermazione-01.yaml: epsilon non è un partito del quiz 2022" in uscita


def test_elezione_diversa_dalla_cartella_fa_fallire(quiz, capsys):
    quiz.scrivi_tutte({0: {"elezione": 2027}})
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "affermazione-01.yaml: elezione 2027 diversa dalla cartella 2022" in uscita


def test_ordine_ripetuto_fa_fallire(quiz, capsys):
    quiz.scrivi_tutte({1: {"ordine": 1}})
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "quiz/2022: ordine 1 ripetuto (affermazione-01, affermazione-02)" in uscita


def test_ordine_con_un_buco_fa_fallire(quiz, capsys):
    quiz.scrivi_tutte({23: {"ordine": 26}})
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "quiz/2022: ordine senza 24" in uscita


def test_due_affermazioni_dello_stesso_tema_di_seguito_fanno_fallire(quiz, capsys):
    # la 13 (tema 1) passa subito dopo la 1, la 2 va al suo posto
    quiz.scrivi_tutte({12: {"ordine": 2}, 1: {"ordine": 13}})
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "quiz/2022: due affermazioni di tema-01 di seguito (ordine 1 e 2)" in uscita


def test_due_affermazioni_sulla_stessa_sotto_questione_fanno_fallire(quiz, capsys):
    quiz.scrivi_tutte({12: {"sotto_questione": "Questione 1A"}})
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "quiz/2022: due affermazioni su «Questione 1A» (affermazione-01, affermazione-13)" in uscita


def test_affermazione_unanime_fa_fallire(quiz, capsys):
    quiz.scrivi_tutte()
    quiz.cambia_risposta(0, "beta", "accordo")  # alfa, gamma e delta sono già d'accordo
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "affermazione-01.yaml: unanime, tutti i partiti rispondono accordo" in uscita


def test_riga_con_meno_di_6_accordi_fa_fallire(quiz, capsys):
    quiz.scrivi_tutte()
    # Delta passa da 12 a 5 accordi, Gamma lo segue (stessa riga), Alfa resta in disaccordo
    for i in (0, 1, 4, 5, 8, 9, 12):
        for p in ("gamma", "delta"):
            quiz.cambia_risposta(i, p, "disaccordo")
        quiz.cambia_risposta(i, "beta", "accordo")
        quiz.cambia_risposta(i, "alfa", "disaccordo")
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "quiz/2022: delta ha 5 accordi e 19 disaccordi, ne servono almeno 6 e 6" in uscita
    assert "quiz/2022: gamma ha 5 accordi e 19 disaccordi, ne servono almeno 6 e 6" in uscita


def test_riga_con_meno_di_6_disaccordi_fa_fallire(quiz, capsys):
    """Con 24 affermazioni è il limite di 18 accordi di docs/quiz.md."""
    quiz.scrivi_tutte()
    for i in (1, 3, 5, 7, 9, 11, 13):
        quiz.cambia_risposta(i, "alfa", "accordo")
        quiz.cambia_risposta(i, "beta", "disaccordo")
        quiz.cambia_risposta(i, "gamma", "disaccordo")
        quiz.cambia_risposta(i, "delta", "disaccordo")
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "quiz/2022: alfa ha 19 accordi e 5 disaccordi, ne servono almeno 6 e 6" in uscita
