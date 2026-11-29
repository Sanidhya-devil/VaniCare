"""
Dynamic Gap Detector and Question Planner.
Determines missing mandatory fields and formulates concise follow-up Hindi questions (<= 15 words).
"""

from typing import Optional, List, Tuple
from app.models import SOAPCard

# Prioritized sequence of mandatory fields for intake completeness
# FR-7: duration -> severity -> medications/allergies -> symptoms
FOLLOW_UP_TEMPLATES = {
    "duration": (
        "Ye takleef kitne din ya ghanton se ho rahi hai?",
        "यह तकलीफ़ कितने दिन या घंटों से हो रही है?"
    ),
    "severity": (
        "Takleef halki hai ya bahut tez hai?",
        "तकलीफ़ हल्की है या बहुत तेज है?"
    ),
    "medications": (
        "Kya aapne iske liye koi dawai li hai?",
        "क्या आपने इसके लिए कोई दवा ली है?"
    ),
    "allergies": (
        "Kya aapko kisi dawai se koi allergy hai?",
        "क्या आपको किसी दवा से कोई एलर्जी है?"
    ),
    "associated": (
        "Kya bukhar ke alawa koi aur takleef bhi hai?",
        "क्या बुखार के अलावा कोई और तकलीफ़ भी है?"
    ),
}


class QuestionPlanner:
    """
    Evaluates SOAP card completeness and plans the next optimal question.
    """

    def find_missing_field(self, soap: SOAPCard) -> Optional[str]:
        """
        Returns the highest-priority missing mandatory field name, or None if complete.
        """
        subj = soap.S

        # 1. Duration check
        if not subj.duration or subj.duration.strip().lower() in ["pending", "none", "—"]:
            return "duration"

        # 2. Severity check
        if not subj.severity or subj.severity.strip().lower() in ["pending", "none", "—"]:
            return "severity"

        # 3. Medications check
        if not subj.medications or len(subj.medications) == 0:
            return "medications"

        # 4. Allergies check
        if not subj.allergies or len(subj.allergies) == 0:
            return "allergies"

        return None

    def plan_next_question(self, soap: SOAPCard, turn_count: int) -> Tuple[Optional[str], Optional[str]]:
        """
        Plans next question. Stops after 3 gap-fill turns.
        Returns:
            (question_hinglish, question_hindi) or (None, None) if complete
        """
        if turn_count >= 3:
            return None, None

        missing = self.find_missing_field(soap)
        if not missing:
            return None, None

        hinglish, hindi = FOLLOW_UP_TEMPLATES.get(
            missing,
            ("Kya aap kuch aur batana chahte hain?", "क्या आप कुछ और बताना चाहते हैं?")
        )
        return hinglish, hindi


question_planner = QuestionPlanner()
