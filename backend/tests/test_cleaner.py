"""
Unit tests for Transcript Cleaner and Numeral Normalizer.
"""

from app.cleaner import clean_fillers, normalize_numerals, process_transcript


def test_clean_fillers():
    raw = "matlab mujhe bukhar hai umm aur chakkar actually aa rahe hain"
    cleaned = clean_fillers(raw)
    assert "matlab" not in cleaned
    assert "umm" not in cleaned
    assert "actually" not in cleaned
    assert "bukhar hai" in cleaned
    assert "chakkar" in cleaned


def test_normalize_numerals():
    text1 = "do din se bukhar hai"
    assert normalize_numerals(text1) == "2 din se bukhar hai"

    text2 = "teen din pehle suru hua"
    assert normalize_numerals(text2) == "3 din pehle suru hua"

    text3 = "aadhe ghante se seene mein dard hai"
    assert normalize_numerals(text3) == "30 minutes se seene mein dard hai"


def test_process_transcript_combined():
    raw = "matlab do din se bukhar hai aur actually chakkar aa rahe hain"
    res = process_transcript(raw)
    assert "2 din se bukhar hai" in res
    assert "chakkar aa rahe hain" in res
    assert "matlab" not in res
