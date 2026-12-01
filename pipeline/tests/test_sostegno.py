"""I controlli di sostegno.py: parole della sintesi senza citazione e passaggi in comune (#92)."""

import pytest

from elezio_pipeline import sostegno

TEMA = {"nome": "Sanità", "sotto_questioni": ["Personale sanitario", "Salute mentale"]}


@pytest.mark.parametrize("testo, attesi", [
    ("Il partito vuole il 3% del PIL per la ricerca.", ["3%", "PIL"]),
    ("Propone di abolire la legge Severino e il Jobs Act.", ["Severino", "Jobs", "Act"]),
    ("Chiede 10 miliardi, 1.350 KWh e il 5G nelle aree bianche.", ["10", "1.350", "KWh", "5G"]),
    ("Nuove aule. Più docenti: Assunzioni subito.", []),  # maiuscola a inizio frase o dopo i due punti
    ("Propone:\n- Salario minimo\n- Assunzioni nella sanità", []),  # inizio di una voce di elenco
    ("Rafforzare l'Unione europea.", ["Unione"]),  # dopo l'apostrofo non è inizio di frase
])
def test_termini(testo, attesi):
    assert sostegno.termini(testo) == attesi


def test_sostenuti_dalle_citazioni():
    citazioni = ["Portare la spesa al 3 per cento del prodotto interno lordo.", "La legge severino va cambiata."]
    assert sostegno.non_sostenuti(["Spesa al 3% del PIL e modifica della legge Severino."], citazioni) == []


def test_numero_con_il_separatore_delle_migliaia():
    assert sostegno.non_sostenuti(["Assumere 1.000 medici."], ["assumere 1000 medici"]) == []


def test_sigla_sciolta_nelle_citazioni():
    citazioni = ["più assunzioni nella pubblica amministrazione e nel Servizio sanitario nazionale"]
    assert sostegno.non_sostenuti(["Più assunzioni nella PA e nel SSN, aiuti alle PMI."], citazioni) == ["PMI"]


def test_non_sostenuti_una_volta_e_in_ordine():
    testi = ["Ponte sullo Stretto", "Il partito dice no al ponte sullo Stretto di Messina e al 20%."]
    assert sostegno.non_sostenuti(testi, ["nessun ponte"]) == ["Stretto", "Messina", "20%"]


PARTITI = [{"id": "pd", "nome": "Partito Democratico", "sigla": "PD"},
           {"id": "m5s", "nome": "Movimento 5 Stelle", "sigla": "M5S"},
           {"id": "fdi", "nome": "Fratelli d'Italia", "sigla": "FdI"}]


def test_esclusi_tema_partiti_e_parole_comuni():
    esclusi = sostegno.esclusi(TEMA, PARTITI)
    testi = ["Il PD vuole più Personale sanitario in Italia, con il Partito Democratico al Governo, "
             "come il Movimento 5 Stelle e Fratelli d’Italia."]
    assert sostegno.non_sostenuti(testi, ["più medici"], esclusi) == []


def test_i_partiti_si_escludono_per_nome_intero():
    # il «5» di «Movimento 5 Stelle» non nasconde gli altri numeri, né «Fratelli» un nome
    esclusi = sostegno.esclusi(TEMA, PARTITI)
    testi = ["Il Movimento 5 Stelle chiede 5 miliardi per i Fratelli Bandiera e un Partito nuovo."]
    assert sostegno.non_sostenuti(testi, ["più medici"], esclusi) == ["5", "Fratelli", "Bandiera", "Partito"]


def test_sovrapposte_da_otto_parole():
    testo = sostegno.sequenze("Un fondo europeo per l'energia finanziato con debito comune per le famiglie")
    assert testo & sostegno.sequenze("europeo per l’energia, finanziato con debito comune per tutti")
    assert not testo & sostegno.sequenze("l'energia finanziato con debito comune per tutti")  # 7
