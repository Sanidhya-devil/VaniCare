"""
Colloquial Vernacular Symptom Mapper.
Resolves Hindi/Hinglish symptom descriptions to standardized English clinical terms
and flags ambiguous terms requiring conversational follow-up questions.
"""

import json
import re
from pathlib import Path
from typing import Dict, Any, Optional, List
from app.models import ClinicalTerm

LEXICON_FILE = Path(__file__).parent / "lexicon.json"

ANATOMICAL_PAIN_RULES = [
    {
        "clinical": "Headache",
        "hinglish": "sar dard",
        "body_terms": ["सर", "सिर", "माथा", "sar", "sir", "head", "forehead", "maatha"],
        "pain_terms": ["दर्द", "दुख", "भारी", "dard", "pain", "ache", "takleef", "heavy", "bhaari"]
    },
    {
        "clinical": "Ear Pain / Otalgia",
        "hinglish": "kaan dard",
        "body_terms": ["कान", "kaan", "ear", "ears"],
        "pain_terms": ["दर्द", "दुख", "dard", "pain", "ache", "takleef"]
    },
    {
        "clinical": "Dental Pain / Toothache",
        "hinglish": "daant dard",
        "body_terms": ["दांत", "दाँत", "मसूड़ा", "मसूड़े", "daant", "dant", "tooth", "teeth", "gum", "gums"],
        "pain_terms": ["दर्द", "दुख", "dard", "pain", "ache", "takleef"]
    },
    {
        "clinical": "Eye Pain / Ocular Discomfort",
        "hinglish": "aankh mein dard",
        "body_terms": ["आंख", "आँख", "आंखों", "aankh", "aankhon", "eye", "eyes"],
        "pain_terms": ["दर्द", "जलन", "भारीपन", "dard", "pain", "burning", "ache", "takleef"]
    },
    {
        "clinical": "Abdominal Pain",
        "hinglish": "pet dard",
        "body_terms": ["पेट", "pet", "stomach", "belly", "abdomen", "tummy"],
        "pain_terms": ["दर्द", "मरोड़", "ऐंठन", "dard", "pain", "cramp", "ache", "takleef"]
    },
    {
        "clinical": "Acute Chest Tightness",
        "hinglish": "chhati mein dard",
        "body_terms": ["छाती", "सीने", "सीना", "chhati", "seena", "seene", "chest"],
        "pain_terms": ["दर्द", "भारीपन", "जकड़न", "दबाव", "dard", "pain", "tightness", "pressure", "angina"]
    },
    {
        "clinical": "Sore Throat / Pharyngitis",
        "hinglish": "gale mein dard",
        "body_terms": ["गला", "गले", "gala", "gale", "throat"],
        "pain_terms": ["दर्द", "खराश", "छिलन", "सूजन", "dard", "pain", "sore", "irritation", "takleef"]
    },
    {
        "clinical": "Back Pain / Lumbago",
        "hinglish": "kamar dard",
        "body_terms": ["कमर", "पीठ", "रीढ़", "kamar", "peeth", "back", "spine"],
        "pain_terms": ["दर्द", "दुख", "खिंचाव", "अकड़न", "dard", "pain", "ache", "spasm", "stiffness"]
    },
    {
        "clinical": "Hand Pain / Arthralgia",
        "hinglish": "haath mein dard",
        "body_terms": ["हाथ", "हाथों", "कलाई", "बांह", "अंगुली", "अंगुलियों", "haath", "hath", "hand", "hands", "arm", "arms", "wrist", "finger"],
        "pain_terms": ["दर्द", "दुख", "सूजन", "चोट", "dard", "pain", "ache", "injury", "swelling", "takleef"]
    },
    {
        "clinical": "Leg Pain / Lower Extremity Pain",
        "hinglish": "pair mein dard",
        "body_terms": ["पैर", "पैरों", "टांग", "टांगों", "घुटना", "घुटने", "pair", "taang", "leg", "legs", "knee", "knees", "foot", "feet"],
        "pain_terms": ["दर्द", "दुख", "सूजन", "चोट", "dard", "pain", "ache", "takleef"]
    },
    {
        "clinical": "Joint Pain / Arthralgia",
        "hinglish": "jodon mein dard",
        "body_terms": ["जोड़", "जोड़ों", "jod", "jodon", "joint", "joints"],
        "pain_terms": ["दर्द", "दुख", "सूजन", "अकड़न", "dard", "pain", "ache", "stiffness"]
    },
    {
        "clinical": "Generalized Body Ache / Myalgia",
        "hinglish": "badan dard",
        "body_terms": ["बदन", "शरीर", "badan", "sharir", "body"],
        "pain_terms": ["दर्द", "दुख", "टूटना", "dard", "pain", "ache"]
    }
]


def normalize_punctuation(text: str) -> str:
    """Replaces punctuation characters with spaces and normalizes whitespace."""
    if not text:
        return ""
    cleaned = re.sub(r'[,.।!?\-–—;:()\"\'\\/]', ' ', text)
    return re.sub(r'\s+', ' ', cleaned).strip()


class SymptomMapper:
    def __init__(self):
        self.lexicon: Dict[str, Dict[str, Any]] = {}
        self.load_lexicon()

    def load_lexicon(self):
        if LEXICON_FILE.exists():
            with open(LEXICON_FILE, "r", encoding="utf-8") as f:
                raw = json.load(f)
            self.lexicon = {}
            for k, entry in raw.items():
                self.lexicon[k.lower()] = entry
                hi = entry.get("hindi", "").strip().lower()
                if hi:
                    self.lexicon[hi] = entry

    def map_term(self, vernacular_term: str) -> Optional[ClinicalTerm]:
        """
        Maps a vernacular phrase (in either Devanagari Hindi or Hinglish) to a ClinicalTerm.
        """
        clean_key = vernacular_term.strip().lower()

        # Direct dictionary lookup
        if clean_key in self.lexicon:
            entry = self.lexicon[clean_key]
            return ClinicalTerm(
                clinical=entry["clinical"],
                hinglish=clean_key,
                original=f"{vernacular_term} ({entry.get('hindi', '')})",
                ambiguous=entry.get("ambiguous", False),
                needs_clarification=entry.get("ambiguous", False)
            )

        # Substring / partial match
        for key, entry in self.lexicon.items():
            if key in clean_key or clean_key in key:
                return ClinicalTerm(
                    clinical=entry["clinical"],
                    hinglish=key,
                    original=f"{vernacular_term} ({entry.get('hindi', '')})",
                    ambiguous=entry.get("ambiguous", False),
                    needs_clarification=entry.get("ambiguous", False)
                )

        return None

    def is_negated(self, text: str, match_start: int, match_end: int) -> bool:
        """
        Scans window around symptom match for clause-bounded negation (English, Hinglish and Devanagari).
        Uses punctuation and conjunction boundaries so negation on one symptom doesn't leak to another.
        """
        before_win = text[max(0, match_start - 35) : match_start].lower()
        after_win = text[match_end : min(len(text), match_end + 35)].lower()

        before_clause = re.split(r'[.,;!?\n]|(?:\b(?:but|lekin|parantu|aur|and|sirf|only|just|toh)\b)', before_win)[-1]
        after_clause = re.split(r'[.,;!?\n]|(?:\b(?:but|lekin|parantu|aur|and|sirf|only|just|toh)\b)', after_win)[0]

        # Preceding negation in same clause (e.g. "no fever", "don't have fever", "koi bukhar nahi")
        if re.search(r'\b(?:no|not|without|don\'?t\s+have|do\s+not\s+have|never\s+had|denies?|free\s+of|koi|kisi|कोई|किसी)\b', before_clause):
            return True
        # Following negation in same clause (e.g. "bukhar nahi", "बुखार नहीं है", "fever is not there")
        if re.search(r'^\s*(?:bhi\s+)?(?:nah?i\b|नहीं|is\s+not\b|not\s+there\b|nahi\s+hai\b)', after_clause):
            return True
        if re.search(r'(?:nah?i|नहीं)', after_clause):
            return True
        return False

    def scan_negated_symptoms(self, text: str) -> List[ClinicalTerm]:
        """
        Scans an entire transcript for symptoms that were explicitly NEGATED (e.g. 'no fever', 'bukhar nahi').
        """
        lower_text = text.lower()
        norm_text = normalize_punctuation(lower_text)
        sorted_keys = sorted(self.lexicon.keys(), key=len, reverse=True)
        negated_items = []

        for key in sorted_keys:
            idx = 0
            while True:
                start = lower_text.find(key, idx)
                if start == -1:
                    break
                end = start + len(key)
                overlap = any(not (end <= s or start >= e) for s, e, _ in negated_items)
                if not overlap and self.is_negated(lower_text, start, end):
                    term = self.map_term(key)
                    if term:
                        negated_items.append((start, end, term))
                idx = start + 1

        seen = set()
        results: List[ClinicalTerm] = []
        for _, _, term in negated_items:
            if term.clinical not in seen:
                seen.add(term.clinical)
                results.append(term)
        return results

    def scan_symptoms(self, text: str) -> List[ClinicalTerm]:
        """
        Scans an entire transcript for known vernacular symptoms in order of utterance.
        Robustly supports punctuation variations (commas/periods from ASR), anatomical combinations,
        and localized pain patterns.
        """
        lower_text = text.lower()
        norm_text = normalize_punctuation(lower_text)

        # Sort keys by length descending to prioritize multi-word phrases over single words
        sorted_keys = sorted(self.lexicon.keys(), key=len, reverse=True)
        matched_items = []

        # 1. Direct Lexicon Scanning on raw text and punctuation-normalized text
        for key in sorted_keys:
            # Try raw lower_text first
            idx = 0
            while True:
                start = lower_text.find(key, idx)
                if start == -1:
                    break
                end = start + len(key)
                overlap = any(not (end <= s or start >= e) for s, e, _ in matched_items)
                if not overlap and not self.is_negated(lower_text, start, end):
                    term = self.map_term(key)
                    if term:
                        matched_items.append((start, end, term))
                idx = start + 1

            # Also try norm_text if not already found
            idx = 0
            while True:
                start = norm_text.find(key, idx)
                if start == -1:
                    break
                end = start + len(key)
                overlap = any(not (end <= s or start >= e) for s, e, _ in matched_items)
                if not overlap and not self.is_negated(norm_text, start, end):
                    term = self.map_term(key)
                    if term and not any(m[2].clinical == term.clinical for m in matched_items):
                        matched_items.append((start, end, term))
                idx = start + 1

        # 2. Composite Anatomical Pain Rule Engine
        # Handles colloquial multi-word phrasing e.g. "सर, दर्द", "सिर में बहुत तेज दर्द", "कान में दर्द"
        for rule in ANATOMICAL_PAIN_RULES:
            # Check if this clinical concept is already matched
            if any(m[2].clinical.lower() == rule["clinical"].lower() for m in matched_items):
                continue

            has_body = False
            earliest_body_pos = len(norm_text)
            for b in rule["body_terms"]:
                pos = norm_text.find(b)
                if pos != -1:
                    has_body = True
                    earliest_body_pos = min(earliest_body_pos, pos)

            has_pain = False
            earliest_pain_pos = len(norm_text)
            for p in rule["pain_terms"]:
                pos = norm_text.find(p)
                if pos != -1:
                    has_pain = True
                    earliest_pain_pos = min(earliest_pain_pos, pos)

            if has_body and has_pain:
                # Ensure the symptom is not negated
                min_pos = min(earliest_body_pos, earliest_pain_pos)
                max_pos = max(earliest_body_pos, earliest_pain_pos) + 5
                if not self.is_negated(norm_text, min_pos, max_pos):
                    term = ClinicalTerm(
                        clinical=rule["clinical"],
                        hinglish=rule["hinglish"],
                        original=text,
                        ambiguous=False,
                        needs_clarification=False
                    )
                    matched_items.append((min_pos, max_pos, term))

        # 3. Isolated Pain / Discomfort Fallback
        # If user explicitly said "दर्द हो रहा है" or "pain hai" without naming a body part yet
        if not matched_items:
            pain_keywords = ["दर्द", "dard", "pain", "दुख रहा", "पीड़ा", "तकलीफ", "takleef"]
            has_isolated_pain = any(p in norm_text for p in pain_keywords)
            if has_isolated_pain and not self.is_negated(norm_text, 0, len(norm_text)):
                matched_items.append((
                    0,
                    len(norm_text),
                    ClinicalTerm(
                        clinical="Generalized Pain / Discomfort",
                        hinglish="dard",
                        original=text,
                        ambiguous=True,
                        needs_clarification=True
                    )
                ))

        # Sort by appearance order in the transcript so the first spoken symptom is primary (chief complaint)
        matched_items.sort(key=lambda x: x[0])

        # Deduplicate terms by clinical designation while preserving first occurrence
        seen = set()
        results: List[ClinicalTerm] = []
        for _, _, term in matched_items:
            base_key = term.clinical.split('/')[0].strip().lower()
            if base_key not in seen and term.clinical not in seen:
                seen.add(base_key)
                seen.add(term.clinical)
                results.append(term)

        return results


symptom_mapper = SymptomMapper()
