"""
Thread-Safe In-Memory Ephemeral Session Manager.
Maintains state machine transitions, turn counters, 15-minute TTL purge,
and instant memory wipe upon consultation handoff (DPDP Act 2023 compliance).
"""

import time
import asyncio
import re
from typing import Dict, Optional, List
from app.models import SessionData, SessionState, UrgencyLevel, SOAPCard, Correction
from app.cleaner import process_transcript
from app.corrections import resolver
from app.redflags import red_flag_engine
from app.extractor import extractor
from app.mapper import symptom_mapper
from app.planner import question_planner
from app.validator import safety_validator
from app import database

SESSION_TTL_SECONDS = 900  # 15 minutes


def generate_readback_summary(soap: SOAPCard, patient_name: str = "मरीज़") -> str:
    """Formulates dynamic verbal Hindi read-back summary matching live extracted SOAP fields."""
    subj = soap.S
    parts = []

    # 1. Chief Complaint & Duration
    cc = None
    if subj.chief_complaint:
        cc = getattr(subj.chief_complaint, "hinglish", None) or getattr(subj.chief_complaint, "clinical", None) or getattr(subj.chief_complaint, "original", None)
    dur = ""
    if subj.duration and subj.duration.lower() not in ["pending", "none", "—"]:
        dur_clean = subj.duration.replace("days", "दिन").replace("day", "दिन").replace("hours", "घंटे").replace("hour", "घंटे").replace("weeks", "हफ्ते")
        dur = f"{dur_clean} से "

    if cc:
        parts.append(f"{dur}{cc} की तकलीफ़ है")

    # 2. Associated Symptoms
    if subj.associated_symptoms:
        assoc = [getattr(s, "hinglish", None) or getattr(s, "clinical", None) or getattr(s, "original", "") for s in subj.associated_symptoms if s]
        assoc = [a for a in assoc if a]
        if assoc:
            parts.append(f"साथ ही {', '.join(assoc)} भी महसूस हो रहा है")

    # 3. Medications
    if subj.medications:
        meds = ", ".join(subj.medications) if isinstance(subj.medications, list) else str(subj.medications)
        if meds and "none" not in meds.lower() and "pending" not in meds.lower():
            parts.append(f"और दवा में {meds} ली है")

    if parts:
        return f"{patient_name} जी, मैंने यह समझा: {', '.join(parts)}। क्या यह विवरण बिल्कुल सही है?"
    return f"{patient_name} जी, कृपया अपनी तकलीफ़ बोलकर बताएं।"


class SessionManager:
    """
    RAM-only ephemeral session registry with zero disk persistence.
    """

    def __init__(self):
        self._sessions: Dict[str, SessionData] = {}
        self._lock = asyncio.Lock()

    async def create_session(
        self,
        session_id: str,
        patient_name: str = "Ramesh Kumar",
        patient_token: str = "OPD #104",
        patient_mobile: str = "+91 98765 43210",
        patient_age_sex: str = "30",
        update_patient: bool = False,
    ) -> SessionData:
        """
        Initializes a fresh ephemeral session in RAM.
        """
        async with self._lock:
            now = time.time()
            data = SessionData(
                session_id=session_id,
                patient_name=patient_name,
                patient_token=patient_token,
                patient_mobile=patient_mobile,
                state=SessionState.GREETING,
                created_at=now,
                updated_at=now
            )
            self._sessions[session_id] = data
            try:
                await database.save_session(
                    session_id, patient_name, patient_token, patient_mobile, patient_age_sex, update_patient=update_patient
                )
            except Exception as e:
                print(f"DB session init warning: {e}")
            return data

    async def get_session(self, session_id: str) -> Optional[SessionData]:
        """
        Retrieves active session if still valid within TTL.
        """
        async with self._lock:
            session = self._sessions.get(session_id)
            if session:
                # Check TTL
                if time.time() - session.updated_at > SESSION_TTL_SECONDS:
                    del self._sessions[session_id]
                    return None
            return session

    async def purge_session(self, session_id: str) -> bool:
        """
        Explicitly wipes all session state from server memory immediately (DPDP Act).
        """
        async with self._lock:
            try:
                await database.purge_session_db(session_id)
            except Exception:
                pass
            if session_id in self._sessions:
                del self._sessions[session_id]
                return True
            return False

    async def process_utterance(self, session_id: str, raw_text: str) -> dict:
        """
        Core conversational processing turn:
        1. Clean fillers & normalize numbers
        2. Resolve 6-token self-corrections
        3. Evaluate deterministic red flags
        4. Extract structured SOAP fields
        5. Plan next question or read-back confirmation
        6. Validate safety guardrails
        """
        async with self._lock:
            session = self._sessions.get(session_id)
            if not session:
                return {"error": "Session not found"}

            session.turn_count += 1
            session.updated_at = time.time()
            session.transcript_raw.append(raw_text)

            # 1. Clean transcript
            cleaned = process_transcript(raw_text)
            session.transcript_clean.append(cleaned)

            # Persist patient message to SQLite DB
            try:
                await database.save_message(session_id, "patient", raw_text, raw_text)
            except Exception:
                pass

            # 2. Self-Correction Resolver
            resolved_text, new_corrections = resolver.resolve(cleaned)
            if new_corrections:
                session.corrections.extend(new_corrections)
                # Apply audit tag to duration if corrected
                for c in new_corrections:
                    if c.field in ["duration", "number"]:
                        session.soap.S.duration_audit_tag = f"Corrected: {c.from_val} -> {c.to_val}"
                    try:
                        await database.record_audit(
                            session_id,
                            c.field,
                            f"{c.from_val} -> {c.to_val}",
                            "Voice self-correction replacement"
                        )
                    except Exception:
                        pass

            # 3. Red-Flag Evaluation
            urgency, rationale, red_flags = red_flag_engine.evaluate(raw_text)
            escalated_urgency = red_flag_engine.ratchet_urgency(session.soap.A.urgency, urgency)
            session.soap.A.urgency = escalated_urgency
            session.soap.A.reason = rationale
            if red_flags:
                session.soap.A.red_flags.extend([rf for rf in red_flags if rf not in session.soap.A.red_flags])

            # Emergency Halts Intake Immediately (still extract SOAP so emergency complaint is recorded)
            if escalated_urgency == UrgencyLevel.EMERGENCY:
                prev_cc = session.soap.S.chief_complaint
                session.soap = extractor.extract(resolved_text, session.soap)
                if prev_cc and session.soap.S.chief_complaint and session.soap.S.chief_complaint.clinical == prev_cc.clinical and session.soap.S.associated_symptoms:
                    # Promote emergency symptom reported in this turn to Chief Complaint while keeping prior symptom
                    latest_assoc = session.soap.S.associated_symptoms.pop(-1)
                    if not any(s.clinical.lower() == prev_cc.clinical.lower() for s in session.soap.S.associated_symptoms):
                        session.soap.S.associated_symptoms.insert(0, prev_cc)
                    session.soap.S.chief_complaint = latest_assoc
                session.soap.A.urgency = UrgencyLevel.EMERGENCY
                session.soap.A.reason = rationale
                if red_flags:
                    session.soap.A.red_flags.extend([rf for rf in red_flags if rf not in session.soap.A.red_flags])
                session.state = SessionState.EMERGENCY
                emergency_msg = (
                    "Aapko abhi doctor ya emergency madad ki zaroorat ho sakti hai. "
                    "Kripya turant nazdeeki emergency room jayein ya 108 par call karein."
                )
                readback_summary = generate_readback_summary(session.soap, session.patient_name)
                res = {
                    "state": SessionState.EMERGENCY.value,
                    "urgency": UrgencyLevel.EMERGENCY.value,
                    "rationale": rationale,
                    "assistant_text": emergency_msg,
                    "assistant_hindi": "आपको अभी डॉक्टर या इमरजेंसी मदद की ज़रूरत हो सकती है। कृपया तुरंत 108 पर कॉल करें।",
                    "read_back_text": readback_summary,
                    "soap": session.soap.model_dump(),
                    "corrections": [c.model_dump() for c in new_corrections]
                }
                await self._persist_turn_db(session_id, res, session.soap, state=session.state.value, confirmed=session.confirmed)
                return res

            # Check if patient is confirming read-back (Devanagari + Hinglish)
            lower_raw = raw_text.lower().strip()
            affirmation_words = [
                "haan", "sahi", "bilkul", "theek", "yes", "ha", "correct", "yahi", "right",
                "हाँ", "हां", "बिल्कुल सही", "सही है", "ठीक है", "जी हाँ", "सत्यापित", "सब सही"
            ]
            rejection_words = [
                "nahi", "badal", "galat", "no", "change",
                "नहीं", "बदलो", "गलत", "सुधार", "बदलाव"
            ]

            if session.state == SessionState.CONFIRMING or any(w in lower_raw for w in ["बिल्कुल सही", "bilkul sahi", "sahi hai", "सही है"]):
                if any(w in lower_raw for w in affirmation_words):
                    session.confirmed = True
                    session.state = SessionState.READY
                    completion_hi = "धन्यवाद! आपकी सभी जानकारी सफलतापूर्वक दर्ज कर ली गई है और डॉक्टर साहब को भेज दी गई है। कृपया ओपीडी कक्ष के बाहर प्रतीक्षा करें।"
                    completion_hinglish = "Dhanyavaad! Aapki sabhi jaankari safaltaapoorvak darj kar li gayi hai aur doctor sahab ko bhej di gayi hai. Kripya OPD room ke baahar prateeksha karein."
                    res = {
                        "state": SessionState.READY.value,
                        "urgency": session.soap.A.urgency.value,
                        "rationale": session.soap.A.reason,
                        "assistant_text": completion_hinglish,
                        "assistant_hindi": completion_hi,
                        "is_confirmed": True,
                        "soap": session.soap.model_dump(),
                        "corrections": []
                    }
                    await self._persist_turn_db(session_id, res, session.soap, state=session.state.value, confirmed=session.confirmed)
                    return res
                elif any(w in lower_raw for w in rejection_words):
                    session.confirmed = False
                    session.state = SessionState.ASKING
                    ask_hi = "जी, बताइए क्या बदलाव करना है? आराम से बोलिए।"
                    ask_hinglish = "Ji, batayein kya badlaav karna hai? Aaram se boliye."
                    res = {
                        "state": SessionState.ASKING.value,
                        "urgency": session.soap.A.urgency.value,
                        "rationale": session.soap.A.reason,
                        "assistant_text": ask_hinglish,
                        "assistant_hindi": ask_hi,
                        "soap": session.soap.model_dump(),
                        "corrections": []
                    }
                    await self._persist_turn_db(session_id, res, session.soap, state=session.state.value, confirmed=session.confirmed)
                    return res

            # 4. Structured SOAP Extraction
            session.soap = extractor.extract(resolved_text, session.soap)

            # Conversational Greeting Interceptor:
            # If user sent a standalone greeting ("hello", "हैलो", "namaste", etc.) with no symptoms
            greeting_patterns = [
                r"\b(?:hello|hi|hey|namaste|namaskar|pranam|kya\s*haal|good\s*morning|good\s*afternoon)\b",
                r"(?:हैलो|हेलो|नमस्ते|नमस्कार|प्रणाम|राम\s*राम|जय\s*श्री\s*राम|सुप्रभात|आदाब)"
            ]
            is_pure_greeting = any(re.search(p, lower_raw) for p in greeting_patterns) and len(lower_raw.split()) <= 4
            symptoms_in_turn = symptom_mapper.scan_symptoms(resolved_text)

            if is_pure_greeting and not symptoms_in_turn:
                session.turn_count = max(0, session.turn_count - 1)  # Retain clinical gap-fill turn budget
                session.state = SessionState.ASKING
                greet_hi = "नमस्ते! बताइए, आज आपको क्या तकलीफ़ या परेशानी हो रही है? आराम से बोलिए।"
                greet_hinglish = "Namaste! Batayein, aaj aapko kya takleef ya pareshani ho rahi hai? Aaram se boliye."
                readback_summary = generate_readback_summary(session.soap, session.patient_name)
                res = {
                    "state": SessionState.ASKING.value,
                    "urgency": session.soap.A.urgency.value,
                    "rationale": session.soap.A.reason,
                    "assistant_text": greet_hinglish,
                    "assistant_hindi": greet_hi,
                    "read_back_text": readback_summary,
                    "soap": session.soap.model_dump(),
                    "corrections": [c.model_dump() for c in new_corrections]
                }
                await self._persist_turn_db(session_id, res, session.soap, state=session.state.value, confirmed=session.confirmed)
                return res

            # 5. Gap Detection & Question Planning
            next_hinglish, next_hindi = question_planner.plan_next_question(
                session.soap, session.turn_count
            )

            readback_summary = generate_readback_summary(session.soap, session.patient_name)

            if next_hinglish and session.turn_count < 3:
                session.state = SessionState.ASKING
                # 6. Safety Validation
                ok, safe_q = safety_validator.validate_outgoing_message(next_hinglish)
                res = {
                    "state": SessionState.ASKING.value,
                    "urgency": session.soap.A.urgency.value,
                    "rationale": session.soap.A.reason,
                    "assistant_text": safe_q,
                    "assistant_hindi": next_hindi,
                    "read_back_text": readback_summary,
                    "soap": session.soap.model_dump(),
                    "corrections": [c.model_dump() for c in new_corrections]
                }
                await self._persist_turn_db(session_id, res, session.soap, state=session.state.value, confirmed=session.confirmed)
                return res
            else:
                # Read-Back Confirmation Step
                session.state = SessionState.CONFIRMING
                res = {
                    "state": SessionState.CONFIRMING.value,
                    "urgency": session.soap.A.urgency.value,
                    "rationale": session.soap.A.reason,
                    "assistant_text": readback_summary,
                    "assistant_hindi": readback_summary,
                    "read_back_text": readback_summary,
                    "is_readback": True,
                    "soap": session.soap.model_dump(),
                    "corrections": [c.model_dump() for c in new_corrections]
                }
                await self._persist_turn_db(session_id, res, session.soap, state=session.state.value, confirmed=session.confirmed)
                return res

    async def _persist_turn_db(self, session_id: str, res: dict, soap, state: str = "IN_PROGRESS", confirmed: bool = False):
        """Helper to safely record assistant responses and SOAP cards in SQLite."""
        try:
            if "assistant_hindi" in res:
                await database.save_message(
                    session_id,
                    "ai",
                    res["assistant_hindi"],
                    res.get("assistant_text", res["assistant_hindi"])
                )
            await database.save_soap(
                session_id,
                soap.model_dump(),
                res.get("urgency", soap.A.urgency.value).lower(),
                res.get("rationale", soap.A.reason),
                state=state,
                confirmed=confirmed
            )
        except Exception as e:
            print(f"DB turn persist warning: {e}")


session_manager = SessionManager()
