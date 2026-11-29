"""
Unit and Integration tests for FastAPI REST Endpoints & WebSocket Protocol.
"""

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "active_sessions" in data


def test_session_rest_lifecycle():
    # 1. Create Session
    create_res = client.post(
        "/session",
        json={
            "patient_name": "Ramesh Kumar",
            "patient_token": "OPD #104",
            "patient_mobile": "+91 98765 43210"
        }
    )
    assert create_res.status_code == 201
    sess_data = create_res.json()
    session_id = sess_data["session_id"]
    assert "greeting_text" in sess_data

    # 2. Get Session
    get_res = client.get(f"/session/{session_id}")
    assert get_res.status_code == 200
    details = get_res.json()
    assert details["patient_name"] == "Ramesh Kumar"
    assert details["session_id"] == session_id

    # 3. Export SOAP Summary
    export_res = client.get(f"/session/{session_id}/export")
    assert export_res.status_code == 200
    export_data = export_res.json()
    assert export_data["session_id"] == session_id
    assert "soap_card" in export_data
    assert "Subjective" in export_data["soap_card"]

    # 4. Purge Session (DPDP Act)
    del_res = client.delete(f"/session/{session_id}")
    assert del_res.status_code == 200
    assert del_res.json()["status"] == "purged"

    # 5. Verify Session 404 after purge
    gone_res = client.get(f"/session/{session_id}")
    assert gone_res.status_code == 404


def test_websocket_intake_flow():
    with client.websocket_connect("/ws/test-ws-session") as ws:
        # Initial greeting from assistant
        greeting = ws.receive_json()
        assert greeting["type"] == "assistant_message"
        assert "Main Vani hoon" in greeting["data"]["hinglish"]

        # Send patient utterance
        ws.send_json({
            "type": "transcript_final",
            "data": {
                "text": "2 din se bukhar hai aur tez sar dard hai"
            }
        })

        # Receive SOAP card update
        soap_packet = ws.receive_json()
        assert soap_packet["type"] == "soap_update"
        assert soap_packet["data"]["S"]["chief_complaint"]["clinical"] == "Fever"

        # Receive Urgency update
        urgency_packet = ws.receive_json()
        assert urgency_packet["type"] == "urgency_update"
        assert urgency_packet["data"]["urgency"] in ["Routine", "Urgent", "Emergency"]

        # Receive Assistant response
        assistant_packet = ws.receive_json()
        assert assistant_packet["type"] == "assistant_message"
        assert "takleef" in assistant_packet["data"]["hinglish"] or "din" in assistant_packet["data"]["hinglish"] or "?" in assistant_packet["data"]["hinglish"]
