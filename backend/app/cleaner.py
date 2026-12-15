"""
Transcript Cleaner and Hindi Numeral Normalizer.
Strips conversational fillers and standardizes Indian colloquial numeral words into digits.
"""

import re
from typing import Dict, List, Tuple

# Filler tokens common in colloquial Hindi and Hinglish
FILLER_WORDS = [
    r"\bmatlab\b",
    r"\bumm+\b",
    r"\buh+\b",
    r"\bwoh\b",
    r"\bwo\b",
    r"\bactually\b",
    r"\bbasically\b",
    r"\byaani\b",
    r"\bto\s+matlab\b",
    r"\bmatlab\s+ki\b",
    r"\btoh\b",
    r"\bhaan\s+toh\b",
    r"\barre\b",
    r"\bbhai\b",
]

# Mapping of Hindi/Hinglish numeral words to standardized numbers
NUMERAL_MAP: Dict[str, str] = {
    "ek": "1",
    "do": "2",
    "teen": "3",
    "tin": "3",
    "chaar": "4",
    "char": "4",
    "paanch": "5",
    "panch": "5",
    "chheh": "6",
    "che": "6",
    "saat": "7",
    "sat": "7",
    "aath": "8",
    "ath": "8",
    "nau": "9",
    "das": "10",
    "gyaarah": "11",
    "baarah": "12",
    "pandrah": "15",
    "bees": "20",
    "pachees": "25",
    "tees": "30",
    "chaalis": "40",
    "pachaas": "50",
    "aadha ghanta": "30 minutes",
    "aadhe ghante": "30 minutes",
    "derh ghanta": "1.5 hours",
    "parson": "2 days ago",
    "tarson": "3 days ago",
    "kal": "yesterday",
}


def clean_fillers(text: str) -> str:
    """
    Strips conversational fillers from the raw utterance while preserving clinical meaning.
    """
    if not text:
        return ""

    cleaned = text
    for pattern in FILLER_WORDS:
        cleaned = re.sub(pattern, " ", cleaned, flags=re.IGNORECASE)

    # Normalize multiple whitespaces
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def normalize_numerals(text: str) -> str:
    """
    Converts spelled-out Hindi/Hinglish numbers to digits.
    E.g. 'do din se' -> '2 din se', 'teen din' -> '3 din'.
    """
    if not text:
        return ""

    result = text
    # Sort keys by length descending to match multi-word phrases first ('aadhe ghante' before 'ghante')
    sorted_phrases = sorted(NUMERAL_MAP.keys(), key=len, reverse=True)

    for phrase in sorted_phrases:
        if phrase == "do":
            # Avoid rewriting English auxiliary verb "do" (e.g., "I do not have fever")
            def _replace_do(match):
                before = result[:match.start()].rstrip().lower()
                after = result[match.end():].lstrip().lower()
                if re.match(r"^(?:not|n['’]t|you|we|they|i|it|this|that|so|any)\b", after):
                    return match.group(0)
                if re.search(r"\b(?:i|you|we|they|to|what|how|why|can|could|should|would|will|please|did|does)$", before):
                    return match.group(0)
                return NUMERAL_MAP["do"]

            result = re.sub(r"\bdo\b", _replace_do, result, flags=re.IGNORECASE)
        else:
            pattern = r"\b" + re.escape(phrase) + r"\b"
            replacement = NUMERAL_MAP[phrase]
            result = re.sub(pattern, replacement, result, flags=re.IGNORECASE)

    return re.sub(r"\s+", " ", result).strip()


def process_transcript(raw_text: str) -> str:
    """
    Full pipeline: strips conversational fillers and normalizes numerals.
    """
    cleaned = clean_fillers(raw_text)
    normalized = normalize_numerals(cleaned)
    return normalized
