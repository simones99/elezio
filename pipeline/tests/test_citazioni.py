"""Verifica delle citazioni contro il testo estratto (docs/pipeline.md, ADR 0005)."""

from elezio_pipeline.citazioni import pagine_del_testo, verifica_citazione

TESTO_ESTRATTO = """=== pagina 5 ===
Fine della sezione sulla scuola, con più insegnanti.

=== pagina 6 ===
AUMENTO DELLE RETRIBUZIONI PER IL PERSONALE SANITARIO
Riforma del Titolo V per riportare la salute
alla gestione diretta dello Stato.

=== pagina 7 ===
Più risorse per i pronto soccorso.
"""

PAGINE = pagine_del_testo(TESTO_ESTRATTO)


def test_citazione_presente_alla_pagina_indicata_passa():
    esito = verifica_citazione(PAGINE, 6, "AUMENTO DELLE RETRIBUZIONI PER IL PERSONALE SANITARIO")
    assert esito.ok
    assert esito.pagina == 6


def test_citazione_alterata_non_passa():
    esito = verifica_citazione(PAGINE, 6, "AUMENTO DEGLI STIPENDI PER IL PERSONALE SANITARIO")
    assert not esito.ok
    assert esito.motivo


def test_a_capo_e_spazi_multipli_non_contano():
    assert verifica_citazione(PAGINE, 6, "per riportare la salute alla   gestione diretta").ok


def test_virgolette_apostrofi_e_trattini_tipografici_si_equivalgono():
    pagine = pagine_del_testo("=== pagina 1 ===\nL’accesso «universale» – “subito”\n")
    assert verifica_citazione(pagine, 1, "L'accesso \"universale\" - \"subito\"").ok


def test_sillabazione_a_fine_riga_si_toglie():
    pagine = pagine_del_testo("=== pagina 1 ===\nil personale sani-\ntario pubblico\n")
    assert verifica_citazione(pagine, 1, "il personale sanitario pubblico").ok


def test_maiuscole_e_accenti_contano():
    pagine = pagine_del_testo("=== pagina 1 ===\nPiù risorse\n")
    assert not verifica_citazione(pagine, 1, "piu risorse").ok
    assert not verifica_citazione(pagine, 1, "Piu risorse").ok
    assert not verifica_citazione(pagine, 1, "più risorse").ok


def test_due_pezzi_non_contigui_non_passano():
    assert not verifica_citazione(PAGINE, 6, "Riforma del Titolo V [...] alla gestione diretta").ok
    assert not verifica_citazione(PAGINE, 6, "Riforma del Titolo V alla gestione diretta").ok


def test_citazione_vuota_non_passa():
    assert not verifica_citazione(PAGINE, 6, "").ok
    assert not verifica_citazione(PAGINE, 6, "  \n ").ok


def test_pagina_adiacente_passa_e_corregge_il_numero():
    assert verifica_citazione(PAGINE, 5, "Riforma del Titolo V").pagina == 6
    assert verifica_citazione(PAGINE, 7, "Riforma del Titolo V").pagina == 6


def test_oltre_una_pagina_di_scarto_non_passa():
    esito = verifica_citazione(PAGINE, 7, "Fine della sezione sulla scuola")
    assert not esito.ok


def test_la_pagina_indicata_vince_sulle_adiacenti():
    pagine = pagine_del_testo("=== pagina 1 ===\nstessa frase\n=== pagina 2 ===\nstessa frase\n")
    assert verifica_citazione(pagine, 2, "stessa frase").pagina == 2


def test_intervallo_cerca_a_cavallo_delle_pagine():
    pagine = pagine_del_testo("=== pagina 12 ===\nuna frase che\n=== pagina 13 ===\ncontinua dopo\n")
    assert verifica_citazione(pagine, "12-13", "una frase che continua dopo").pagina == "12-13"


def test_pagina_singola_si_allarga_alla_successiva_e_diventa_intervallo():
    pagine = pagine_del_testo("=== pagina 12 ===\nuna frase che\n=== pagina 13 ===\ncontinua dopo\n")
    esito = verifica_citazione(pagine, 12, "una frase che continua dopo")
    assert esito.ok
    assert esito.pagina == "12-13"


def test_pagina_singola_si_allarga_alla_precedente():
    pagine = pagine_del_testo("=== pagina 12 ===\nuna frase che\n=== pagina 13 ===\ncontinua dopo\n")
    assert verifica_citazione(pagine, 13, "una frase che continua dopo").pagina == "12-13"


def test_parola_sillabata_al_cambio_pagina():
    pagine = pagine_del_testo("=== pagina 2 ===\nil personale sani-\n\n=== pagina 3 ===\ntario pubblico\n")
    assert verifica_citazione(pagine, 2, "il personale sanitario pubblico").pagina == "2-3"


def test_si_allarga_solo_quando_spostare_non_basta():
    pagine = pagine_del_testo("=== pagina 1 ===\nprima\n=== pagina 2 ===\nfrase intera\n=== pagina 3 ===\ndopo\n")
    assert verifica_citazione(pagine, 1, "frase intera").pagina == 2


def test_a_cavallo_delle_due_pagine_dopo_non_passa():
    pagine = pagine_del_testo("=== pagina 1 ===\ninizio\n=== pagina 2 ===\nuna frase che\n=== pagina 3 ===\ncontinua dopo\n")
    esito = verifica_citazione(pagine, 1, "una frase che continua dopo")
    assert not esito.ok
    assert esito.motivo == "non trovata a pagina 1 né nelle adiacenti"


def test_pagina_che_non_esiste_non_passa():
    assert not verifica_citazione(PAGINE, 99, "Riforma del Titolo V").ok
    assert not verifica_citazione(PAGINE, "non-numero", "Riforma del Titolo V").ok


# Il dettaglio di una citazione non trovata: dove si stacca dal testo (#101).

def test_trovata_non_ha_dettaglio():
    assert verifica_citazione(PAGINE, 6, "Riforma del Titolo V").dettaglio == ""


def test_dettaglio_nomina_le_parole_che_non_ci_sono():
    esito = verifica_citazione(PAGINE, 6, "AUMENTO DEGLI STIPENDI PER IL PERSONALE SANITARIO")
    assert esito.motivo == "non trovata a pagina 6 né nelle adiacenti"
    assert esito.dettaglio == "le parole «DEGLI», «STIPENDI» non ci sono nel testo delle pagine 5-7"


def test_dettaglio_una_parola_sola_nelle_pagine_provate():
    # pagina 8 non c'è: si provano solo la 7 e la 6
    esito = verifica_citazione(PAGINE, 7, "Più risorse per i pronto soccorsi.")
    assert esito.dettaglio == "la parola «soccorsi» non c'è nel testo delle pagine 6-7"


def test_dettaglio_conta_accenti_e_maiuscole_come_la_verifica():
    esito = verifica_citazione(PAGINE, 7, "Piu risorse per i Pronto soccorso.")
    assert esito.dettaglio == "le parole «Piu», «Pronto» non ci sono nel testo delle pagine 6-7"


def test_dettaglio_parola_sillabata_nel_testo_non_manca():
    pagine = pagine_del_testo("=== pagina 2 ===\nil personale sani-\ntario pubblico e privato\n")
    esito = verifica_citazione(pagine, 2, "il personale sanitario privato")
    assert esito.dettaglio == ("la citazione coincide con il testo fino a «il personale sanitario», "
                               "poi il testo dice «pubblico e privato»")


def test_dettaglio_parole_tutte_presenti_ma_non_in_fila():
    esito = verifica_citazione(PAGINE, 6, "Riforma del Titolo V per riportare alla gestione diretta la salute")
    assert esito.dettaglio == ("la citazione coincide con il testo fino a «Riforma del Titolo V per riportare», "
                               "poi il testo dice «la salute alla gestione diretta dello Stato.»")


def test_dettaglio_mostra_al_piu_otto_parole_per_parte():
    pagine = pagine_del_testo("=== pagina 1 ===\nuno due tre quattro cinque sei sette otto nove dieci "
                              "undici dodici tredici quattordici quindici sedici diciassette diciotto\n")
    esito = verifica_citazione(pagine, 1, "uno due tre quattro cinque sei sette otto nove dieci diciotto")
    assert esito.dettaglio == ("la citazione coincide con il testo fino a «… tre quattro cinque sei sette otto nove dieci», "
                               "poi il testo dice «undici dodici tredici quattordici quindici sedici diciassette diciotto»")
    esito = verifica_citazione(pagine, 1, "uno due tre quattro cinque sei sette otto nove dieci dodici")
    assert esito.dettaglio.endswith("poi il testo dice «undici dodici tredici quattordici quindici sedici diciassette diciotto»")


def test_dettaglio_quando_il_testo_finisce_dove_si_stacca():
    pagine = pagine_del_testo("=== pagina 1 ===\nmeno tasse per tutti\n")
    esito = verifica_citazione(pagine, 1, "meno tasse per tutti meno")
    assert esito.dettaglio == "la citazione coincide con il testo fino a «meno tasse per tutti», poi il testo di pagina 1 finisce"


def test_dettaglio_si_prende_la_finestra_che_coincide_di_piu():
    # la pagina indicata coincide per due parole, quella dopo per cinque
    pagine = pagine_del_testo("=== pagina 1 ===\nmeno tasse e basta\n=== pagina 2 ===\nmeno tasse per tutti e subito\n")
    esito = verifica_citazione(pagine, 1, "meno tasse per tutti e basta")
    assert esito.dettaglio == ("la citazione coincide con il testo fino a «meno tasse per tutti e», "
                               "poi il testo dice «subito»")


def test_dettaglio_si_ferma_a_una_parola_intera_del_testo():
    # caso del PD, 1.350 KWh: «fino a» sta in «fino a quando» e dentro «fino ad un massimo»;
    # il punto giusto è il secondo, e lì la citazione coincide solo fino a «fino»
    pagine = pagine_del_testo("=== pagina 1 ===\nfino a quando serve.\nfino ad un massimo di 1.350 KWh a famiglia\n")
    esito = verifica_citazione(pagine, 1, "fino a un massimo di 1.350 KWh")
    assert esito.dettaglio == ("la citazione coincide con il testo fino a «fino», "
                               "poi il testo dice «ad un massimo di 1.350 KWh a famiglia»")


def test_dettaglio_la_punteggiatura_dopo_una_parola_non_la_toglie():
    # la virgola dopo «Italia» non è metà di una parola: la citazione coincide fino a «Italia» (review #103)
    pagine = pagine_del_testo("=== pagina 1 ===\nl'Italia, Paese delle meraviglie\n")
    esito = verifica_citazione(pagine, 1, "Italia Paese delle meraviglie")
    assert esito.dettaglio == ("la citazione coincide con il testo fino a «Italia», "
                               "poi il testo dice «, Paese delle meraviglie»")
    pagine = pagine_del_testo("=== pagina 1 ===\nIl nostro Paese, l'Italia\n")
    esito = verifica_citazione(pagine, 1, "Il nostro Paese l'Italia")
    assert esito.dettaglio == "la citazione coincide con il testo fino a «Il nostro Paese», poi il testo dice «, l'Italia»"


def test_dettaglio_preferisce_il_punto_che_coincide_per_piu_parole_intere():
    # «per la scuola pubblica» coincide parola per parola nel primo punto; nel secondo
    # «pubblica» è solo l'inizio di «pubblicata» (review #103)
    pagine = pagine_del_testo("=== pagina 1 ===\nper la scuola pubblica e privata. "
                              "Poi per la scuola pubblicata stanotte, tanto\n")
    esito = verifica_citazione(pagine, 1, "per la scuola pubblica tanto")
    assert esito.dettaglio == ("la citazione coincide con il testo fino a «per la scuola pubblica», "
                               "poi il testo dice «e privata. Poi per la scuola pubblicata stanotte, …»")


def test_dettaglio_nomina_al_piu_otto_parole_mancanti():
    esito = verifica_citazione(PAGINE, 7, "Plus de ressources pour les urgences dans chaque ville et village")
    assert esito.dettaglio == ("le parole «Plus», «de», «ressources», «pour», «les», «urgences», «dans», «chaque» "
                               "e altre 3 non ci sono nel testo delle pagine 6-7")


def test_dettaglio_nomina_solo_le_pagine_provate():
    # la pagina 5 indicata non c'è: si provano la 4 e la 6, non «le pagine 4-6» (review #103)
    pagine = pagine_del_testo("=== pagina 4 ===\nprima\n=== pagina 6 ===\ndopo\n")
    assert verifica_citazione(pagine, 5, "q").dettaglio == "la parola «q» non c'è nel testo delle pagine 4 e 6"


def test_dettaglio_quando_differisce_gia_la_prima_parola():
    esito = verifica_citazione(PAGINE, 7, "(Più risorse per i pronto soccorso.")
    assert esito.dettaglio == "la citazione non coincide con il testo delle pagine 6-7 già dalla prima parola, «(Più»"


def test_gli_altri_motivi_non_hanno_dettaglio():
    assert verifica_citazione(PAGINE, "non-numero", "Riforma del Titolo V").dettaglio == ""
    assert verifica_citazione(PAGINE, 6, "  ").dettaglio == ""
    assert verifica_citazione(PAGINE, 99, "Riforma del Titolo V").dettaglio == ""
