"""
Deterministic High-Recall Red-Flag Engine with Negation Boundaries and Monotonic Ratchet.
Scans transcripts across 6 emergency categories and enforces strict non-downgrade triage escalation.
"""

import re
from typing import List, Tuple, Dict
from app.models import UrgencyLevel

# Emergency red-flag pattern categories
RED_FLAG_PATTERNS: Dict[str, List[str]] = {
    "cardiac": [
        r"seene\s+mein\s+(?:tez\s+)?(?:dard|jakdan|bhaari\s*pan|dabav|pressure)",
        r"chest\s+(?:pain|pressure|tightness|heaviness)",
        r"baayein\s+(?:haath|kandhe|kandha)\s+mein\s+(?:dard|radiation)",
        r"left\s+arm\s+pain",
        r"(?:thanda\s+)?paseena\s+aa\s+raha\s+hai",
        r"diaphoresis",
        r"angina",
    ],
    "breathing": [
        r"(?:bahut\s+tez\s+)?saans\s+(?:phool\s+rahi|nahi\s+aa\s+rahi|ruk\s+rahi)",
        r"dam\s+ghut\s+raha",
        r"severe\s+(?:breathlessness|dyspnea|shortness\s+of\s+breath)",
        r"choking",
        r"stridor",
    ],
    "neuro": [
        r"behoshi|unconscious|fainting|altered\s+sensorium",
        r"hosh\s+kho\s+baith|chitt\s+ho\s+gaya",
        r"faalij|paralysis|stroke|face\s+drooping",
        r"awaaz\s+ladkhada\s+rahi|slurred\s+speech",
    ],
    "bleeding": [
        r"khoon\s+ki\s+ulti|vomiting\s+blood|hematemesis",
        r"severe\s+bleeding|bahut\s+zyada\s+khoon",
        r"kala\s+paikhana|black\s+stool|melena",
    ],
    "seizure": [
        r"daura|daure|fits|convulsion|mirgi",
        r"jhatke\s+aa\s+rahe",
    ],
    "poisoning_shock": [
        r"zeher\s+kha\s+liya|poison",
        r"saanp\s+ne\s+kaata|snake\s+bite",
        r"anaphylaxis|chhaale\s+gale\s+mein",
    ]
}

# Negation phrases that invalidate false-positive emergency alerts
NEGATION_PATTERNS = [
    r"\bnahi\s+hai\b",
    r"\bnahin\s+hai\b",
    r"\bkoi\s+dard\s+nahi\b",
    r"\bno\s+pain\b",
    r"\bno\s+chest\s+pain\b",
    r"\bdard\s+nahi\s+hai\b",
    r"\bchakkar\s+nahi\s+hai\b",
    r"\babsent\b",
]

URGENT_PATTERNS = [
    r"4\s+din\s+se|5\s+din\s+se|halke\s+chakkar",
    r"elderly|mataji|buzurg",
    r"high\s+fever|bahut\s+tez\s+bukhar",
    r"lagaataar\s+ulti|persistent\s+vomiting",
    r" dehydration|pani\s+ki\s+kami",
]


class RedFlagEngine:
    """
    Deterministic rule-based clinical triage evaluator.
    """

    def is_negated(self, text: str, match_start: int, match_end: int) -> bool:
        """
        Scans a 40-character window before and after the matched red flag for negation.
        """
        start_win = max(0, match_start - 35)
        end_win = min(len(text), match_end + 35)
        window = text[start_win:end_win]

        for neg_pat in NEGATION_PATTERNS:
            if re.search(neg_pat, window, flags=re.IGNORECASE):
                return True
        return False

    def evaluate(self, text: str) -> Tuple[UrgencyLevel, str, List[str]]:
        """
        Evaluates utterance for red-flag conditions.
        Returns:
            urgency: UrgencyLevel (Emergency, Urgent, Routine)
            reason: Clinical rationale string
            red_flags: List of detected red flag descriptions
        """
        if not text:
            return UrgencyLevel.ROUTINE, "No active complaints reported", []

        detected_flags: List[str] = []

        # Check for Emergency red flags across all 6 categories
        for category, patterns in RED_FLAG_PATTERNS.items():
            for pat in patterns:
                for match in re.finditer(pat, text, flags=re.IGNORECASE):
                    if not self.is_negated(text, match.start(), match.end()):
                        flag_name = f"{category.capitalize()} Red Flag: {match.group(0)}"
                        detected_flags.append(flag_name)

        if detected_flags:
            rationale = f"Immediate Emergency: {'; '.join(detected_flags[:2])}"
            return UrgencyLevel.EMERGENCY, rationale, detected_flags

        # Check for Urgent indicators
        for u_pat in URGENT_PATTERNS:
            if re.search(u_pat, text, flags=re.IGNORECASE):
                return (
                    UrgencyLevel.URGENT,
                    "Urgent Priority: Prolonged onset or vulnerable patient presentation",
                    []
                )

        return (
            UrgencyLevel.ROUTINE,
            "Routine: Non-acute presentation without red-flag hemodynamic or respiratory symptoms",
            []
        )

    def ratchet_urgency(self, current: UrgencyLevel, candidate: UrgencyLevel) -> UrgencyLevel:
        """
        Monotonic Urgency Ratchet:
        Urgency priority can only escalate (Routine -> Urgent -> Emergency), never downgrade.
        """
        hierarchy = {
            UrgencyLevel.ROUTINE: 1,
            UrgencyLevel.URGENT: 2,
            UrgencyLevel.EMERGENCY: 3,
        }
        if hierarchy.get(candidate, 1) > hierarchy.get(current, 1):
            return candidate
        return current


red_flag_engine = RedFlagEngine()
