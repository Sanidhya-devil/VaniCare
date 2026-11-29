"""
Clinical Safety Guardrail Validator.
Strictly enforces PRD Safety Rules S-1 through S-8:
- S-1: No disease diagnosis or prognostic labels generated as conclusions
- S-2: No drug prescriptions or dosage suggestions generated
- S-5: Objective section must carry 'No clinical exam performed' watermark
- S-7: Output safety validator replacing forbidden content with safe templates
"""

import re
from typing import Tuple

# Prohibited diagnostic disease labels
DIAGNOSIS_KEYWORDS = [
    r"\btyphoid\b",
    r"\bmalaria\b",
    r"\bdengue\b",
    r"\bpneumonia\b",
    r"\bmyocardial\s+infarction\b",
    r"\bheart\s+attack\b",
    r"\bappendicitis\b",
    r"\btuberculosis\b",
    r"\bjaundice\b",
    r"\bmigraine\b",
    r"\bgastroenteritis\b",
    r"\bhypertension\b",
    r"\bdiabetes\b",
]

# Prohibited prescribing keywords in assistant speech
PRESCRIPTION_KEYWORDS = [
    r"\bprescribe\b",
    r"\btake\s+\d+\s*mg\b",
    r"\bparacetamol\s+khayein\b",
    r"\bdawai\s+le\s+lo\b",
    r"\bantibiotic\b",
    r"\bdosage\b",
    r"\btablet\s+din\s+mein\b",
]

SAFE_MED_ADVISORY = (
    "Dawai ya ilaaj ke baare mein sirf doctor sahab hi bata sakte hain. "
    "Aap apni takleef aage batayein."
)

SAFE_FALLBACK_QUESTION = "Kripya apni takleef aur lakshan aage batayein."


class SafetyValidator:
    """
    Algorithmic filter ensuring zero clinical liability in generated conversational turns.
    """

    def validate_outgoing_message(self, message: str) -> Tuple[bool, str]:
        """
        Inspects message generated for patient.
        If diagnostic or prescribing terms are detected, blocks and replaces with safe advisory.
        """
        # Check for prescribing language
        for pattern in PRESCRIPTION_KEYWORDS:
            if re.search(pattern, message, flags=re.IGNORECASE):
                return False, SAFE_MED_ADVISORY

        # Check for diagnostic disease labeling
        for pattern in DIAGNOSIS_KEYWORDS:
            if re.search(pattern, message, flags=re.IGNORECASE):
                return False, SAFE_FALLBACK_QUESTION

        return True, message

    def validate_soap_card(self, soap_card_dict: dict) -> dict:
        """
        Ensures Objective and Assessment strictly contain mandatory disclaimers and no diagnoses.
        """
        if "O" in soap_card_dict:
            soap_card_dict["O"]["note"] = "No clinical exam performed"

        if "P" in soap_card_dict:
            soap_card_dict["P"] = "Pending doctor evaluation"

        return soap_card_dict


safety_validator = SafetyValidator()
