"""`pipeline verifica` sulle affermazioni del quiz: gli incroci tra file di docs/quiz.md, «Controlli».

Il quiz di prova ha 12 temi da 3 sotto-questioni e 24 affermazioni, 2 per tema, con i temi
alternati. I partiti del quiz sono Alfa, Beta e Zeta (programma) e Gamma e Delta (accordo di
coalizione), quindi 4 righe; Epsilon ha solo un documento programmatico e resta fuori, come
Futuro Nazionale nel 2022. Le risposte rispettano tutti i controlli: ogni test ne rompe uno,
oppure prova che una regola caduta con ADR 0008 non c'è più.
"""

import datetime

import pytest
import yaml
from conftest import FONTE

from elezio_pipeline import quiz as quiz_
from elezio_pipeline.__main__ import main

OGGI = datetime.date(2026, 12, 7)
TEMI = [{"id": f"tema-{n:02d}", "nome": f"Tema {n}", "definizione": "Un tema di prova.",
         "sotto_questioni": [f"Questione {n}A", f"Questione {n}B", f"Questione {n}C"],
         "dentro": ["Qualcosa"], "altrove": ["Altro (altrove)"]} for n in range(1, 13)]
FONTI = {
    "2022-alfa-programma": ("programma", ["alfa"]),
    "2022-beta-programma": ("programma", ["beta"]),
    "2022-zeta-programma": ("programma", ["zeta"]),
    "2022-gd-accordo": ("accordo_coalizione", ["delta", "gamma"]),
    "2022-epsilon-programmatico": ("documento_programmatico", ["epsilon"]),
}
FONTE_DEL_PARTITO = {"alfa": "2022-alfa-programma", "beta": "2022-beta-programma", "zeta": "2022-zeta-programma",
                     "gamma": "2022-gd-accordo", "delta": "2022-gd-accordo"}
ASSENTE = {"risposta": "assente"}


def _risposta(partito, i):
    """Alfa e Beta sono sempre opposti, quindi nessuna affermazione è unanime; Zeta ha 8 accordi."""
    accordo = {"alfa": i % 2 == 0, "beta": i % 2 == 1, "gamma": i % 4 < 2, "delta": i % 4 < 2,
               "zeta": i % 3 == 0}[partito]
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

    def tace(self, i, *partiti):
        """I partiti rispondono `assente` all'affermazione i, senza citazione."""
        dati = self.leggi(i)
        for p in partiti:
            dati["risposte"][p] = dict(ASSENTE)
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


def test_due_affermazioni_sulla_stessa_sotto_questione_sono_ammesse(quiz, capsys):
    """ADR 0008: ammesse se sono proposte diverse, cosa che decide il revisore."""
    quiz.scrivi_tutte({12: {"sotto_questione": "Questione 1A"}})
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita


def test_tre_affermazioni_dello_stesso_tema_fanno_fallire(quiz, capsys):
    quiz.scrivi_tutte({6: {"tema": "tema-01", "sotto_questione": "Questione 1C"}})
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert ("quiz/2022: 3 affermazioni verificate di tema-01 (affermazione-01, affermazione-07, affermazione-13), "
            "al massimo 2 per tema") in uscita


def test_una_terza_affermazione_dello_stesso_tema_in_bozza_passa(quiz, capsys):
    """Una bozza è una candidata: il quiz pubblica solo le verificate."""
    quiz.scrivi_tutte({6: {"tema": "tema-01", "sotto_questione": "Questione 1C", "stato": "bozza"}})
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita


def test_un_tema_senza_affermazioni_passa(quiz, capsys):
    """Le 22 affermazioni senza il tema 12: un tema può non averne."""
    for i in range(24):
        if i % 12 != 11:
            quiz.scrivi(f"affermazione-{i + 1:02d}", affermazione(i, ordine=i + 1 - (i > 11)))
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita


def test_affermazione_unanime_fa_fallire(quiz, capsys):
    quiz.scrivi_tutte()
    quiz.cambia_risposta(0, "beta", "accordo")  # alfa, gamma, delta e zeta sono già d'accordo
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "affermazione-01.yaml: unanime, chi risponde dice accordo: serve almeno un accordo e un disaccordo" in uscita


def test_unanime_tra_chi_risponde_fa_fallire(quiz, capsys):
    """Beta, l'unico in disaccordo, tace: chi resta è tutto d'accordo."""
    quiz.scrivi_tutte()
    quiz.tace(0, "beta")
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "affermazione-01.yaml: unanime, chi risponde dice accordo" in uscita


def test_riga_che_tace_senza_citazione_passa(quiz, capsys):
    quiz.scrivi_tutte()
    for i in (1, 2, 4):
        quiz.tace(i, "zeta")
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita


def test_chiave_mancante_non_e_un_errore(quiz, capsys):
    """Non è silenzio: l'affermazione resta fuori dal quiz finché la voce non c'è (lo decide il sito)."""
    quiz.scrivi_tutte()
    dati = quiz.leggi(1)
    del dati["risposte"]["zeta"]
    quiz.scrivi("affermazione-02", dati)
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita


def test_meno_di_3_righe_che_rispondono_fa_fallire(quiz, capsys):
    """Gamma e Delta sono una riga sola: con Zeta tacciono due righe su quattro."""
    quiz.scrivi_tutte()
    quiz.tace(2, "gamma", "delta", "zeta")
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "affermazione-03.yaml: rispondono 2 righe del quiz su 4, ne servono almeno 3" in uscita


def test_silenzio_comune_tiene_insieme_il_raggruppamento():
    """Gamma e Delta tacciono sulla stessa affermazione e restano una riga."""
    affermazioni = {f"a{i:02d}": affermazione(i) for i in range(24)}
    for p in ("gamma", "delta"):
        affermazioni["a02"]["risposte"][p] = dict(ASSENTE)
    fonti_yaml = {i: {"elezione": 2022, "tipo": t, "partiti": p} for i, (t, p) in FONTI.items()}
    partiti = quiz_.partiti_del_quiz(fonti_yaml, 2022)
    assert quiz_.righe(affermazioni, partiti, fonti_yaml, 2022) == [["alfa"], ["beta"], ["delta", "gamma"], ["zeta"]]
    # se tace solo Gamma, le righe diventano due
    affermazioni["a02"]["risposte"]["delta"] = _risposta("delta", 2)
    assert ["delta", "gamma"] not in quiz_.righe(affermazioni, partiti, fonti_yaml, 2022)


def test_bozze_e_chiavi_mancanti_non_spezzano_una_riga():
    """Come nel sito: Gamma e Delta restano una riga se differiscono solo su una bozza o dove Delta non ha la voce."""
    affermazioni = {f"a{i:02d}": affermazione(i) for i in range(24)}
    affermazioni["a00"]["stato"] = "bozza"
    affermazioni["a00"]["risposte"]["delta"] = dict(ASSENTE)
    del affermazioni["a01"]["risposte"]["delta"]  # ritardatario: la voce non c'è ancora
    fonti_yaml = {i: {"elezione": 2022, "tipo": t, "partiti": p} for i, (t, p) in FONTI.items()}
    partiti = quiz_.partiti_del_quiz(fonti_yaml, 2022)
    assert ["delta", "gamma"] in quiz_.righe(affermazioni, partiti, fonti_yaml, 2022)


def test_riga_che_risponde_a_un_quarto_fa_fallire(quiz, capsys):
    """Su 24 affermazioni Zeta ne deve avere almeno 7: con 6 chi fa il quiz potrebbe saltarle tutte."""
    quiz.scrivi_tutte()
    for i in range(6, 24):
        quiz.tace(i, "zeta")
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert ("quiz/2022: zeta risponde a 6 affermazioni verificate su 24, ne servono almeno 7: "
            "più di un quarto e almeno 3") in uscita


def test_riga_che_risponde_a_piu_di_un_quarto_passa(quiz, capsys):
    quiz.scrivi_tutte()
    for i in range(7, 24):
        quiz.tace(i, "zeta")
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita


def test_le_bozze_non_contano_per_il_quarto(quiz, capsys):
    """Zeta risponde a 7 affermazioni su 24, ma 2 sono bozze: delle 22 verificate ne ha 5, ne servono 6."""
    quiz.scrivi_tutte({0: {"stato": "bozza"}, 1: {"stato": "bozza"}})
    for i in range(7, 24):
        quiz.tace(i, "zeta")
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "quiz/2022: zeta risponde a 5 affermazioni verificate su 22, ne servono almeno 6" in uscita


def test_le_bozze_su_cui_la_riga_tace_non_contano(quiz, capsys):
    """Zeta risponde a 6 su 24, un quarto, ma 6 di quelle su cui tace sono bozze: 6 su 18 basta."""
    quiz.scrivi_tutte({i: {"stato": "bozza"} for i in range(18, 24)})
    for i in range(6, 24):
        quiz.tace(i, "zeta")
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita


def test_con_poche_affermazioni_una_riga_ne_ha_comunque_almeno_3(quiz, capsys):
    """Con 4 affermazioni un quarto è 1: vale il minimo di 3."""
    for i in range(4):
        quiz.scrivi(f"affermazione-{i + 1:02d}", affermazione(i))
    quiz.tace(0, "zeta")
    quiz.tace(1, "zeta")
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "quiz/2022: zeta risponde a 2 affermazioni verificate su 4, ne servono almeno 3" in uscita


def test_riga_senza_disaccordi_fa_fallire(quiz, capsys):
    """Alfa e Beta restano opposti, quindi nessuna affermazione diventa unanime."""
    quiz.scrivi_tutte()
    for i in range(24):
        quiz.cambia_risposta(i, "zeta", "accordo")
    codice, uscita = _verifica(capsys)
    assert codice == 1, uscita
    assert "quiz/2022: zeta ha 24 accordi e 0 disaccordi, serve almeno uno di ciascuno" in uscita


def test_sei_accordi_e_sei_disaccordi_non_servono_piu(quiz, capsys):
    """La regola di ADR 0007 è caduta: Zeta con 2 accordi e 22 disaccordi passa."""
    quiz.scrivi_tutte()
    for i in range(24):
        quiz.cambia_risposta(i, "zeta", "accordo" if i in (0, 3) else "disaccordo")
    codice, uscita = _verifica(capsys)
    assert codice == 0, uscita
