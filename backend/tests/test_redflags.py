"""
Unit tests for Red-Flag Engine, Negation Boundaries, and Monotonic Urgency Ratchet.
"""

from app.redflags import red_flag_engine
from app.models import UrgencyLevel


def test_cardiac_emergency_trigger():
    text = "Seene mein bahut bhaari pan aur thanda paseena aa raha hai"
    urgency, rationale, red_flags = red_flag_engine.evaluate(text)
    assert urgency == UrgencyLevel.EMERGENCY
    assert len(red_flags) > 0
    assert "Cardiac" in red_flags[0]


def test_breathing_emergency_trigger():
    text = "Bahut tez saans phool rahi hai aur dam ghut raha hai"
    urgency, rationale, red_flags = red_flag_engine.evaluate(text)
    assert urgency == UrgencyLevel.EMERGENCY
    assert len(red_flags) > 0


def test_negation_boundary():
    # 'nahi hai' should prevent false positive emergency
    text = "Seene mein dard nahi hai, sirf halka bukhar hai"
    urgency, rationale, red_flags = red_flag_engine.evaluate(text)
    assert urgency == UrgencyLevel.ROUTINE
    assert len(red_flags) == 0


def test_monotonic_ratchet():
    # Routine -> Urgent: Valid escalation
    u1 = red_flag_engine.ratchet_urgency(UrgencyLevel.ROUTINE, UrgencyLevel.URGENT)
    assert u1 == UrgencyLevel.URGENT

    # Urgent -> Emergency: Valid escalation
    u2 = red_flag_engine.ratchet_urgency(UrgencyLevel.URGENT, UrgencyLevel.EMERGENCY)
    assert u2 == UrgencyLevel.EMERGENCY

    # Emergency -> Routine: Strictly cannot downgrade!
    u3 = red_flag_engine.ratchet_urgency(UrgencyLevel.EMERGENCY, UrgencyLevel.ROUTINE)
    assert u3 == UrgencyLevel.EMERGENCY
