import pytest
from app.mapper import symptom_mapper
from app.extractor import extractor
from app.planner import question_planner
from app.session import SessionManager


def test_speech_punctuation_headache_extraction():
    """Verify that speech-to-text with commas like 'सर, दर्द हो रहा है।' extracts Headache."""
    res = symptom_mapper.scan_symptoms("सर, दर्द हो रहा है।")
    assert len(res) > 0
    assert any("headache" in r.clinical.lower() for r in res)

    soap = extractor.extract("सर, दर्द हो रहा है।")
    assert soap.S.chief_complaint is not None
    assert "headache" in soap.S.chief_complaint.clinical.lower()

    q_en, q_hi = question_planner.plan_next_question(soap, 1)
    assert q_hi is not None
    # Question should be symptom-tailored, not initial greeting
    assert "सर दर्द" in q_hi or "तकलीफ़" in q_hi
    assert "कृपया खुलकर बताइए" not in q_hi


def test_literary_hindi_sir_dard():
    """Verify that literary Hindi 'सिर में दर्द' and 'सिर दर्द' extract Headache."""
    res1 = symptom_mapper.scan_symptoms("सिर में बहुत तेज दर्द है")
    assert len(res1) > 0
    assert any("headache" in r.clinical.lower() for r in res1)

    soap = extractor.extract("सिर में बहुत तेज दर्द है")
    assert soap.S.chief_complaint is not None
    assert "headache" in soap.S.chief_complaint.clinical.lower()
    assert soap.S.severity == "Severe"


def test_ear_pain_extraction():
    """Verify that 'कान में दर्द हो रहा है।' extracts Ear Pain / Otalgia."""
    res = symptom_mapper.scan_symptoms("कान में दर्द हो रहा है।")
    assert len(res) > 0
    assert any("ear" in r.clinical.lower() or "otalgia" in r.clinical.lower() for r in res)


def test_dental_pain_extraction():
    """Verify that 'दांत में दर्द है' extracts Dental Pain."""
    res = symptom_mapper.scan_symptoms("दांत में बहुत दर्द है")
    assert len(res) > 0
    assert any("dental" in r.clinical.lower() or "tooth" in r.clinical.lower() for r in res)


def test_abdominal_pain_with_intensifier():
    """Verify that 'पेट में बहुत दर्द है' extracts Abdominal Pain."""
    res = symptom_mapper.scan_symptoms("पेट में बहुत तेज दर्द है")
    assert len(res) > 0
    assert any("abdominal" in r.clinical.lower() for r in res)


def test_isolated_pain_disambiguation():
    """Verify that isolated pain without body part asks for location."""
    soap = extractor.extract("मुझे बहुत दर्द हो रहा है")
    assert soap.S.chief_complaint is not None
    q_en, q_hi = question_planner.plan_next_question(soap, 1)
    assert "किस जगह" in q_hi or "जगह" in q_hi


def test_anti_looping_fallback():
    """Verify that turn 1+ unparseable utterance does not repeat initial welcome greeting."""
    soap = extractor.extract("कुछ अजीब लग रहा है")
    q_en, q_hi = question_planner.plan_next_question(soap, 1)
    assert q_hi is not None
    assert "कृपया खुलकर बताइए" not in q_hi
    assert "माफ़ कीजिए" in q_hi or "समझ नहीं" in q_hi


import asyncio


def test_session_process_utterance_flow():
    """End-to-end test of SessionManager processing 'सर, दर्द हो रहा है.'"""
    async def run_flow():
        sm = SessionManager()
        session = await sm.create_session("test-session-101", "Ramesh Kumar")
        turn_res = await sm.process_utterance("test-session-101", "सर, दर्द हो रहा है।")

        assert "assistant_hindi" in turn_res
        # Should NOT be the initial greeting
        assert "कृपया खुलकर बताइए" not in turn_res["assistant_hindi"]
        assert "सर दर्द" in turn_res["assistant_hindi"] or "तकलीफ़" in turn_res["assistant_hindi"]
        assert turn_res["soap"]["S"]["chief_complaint"]["clinical"] == "Headache"

    asyncio.run(run_flow())
