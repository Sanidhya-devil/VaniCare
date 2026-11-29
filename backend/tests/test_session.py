"""
Unit tests for In-Memory Session Manager and State Machine.
"""

import asyncio
from app.session import session_manager
from app.models import SessionState, UrgencyLevel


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
