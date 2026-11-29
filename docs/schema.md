# VaniCare — Schema and Data Models Specification (`schema.md`)

**Prepared for:** Sanidhya Gupta  
**Date:** 27 November 2026  
**Version:** 1.0 (Hackathon Prototype)  
**System:** VaniCare Data Models, Pydantic Schemas, and Message Contracts

---

## 1. Overview

This document specifies the exact schemas and data contracts used throughout VaniCare:
1. **Python Pydantic v2 Models:** Used across the FastAPI backend for strict in-memory typing, validation, and JSON serialization.
2. **LLM Structured Extraction JSON Schema:** Used for constrained decoding in Gemini 1.5 Flash.
3. **Colloquial Lexicon Dictionary Schema:** Structure of `backend/app/lexicon.json`.
4. **WebSocket Event Contracts:** Bidirectional client-server streaming payloads.
5. **REST API Data Schemas:** HTTP endpoint request and response bodies.
6. **Frontend State Interfaces:** TypeScript / JSDoc state definitions for React components.

---

## 2. Core Python Pydantic v2 Models (`models.py`)

```python
"""
Pydantic v2 schemas for VaniCare backend.
Path: vanicare/backend/app/models.py
"""

from enum import Enum
from typing import List, Optional, Dict, Any, Literal
from pydantic import BaseModel, Field


class UrgencyLevel(str, Enum):
    ROUTINE = "Routine"
    URGENT = "Urgent"
    EMERGENCY = "Emergency"


class SessionState(str, Enum):
    GREETING = "GREETING"
    LISTENING = "LISTENING"
    PROCESSING = "PROCESSING"
    ASKING = "ASKING"
    CONFIRMING = "CONFIRMING"
    READY = "READY"
    EMERGENCY = "EMERGENCY"


class LanguagePref(str, Enum):
    HINDI = "hi"
    ENGLISH = "en"


class ClinicalTerm(BaseModel):
    clinical: str = Field(..., description="Standardized English clinical term (e.g. fever, presyncope)")
    original: str = Field(..., description="Verbatim spoken vernacular word (e.g. bukhar, chakkar aana)")
    ambiguous: bool = Field(default=False, description="Whether term has multiple clinical interpretations")
    needs_clarification: bool = Field(default=False, description="Flagged for conversational follow-up")


class Subjective(BaseModel):
    chief_complaint: Optional[ClinicalTerm] = Field(None, description="Primary clinical presentation")
    duration: Optional[str] = Field(None, description="Normalized symptom duration (e.g. 3 days)")
    severity: Optional[str] = Field(None, description="Severity score or category (mild, moderate, severe)")
    associated_symptoms: List[ClinicalTerm] = Field(default_factory=list, description="Secondary symptoms reported")
    medications: List[str] = Field(default_factory=list, description="Patient-reported current drugs")
    allergies: List[str] = Field(default_factory=list, description="Known drug allergies")
    history: List[str] = Field(default_factory=list, description="Patient-reported chronic conditions")


class Objective(BaseModel):
    patient_reported_values: Dict[str, Any] = Field(
        default_factory=dict, 
        description="Patient-reported self vitals (e.g. temperature, blood pressure)"
    )
    note: str = Field(
        default="No clinical exam performed", 
        description="Mandatory clinical safety watermark"
    )


class Assessment(BaseModel):
    urgency: UrgencyLevel = Field(default=UrgencyLevel.ROUTINE, description="Triage priority level")
    reason: str = Field(default="Intake in progress", description="One-line clinical rationale for urgency")
    red_flags: List[str] = Field(default_factory=list, description="Detected emergency red flags")


class SOAPCard(BaseModel):
    S: Subjective = Field(default_factory=Subjective)
    O: Objective = Field(default_factory=Objective)
    A: Assessment = Field(default_factory=Assessment)
    P: str = Field(default="Pending doctor evaluation", description="Clinical action plan")


class Correction(BaseModel):
    field: str = Field(..., description="Target field that was corrected (e.g. duration)")
    from_val: str = Field(..., description="Previous incorrect value (e.g. 2 din)")
    to_val: str = Field(..., description="New corrected value (e.g. 3 din)")
    timestamp: float = Field(..., description="Epoch timestamp of correction")


class Retries(BaseModel):
    asr: int = Field(default=0, description="Consecutive low-confidence ASR retries")
    clarify: int = Field(default=0, description="Clarification attempts for ambiguous terms")


class SessionData(BaseModel):
    session_id: str
    language_pref: LanguagePref = LanguagePref.HINDI
    state: SessionState = SessionState.GREETING
    transcript_raw: List[str] = Field(default_factory=list)
    transcript_clean: List[str] = Field(default_factory=list)
    corrections: List[Correction] = Field(default_factory=list)
    soap: SOAPCard = Field(default_factory=SOAPCard)
    confirmed: bool = Field(default=False)
    retries: Retries = Field(default_factory=Retries)
    turn_count: int = Field(default=0)
    created_at: float
    updated_at: float
```

---

## 3. LLM Structured Extraction JSON Schema

This JSON schema is supplied to the Gemini 1.5 Flash API with `response_mime_type="application/json"` to enforce structured extraction:

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "LLMExtractionOutput",
  "type": "object",
  "required": ["chief_complaint", "duration", "associated_symptoms", "corrections"],
  "properties": {
    "chief_complaint": {
      "type": ["object", "null"],
      "properties": {
        "clinical": { "type": "string" },
        "original": { "type": "string" },
        "ambiguous": { "type": "boolean" },
        "needs_clarification": { "type": "boolean" },
        "clarification_question": { "type": ["string", "null"] }
      },
      "required": ["clinical", "original"]
    },
    "duration": {
      "type": ["string", "null"],
      "description": "Normalized duration in English (e.g. '3 days', '2 weeks')"
    },
    "severity": {
      "type": ["string", "null"],
      "enum": ["mild", "moderate", "severe", null]
    },
    "associated_symptoms": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "clinical": { "type": "string" },
          "original": { "type": "string" }
        },
        "required": ["clinical", "original"]
      }
    },
    "medications": {
      "type": "array",
      "items": { "type": "string" },
      "description": "Patient-mentioned drugs only"
    },
    "allergies": {
      "type": "array",
      "items": { "type": "string" }
    },
    "history": {
      "type": "array",
      "items": { "type": "string" }
    },
    "patient_reported_vitals": {
      "type": "object",
      "additionalProperties": { "type": "string" }
    },
    "corrections": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "field": { "type": "string" },
          "from": { "type": "string" },
          "to": { "type": "string" }
        },
        "required": ["field", "from", "to"]
      }
    },
    "suggested_next_question": {
      "type": ["string", "null"],
      "description": "Short Hindi question (max 15 words) addressing the next missing required field"
    }
  }
}
```

---

## 4. Colloquial Lexicon Dictionary Schema (`lexicon.json`)

The colloquial lexicon maps Indian vernacular phrases to structured clinical entities:

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "ColloquialLexicon",
  "type": "object",
  "additionalProperties": {
    "type": "object",
    "required": ["clinical", "ambiguous", "clarification_prompt"],
    "properties": {
      "clinical": {
        "type": "string",
        "description": "Clinical English translation"
      },
      "ambiguous": {
        "type": "boolean",
        "description": "Whether term requires clarification"
      },
      "red_flag": {
        "type": "boolean",
        "default": false,
        "description": "Whether symptom is an immediate emergency indicator"
      },
      "clarification_prompt": {
        "type": ["string", "null"],
        "description": "Targeted Hindi question to resolve ambiguity"
      }
    }
  }
}
```

---

## 5. WebSocket Protocol Event Schemas

The persistent WebSocket at `/ws/{session_id}` exchanges structured JSON messages.

### 5.1 Inbound Messages (Client → Server)

#### Event: `utterance_end`
Emitted when the client-side VAD detects the end of patient speech.
```json
{
  "type": "utterance_end",
  "text": "2 din se nahi 3 din se bukhar hai aur chakkar aa rahe hain"
}
```

#### Event: `touch_choice`
Emitted when the user taps an option in the Touch Fallback Grid.
```json
{
  "type": "touch_choice",
  "value": "bukhar"
}
```

#### Event: `confirm_answer`
Emitted when the user responds to the verbal read-back summary.
```json
{
  "type": "confirm_answer",
  "confirmed": true
}
```

#### Event: `demo_play`
Emitted when a pre-recorded demo scenario is selected.
```json
{
  "type": "demo_play",
  "scenario_id": "routine_fever"
}
```

#### Event: `set_language`
Emitted when switching patient language preference.
```json
{
  "type": "set_language",
  "language_pref": "hi"
}
```

---

### 5.2 Outbound Messages (Server → Client)

#### Event: `transcript`
Streams raw or cleaned transcript updates.
```json
{
  "type": "transcript",
  "raw": "2 din se... nahi 3 din se bukhar hai",
  "clean": "3 din se bukhar hai",
  "final": true
}
```

#### Event: `correction`
Emitted when a self-correction is resolved.
```json
{
  "type": "correction",
  "field": "duration",
  "from": "2 din",
  "to": "3 din"
}
```

#### Event: `card_update`
Emitted whenever any field in the SOAP card is populated or updated.
```json
{
  "type": "card_update",
  "soap": {
    "S": {
      "chief_complaint": { "clinical": "fever", "original": "bukhar" },
      "duration": "3 days",
      "severity": "moderate",
      "associated_symptoms": [],
      "medications": ["paracetamol"],
      "allergies": [],
      "history": []
    },
    "O": {
      "patient_reported_values": {},
      "note": "No clinical exam performed"
    },
    "A": {
      "urgency": "Routine",
      "reason": "Fever for 3 days without acute red flags",
      "red_flags": []
    },
    "P": "Pending doctor evaluation"
  }
}
```

#### Event: `urgency`
Broadcasts updated triage classification and rationale.
```json
{
  "type": "urgency",
  "level": "Routine",
  "reason": "Mild fever, stable vitals reported",
  "red_flags": []
}
```

#### Event: `assistant_message`
Contains the next verbal question or read-back prompt from the AI assistant.
```json
{
  "type": "assistant_message",
  "text": "Samajh gaya. Kya aapne koi dawai li hai?",
  "audio_url": null,
  "is_readback": false
}
```

#### Event: `state`
Broadcasts state machine transitions.
```json
{
  "type": "state",
  "state": "ASKING",
  "turn_count": 1
}
```

#### Event: `emergency`
Dispatched immediately when an emergency red flag is triggered.
```json
{
  "type": "emergency",
  "message": "Aapko abhi doctor ya emergency madad ki zaroorat ho sakti hai, kripya 108 par call karein.",
  "reason": "Cardiac red flag: chest heaviness / retrosternal pressure",
  "category": "Cardiac"
}
```

---

## 6. REST API Request & Response Schemas

### `POST /session`
- **Request:**
  ```json
  { "language_pref": "hi" }
  ```
- **Response (200 OK):**
  ```json
  {
    "session_id": "vc-9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "state": "GREETING",
    "language_pref": "hi",
    "greeting_text": "Namaste, aap apni takleef apne shabdon mein bataiye."
  }
  ```

### `GET /session/{session_id}`
- **Response (200 OK):** Full `SessionData` serialization.

### `DELETE /session/{session_id}`
- **Response (200 OK):**
  ```json
  {
    "status": "purged",
    "session_id": "vc-9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d"
  }
  ```

### `GET /health`
- **Response (200 OK):**
  ```json
  {
    "status": "healthy",
    "version": "1.0.0",
    "active_sessions": 2,
    "uptime_seconds": 3600
  }
  ```
