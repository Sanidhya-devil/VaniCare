"""
SQLite Database Layer for VaniCare Backend.
Provides persistent storage for Patients, Sessions, Chat Messages, SOAP Cards, and Audit Logs.
Uses Python's native sqlite3 with Write-Ahead Logging (WAL) for safe async concurrency.
Path: vanicare/backend/app/database.py
"""

import os
import json
import time
import asyncio
import sqlite3
from pathlib import Path
from typing import Dict, Any, List, Optional

DB_FILE = Path(__file__).resolve().parent.parent / "vanicare.db"


def _get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_FILE), timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


def _init_tables_sync():
    conn = _get_connection()
    cursor = conn.cursor()

    cursor.executescript("""
    CREATE TABLE IF NOT EXISTS patients (
        id TEXT PRIMARY KEY,
        token TEXT NOT NULL,
        name TEXT NOT NULL,
        age_sex TEXT NOT NULL,
        mobile TEXT NOT NULL,
        assigned_doctor TEXT,
        assigned_room TEXT
    );

    CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        patient_id TEXT NOT NULL,
        state TEXT NOT NULL,
        triage TEXT NOT NULL,
        triage_title TEXT,
        triage_rationale TEXT,
        confirmed INTEGER DEFAULT 0,
        turn_count INTEGER DEFAULT 0,
        created_at REAL NOT NULL,
        updated_at REAL NOT NULL,
        FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        sender TEXT NOT NULL,
        text_hi TEXT NOT NULL,
        text_hinglish TEXT NOT NULL,
        timestamp REAL NOT NULL,
        FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS soap_cards (
        session_id TEXT PRIMARY KEY,
        chief_complaint_json TEXT,
        duration TEXT,
        severity TEXT,
        associated_symptoms_json TEXT,
        medications_json TEXT,
        allergies_json TEXT,
        vitals_json TEXT,
        assessment_red_flags TEXT,
        plan TEXT,
        updated_at REAL NOT NULL,
        FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        field TEXT NOT NULL,
        change TEXT NOT NULL,
        reason TEXT NOT NULL,
        time_str TEXT NOT NULL,
        timestamp REAL NOT NULL,
        FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS prescriptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        medicines_json TEXT NOT NULL,
        clinical_notes TEXT,
        follow_up_days INTEGER DEFAULT 3,
        created_at REAL NOT NULL,
        FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
    );
    """)

    conn.commit()

    # Seed initial benchmark cases if DB is fresh
    cursor.execute("SELECT COUNT(*) FROM patients")
    count = cursor.fetchone()[0]
    if count == 0:
        _seed_initial_cases_sync(conn)

    conn.close()


def _seed_initial_cases_sync(conn: sqlite3.Connection):
    cursor = conn.cursor()
    now = time.time()

    # Case 1: OPD-104 (Ramesh Kumar - Routine Fever)
    cursor.execute("""
    INSERT INTO patients (id, token, name, age_sex, mobile, assigned_doctor, assigned_room)
    VALUES ('OPD-104', 'OPD #104', 'Ramesh Kumar', '34M', '+91 98765 43210', 'Dr. Rajesh Mehta', 'OPD Room #3');
    """)
    cursor.execute("""
    INSERT INTO sessions (id, patient_id, state, triage, triage_title, triage_rationale, confirmed, turn_count, created_at, updated_at)
    VALUES ('OPD-104', 'OPD-104', 'READY', 'routine', 'ROUTINE / गैर-आपातकालीन',
            'Uncomplicated acute febrile illness (3 days) without red-flag respiratory or hemodynamic signs.',
            1, 3, ?, ?);
    """, (now, now))
    cursor.execute("""
    INSERT INTO soap_cards (session_id, chief_complaint_json, duration, severity, associated_symptoms_json, medications_json, allergies_json, vitals_json, assessment_red_flags, plan, updated_at)
    VALUES ('OPD-104',
            '{"term": "Pyrexia / Acute Febrile Illness", "hinglish": "bukhar", "verbatimHi": "3 din se tez bukhar hai", "verbatimEn": "3 din se tez bukhar hai", "confidence": "98% ASR confidence", "timestamp": "Turn 1 @ 09:15 AM"}',
            '3 days', 'Moderate (recorded 101.4°F)',
            '[{"term": "Cephalea (Headache)", "hinglish": "sar dard", "verbatimHi": "sar mein thoda dard hai", "verbatimEn": "sar mein thoda dard hai", "confidence": "95%", "timestamp": "Turn 2 @ 09:16 AM"}, {"term": "Presyncope / Dizziness", "hinglish": "chakkar aana", "verbatimHi": "halke chakkar bhi aa rahe hain", "verbatimEn": "halke chakkar bhi aa rahe hain", "confidence": "94%", "timestamp": "Turn 2 @ 09:16 AM"}]',
            '["Paracetamol 500mg taken last night"]',
            '["No known drug allergies reported"]',
            '{"temperature": "101.4°F (patient reported)", "heart_rate": "Regular (reported)"}',
            'Uncomplicated febrile illness without red flags.',
            'Pending physician clinical examination, CBC, and malaria/dengue serology.',
            ?);
    """, (now,))
    cursor.execute("""
    INSERT INTO messages (session_id, sender, text_hi, text_hinglish, timestamp) VALUES
    ('OPD-104', 'ai', 'नमस्ते रमेश जी! मैं वाणी हूँ। आज आपको क्या तकलीफ़ है? आराम से बोलिए।', 'Namaste Ramesh ji! Main Vani hoon. Aaj aapko kya takleef hai? Aaram se boliye.', ?),
    ('OPD-104', 'patient', 'नमस्ते, 2 दिन से... नहीं, 3 दिन से बहुत तेज बुखार है और सर में दर्द है।', 'Namaste, 2 din se... nahi, 3 din se bahut tez bukhar hai aur sar mein dard hai.', ?),
    ('OPD-104', 'ai', 'क्या बुखार के अलावा चक्कर या कोई और परेशानी भी लग रही है?', 'Kya bukhar ke alawa chakkar ya koi aur pareshani bhi lag rahi hai?', ?),
    ('OPD-104', 'patient', 'हाँ, हल्के चक्कर भी आ रहे हैं और कल रात पैरासिटामोल 500mg ली थी।', 'Haan, halke chakkar bhi aa rahe hain aur kal raat paracetamol 500mg li thi.', ?);
    """, (now - 120, now - 90, now - 60, now - 30))
    cursor.execute("""
    INSERT INTO audit_logs (session_id, field, change, reason, time_str, timestamp) VALUES
    ('OPD-104', 'Duration', '2 din -> 3 din', 'Self-correction resolver: replaced preceding token', '09:15 AM', ?);
    """, (now,))

    # Case 2: OPD-112 (Arvind Mehta - Emergency Chest Pain)
    cursor.execute("""
    INSERT INTO patients (id, token, name, age_sex, mobile, assigned_doctor, assigned_room)
    VALUES ('OPD-112', 'OPD #112', 'Arvind Mehta', '56M', '+91 97234 56789', 'Dr. Rajesh Mehta', 'OPD Room #3');
    """)
    cursor.execute("""
    INSERT INTO sessions (id, patient_id, state, triage, triage_title, triage_rationale, confirmed, turn_count, created_at, updated_at)
    VALUES ('OPD-112', 'OPD-112', 'EMERGENCY', 'emergency', 'EMERGENCY / तत्काल आपातकालीन (STAT)',
            'Acute central chest tightness radiating to left arm with diaphoresis and dyspnea (<1 hr onset) — immediate triage escalation.',
            1, 2, ?, ?);
    """, (now, now))
    cursor.execute("""
    INSERT INTO soap_cards (session_id, chief_complaint_json, duration, severity, associated_symptoms_json, medications_json, allergies_json, vitals_json, assessment_red_flags, plan, updated_at)
    VALUES ('OPD-112',
            '{"term": "Acute Chest Tightness", "hinglish": "seene mein jakdan", "verbatimHi": "आधे घंटे से सीने में बहुत जकड़न है", "verbatimEn": "aadhe ghante se seene mein bahut jakdan hai", "confidence": "99% ASR confidence", "timestamp": "Turn 1 @ 09:31 AM"}',
            '35 minutes (acute onset)', 'Severe (9/10, crushing)',
            '[{"term": "Left Arm Radiation", "hinglish": "baayein haath mein dard", "verbatimHi": "बाएं कंधे और हाथ की तरफ दर्द जा रहा है", "verbatimEn": "baayein kandhe aur haath ki taraf dard ja raha hai", "confidence": "98%", "timestamp": "Turn 2 @ 09:31 AM"}, {"term": "Diaphoresis", "hinglish": "paseena aana", "verbatimHi": "माथे और शरीर पर बहुत ठंडा पसीना आ रहा है", "verbatimEn": "thanda paseena aa raha hai", "confidence": "99%", "timestamp": "Turn 1 @ 09:31 AM"}]',
            '["Metformin 500mg daily (Type 2 DM)"]',
            '["None reported"]',
            '{"vitals": ["Visible diaphoresis & dyspnea", "12-Lead ECG / SpO2 / BP STAT required in Bay 1"]}',
            'Chest tightness + left arm radiation + diaphoresis + dyspnea (< 1 hr onset). Immediate physician & ECG bay.',
            'Immediate emergency transfer to Resuscitation Bay / Cardiology.',
            ?);
    """, (now,))
    cursor.execute("""
    INSERT INTO messages (session_id, sender, text_hi, text_hinglish, timestamp) VALUES
    ('OPD-112', 'ai', 'नमस्ते! बताइए क्या तकलीफ़ है? आराम से बोलिए।', 'Namaste! Batayein kya takleef hai? Aaram se boliye.', ?),
    ('OPD-112', 'patient', 'आधे घंटे से सीने में बहुत जकड़न है, पसीना आ रहा है और साँस नहीं आ रही।', 'Aadhe ghante se seene mein bahut jakdan hai, paseena aa raha hai aur saans nahi aa rahi.', ?),
    ('OPD-112', 'ai', 'सीने में दर्द या भारीपन गंभीर हो सकता है। मैं तुरंत डॉक्टर को अलर्ट कर रही हूँ। कृपया बैठ जाएं।', 'Seene mein dard gambhir ho sakta hai. Main turant doctor ko alert kar rahi hoon.', ?);
    """, (now - 60, now - 40, now - 20))
    cursor.execute("""
    INSERT INTO audit_logs (session_id, field, change, reason, time_str, timestamp) VALUES
    ('OPD-112', 'Triage', 'Routine -> Emergency', 'Cardiac Red Flag: Left arm radiation + diaphoresis detected', '09:31 AM', ?);
    """, (now,))

    conn.commit()


# Async Repository Interface

async def init_db():
    """Initializes tables and seeds initial cases."""
    await asyncio.to_thread(_init_tables_sync)


def _get_all_sessions_sync() -> List[Dict[str, Any]]:
    conn = _get_connection()
    cursor = conn.cursor()
    cursor.execute("""
    SELECT s.id
    FROM sessions s
    ORDER BY CASE s.triage WHEN 'emergency' THEN 1 WHEN 'urgent' THEN 2 ELSE 3 END, s.updated_at DESC;
    """)
    rows = cursor.fetchall()
    conn.close()

    results = []
    for r in rows:
        detail = _get_session_detail_sync(r["id"])
        if detail:
            results.append(detail)
    return results


async def get_all_sessions() -> List[Dict[str, Any]]:
    """Retrieves all patient sessions for Doctor Screen Queue."""
    return await asyncio.to_thread(_get_all_sessions_sync)


def _normalize_clinical_term_dict(raw: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    """Normalizes persisted ClinicalTerm dicts to expose both backend and frontend keys."""
    if not raw or not isinstance(raw, dict):
        return raw
    term = raw.get("term") or raw.get("clinical")
    verbatim = raw.get("verbatimHi") or raw.get("verbatimEn") or raw.get("original") or ""
    return {
        **raw,
        "term": term,
        "clinical": raw.get("clinical") or term,
        "hinglish": raw.get("hinglish") or "",
        "original": raw.get("original") or verbatim,
        "verbatimHi": raw.get("verbatimHi") or verbatim,
        "verbatimEn": raw.get("verbatimEn") or verbatim,
        "confidence": raw.get("confidence") or "96% ASR confidence",
        "timestamp": raw.get("timestamp") or "Live Voice Intake",
    }


def _extract_vitals_list(vitals: Any) -> List[str]:
    """Formats vitals JSON (list, {'vitals': [...]}, or key-value dict) into display strings."""
    if isinstance(vitals, list):
        return [str(v) for v in vitals if v]
    if isinstance(vitals, dict):
        if isinstance(vitals.get("vitals"), list):
            return [str(v) for v in vitals["vitals"] if v]
        if isinstance(vitals.get("vitals_display"), list):
            return [str(v) for v in vitals["vitals_display"] if v]
        return [
            f"{k.replace('_', ' ').title()}: {v}"
            for k, v in vitals.items()
            if k not in ("vitals", "vitals_display") and v
        ]
    return []


def _get_session_detail_sync(session_id: str) -> Optional[Dict[str, Any]]:
    conn = _get_connection()
    cursor = conn.cursor()

    # Session & Patient
    cursor.execute("""
    SELECT s.id, s.state, s.triage, s.triage_title, s.triage_rationale, s.confirmed, s.turn_count, s.updated_at,
           p.token, p.name, p.age_sex, p.mobile, p.assigned_doctor, p.assigned_room
    FROM sessions s
    JOIN patients p ON s.patient_id = p.id
    WHERE s.id = ?;
    """, (session_id,))
    s_row = cursor.fetchone()
    if not s_row:
        conn.close()
        return None

    # Messages
    cursor.execute("""
    SELECT id, sender, text_hi, text_hinglish, timestamp
    FROM messages
    WHERE session_id = ?
    ORDER BY id ASC;
    """, (session_id,))
    m_rows = cursor.fetchall()
    messages = [
        {
            "id": f"m{r['id']}",
            "sender": r["sender"],
            "hi": r["text_hi"],
            "hinglish": r["text_hinglish"],
            "en": r["text_hinglish"],
            "timestamp": r["timestamp"]
        }
        for r in m_rows
    ]

    # SOAP Card
    cursor.execute("""
    SELECT chief_complaint_json, duration, severity, associated_symptoms_json, medications_json,
           allergies_json, vitals_json, assessment_red_flags, plan
    FROM soap_cards
    WHERE session_id = ?;
    """, (session_id,))
    soap_row = cursor.fetchone()

    soap = {}
    if soap_row:
        raw_cc = json.loads(soap_row["chief_complaint_json"]) if soap_row["chief_complaint_json"] else None
        raw_assoc = json.loads(soap_row["associated_symptoms_json"]) if soap_row["associated_symptoms_json"] else []
        cc = _normalize_clinical_term_dict(raw_cc)
        assoc = [_normalize_clinical_term_dict(item) for item in raw_assoc if isinstance(item, dict)]
        meds = json.loads(soap_row["medications_json"]) if soap_row["medications_json"] else []
        allergies = json.loads(soap_row["allergies_json"]) if soap_row["allergies_json"] else []
        vitals = json.loads(soap_row["vitals_json"]) if soap_row["vitals_json"] else {}

        soap = {
            "subjective": {
                "chiefComplaint": cc,
                "duration": soap_row["duration"] or "pending",
                "severity": soap_row["severity"] or "pending",
                "associatedSymptoms": assoc,
                "medications": {"term": ", ".join(meds) if isinstance(meds, list) else str(meds), "original": "Reported"} if meds else None,
                "allergies": {"term": ", ".join(allergies) if isinstance(allergies, list) else str(allergies), "original": "Reported"} if allergies else None
            },
            "objective": {
                "vitals": _extract_vitals_list(vitals),
                "disclaimer": "No clinical exam performed"
            },
            "assessment": {
                "triageLevel": f"{s_row['triage'].upper()} TRIAGE",
                "redFlags": soap_row["assessment_red_flags"] or s_row["triage_rationale"]
            },
            "plan": soap_row["plan"] or "Pending attending doctor evaluation."
        }

    # Audit Logs
    cursor.execute("""
    SELECT id, field, change, reason, time_str, timestamp
    FROM audit_logs
    WHERE session_id = ?
    ORDER BY id DESC;
    """, (session_id,))
    a_rows = cursor.fetchall()
    audit_feed = [
        {
            "id": f"aud-{r['id']}",
            "time": r["time_str"],
            "field": r["field"],
            "change": r["change"],
            "reason": r["reason"]
        }
        for r in a_rows
    ]

    # Prescription
    cursor.execute("""
    SELECT medicines_json, clinical_notes, follow_up_days, created_at
    FROM prescriptions
    WHERE session_id = ?
    ORDER BY id DESC LIMIT 1;
    """, (session_id,))
    rx_row = cursor.fetchone()
    prescription = None
    if rx_row:
        try:
            prescription = {
                "medicines": json.loads(rx_row["medicines_json"]),
                "clinicalNotes": rx_row["clinical_notes"],
                "followUpDays": rx_row["follow_up_days"],
                "createdAt": rx_row["created_at"]
            }
        except Exception:
            prescription = None

    conn.close()

    # Build read-back summary text for confirmation card
    read_back_text = f"{s_row['name']} जी, क्या आपकी तकलीफ़ की जानकारी सही है?"
    if s_row["id"] == "OPD-104":
        read_back_text = "रमेश जी, मैंने यह समझा: 3 दिन से बुखार है, थोड़ा सर दर्द और चक्कर आ रहे हैं, और कल रात पैरासिटामोल 500mg ली थी। क्या यह सही है?"
    elif s_row["id"] == "OPD-112":
        read_back_text = "अरविंद जी, सीने में तेज दर्द और बाएँ हाथ में खिंचाव की शिकायत है। यह आपातकालीन स्थिति हो सकती है।"
    elif soap.get("subjective", {}).get("chiefComplaint"):
        cc_term = soap["subjective"]["chiefComplaint"].get("hinglish") or soap["subjective"]["chiefComplaint"].get("term") or "तकलीफ़"
        dur = soap["subjective"].get("duration") or "कुछ समय"
        read_back_text = f"{s_row['name']} जी, मैंने समझा: {dur} से {cc_term} की परेशानी है। क्या यह विवरण सही है?"

    return {
        "id": s_row["id"],
        "token": s_row["token"],
        "name": s_row["name"],
        "ageSex": s_row["age_sex"],
        "mobile": s_row["mobile"],
        "assignedDoctor": s_row["assigned_doctor"],
        "assignedRoom": s_row["assigned_room"],
        "triage": s_row["triage"],
        "intakeStatus": "ATTENDED" if s_row["state"] == "COMPLETED" else ("READY FOR DOCTOR" if s_row["confirmed"] else s_row["state"]),
        "queueBadge": "COMPLETED" if s_row["state"] == "COMPLETED" else ("EMERGENCY STAT" if s_row["triage"] == "emergency" else ("Urgent Priority" if s_row["triage"] == "urgent" else "Routine Queue")),
        "triageTitle": s_row["triage_title"],
        "triageRationale": s_row["triage_rationale"],
        "readBackText": read_back_text,
        "messages": messages,
        "soap": soap,
        "auditFeed": audit_feed,
        "prescription": prescription
    }


async def get_session_detail(session_id: str) -> Optional[Dict[str, Any]]:
    """Retrieves full case details (session + messages + SOAP + audits)."""
    return await asyncio.to_thread(_get_session_detail_sync, session_id)


def _save_session_sync(
    session_id: str,
    patient_name: str,
    patient_token: str,
    patient_mobile: str,
    patient_age_sex: str = "30",
    update_patient: bool = False,
):
    conn = _get_connection()
    cursor = conn.cursor()
    now = time.time()

    if update_patient:
        cursor.execute("""
        INSERT INTO patients (id, token, name, age_sex, mobile, assigned_doctor, assigned_room)
        VALUES (?, ?, ?, ?, ?, 'Dr. Rajesh Mehta', 'OPD Room #3')
        ON CONFLICT(id) DO UPDATE SET
            token = excluded.token,
            name = excluded.name,
            age_sex = excluded.age_sex,
            mobile = excluded.mobile;
        """, (session_id, patient_token, patient_name, patient_age_sex, patient_mobile))
    else:
        cursor.execute("""
        INSERT OR IGNORE INTO patients (id, token, name, age_sex, mobile, assigned_doctor, assigned_room)
        VALUES (?, ?, ?, ?, ?, 'Dr. Rajesh Mehta', 'OPD Room #3');
        """, (session_id, patient_token, patient_name, patient_age_sex, patient_mobile))

    cursor.execute("""
    INSERT INTO sessions (id, patient_id, state, triage, triage_title, triage_rationale, confirmed, turn_count, created_at, updated_at)
    VALUES (?, ?, 'GREETING', 'routine', 'ROUTINE / गैर-आपातकालीन', 'Intake in progress', 0, 0, ?, ?)
    ON CONFLICT(id) DO UPDATE SET updated_at = excluded.updated_at;
    """, (session_id, session_id, now, now))

    cursor.execute("""
    INSERT OR IGNORE INTO soap_cards (session_id, chief_complaint_json, duration, severity, associated_symptoms_json, medications_json, allergies_json, vitals_json, assessment_red_flags, plan, updated_at)
    VALUES (?, NULL, 'pending', 'pending', '[]', '[]', '[]', '{}', 'Pending intake', 'Pending doctor evaluation', ?);
    """, (session_id, now))

    conn.commit()
    conn.close()


async def save_session(
    session_id: str,
    patient_name: str,
    patient_token: str,
    patient_mobile: str,
    patient_age_sex: str = "30",
    update_patient: bool = False,
):
    """Creates a new patient session record without clobbering existing DB patients unless requested."""
    await asyncio.to_thread(_save_session_sync, session_id, patient_name, patient_token, patient_mobile, patient_age_sex, update_patient)


def _save_message_sync(session_id: str, sender: str, text_hi: str, text_hinglish: str):
    conn = _get_connection()
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO messages (session_id, sender, text_hi, text_hinglish, timestamp)
    VALUES (?, ?, ?, ?, ?);
    """, (session_id, sender, text_hi, text_hinglish, time.time()))
    cursor.execute("UPDATE sessions SET updated_at = ? WHERE id = ?;", (time.time(), session_id))
    conn.commit()
    conn.close()


async def save_message(session_id: str, sender: str, text_hi: str, text_hinglish: str):
    """Appends a chat turn message to the database."""
    await asyncio.to_thread(_save_message_sync, session_id, sender, text_hi, text_hinglish)


def _save_soap_sync(session_id: str, soap_dict: Dict[str, Any], triage: str = "routine", rationale: str = "", state: str = "IN_PROGRESS", confirmed: bool = False):
    conn = _get_connection()
    cursor = conn.cursor()
    now = time.time()

    subj = soap_dict.get("S", {})
    obj = soap_dict.get("O", {})
    assess = soap_dict.get("A", {})
    plan = soap_dict.get("P", "Pending doctor evaluation")

    cc_json = json.dumps(subj.get("chief_complaint")) if subj.get("chief_complaint") else None
    assoc_json = json.dumps(subj.get("associated_symptoms", []))
    meds_json = json.dumps(subj.get("medications", []))
    allergies_json = json.dumps(subj.get("allergies", []))
    vitals_payload = {
        **(obj.get("patient_reported_values", {}) or {}),
        "vitals": obj.get("vitals_display", []),
    }
    vitals_json = json.dumps(vitals_payload)

    cursor.execute("""
    INSERT INTO soap_cards (session_id, chief_complaint_json, duration, severity, associated_symptoms_json, medications_json, allergies_json, vitals_json, assessment_red_flags, plan, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(session_id) DO UPDATE SET
        chief_complaint_json = excluded.chief_complaint_json,
        duration = excluded.duration,
        severity = excluded.severity,
        associated_symptoms_json = excluded.associated_symptoms_json,
        medications_json = excluded.medications_json,
        allergies_json = excluded.allergies_json,
        vitals_json = excluded.vitals_json,
        assessment_red_flags = excluded.assessment_red_flags,
        plan = excluded.plan,
        updated_at = excluded.updated_at;
    """, (session_id, cc_json, subj.get("duration"), subj.get("severity"), assoc_json, meds_json, allergies_json, vitals_json, assess.get("reason"), plan, now))

    triage_title = "EMERGENCY / तत्काल आपातकालीन (STAT)" if triage == "emergency" else ("URGENT / त्वरित प्राथमिकता" if triage == "urgent" else "ROUTINE / गैर-आपातकालीन")
    cursor.execute("""
    UPDATE sessions SET
        state = ?,
        triage = ?,
        triage_title = ?,
        triage_rationale = ?,
        confirmed = ?,
        updated_at = ?
    WHERE id = ?;
    """, (state, triage, triage_title, rationale, 1 if confirmed else 0, now, session_id))

    conn.commit()
    conn.close()


async def save_soap(session_id: str, soap_dict: Dict[str, Any], triage: str = "routine", rationale: str = "", state: str = "IN_PROGRESS", confirmed: bool = False):
    """Updates SOAP card and triage status in DB."""
    await asyncio.to_thread(_save_soap_sync, session_id, soap_dict, triage, rationale, state, confirmed)


def _record_audit_sync(session_id: str, field: str, change: str, reason: str):
    conn = _get_connection()
    cursor = conn.cursor()
    now = time.time()
    time_str = time.strftime("%I:%M %p", time.localtime(now))
    cursor.execute("""
    INSERT INTO audit_logs (session_id, field, change, reason, time_str, timestamp)
    VALUES (?, ?, ?, ?, ?, ?);
    """, (session_id, field, change, reason, time_str, now))
    conn.commit()
    conn.close()


async def record_audit(session_id: str, field: str, change: str, reason: str):
    """Records an audit log entry for self-corrections or triage escalations."""
    await asyncio.to_thread(_record_audit_sync, session_id, field, change, reason)


def _purge_session_db_sync(session_id: str) -> bool:
    conn = _get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM sessions WHERE id = ?;", (session_id,))
    cursor.execute("DELETE FROM patients WHERE id = ?;", (session_id,))
    conn.commit()
    conn.close()
    return True


async def purge_session_db(session_id: str) -> bool:
    """Purges patient session and all associated PII from database (DPDP Act)."""
    return await asyncio.to_thread(_purge_session_db_sync, session_id)


def _save_prescription_sync(session_id: str, medicines: list, clinical_notes: str, follow_up_days: int = 3):
    conn = _get_connection()
    cursor = conn.cursor()
    now = time.time()
    meds_json = json.dumps(medicines)
    cursor.execute("""
    INSERT INTO prescriptions (session_id, medicines_json, clinical_notes, follow_up_days, created_at)
    VALUES (?, ?, ?, ?, ?);
    """, (session_id, meds_json, clinical_notes, follow_up_days, now))
    cursor.execute("UPDATE sessions SET updated_at = ? WHERE id = ?;", (now, session_id))
    conn.commit()
    conn.close()
    return True


async def save_prescription(session_id: str, medicines: list, clinical_notes: str = "", follow_up_days: int = 3) -> bool:
    """Persists doctor's prescription and clinical advice."""
    return await asyncio.to_thread(_save_prescription_sync, session_id, medicines, clinical_notes, follow_up_days)


def _complete_consultation_sync(session_id: str) -> bool:
    conn = _get_connection()
    cursor = conn.cursor()
    now = time.time()
    cursor.execute("""
    UPDATE sessions SET state = 'COMPLETED', updated_at = ? WHERE id = ?;
    """, (now, session_id))
    conn.commit()
    conn.close()
    return True


async def complete_consultation(session_id: str) -> bool:
    """Marks patient consultation as completed / attended."""
    return await asyncio.to_thread(_complete_consultation_sync, session_id)
