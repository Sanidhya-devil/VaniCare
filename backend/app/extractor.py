"""
Dual Structured Extractor:
- Mode 1: Cloud Google Gemini 1.5 Flash structured output extractor via `google-genai` (when GEMINI_API_KEY is configured).
- Mode 2: Built-in offline rule-based deterministic extractor ensuring 100% reliability with zero internet latency or API keys.
"""

import os
import re
import json
from typing import Dict, Any, List, Optional
from app.models import SOAPCard, Subjective, Objective, Assessment, ClinicalTerm, UrgencyLevel
from app.mapper import symptom_mapper
from app.redflags import red_flag_engine


class DualExtractor:
    """
    Hybrid extractor handling cloud Gemini JSON decoding and offline rule extraction.
    """

    def __init__(self):
        self.client = None
        self._current_key = None

    def _get_client(self):
        """
        Dynamically retrieves or initializes the Google GenAI client if GEMINI_API_KEY is configured.
        """
        api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not api_key:
            return None
        if self.client is None or self._current_key != api_key:
            try:
                from google import genai
                self.client = genai.Client(api_key=api_key)
                self._current_key = api_key
            except Exception as e:
                print(f"Gemini client initialization error: {e}")
                self.client = None
        return self.client

    def extract_with_gemini(self, text: str, current_soap: Optional[SOAPCard] = None) -> Optional[SOAPCard]:
        """
        Uses Google Gemini to extract structured clinical terms from Indian colloquial speech.
        """
        client = self._get_client()
        if not client:
            return None

        prompt = f"""
You are an expert clinical intake transcription assistant for Indian OPD clinics.
The patient spoke the following Hindi/Hinglish utterance:
"{text}"

Extract structured medical intake details into valid JSON with this exact schema:
{{
  "chief_complaint": {{
    "clinical": "Standard Medical Term (e.g., Pyrexia, Acute Pharyngitis, Dyspnea)",
    "hinglish": "Indian colloquial term (e.g., bukhar, gala kharab)",
    "verbatim": "Exact snippet from patient speech",
    "confidence": "ASR confidence between 0.80 and 0.99"
  }},
  "associated_symptoms": [
    {{
      "clinical": "Standard Medical Term",
      "hinglish": "colloquial term",
      "verbatim": "snippet",
      "confidence": "0.90"
    }}
  ],
  "duration": "e.g., 3 days, 2 hours, or null if unmentioned",
  "severity": "Mild | Moderate | Severe (or null)",
  "medications": ["Medication name taken"],
  "allergies": ["Known drug allergy"],
  "patient_reported_temp": "e.g., 102°F or null"
}}

Strict safety rules:
1. Do not diagnose diseases.
2. Do not recommend or prescribe medications.
3. Respond ONLY with valid JSON.
"""
        try:
            # Prefer fast flash models
            model_name = "gemini-2.0-flash"
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                )
            except Exception:
                # Fallback to gemini-1.5-flash
                response = client.models.generate_content(
                    model="gemini-1.5-flash",
                    contents=prompt,
                )

            raw_text = response.text.strip()
            # Strip markdown code fences if present
            if raw_text.startswith("```"):
                raw_text = re.sub(r"^```(?:json)?\s*", "", raw_text)
                raw_text = re.sub(r"\s*```$", "", raw_text)

            data = json.loads(raw_text)
            soap = current_soap or SOAPCard()

            # Merge chief complaint
            cc = data.get("chief_complaint")
            if cc and cc.get("clinical"):
                term = ClinicalTerm(
                    clinical=cc.get("clinical", "Fever"),
                    hinglish=cc.get("hinglish", "bukhar"),
                    verbatim=cc.get("verbatim", text),
                    confidence=float(cc.get("confidence", 0.95))
                )
                if not soap.S.chief_complaint:
                    soap.S.chief_complaint = term
                else:
                    if not any(s.clinical == term.clinical for s in soap.S.associated_symptoms):
                        soap.S.associated_symptoms.append(term)

            # Merge associated symptoms
            for s in data.get("associated_symptoms", []):
                if s and s.get("clinical"):
                    term = ClinicalTerm(
                        clinical=s.get("clinical", ""),
                        hinglish=s.get("hinglish", ""),
                        verbatim=s.get("verbatim", text),
                        confidence=float(s.get("confidence", 0.90))
                    )
                    if not any(x.clinical == term.clinical for x in soap.S.associated_symptoms):
                        soap.S.associated_symptoms.append(term)

            # Duration & Severity
            if data.get("duration") and (not soap.S.duration or soap.S.duration == "pending"):
                soap.S.duration = data.get("duration")
            if data.get("severity") and (not soap.S.severity or soap.S.severity == "pending"):
                soap.S.severity = data.get("severity")

            # Medications & Allergies
            for med in data.get("medications", []):
                if med and med not in soap.S.medications:
                    soap.S.medications.append(med)
            for alg in data.get("allergies", []):
                if alg and alg not in soap.S.allergies:
                    soap.S.allergies.append(alg)

            # Temperature
            if data.get("patient_reported_temp"):
                soap.O.patient_reported_values["temperature"] = data.get("patient_reported_temp")
                soap.O.vitals_display = [f"Temp: {data.get('patient_reported_temp')} (reported)"]

            # Always run deterministic red flag engine on raw patient speech for safety
            urgency, rationale, red_flags = red_flag_engine.evaluate(text)
            soap.A.urgency = red_flag_engine.ratchet_urgency(soap.A.urgency, urgency)
            soap.A.reason = rationale
            if red_flags:
                soap.A.red_flags.extend([rf for rf in red_flags if rf not in soap.A.red_flags])

            soap.O.note = "No clinical exam performed"
            soap.P = "Pending doctor evaluation"
            return soap
        except Exception as e:
            print(f"Gemini extraction processing error: {e}")
            return None

    def extract_offline(self, text: str, current_soap: Optional[SOAPCard] = None) -> SOAPCard:
        """
        High-performance deterministic rule extractor matching Indian vernacular expressions.
        """
        soap = current_soap or SOAPCard()
        lower_text = text.lower()

        # 1. Chief Complaint & Associated Symptoms
        extracted_terms = symptom_mapper.scan_symptoms(text)
        if extracted_terms:
            if not soap.S.chief_complaint:
                soap.S.chief_complaint = extracted_terms[0]
                if len(extracted_terms) > 1:
                    soap.S.associated_symptoms.extend(extracted_terms[1:])
            else:
                for term in extracted_terms:
                    if term.clinical != soap.S.chief_complaint.clinical:
                        if not any(s.clinical == term.clinical for s in soap.S.associated_symptoms):
                            soap.S.associated_symptoms.append(term)

        # 2. Duration Extraction
        dur_match = re.search(
            r"(\d+\s*(?:din|days?|ghante?|hours?|hafte?|weeks?|mahine?|months?))",
            lower_text
        )
        if dur_match:
            raw_dur = dur_match.group(1)
            # Standardize e.g. "3 din" -> "3 days"
            num_match = re.search(r"\d+", raw_dur)
            if num_match:
                n = num_match.group(0)
                if "ghant" in raw_dur or "hour" in raw_dur:
                    soap.S.duration = f"{n} hours"
                elif "haft" in raw_dur or "week" in raw_dur:
                    soap.S.duration = f"{n} weeks"
                else:
                    soap.S.duration = f"{n} days"

        # 3. Severity Extraction
        if any(w in lower_text for w in ["bahut tez", "severe", "crushing", "asahan"]):
            soap.S.severity = "Severe"
        elif any(w in lower_text for w in ["thoda tez", "moderate", "theek theek"]):
            soap.S.severity = "Moderate"
        elif any(w in lower_text for w in ["halka", "mild", "thoda"]):
            soap.S.severity = "Mild"

        # 4. Medication Extraction
        med_matches = re.findall(
            r"\b(paracetamol|crocin|dolo|metformin|azithromycin|cetirizine|combiflam|bp ki goli|sugar ki goli)\b",
            lower_text
        )
        for m in med_matches:
            capitalized = m.title()
            if capitalized not in soap.S.medications:
                soap.S.medications.append(capitalized)

        # 5. Allergies Extraction
        if "allergy nahi" in lower_text or "koi allergy nahi" in lower_text:
            if "No known drug allergies" not in soap.S.allergies:
                soap.S.allergies.append("No known drug allergies")
        elif "allergy hai" in lower_text or "reaction" in lower_text:
            allergy_match = re.search(r"(\w+)\s+se\s+allergy", lower_text)
            if allergy_match:
                soap.S.allergies.append(f"{allergy_match.group(1).title()} allergy")

        # 6. Objective Vitals (Patient-reported)
        temp_match = re.search(r"(\d{2,3}(?:\.\d)?)\s*(?:degree|°|\b|f\b)", lower_text)
        if temp_match:
            temp_val = temp_match.group(1)
            soap.O.patient_reported_values["temperature"] = f"{temp_val}°F"
            soap.O.vitals_display = [f"Temp: {temp_val}°F (patient-reported)"]

        # 7. Red-Flag & Assessment Urgency
        urgency, rationale, red_flags = red_flag_engine.evaluate(text)
        soap.A.urgency = red_flag_engine.ratchet_urgency(soap.A.urgency, urgency)
        soap.A.reason = rationale
        if red_flags:
            soap.A.red_flags.extend([rf for rf in red_flags if rf not in soap.A.red_flags])

        # Enforce Guardrails
        soap.O.note = "No clinical exam performed"
        soap.P = "Pending doctor evaluation"

        return soap

    def extract(self, text: str, current_soap: Optional[SOAPCard] = None) -> SOAPCard:
        """
        Primary extractor entrypoint: uses Gemini if available, else offline rule engine.
        """
        client = self._get_client()
        if client:
            try:
                gemini_soap = self.extract_with_gemini(text, current_soap)
                if gemini_soap:
                    return gemini_soap
            except Exception as e:
                print(f"Gemini extraction fallback: {e}")

        # Built-in offline fallback is guaranteed to succeed with zero latency
        return self.extract_offline(text, current_soap)


extractor = DualExtractor()
