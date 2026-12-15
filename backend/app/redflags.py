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
        r"सीने\s*में\s*(?:बहुत\s*)?(?:तेज़|तेज\s*)?(?:दर्द|जकड़न|भारीपन|दबाव)",
        r"छाती\s*में\s*(?:बहुत\s*)?(?:तेज़|तेज\s*)?(?:दर्द|जकड़न)",
        r"chest\s+(?:pain|pressure|tightness|heaviness)",
        r"baayein\s+(?:haath|kandhe|kandha)\s+mein\s+(?:dard|radiation)",
        r"बाएं\s*(?:हाथ|कंधे)\s*में\s*दर्द",
        r"left\s+arm\s+pain",
        r"(?:thanda\s+)?paseena\s+aa\s+raha\s+hai",
        r"ठंडा\s*पसीना",
        r"diaphoresis",
        r"angina",
    ],
    "breathing": [
        r"(?:bahut\s+tez\s+)?saans\s+(?:phool\s+rahi|nahi\s+aa\s+rahi|ruk\s+rahi)",
        r"साँ?स\s*(?:फूल\s*रही|नहीं\s*आ\s*रही|रुक\s*रही|में\s*(?:बहुत\s*)?दिक्कत)",
        r"दम\s+ghut\s+raha",
        r"दम\s*घुट\s*रहा",
        r"severe\s+(?:breathlessness|dyspnea|shortness\s+of\s+breath)",
        r"choking",
        r"stridor",
    ],
    "neuro": [
        r"behoshi|unconscious|fainting|altered\s+sensorium",
        r"बेहोश|बेहोशी|अचेत",
        r"hosh\s+kho\s+baith|chitt\s+ho\s+gaya",
        r"होश\s*खो",
        r"faalij|paralysis|stroke|face\s+drooping",
        r"लकवा|फालिज",
        r"awaaz\s+ladkhada\s+rahi|slurred\s+speech",
        r"आवाज़\s*लड़खड़ा",
    ],
    "bleeding": [
        r"khoon\s+ki\s+ulti|vomiting\s+blood|hematemesis",
        r"खून\s*की\s*उल्टी",
        r"severe\s+bleeding|bahut\s+zyada\s+khoon",
        r"बहुत\s*(?:ज़्यादा\s*)?खून",
        r"kala\s+paikhana|black\s+stool|melena",
        r"काला\s*मल",
    ],
    "seizure": [
        r"daura|daure|fits|convulsion|mirgi",
        r"दौरा|दौरे|मिर्गी|झटके",
        r"jhatke\s+aa\s+rahe",
    ],
    "poisoning_shock": [
        r"zeher\s+kha\s+liya|poison",
        r"ज़हर|जहर",
        r"saanp\s+ne\s+kaata|snake\s+bite",
        r"साँप\s*ने\s*काटा|सांप",
        r"anaphylaxis|chhaale\s+gale\s+mein",
    ]
}

# Negation phrases that invalidate false-positive emergency alerts
NEGATION_PATTERNS = [
    r"\bnahi\s+hai\b",
    r"\bnahin\s+hai\b",
    r"नहीं\s*है",
    r"\bkoi\s+dard\s+nahi\b",
    r"कोई\s*दर्द\s*नहीं",
    r"\bno\s+pain\b",
    r"\bno\s+chest\s+pain\b",
    r"\bdard\s+nahi\s+hai\b",
    r"दर्द\s*नहीं\s*है",
    r"\bchakkar\s+nahi\s+hai\b",
    r"चक्कर\s*नहीं",
    r"\babsent\b",
]

URGENT_PATTERNS = [
    r"4\s+din\s+se|5\s+din\s+se|halke\s+chakkar",
    r"[45]\s*दिन\s*से",
    r"elderly|mataji|buzurg|बुजुर्ग|माताजी",
    r"high\s+fever|bahut\s+tez\s+bukhar|बहुत\s*तेज\s*बुखार",
    r"lagaataar\s+ulti|persistent\s+vomiting|लगातार\s*उल्टी",
    r" dehydration|pani\s+ki\s+kami|पानी\s*की\s*कमी",
]


class RedFlagEngine:
    """
    Deterministic rule-based clinical triage evaluator.
    """

    def is_negated(self, text: str, match_start: int, match_end: int) -> bool:
        """
        Scans a clause-bounded window before and after the matched red flag for negation,
        preventing negation of one symptom from suppressing an emergency symptom in another clause.
        """
        before_win = text[max(0, match_start - 35):match_start]
        after_win = text[match_end:min(len(text), match_end + 35)]

        clause_split = r'[.,;!?\n]|(?:\b(?:but|lekin|parantu|magar|aur|and|sirf|only|just)\b)'
        before_clause = re.split(clause_split, before_win, flags=re.IGNORECASE)[-1]
        after_clause = re.split(clause_split, after_win, flags=re.IGNORECASE)[0]
        window = f"{before_clause} {after_clause}"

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
