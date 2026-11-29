"""
Dynamic Gap Detector and Question Planner.
Determines missing mandatory fields and formulates concise follow-up Hindi questions (<= 15 words).
Supports Google Gemini context-aware question formulation with deterministic template fallback.
"""

import os
import re
import json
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

    def __init__(self):
        self.client = None
        self._current_key = None

    def _get_client(self):
        api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not api_key:
            return None
        if self.client is None or self._current_key != api_key:
            try:
                from google import genai
                self.client = genai.Client(api_key=api_key)
                self._current_key = api_key
            except Exception as e:
                self.client = None
        return self.client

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

    def plan_with_gemini(self, missing_field: str, cc_term: str) -> Optional[Tuple[str, str]]:
        """
        Uses Gemini to formulate an empathetic, colloquial Hindi/Hinglish clarifying question <= 15 words.
        """
        client = self._get_client()
        if not client:
            return None

        prompt = f"""
You are Vani, a caring clinical intake assistant in an Indian hospital OPD.
The patient reported: "{cc_term}".
We now need to ask them about their: "{missing_field}".

Rules:
1. Provide a short, polite, colloquial clarifying question in BOTH Hinglish and Hindi.
2. Max 15 words per sentence.
3. No medical advice, no diagnosing, no prescribing.
4. Output strict JSON: {{"hinglish": "...", "hindi": "..."}}
"""
        try:
            response = client.models.generate_content(
                model="gemini-2.0-flash",
                contents=prompt,
            )
            raw = response.text.strip()
            if raw.startswith("```"):
                raw = re.sub(r"^```(?:json)?\s*", "", raw)
                raw = re.sub(r"\s*```$", "", raw)
            res = json.loads(raw)
            if res.get("hinglish") and res.get("hindi"):
                return res["hinglish"].strip(), res["hindi"].strip()
        except Exception:
            pass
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

        # Try Gemini if active
        cc_str = soap.S.chief_complaint.clinical if soap.S.chief_complaint else "symptom"
        ai_question = self.plan_with_gemini(missing, cc_str)
        if ai_question:
            return ai_question

        # Deterministic fallback
        hinglish, hindi = FOLLOW_UP_TEMPLATES.get(
            missing,
            ("Kya aap kuch aur batana chahte hain?", "क्या आप कुछ और बताना चाहते हैं?")
        )
        return hinglish, hindi


question_planner = QuestionPlanner()

