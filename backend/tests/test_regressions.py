"""Regression tests covering verified clinical NLP, extraction, WebSocket, and SQLite persistence fixes."""

import asyncio
import json
from types import SimpleNamespace
from fastapi.testclient import TestClient

from app.main import app
from app.cleaner import process_transcript
from app.corrections import resolver
from app.extractor import extractor
from app.mapper import symptom_mapper
from app.models import UrgencyLevel
from app.redflags import red_flag_engine
from app.session import SessionManager
from app import database


def test_tc05_sirf_does_not_trigger_headache():
    """'sirf' must never substring-match 'sir' as Headache when chest pain is negated."""
    terms = symptom_mapper.scan_symptoms("Seene mein dard nahi hai, sirf halki khansi hai")
    assert len(terms) == 1
    assert terms[0].clinical == "Cough"


def test_english_do_not_preserved_by_cleaner():
    """English auxiliary 'do' in 'I do not have fever' must not turn into '2'."""
    cleaned = process_transcript("I do not have fever, I have headache")
    assert "do not" in cleaned.lower()
    soap = extractor.extract_offline(cleaned)
    assert soap.S.chief_complaint is not None
    assert soap.S.chief_complaint.clinical == "Headache"


def test_false_temperature_numbers_ignored():
    """Days, medication mg, and age numbers must not be misread as body temperature."""
    for text in ["10 din se bukhar hai", "Paracetamol 500 khayi", "Age 34 saal hai"]:
        soap = extractor.extract_offline(text)
        assert "temperature" not in soap.O.patient_reported_values

    fever_temp = extractor.extract_offline("102°F bukhar hai")
    assert fever_temp.O.patient_reported_values.get("temperature") == "102°F"


def test_redflag_negation_bounded_to_clause():
    """Negating chest pain in clause 1 must not suppress unconsciousness red flag in clause 2."""
    text = "Seene mein dard nahi hai, lekin behoshi aa rahi hai"
    urgency, _, red_flags = red_flag_engine.evaluate(text)
    assert urgency == UrgencyLevel.EMERGENCY
    assert any("Neuro" in rf for rf in red_flags)


def test_devanagari_and_number_correction_preservation():
    """Self-correction should preserve adjacent symptoms and rewrite number-only corrections."""
    resolved1, corr1 = resolver.resolve("bukhar 2 din se nahi 3 din se hai")
    assert len(corr1) == 1
    assert "bukhar" in resolved1
    assert "3 din" in resolved1
    assert resolved1.count("3 din") == 1

    resolved2, corr2 = resolver.resolve("2 nahi 3 din ho gaye")
    assert len(corr2) == 1
    assert "3 din" in resolved2
    assert "2 " not in resolved2

    resolved3, corr3 = resolver.resolve("2 दिन से नहीं 3 दिन से बुखार है")
    assert len(corr3) == 1
    assert corr3[0].from_val == "2 दिन"
    assert corr3[0].to_val == "3 दिन"


def test_gemini_extractor_builds_valid_clinical_terms(monkeypatch):
    """DualExtractor.extract_with_gemini must populate required ClinicalTerm.original cleanly."""
    payload = {
        "chief_complaint": {
            "clinical": "Pyrexia",
            "hinglish": "bukhar",
            "verbatim": "3 din se bukhar hai",
            "confidence": "0.97"
        },
        "associated_symptoms": [
            {
                "clinical": "Headache",
                "hinglish": "sar dard",
                "verbatim": "sar dard bhi hai",
                "confidence": "0.91"
            }
        ],
        "duration": "3 days",
        "severity": "Moderate",
        "medications": ["Paracetamol 500mg"],
        "allergies": [],
        "patient_reported_temp": "101.5°F"
    }

    fake_models = SimpleNamespace(
        generate_content=lambda model, contents: SimpleNamespace(text=json.dumps(payload))
    )
    fake_client = SimpleNamespace(models=fake_models)
    monkeypatch.setattr(extractor, "_get_client", lambda: fake_client)

    soap = extractor.extract("3 din se bukhar hai aur sar dard bhi hai")
    assert soap.S.chief_complaint is not None
    assert soap.S.chief_complaint.clinical == "Pyrexia"
    assert soap.S.chief_complaint.original == "3 din se bukhar hai"
    assert soap.S.associated_symptoms[0].original == "sar dard bhi hai"
    assert soap.O.patient_reported_values["temperature"] == "101.5°F"


def test_emergency_turn_updates_soap_and_tile_ws_emits_full_events():
    """Emergency utterances and tile_selected WS events must update SOAP and emit full updates."""
    async def run():
        sm = SessionManager()
        await sm.create_session("emg-sess-1", "Priya", "OPD #201", "+91 90000 11111", "28F")
        await sm.process_utterance("emg-sess-1", "2 din se bukhar hai")
        res = await sm.process_utterance("emg-sess-1", "Seene mein tez dard hai")
        assert res["urgency"] == "Emergency"
        assert res["soap"]["S"]["chief_complaint"]["clinical"] in ("Chest Pain", "Acute Chest Tightness")

    asyncio.run(run())

    client = TestClient(app)
    with client.websocket_connect("/ws/tile-ws-test") as ws:
        _ = ws.receive_json()  # initial greeting
        ws.send_json({"type": "tile_selected", "data": {"clinical": "Chest Pain"}})
        soap_pkt = ws.receive_json()
        urg_pkt = ws.receive_json()
        asst_pkt = ws.receive_json()
        assert soap_pkt["type"] == "soap_update"
        assert "read_back_text" in soap_pkt
        assert urg_pkt["type"] == "urgency_update"
        assert urg_pkt["data"]["urgency"] == "Emergency"
        assert asst_pkt["type"] == "assistant_message"


def test_sqlite_persists_vitals_terms_and_readback_confirmation():
    """SQLite detail endpoint must normalize ClinicalTerm keys, vitals, and READY confirmed state."""
    client = TestClient(app)
    create_resp = client.post(
        "/api/sessions",
        json={
            "session_id": "OPD-777",
            "patient_name": "Sunita Devi",
            "patient_token": "OPD #777",
            "patient_mobile": "+91 98111 22233",
            "patient_age_sex": "58F"
        }
    )
    assert create_resp.status_code == 201

    with client.websocket_connect("/ws/OPD-777") as ws:
        _ = ws.receive_json()  # greeting
        ws.send_json({"type": "transcript_final", "data": {"text": "3 din se 102°F bukhar hai"}})
        _ = ws.receive_json()  # soap_update
        _ = ws.receive_json()  # urgency_update
        _ = ws.receive_json()  # assistant_message

        ws.send_json({"type": "readback_confirm", "data": {"confirmed": True}})
        status_pkt = ws.receive_json()
        assert status_pkt["type"] == "session_status"
        _ = ws.receive_json()  # assistant_message

    detail = client.get("/api/sessions/OPD-777").json()
    assert detail["name"] == "Sunita Devi"
    assert detail["intakeStatus"] == "READY FOR DOCTOR"
    cc = detail["soap"]["subjective"]["chiefComplaint"]
    assert cc["term"] == "Fever"
    assert cc["verbatimHi"]
    assert any("102" in v for v in detail["soap"]["objective"]["vitals"])


def test_ws_connect_preserves_preseeded_patient_opd112():
    """Connecting WebSocket to pre-seeded OPD-112 must never overwrite Arvind Mehta with Ramesh Kumar."""
    client = TestClient(app)
    with client.websocket_connect("/ws/OPD-112") as ws:
        pass
    detail = client.get("/api/sessions/OPD-112").json()
    assert detail["name"] == "Arvind Mehta"
    assert detail["token"] == "OPD #112"


def test_multiturn_additive_symptoms_and_duration_retained():
    """Multi-turn intake + additive symptom tiles must preserve prior symptoms and duration."""
    async def run():
        sm = SessionManager()
        await sm.create_session("multi-turn-1", "Priya QA", "OPD #746", "+91 98112 23344", "29F")
        t1 = await sm.process_utterance("multi-turn-1", "Seene mein dard nahi hai, sirf halki khansi hai")
        assert t1["soap"]["S"]["chief_complaint"]["clinical"] == "Cough"

        t2 = await sm.process_utterance("multi-turn-1", "3 din se bukhar hai")
        assert t2["soap"]["S"]["duration"] == "3 days"
        clin2 = [t2["soap"]["S"]["chief_complaint"]["clinical"]] + [
            s["clinical"] for s in t2["soap"]["S"]["associated_symptoms"]
        ]
        assert "Cough" in clin2 and "Fever" in clin2

        t3 = await sm.process_utterance("multi-turn-1", "मुझे हाथ में दर्द भी है।")
        assert t3["soap"]["S"]["duration"] == "3 days"
        clin3 = [t3["soap"]["S"]["chief_complaint"]["clinical"]] + [
            s["clinical"] for s in t3["soap"]["S"]["associated_symptoms"]
        ]
        assert "Cough" in clin3 and "Fever" in clin3 and "Hand Pain / Arthralgia" in clin3

    asyncio.run(run())
