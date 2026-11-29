"""
Pydantic v2 schemas for VaniCare backend.
Path: vanicare/backend/app/models.py
"""

from enum import Enum
from typing import List, Optional, Dict, Any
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
    hinglish: Optional[str] = Field(default=None, description="Vernacular transliterated keyword (e.g. bukhar)")
    ambiguous: bool = Field(default=False, description="Whether term has multiple clinical interpretations")
    needs_clarification: bool = Field(default=False, description="Flagged for conversational follow-up")


class Subjective(BaseModel):
    chief_complaint: Optional[ClinicalTerm] = Field(None, description="Primary clinical presentation")
    duration: Optional[str] = Field(None, description="Normalized symptom duration (e.g. 3 days)")
    duration_audit_tag: Optional[str] = Field(None, description="Self-correction tag (e.g. Corrected: 2 -> 3 days)")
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
    vitals_display: List[str] = Field(
        default_factory=lambda: ["Awaiting patient-reported vitals"],
        description="List of strings formatted for clinical display"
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
    reason: Optional[str] = Field("Mid-sentence self-correction resolved", description="Rationale for audit log")


class Retries(BaseModel):
    asr: int = Field(default=0, description="Consecutive low-confidence ASR retries")
    clarify: int = Field(default=0, description="Clarification attempts for ambiguous terms")


class SessionData(BaseModel):
    session_id: str
    patient_name: str = "Ramesh Kumar"
    patient_token: str = "OPD #104"
    patient_mobile: str = "+91 98765 43210"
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
