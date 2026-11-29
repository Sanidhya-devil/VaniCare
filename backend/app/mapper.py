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
        Scans window around symptom match for negation (Hinglish and Devanagari).
        """
        after_win = text[match_end : min(len(text), match_end + 30)].lower()
        before_win = text[max(0, match_start - 30) : match_start].lower()

        # Direct negation following symptom (e.g. "dard nahi", "दर्द नहीं है")
        if re.search(r"^\s*(?:bhi\s+)?nah?i\b", after_win) or re.search(r"^\s*(?:भी\s+)?नहीं", after_win):
            return True
        # Preceding negation (e.g. "koi dard nahi", "कोई दर्द नहीं")
        if (re.search(r"\b(?:koi|kisi)\b", before_win) or re.search(r"(?:कोई|किसी)", before_win)) and (re.search(r"\bnah?i\b", after_win) or re.search(r"नहीं", after_win)):
            return True
        if re.search(r"\b(?:no|without)\b", before_win):
            return True
        return False

    def scan_symptoms(self, text: str) -> List[ClinicalTerm]:
        """
        Scans an entire transcript for known vernacular symptoms in order of utterance.
        """
        lower_text = text.lower()

        # Sort keys by length descending to prioritize multi-word phrases over single words (e.g. "sar dard" over "dard")
        sorted_keys = sorted(self.lexicon.keys(), key=len, reverse=True)
        matched_items = []

        for key in sorted_keys:
            idx = 0
            while True:
                start = lower_text.find(key, idx)
                if start == -1:
                    break
                end = start + len(key)
                # Avoid overlapping with any already matched longer span and check negation
                overlap = any(not (end <= s or start >= e) for s, e, _ in matched_items)
                if not overlap and not self.is_negated(lower_text, start, end):
                    term = self.map_term(key)
                    if term:
                        matched_items.append((start, end, term))
                idx = start + 1

        # Sort by appearance order in the transcript so the first spoken symptom is primary (chief complaint)
        matched_items.sort(key=lambda x: x[0])

        # Deduplicate terms by clinical designation while preserving first occurrence
        seen = set()
        results: List[ClinicalTerm] = []
        for _, _, term in matched_items:
            if term.clinical not in seen:
                seen.add(term.clinical)
                results.append(term)

        return results


symptom_mapper = SymptomMapper()
