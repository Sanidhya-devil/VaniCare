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
# FR-7: chief_complaint -> duration -> severity -> medications/allergies -> symptoms
FOLLOW_UP_TEMPLATES = {
    "chief_complaint": (
        "Aapko kya takleef ya pareshani ho rahi hai? Kripya khul kar batayein.",
        "आपको क्या तकलीफ़ या परेशानी हो रही है? कृपया खुलकर बताइए।"
    ),
    "chief_complaint_turn_fallback": (
        "Maaf kijiye, main theek se samajh nahi payi. Kripya batayein kya aapko bukhar, sar dard, pet dard, khaansi ya ulti jaisi takleef hai?",
        "माफ़ कीजिए, मैं समझ नहीं पाई। कृपया बताएं क्या आपको बुखार, सर दर्द, पेट दर्द, खांसी या उल्टी जैसी कोई तकलीफ़ है?"
    ),
    "pain_location": (
        "Ji, dard kis jagah ho raha hai? Jaise sar mein, pet mein, chhati mein ya haath-pair mein?",
        "जी, दर्द किस जगह हो रहा है? जैसे सर में, पेट में, छाती में या हाथ-पैर में?"
    ),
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
        "Kya iske alawa koi aur takleef bhi hai?",
        "क्या इसके अलावा कोई और तकलीफ़ भी है?"
    ),
}

# Symptom-specific clinically tailored follow-up questions
SYMPTOM_SPECIFIC_QUESTIONS = {
    "vomiting": (
        "Ulti kitni baar hui hai, aur kya pet mein dard ya chakkar bhi aa rahe hain?",
        "उल्टी कितनी बार हुई है, और क्या पेट में दर्द या चक्कर भी आ रहे हैं?"
    ),
    "fever": (
        "Bukhar kitne din se hai, aur kya thand ya kampkampi bhi chhoot rahi hai?",
        "बुखार कितने दिन से है, और क्या ठंड या कंपकंपी भी छूट रही है?"
    ),
    "pyrexia": (
        "Bukhar kitne din se hai, aur kya thand ya kampkampi bhi chhoot rahi hai?",
        "बुखार कितने दिन से है, और क्या ठंड या कंपकंपी भी छूट रही है?"
    ),
    "cough": (
        "Khaansi sookhi hai ya balgam aa raha hai? Yeh kitne din se ho rahi hai?",
        "खांसी सूखी है या बलगम आ रहा है? यह कितने दिन से हो रही है?"
    ),
    "headache": (
        "Sar dard kitne samay se hai, aur kya aankhon mein bhaari pan lag raha hai?",
        "सर दर्द कितने समय से है, और क्या आंखों में भारीपन लग रहा है या उल्टी का मन हो रहा है?"
    ),
    "ear": (
        "Kaan mein dard kitne samay se hai, aur kya sunne mein dikkat ya paani nikal raha hai?",
        "कान में दर्द कितने समय से है, और क्या सुनने में दिक्कत या पानी निकल रहा है?"
    ),
    "dental": (
        "Daant mein dard kitne din se hai, aur kya thanda-garam lag raha hai ya soojan hai?",
        "दांत में दर्द कितने दिन से है, और क्या ठंडा-गर्म लग रहा है या सूजन है?"
    ),
    "tooth": (
        "Daant mein dard kitne din se hai, aur kya thanda-garam lag raha hai ya soojan hai?",
        "दांत में दर्द कितने दिन से है, और क्या ठंडा-गर्म लग रहा है या सूजन है?"
    ),
    "eye": (
        "Aankh mein dard kitne samay se hai, aur kya laalima ya dhundhla dikh raha hai?",
        "आंख में दर्द कितने समय से है, और क्या लालिमा या धुंधला दिख रहा है?"
    ),
    "abdominal pain": (
        "Pet mein dard kis jagah hai, aur kya ulti ya dast bhi ho rahe hain?",
        "पेट में दर्द किस जगह है, और क्या उल्टी या दस्त भी हो रहे हैं?"
    ),
    "dizziness": (
        "Chakkar kab se aa rahe hain? Kya khade hone par andhera chaata hai?",
        "चक्कर कब से आ रहे हैं? क्या खड़े होने पर अंधेरा छाता है या घबराहट होती है?"
    ),
    "weakness": (
        "Kamzori kitne din se hai? Kya khana peena theek se ho raha hai?",
        "कमजोरी कितने दिन से है? क्या खाना-पीना ठीक से हो रहा है?"
    ),
    "hand": (
        "Haath mein dard kitne samay se hai, aur kya hilane mein dikkat ya soojan hai?",
        "हाथ में दर्द कितने समय से है, और क्या हिलाने में दिक्कत या सूजन है?"
    ),
    "arm": (
        "Baanh ya haath mein dard kitne samay se hai, aur kya hilane mein dikkat hai?",
        "बांह या हाथ में दर्द कितने समय से है, और क्या हिलाने में दिक्कत हो रही है?"
    ),
    "leg": (
        "Pair mein dard kitne samay se hai, aur kya chalne mein dikkat ho rahi hai?",
        "पैर में दर्द कितने समय से है, और क्या चलने में दिक्कत हो रही है?"
    ),
    "knee": (
        "Ghutne mein dard kab se hai, aur kya modne mein takleef hoti hai?",
        "घुटने में दर्द कब से है, और क्या मोड़ने में तकलीफ होती है?"
    ),
    "back": (
        "Kamar dard kab se ho raha hai? Kya jhukne ya chalne par dard badhta hai?",
        "कमर दर्द कब से हो रहा है? क्या झुकने या चलने पर दर्द बढ़ जाता है?"
    ),
    "joint": (
        "Jodon mein dard kitne din se hai? Kya subah akad ya soojan rehti hai?",
        "जोड़ों में दर्द कितने दिन से है? क्या सुबह अकड़न या सूजन रहती है?"
    ),
    "body": (
        "Badan dard kitne din se hai? Kya kamzori ya bukhar bhi lag raha hai?",
        "बदन दर्द कितने दिन से है? क्या कमजोरी या बुखार भी लग रहा है?"
    ),
    "throat": (
        "Gale mein dard ya kharash kitne din se hai, aur kya nigalne mein dikkat hai?",
        "गले में दर्द या खराश कितने दिन से है, और क्या निगलने में दिक्कत है?"
    ),
    "pain": (
        "Yeh dard kitne samay se ho raha hai, aur kya halka hai ya tez?",
        "यह दर्द कितने समय से हो रहा है, और क्या हल्का है या तेज?"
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
        api_key = (os.environ.get("GEMINI_API_KEY") or os.environ.get("Gemini_api") or "").strip()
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
        Clinical priority: chief_complaint -> duration -> severity -> medications -> allergies
        """
        subj = soap.S

        # 0. Chief complaint check
        if not subj.chief_complaint or not subj.chief_complaint.clinical or subj.chief_complaint.clinical.strip().lower() in ["pending", "none", "—", ""]:
            return "chief_complaint"

        # Check if chief complaint is ambiguous pain needing location disambiguation
        clin_lower = subj.chief_complaint.clinical.lower()
        if "generalized pain" in clin_lower or getattr(subj.chief_complaint, "ambiguous", False):
            return "pain_location"

        # 1. Duration check
        if not subj.duration or subj.duration.strip().lower() in ["pending", "none", "—", ""]:
            return "duration"

        # 2. Severity check
        if not subj.severity or subj.severity.strip().lower() in ["pending", "none", "—", ""]:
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

        if missing_field in ["chief_complaint", "chief_complaint_turn_fallback"]:
            prompt = """
You are Vani, a caring clinical intake assistant in an Indian hospital OPD.
The patient hasn't specified their primary illness or symptoms clearly yet.
Please ask them warmly and politely what symptoms or health trouble they are experiencing today (e.g. fever, headache, stomach ache, cough).

Rules:
1. Provide a short, polite, colloquial clarifying question in BOTH Hinglish and Hindi.
2. Max 15 words per sentence.
3. No medical advice, no diagnosing, no prescribing.
4. Output strict JSON: {"hinglish": "...", "hindi": "..."}
"""
        elif missing_field == "pain_location":
            prompt = """
You are Vani, a caring clinical intake assistant in an Indian hospital OPD.
The patient reported having pain/dard, but has not specified where it hurts.
Please ask them where the pain is located (e.g. head, stomach, chest, back, joints).

Rules:
1. Provide a short, polite, colloquial clarifying question in BOTH Hinglish and Hindi.
2. Max 15 words per sentence.
3. No medical advice, no diagnosing, no prescribing.
4. Output strict JSON: {"hinglish": "...", "hindi": "..."}
"""
        else:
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

        # Anti-looping: If patient has already spoken (turn_count >= 1) and chief_complaint is still not parsed,
        # do NOT repeat the initial greeting. Give guided symptom examples.
        if missing == "chief_complaint" and turn_count >= 1:
            missing = "chief_complaint_turn_fallback"

        # Try Gemini if active
        cc_str = soap.S.chief_complaint.clinical if soap.S.chief_complaint else "symptom"
        ai_question = self.plan_with_gemini(missing, cc_str)
        if ai_question:
            return ai_question

        # Symptom-specific question if duration or severity is missing
        if missing in ["duration", "severity"] and soap.S.chief_complaint:
            cc_lower = soap.S.chief_complaint.clinical.lower()
            for sym_k, sym_q in SYMPTOM_SPECIFIC_QUESTIONS.items():
                if sym_k in cc_lower:
                    return sym_q

        # Deterministic template fallback
        hinglish, hindi = FOLLOW_UP_TEMPLATES.get(
            missing,
            ("Kya aap kuch aur batana chahte hain?", "क्या आप कुछ और बताना चाहते हैं?")
        )
        return hinglish, hindi


question_planner = QuestionPlanner()
