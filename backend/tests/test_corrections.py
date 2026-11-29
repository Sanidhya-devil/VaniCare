"""
Unit tests for 6-Token Window Self-Correction Resolver.
"""

from app.corrections import resolver


def test_duration_correction():
    utterance = "2 din se... nahi 3 din se bukhar hai"
    resolved, corrections = resolver.resolve(utterance)

    assert len(corrections) > 0
    assert corrections[0].field == "duration"
    assert "2 din" in corrections[0].from_val
    assert "3 din" in corrections[0].to_val
    assert "3 din se bukhar hai" in resolved


def test_no_correction():
    utterance = "3 din se bukhar hai aur sar dard hai"
    resolved, corrections = resolver.resolve(utterance)
    assert len(corrections) == 0
    assert resolved == utterance


def test_number_correction():
    utterance = "2 nahi 3 din ho gaye"
    resolved, corrections = resolver.resolve(utterance)
    assert len(corrections) > 0
    assert corrections[0].from_val == "2"
    assert corrections[0].to_val == "3"
