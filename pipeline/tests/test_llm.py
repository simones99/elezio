"""Il client dei passi con un modello, contro il modello finto (un vero server HTTP locale)."""

import json

import pytest

from elezio_pipeline import config
from elezio_pipeline.llm import ClienteLLM, RispostaTroncata

from conftest import TRONCATA

MESSAGGI = [{"role": "user", "content": "Rispondi."}]
SCHEMA = {"type": "object", "properties": {"ok": {"type": "boolean"}}, "required": ["ok"],
          "additionalProperties": False}


def _cliente():
    return ClienteLLM(config.carica(), "finto/sintesi")


def test_il_log_dice_perche_la_risposta_e_finita(progetto, modello):
    modello.risposte.append({"ok": True})
    cliente = _cliente()
    assert cliente.completa(MESSAGGI, "prova", SCHEMA) == {"ok": True}
    assert cliente.log[0]["finish_reason"] == "stop"


def test_la_risposta_fermata_dal_tetto_dei_token_si_distingue_dal_json_rotto(progetto, modello):
    modello.risposte += [TRONCATA, "non è json"]
    cliente = _cliente()
    with pytest.raises(RispostaTroncata):
        cliente.completa(MESSAGGI, "prova", SCHEMA)
    with pytest.raises(json.JSONDecodeError) as rotta:
        cliente.completa(MESSAGGI, "prova", SCHEMA)
    assert not isinstance(rotta.value, RispostaTroncata)
    assert [voce["finish_reason"] for voce in cliente.log] == ["length", "stop"]


def test_chi_tratta_il_json_rotto_tratta_anche_la_risposta_troncata(progetto, modello):
    # `pipeline classifica` e `pipeline bozze` ritentano su JSONDecodeError: non devono cambiare
    modello.risposte.append(TRONCATA)
    with pytest.raises(json.JSONDecodeError) as troncata:
        _cliente().completa(MESSAGGI, "prova", SCHEMA)
    assert troncata.value.doc == ""
