"""
Unit tests for In-Memory Session Manager and State Machine.
"""

import asyncio
from app.session import session_manager
from app.models import SessionState, UrgencyLevel, ClinicalTerm


def test_session_lifecycle():
    async def run_lifecycle():
        sess_id = "test-session-123"

        # Create session
        session = await session_manager.create_session(sess_id, patient_name="Ramesh Kumar")
        assert session.session_id == sess_id
        assert session.state == SessionState.GREETING

        # Process first utterance (Routine fever with self-correction)
        turn1 = await session_manager.process_utterance(
            sess_id, "2 din se... nahi 3 din se bukhar hai aur thoda sar dard hai"
        )
        assert turn1["urgency"] == UrgencyLevel.ROUTINE.value
        assert len(turn1["corrections"]) > 0

        # Retrieve session from RAM
        retrieved = await session_manager.get_session(sess_id)
        assert retrieved is not None
        assert retrieved.soap.S.chief_complaint.clinical == "Fever"
        assert retrieved.soap.S.duration == "3 days"
        assert "sar dard" in retrieved.soap.S.associated_symptoms[0].original

        # Process emergency trigger
        turn2 = await session_manager.process_utterance(
            sess_id, "Seene mein bahut bhaari pan lag raha hai aur paseena aa raha hai"
        )
        assert turn2["urgency"] == UrgencyLevel.EMERGENCY.value
        assert turn2["state"] == SessionState.EMERGENCY.value

        # Purge session from RAM (DPDP Act)
        purged = await session_manager.purge_session(sess_id)
        assert purged is True

        # Verify session no longer exists in RAM
        gone = await session_manager.get_session(sess_id)
        assert gone is None

    asyncio.run(run_lifecycle())


def test_headache_and_fever_negation():
    """Verifies that English 'I have a headache' extracts Headache, and 'no fever' overrides fever."""
    async def run():
        sess_id = "test-session-headache-neg"
        await session_manager.create_session(sess_id, patient_name="Deepak")

        # Turn 1: I have a headache
        turn1 = await session_manager.process_utterance(sess_id, "I have a headache")
        assert turn1["soap"]["S"]["chief_complaint"]["clinical"] == "Headache"
        assert "सर दर्द" in turn1["assistant_hindi"]

        # Turn 2: Denying fever and asserting headache
        turn2 = await session_manager.process_utterance(sess_id, "I have no fever. I have only a headache.")
        assert turn2["soap"]["S"]["chief_complaint"]["clinical"] == "Headache"
        assert not any("fever" in s.get("clinical", "").lower() for s in turn2["soap"]["S"]["associated_symptoms"])

        await session_manager.purge_session(sess_id)

    asyncio.run(run())


def test_greeting_does_not_ask_duration_or_fever():
    """Verifies that saying 'hello' or 'हैलो' warmly greets and asks for symptoms, not duration or fever."""
    async def run():
        sess_id = "test-session-greeting"
        await session_manager.create_session(sess_id, patient_name="Ramesh")

        # Turn 1: Patient says "हैलो" (just hello)
        turn1 = await session_manager.process_utterance(sess_id, "हैलो")
        # Must not ask for duration when no symptom was mentioned!
        assert "कितने दिन" not in turn1["assistant_hindi"]
        assert "तकलीफ़ कितने दिन" not in turn1.get("assistant_text", "")
        # Must warmly ask what problem/symptom they are experiencing
        assert "तकलीफ़" in turn1["assistant_hindi"] or "परेशानी" in turn1["assistant_hindi"]
        assert "Namaste" in turn1.get("assistant_text", "") or "नमस्ते" in turn1["assistant_hindi"]
        assert turn1["soap"]["S"]["chief_complaint"] is None

        # Turn 2: Patient now states their actual complaint "सर दर्द है"
        turn2 = await session_manager.process_utterance(sess_id, "सर दर्द है")
        assert turn2["soap"]["S"]["chief_complaint"] is not None
        assert "Headache" in turn2["soap"]["S"]["chief_complaint"]["clinical"]

        await session_manager.purge_session(sess_id)

    asyncio.run(run())


def test_hand_pain_replaces_old_fever():
    """Verifies that saying 'i have pain in my hands' maps to Hand Pain and never reports Fever."""
    async def run():
        sess_id = "test-session-hand-pain"
        await session_manager.create_session(sess_id, patient_name="Amit")

        # Pre-seed session with stale Fever to test that newly spoken symptom overrides it
        session = await session_manager.get_session(sess_id)
        session.soap.S.chief_complaint = ClinicalTerm(clinical="Fever", hinglish="bukhar", original="bukhar")

        # Turn 1: Patient says "hello"
        turn1 = await session_manager.process_utterance(sess_id, "hello")
        assert "takleef" in turn1.get("assistant_text", "").lower() or "तकलीफ़" in turn1["assistant_hindi"]

        # Turn 2: Patient says "i have pain in my hands"
        turn2 = await session_manager.process_utterance(sess_id, "i have pain in my hands")
        assert turn2["soap"]["S"]["chief_complaint"] is not None
        assert "Hand Pain" in turn2["soap"]["S"]["chief_complaint"]["clinical"]
        # Must NOT reply with Fever!
        assert "fever" not in turn2.get("assistant_text", "").lower()
        assert "बुखार" not in turn2["assistant_hindi"]
        # Must ask appropriate follow-up for hand pain
        assert "हाथ" in turn2["assistant_hindi"]

        await session_manager.purge_session(sess_id)

    asyncio.run(run())
