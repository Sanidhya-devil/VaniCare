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
        api_key = (os.environ.get("GEMINI_API_KEY") or os.environ.get("Gemini_api") or "").strip()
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
                    clinical=cc.get("clinical", "Symptom"),
                    original=cc.get("verbatim") or text,
                    hinglish=cc.get("hinglish") or "takleef",
                )
                # Spoken symptom becomes chief complaint
                soap.S.chief_complaint = term
                soap.S.associated_symptoms = [
                    s for s in soap.S.associated_symptoms if s.clinical.lower() != term.clinical.lower()
                ]

            # Merge associated symptoms
            for s in data.get("associated_symptoms", []):
                if s and s.get("clinical"):
                    term = ClinicalTerm(
                        clinical=s.get("clinical", ""),
                        original=s.get("verbatim") or text,
                        hinglish=s.get("hinglish") or "",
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

        # 1. Chief Complaint & Associated Symptoms (with negation awareness)
        negated_terms = symptom_mapper.scan_negated_symptoms(text)
        extracted_terms = symptom_mapper.scan_symptoms(text)

        # Handle explicit symptom denial / negation (e.g. "I have no fever", "bukhar nahi hai")
        if negated_terms:
            for neg_term in negated_terms:
                soap.S.associated_symptoms = [
                    s for s in soap.S.associated_symptoms if s.clinical.lower() != neg_term.clinical.lower()
                ]
                if soap.S.chief_complaint and soap.S.chief_complaint.clinical.lower() == neg_term.clinical.lower():
                    soap.S.chief_complaint = None

        # Check if patient states an exclusive symptom ("only headache") or additive symptom ("bhi", "also", "aur")
        is_exclusive = bool(re.search(r"\b(?:only|just|sirf|keval|सिर्फ|केवल)\b", lower_text))
        is_additive = bool(re.search(
            r"(?<![0-9A-Za-z_\u0900-\u097F])(?:bhi|also|too|aur|and|saath|भी|और|साथ)(?![0-9A-Za-z_\u0900-\u097F])",
            lower_text
        ))

        if extracted_terms:
            primary_term = extracted_terms[0]
            existing_cc = soap.S.chief_complaint
            is_stale_unconfirmed_fever = (
                existing_cc is not None
                and existing_cc.clinical.lower() == "fever"
                and not soap.S.duration
                and len(soap.S.associated_symptoms) == 0
                and not is_additive
                and not any(k in lower_text for k in ["fever", "bukhar", "pyrexia", "बुखार"])
            )

            if not existing_cc or is_exclusive or is_stale_unconfirmed_fever:
                if is_exclusive or is_stale_unconfirmed_fever:
                    old_clin = existing_cc.clinical.lower() if existing_cc else ""
                    soap.S.associated_symptoms = [
                        s for s in soap.S.associated_symptoms
                        if s.clinical.lower() not in [old_clin, primary_term.clinical.lower()]
                    ]
                    if is_stale_unconfirmed_fever and not re.search(r"\d+\s*(?:din|day|ghant|hour|haft|week)", lower_text):
                        soap.S.duration = ""

                soap.S.chief_complaint = primary_term
                for term in extracted_terms[1:]:
                    if not any(s.clinical.lower() == term.clinical.lower() for s in soap.S.associated_symptoms):
                        soap.S.associated_symptoms.append(term)
            else:
                # Preserve existing chief complaint & duration, appending new terms as associated symptoms
                for term in extracted_terms:
                    if term.clinical.lower() != existing_cc.clinical.lower() and not any(
                        s.clinical.lower() == term.clinical.lower() for s in soap.S.associated_symptoms
                    ):
                        soap.S.associated_symptoms.append(term)

            soap.S.associated_symptoms = [
                s for s in soap.S.associated_symptoms
                if s.clinical.lower() != soap.S.chief_complaint.clinical.lower()
            ]
        elif not soap.S.chief_complaint and soap.S.associated_symptoms:
            soap.S.chief_complaint = soap.S.associated_symptoms.pop(0)

        # 2. Duration Extraction (Supports Devanagari and Latin)
        devanagari_nums = {
            "एक": "1", "दो": "2", "तीन": "3", "चार": "4", "पांच": "5", "पाँच": "5",
            "१": "1", "२": "2", "३": "3", "४": "4", "५": "5", "६": "6", "७": "7", "८": "8", "९": "9"
        }
        dur_match = re.search(
            r"(\d+|एक|दो|तीन|चार|पांच|पाँच)\s*(दिन|din|days?|घंटे|घण्टे|ghante?|hours?|हफ्ते|hafte?|weeks?|महीने|mahine?|months?)",
            lower_text
        )
        if dur_match:
            raw_n = dur_match.group(1)
            unit = dur_match.group(2)
            n = devanagari_nums.get(raw_n, raw_n)
            if any(u in unit for u in ["ghant", "hour", "घंटे", "घण्टे"]):
                soap.S.duration = f"{n} hours"
            elif any(u in unit for u in ["haft", "week", "हफ्ते"]):
                soap.S.duration = f"{n} weeks"
            else:
                soap.S.duration = f"{n} days"

        # 3. Severity Extraction (Supports Devanagari and Latin)
        if any(w in lower_text for w in ["bahut tez", "severe", "crushing", "asahan", "बहुत तेज", "असहनीय", "गंभीर", "काफी तेज"]):
            soap.S.severity = "Severe"
        elif any(w in lower_text for w in ["thoda tez", "moderate", "theek theek", "मध्यम", "थोड़ा तेज"]):
            soap.S.severity = "Moderate"
        elif any(w in lower_text for w in ["halka", "halki", "mild", "thoda", "हल्का", "हल्की", "थोड़ा", "थोड़ी"]):
            soap.S.severity = "Mild"

        # 4. Medication Extraction
        med_matches = re.findall(
            r"\b(paracetamol|crocin|dolo|metformin|azithromycin|cetirizine|combiflam|bp ki goli|sugar ki goli|पैरासिटामोल|क्रोसिन|डोलो)\b",
            lower_text
        )
        for m in med_matches:
            capitalized = m.title()
            if capitalized not in soap.S.medications:
                soap.S.medications.append(capitalized)

        # 5. Allergies Extraction
        if any(w in lower_text for w in ["allergy nahi", "koi allergy nahi", "एलर्जी नहीं", "कोई एलर्जी नहीं"]):
            if "No known drug allergies" not in soap.S.allergies:
                soap.S.allergies.append("No known drug allergies")
        elif "allergy hai" in lower_text or "reaction" in lower_text or "एलर्जी है" in lower_text:
            allergy_match = re.search(r"(\w+)\s+(?:se\s+)?allergy", lower_text)
            if allergy_match:
                soap.S.allergies.append(f"{allergy_match.group(1).title()} allergy")

        # 6. Objective Vitals (Patient-reported, requires explicit temperature context & physiological range)
        temp_match = re.search(
            r"(?:temp(?:erature)?|fever|bukhar|बुखार|तापमान)\s*(?:is|hai|था|है|:)?\s*(\d{2,3}(?:\.\d)?)\s*(?:°\s*[fc]?|degree|डिग्री|f\b|c\b)?|(\d{2,3}(?:\.\d)?)\s*(?:°\s*[fc]?|degree|डिग्री|f\b|c\b)",
            lower_text
        )
        if temp_match:
            temp_val_str = temp_match.group(1) or temp_match.group(2)
            try:
                temp_num = float(temp_val_str)
            except (TypeError, ValueError):
                temp_num = None
            is_valid_f = temp_num is not None and 94.0 <= temp_num <= 108.0
            is_valid_c = temp_num is not None and 34.0 <= temp_num <= 43.0
            if is_valid_f or is_valid_c:
                unit = "°C" if (is_valid_c and ("c" in temp_match.group(0) or "celsius" in lower_text)) else "°F"
                soap.O.patient_reported_values["temperature"] = f"{temp_val_str}{unit}"
                soap.O.vitals_display = [f"Temp: {temp_val_str}{unit} (patient-reported)"]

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
