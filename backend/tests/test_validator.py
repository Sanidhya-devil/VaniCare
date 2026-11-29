"""
Unit tests for Clinical Safety Guardrails (S-1 to S-8).
"""

from app.validator import safety_validator


def test_block_diagnostic_claims():
    msg = "Aapko typhoid ho sakta hai."
    ok, safe = safety_validator.validate_outgoing_message(msg)
    assert not ok
    assert "typhoid" not in safe


def test_block_prescription_claims():
    msg = "Aap paracetamol khayein aur antibiotic le lo."
    ok, safe = safety_validator.validate_outgoing_message(msg)
    assert not ok
    assert "sirf doctor sahab" in safe


def test_allow_safe_question():
    msg = "Ye takleef kitne din se ho rahi hai?"
    ok, safe = safety_validator.validate_outgoing_message(msg)
    assert ok
    assert safe == msg


def test_soap_card_disclaimers():
    raw_soap = {
        "O": {"note": "Doctor examined patient"},
        "P": "Prescribe medication"
    }
    validated = safety_validator.validate_soap_card(raw_soap)
    assert validated["O"]["note"] == "No clinical exam performed"
    assert validated["P"] == "Pending doctor evaluation"
