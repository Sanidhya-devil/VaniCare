"""
Unit and Integration tests for SQLite database persistence layer.
Path: vanicare/backend/tests/test_database.py
"""

import asyncio
from app import database
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_init_db_and_seed():
    """Verifies SQLite tables creation and pre-seeded cases."""
    async def run():
        await database.init_db()
        sessions = await database.get_all_sessions()
        assert len(sessions) >= 2
        session_ids = [s["id"] for s in sessions]
        assert "OPD-104" in session_ids
        assert "OPD-112" in session_ids

    asyncio.run(run())


def test_save_and_retrieve_session():
    """Verifies creating a session, storing messages, SOAP cards, and audit logs."""
    async def run():
        test_id = f"test-session-{int(asyncio.get_event_loop().time() * 1000)}"
        await database.save_session(test_id, "Test Patient", "OPD #999", "+91 99999 88888")

        # Save messages
        await database.save_message(test_id, "patient", "उल्टी और बुखार है", "Ulti aur bukhar hai")
        await database.save_message(test_id, "ai", "बुखार कितने दिन से है?", "Bukhar kitne din se hai?")

        # Save SOAP
        dummy_soap = {
            "S": {"chief_complaint": {"clinical": "Fever"}, "duration": "2 days"},
            "O": {},
            "A": {"urgency": "routine", "reason": "Uncomplicated"},
            "P": "Rest"
        }
        await database.save_soap(test_id, dummy_soap, "routine", "Uncomplicated fever")

        # Record Audit
        await database.record_audit(test_id, "duration", "1 -> 2 days", "Patient self-corrected")

        # Retrieve Detail
        detail = await database.get_session_detail(test_id)
        assert detail is not None
        assert detail["id"] == test_id
        assert detail["name"] == "Test Patient"
        assert len(detail["messages"]) == 2
        assert detail["messages"][0]["sender"] == "patient"
        assert detail["messages"][0]["hi"] == "उल्टी और बुखार है"
        assert len(detail["auditFeed"]) == 1
        assert detail["auditFeed"][0]["change"] == "1 -> 2 days"
        assert detail["soap"]["subjective"]["duration"] == "2 days"

        # Purge
        deleted = await database.purge_session_db(test_id)
        assert deleted is True

        # Confirm purged
        detail_after = await database.get_session_detail(test_id)
        assert detail_after is None

    asyncio.run(run())


def test_api_sessions_endpoints():
    """Verifies REST API endpoints for database sessions."""
    # 1. GET /api/sessions
    resp = client.get("/api/sessions")
    assert resp.status_code == 200
    data = resp.json()
    assert isinstance(data, list)
    assert len(data) >= 2

    # 2. GET /api/sessions/OPD-104
    resp_detail = client.get("/api/sessions/OPD-104")
    assert resp_detail.status_code == 200
    detail = resp_detail.json()
    assert detail["id"] == "OPD-104"
    assert "messages" in detail
    assert "soap" in detail
    assert "auditFeed" in detail

    # 3. 404 for non-existent session
    resp_404 = client.get("/api/sessions/non-existent-id-000")
    assert resp_404.status_code == 404


def test_prescription_and_completion_flow():
    """Verifies prescription saving and consultation completion endpoints."""
    # 1. Save Prescription for OPD-104
    payload = {
        "medicines": [
            {
                "name": "Tab. Paracetamol 500mg",
                "dosage": "1 tab",
                "frequency": "TDS (Thrice daily)",
                "duration": "3 days",
                "instructions": "After food"
            },
            {
                "name": "ORS Sachet",
                "dosage": "1 packet in 1L water",
                "frequency": "As needed",
                "duration": "2 days",
                "instructions": "Drink frequently"
            }
        ],
        "clinical_notes": "Viral febrile illness. Maintain good hydration.",
        "follow_up_days": 3
    }
    rx_resp = client.post("/api/sessions/OPD-104/prescription", json=payload)
    assert rx_resp.status_code == 200
    assert rx_resp.json()["status"] == "saved"

    # 2. Verify prescription is returned in session detail
    detail_resp = client.get("/api/sessions/OPD-104")
    assert detail_resp.status_code == 200
    detail = detail_resp.json()
    assert detail["prescription"] is not None
    assert len(detail["prescription"]["medicines"]) == 2
    assert detail["prescription"]["medicines"][0]["name"] == "Tab. Paracetamol 500mg"

    # 3. Complete Consultation
    comp_resp = client.post("/api/sessions/OPD-104/complete")
    assert comp_resp.status_code == 200
    assert comp_resp.json()["status"] == "completed"

    # 4. Verify completed status
    detail_after = client.get("/api/sessions/OPD-104").json()
    assert detail_after["intakeStatus"] == "ATTENDED"
    assert detail_after["queueBadge"] == "COMPLETED"
