"""
FastAPI REST API and WebSocket Real-Time Protocol Dispatcher.
Path: vanicare/backend/app/main.py
"""

from pathlib import Path
from dotenv import load_dotenv

# Search and load .env from backend directory, vanicare root, or workspace root
for env_path in [
    Path(__file__).resolve().parent.parent / ".env",
    Path(__file__).resolve().parent.parent.parent / ".env",
    Path("C:/scaler/.env")
]:
    if env_path.exists() and env_path.is_file():
        load_dotenv(dotenv_path=env_path, override=True)

import time
import json
from typing import Optional
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.models import SessionState, UrgencyLevel
from app.session import session_manager

app = FastAPI(
    title="VaniCare Voice-First OPD Clinical Intake API",
    version="1.0.0",
    description="Low-latency bilingual clinical voice intake and deterministic red-flag triage engine."
)

# Enable CORS for local Vite development frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class CreateSessionRequest(BaseModel):
    patient_name: Optional[str] = "Ramesh Kumar"
    patient_token: Optional[str] = "OPD #104"
    patient_mobile: Optional[str] = "+91 98765 43210"
    language_pref: Optional[str] = "hi"


@app.get("/health")
async def health_check():
    """System health check and RAM session metrics."""
    return {
        "status": "healthy",
        "version": "1.0.0",
        "active_sessions": len(session_manager._sessions),
        "service": "VaniCare Clinical Intake Engine"
    }


@app.post("/session", status_code=status.HTTP_201_CREATED)
async def create_session(req: CreateSessionRequest):
    """Initializes an ephemeral in-memory clinical session."""
    session_id = f"vc-{int(time.time()*1000)}"
    session = await session_manager.create_session(
        session_id=session_id,
        patient_name=req.patient_name,
        patient_token=req.patient_token,
        patient_mobile=req.patient_mobile
    )
    return {
        "session_id": session_id,
        "state": session.state.value,
        "greeting_text": "Namaste, aap apni takleef apne shabdon mein bataiye.",
        "greeting_hindi": "नमस्ते, आप अपनी तकलीफ़ अपने शब्दों में बताइए।",
        "created_at": session.created_at
    }


@app.get("/session/{session_id}")
async def get_session(session_id: str):
    """Retrieves session representation from RAM."""
    session = await session_manager.get_session(session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Session {session_id} not found or expired from RAM."
        )
    return session.model_dump()


@app.delete("/session/{session_id}")
async def purge_session(session_id: str):
    """Explicitly destroys session state from RAM (DPDP Act 2023)."""
    success = await session_manager.purge_session(session_id)
    if not success:
        raise HTTPException(status_code=404, detail="Session already purged or not found.")
    return {
        "status": "purged",
        "session_id": session_id,
        "message": "Session state and audio successfully purged from RAM."
    }


@app.get("/session/{session_id}/export")
async def export_soap(session_id: str):
    """Exports clinical SOAP summary in clean, unnested format."""
    session = await session_manager.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    soap = session.soap
    return {
        "session_id": session_id,
        "patient": f"{session.patient_name} ({session.patient_token})",
        "generated_at": time.time(),
        "urgency": soap.A.urgency.value,
        "urgency_rationale": soap.A.reason,
        "soap_card": {
            "Subjective": {
                "Chief Complaint": soap.S.chief_complaint.clinical if soap.S.chief_complaint else "None",
                "Duration": soap.S.duration or "Unstated",
                "Duration Audit": soap.S.duration_audit_tag,
                "Severity": soap.S.severity or "Unstated",
                "Associated Symptoms": [s.clinical for s in soap.S.associated_symptoms],
                "Medications": soap.S.medications,
                "Allergies": soap.S.allergies
            },
            "Objective": {
                "Patient Reported": soap.O.patient_reported_values,
                "Disclaimer": soap.O.note
            },
            "Assessment": {
                "Triage Category": soap.A.urgency.value,
                "Red Flags": soap.A.red_flags
            },
            "Plan": soap.P
        },
        "audit_history": [c.model_dump() for c in session.corrections]
    }


@app.websocket("/ws/{session_id}")
async def websocket_endpoint(websocket: WebSocket, session_id: str):
    """
    Bidirectional streaming WebSocket endpoint.
    Streams transcription deltas, live SOAP updates, and urgency badges.
    """
    await websocket.accept()

    # Ensure session exists in RAM
    session = await session_manager.get_session(session_id)
    if not session:
        session = await session_manager.create_session(session_id)

    # Initial Greeting Broadcast
    await websocket.send_json({
        "type": "assistant_message",
        "data": {
            "hi": "नमस्ते! मैं वाणी हूँ। आज आपको क्या तकलीफ़ है? आराम से बोलिए।",
            "hinglish": "Namaste! Main Vani hoon. Aaj aapko kya takleef hai? Aaram se boliye.",
            "speak": True
        }
    })

    try:
        while True:
            raw_msg = await websocket.receive_text()
            try:
                packet = json.loads(raw_msg)
            except json.JSONDecodeError:
                continue

            event_type = packet.get("type")
            payload = packet.get("data", {})

            if event_type == "transcript_final":
                user_text = payload.get("text", "")
                if user_text:
                    turn_res = await session_manager.process_utterance(session_id, user_text)

                    # Send SOAP Card Update
                    await websocket.send_json({
                        "type": "soap_update",
                        "data": turn_res.get("soap")
                    })

                    # Send Urgency Update
                    await websocket.send_json({
                        "type": "urgency_update",
                        "data": {
                            "urgency": turn_res.get("urgency"),
                            "rationale": turn_res.get("rationale")
                        }
                    })

                    # Send Correction Diffs if any
                    for cor in turn_res.get("corrections", []):
                        await websocket.send_json({
                            "type": "correction_detected",
                            "data": cor
                        })

                    # Send Assistant Response
                    await websocket.send_json({
                        "type": "assistant_message",
                        "data": {
                            "hi": turn_res.get("assistant_hindi"),
                            "hinglish": turn_res.get("assistant_text"),
                            "speak": True
                        }
                    })

            elif event_type == "readback_confirm":
                confirmed = payload.get("confirmed", False)
                if confirmed:
                    session.confirmed = True
                    session.state = SessionState.READY
                    await websocket.send_json({
                        "type": "session_status",
                        "data": {"status": "READY FOR DOCTOR"}
                    })
                    await websocket.send_json({
                        "type": "assistant_message",
                        "data": {
                            "hi": "धन्यवाद! आपकी सभी जानकारी सफलतापूर्वक दर्ज कर ली गई है और डॉक्टर साहब को भेज दी गई है। कृपया ओपीडी कक्ष के बाहर प्रतीक्षा करें।",
                            "hinglish": "Dhanyavaad! Aapki sabhi jaankari safaltaapoorvak darj kar li gayi hai aur doctor sahab ko bhej di gayi hai. Kripya OPD room ke baahar prateeksha karein.",
                            "speak": True
                        }
                    })
                else:
                    session.confirmed = False
                    session.state = SessionState.ASKING
                    await websocket.send_json({
                        "type": "assistant_message",
                        "data": {
                            "hi": "जी, कृपया फिर से बोलकर बताएं या नीचे लक्षण चुनें।",
                            "hinglish": "Ji, kripya phir se bolkar batayein ya neeche lakshan chunein.",
                            "speak": True
                        }
                    })

            elif event_type == "tile_selected":
                clinical = payload.get("clinical", "")
                if clinical:
                    await session_manager.process_utterance(session_id, f"Mujhe {clinical} hai")
                    cur = await session_manager.get_session(session_id)
                    if cur:
                        await websocket.send_json({
                            "type": "soap_update",
                            "data": cur.soap.model_dump()
                        })

            elif event_type == "clear_session":
                await session_manager.purge_session(session_id)
                await websocket.send_json({
                    "type": "session_cleared",
                    "data": {"message": "Memory purged"}
                })

    except WebSocketDisconnect:
        # Client disconnected
        pass
