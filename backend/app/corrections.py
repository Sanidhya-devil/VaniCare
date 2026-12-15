"""
6-Token Window Self-Correction Resolver.
Detects correction markers ('nahi', 'nahin', 'ruko', 'sorry', 'galat', 'actually')
and resolves invalidated entities with newly asserted values.
"""

import time
import re
from typing import List, Optional, Tuple
from app.models import Correction

# Markers that indicate a mid-sentence correction (Latin + Devanagari)
CORRECTION_MARKERS = [
    "nahi",
    "nahin",
    "ruko",
    "sorry",
    "galat",
    "actually",
    "matlab",
    "parso nahi",
    "nahi nahi",
    "नहीं",
    "गलत",
    "रुको",
]

# Patterns for extractable fields (duration, severity, symptom)
DURATION_PATTERN = re.compile(
    r"(\d+\s*(?:din|days?|ghante?|hours?|hafte?|weeks?|mahine?|months?|दिन|घंटे|घण्टे|हफ्ते|महीने))",
    re.IGNORECASE
)


class SelfCorrectionResolver:
    """
    Sliding token window algorithm to resolve verbal mid-sentence corrections.
    """

    def __init__(self, window_size: int = 6):
        self.window_size = window_size

    def find_correction_marker(self, tokens: List[str]) -> Optional[int]:
        """
        Locates the index of the first correction marker in the token list.
        """
        for i, token in enumerate(tokens):
            clean_tok = re.sub(r"[^\w\u0900-\u097F]", "", token.lower())
            if clean_tok in CORRECTION_MARKERS:
                return i
        return None

    def resolve(self, text: str) -> Tuple[str, List[Correction]]:
        """
        Analyzes an utterance for self-corrections.
        Returns:
            resolved_text: Cleaned text with corrected values active
            corrections: List of Correction objects documenting the audit diff
        """
        tokens = text.split()
        marker_idx = self.find_correction_marker(tokens)

        if marker_idx is None:
            return text, []

        corrections: List[Correction] = []

        # Define 6-token window before and after marker
        start_before = max(0, marker_idx - self.window_size)
        window_before = " ".join(tokens[start_before:marker_idx])

        end_after = min(len(tokens), marker_idx + 1 + self.window_size)
        window_after = " ".join(tokens[marker_idx + 1:end_after])

        # Check for duration corrections (e.g. '2 din' -> '3 din')
        match_before = DURATION_PATTERN.findall(window_before)
        match_after = DURATION_PATTERN.findall(window_after)

        if match_before and match_after:
            from_val = match_before[-1]
            to_val = match_after[0]

            if from_val != to_val:
                cor = Correction(
                    field="duration",
                    from_val=from_val,
                    to_val=to_val,
                    timestamp=time.time(),
                    reason=f"Patient corrected duration from {from_val} to {to_val}"
                )
                corrections.append(cor)

                # Replace the obsolete before-marker duration & marker while preserving surrounding symptoms
                prefix_clean = DURATION_PATTERN.sub("", window_before)
                prefix_clean = re.sub(r"(?<![0-9A-Za-z_\u0900-\u097F])(?:se|से)(?![0-9A-Za-z_\u0900-\u097F])", "", prefix_clean, flags=re.IGNORECASE)
                prefix_clean = re.sub(r"\.{2,}", " ", prefix_clean)
                prefix_tokens = [t for t in prefix_clean.split() if t.strip()]
                resolved_tokens = tokens[:start_before] + prefix_tokens + tokens[marker_idx + 1:]
                resolved_text = " ".join(resolved_tokens)
                for m in CORRECTION_MARKERS:
                    resolved_text = re.sub(
                        r"(?<![0-9A-Za-z_\u0900-\u097F])" + re.escape(m) + r"(?![0-9A-Za-z_\u0900-\u097F])",
                        "",
                        resolved_text,
                        flags=re.IGNORECASE,
                    )
                resolved_text = re.sub(r"\s+", " ", resolved_text).strip()
                return resolved_text, corrections

        # General number correction: e.g. "2 nahi 3 din"
        num_before = re.findall(r"\b(\d+)\b", window_before)
        num_after = re.findall(r"\b(\d+)\b", window_after)

        if num_before and num_after and num_before[-1] != num_after[0]:
            from_n = num_before[-1]
            to_n = num_after[0]
            cor = Correction(
                field="number",
                from_val=from_n,
                to_val=to_n,
                timestamp=time.time(),
                reason=f"Self-correction resolved: {from_n} -> {to_n}"
            )
            corrections.append(cor)

            prefix_clean = re.sub(r"\b" + re.escape(from_n) + r"\b", "", window_before)
            prefix_clean = re.sub(r"\.{2,}", " ", prefix_clean)
            prefix_tokens = [t for t in prefix_clean.split() if t.strip()]
            resolved_tokens = tokens[:start_before] + prefix_tokens + tokens[marker_idx + 1:]
            resolved_text = re.sub(r"\s+", " ", " ".join(resolved_tokens)).strip()
            return resolved_text, corrections

        return text, corrections


resolver = SelfCorrectionResolver(window_size=6)
