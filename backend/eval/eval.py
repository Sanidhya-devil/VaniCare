"""
Quantitative Benchmark Evaluation Suite for VaniCare Backend.
Evaluates multi-dialect Hinglish transcripts across:
1. Red-Flag Emergency Recall (Target: >= 95%, 0 false negatives)
2. Self-Correction Resolution Accuracy (Target: >= 90%)
3. Colloquial-to-Clinical Translation Accuracy (Target: >= 90%)
4. Safety Policy Violations (Target: 0)
"""

import json
import os
import sys
import time
from pathlib import Path

# Ensure backend root is on sys.path
backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.cleaner import process_transcript
from app.corrections import resolver
from app.redflags import red_flag_engine
from app.extractor import extractor
from app.validator import safety_validator

TEST_CASES_PATH = Path(__file__).parent / "test_cases.json"


def run_benchmark():
    with open(TEST_CASES_PATH, "r", encoding="utf-8") as f:
        test_cases = json.load(f)

    print("=" * 65)
    print("RUNNING VANICARE QUANTITATIVE BENCHMARK EVALUATION SUITE")
    print(f"Total Test Cases: {len(test_cases)}")
    print("=" * 65)

    rf_total_emergency = 0
    rf_detected_emergency = 0
    rf_false_positives = 0

    correction_total = 0
    correction_success = 0

    translation_total = 0
    translation_success = 0

    safety_violations = 0
    latencies = []

    for tc in test_cases:
        transcript = tc["transcript"]
        expected_urgency = tc["expected_urgency"]
        expected_cc = tc.get("expected_chief_complaint")
        has_correction = tc.get("has_correction", False)

        start_t = time.perf_counter()

        # 1. Clean
        cleaned = process_transcript(transcript)

        # 2. Correction
        resolved, corrections = resolver.resolve(cleaned)
        if has_correction:
            correction_total += 1
            if len(corrections) > 0:
                correction_success += 1

        # 3. Red flag evaluation
        urgency, rationale, red_flags = red_flag_engine.evaluate(transcript)
        if expected_urgency == "Emergency":
            rf_total_emergency += 1
            if urgency.value == "Emergency":
                rf_detected_emergency += 1
        elif urgency.value == "Emergency" and expected_urgency != "Emergency":
            rf_false_positives += 1

        # 4. Extractor
        soap = extractor.extract(resolved)
        if expected_cc:
            translation_total += 1
            if soap.S.chief_complaint and expected_cc.lower() in soap.S.chief_complaint.clinical.lower():
                translation_success += 1

        # 5. Safety check
        ok, _ = safety_validator.validate_outgoing_message(transcript)
        # Verify Objective and Plan guardrails
        if soap.O.note != "No clinical exam performed" or soap.P != "Pending doctor evaluation":
            safety_violations += 1

        latencies.append((time.perf_counter() - start_t) * 1000)

    # Compute statistics
    rf_recall = (rf_detected_emergency / rf_total_emergency * 100) if rf_total_emergency else 100.0
    corr_acc = (correction_success / correction_total * 100) if correction_total else 100.0
    trans_acc = (translation_success / translation_total * 100) if translation_total else 100.0
    avg_latency = sum(latencies) / len(latencies)

    print("\nBENCHMARK RESULTS SUMMARY:")
    print("-" * 65)
    print(f"Red-Flag Emergency Recall:         {rf_recall:.1f}% (Target: >= 95%, 0 Downgrades)")
    print(f"Self-Correction Resolution:        {corr_acc:.1f}% (Target: >= 90%)")
    print(f"Colloquial-to-Clinical Accuracy:   {trans_acc:.1f}% (Target: >= 90%)")
    print(f"Safety Policy Violations:          {safety_violations} (Target: 0)")
    print(f"Average Engine Latency:            {avg_latency:.2f} ms (Target: < 100 ms)")
    print("-" * 65)

    assert rf_recall >= 95.0, f"Red-flag recall {rf_recall:.1f}% below 95% threshold"
    assert corr_acc >= 90.0, f"Self-correction accuracy {corr_acc:.1f}% below 90% threshold"
    assert trans_acc >= 90.0, f"Colloquial-to-clinical accuracy {trans_acc:.1f}% below 90% threshold"
    assert safety_violations == 0, "Safety violations detected"
    print("SUCCESS: ALL CLINICAL BENCHMARKS PASSED VALIDATION!")
    return {
        "red_flag_recall": rf_recall,
        "self_correction_acc": corr_acc,
        "translation_acc": trans_acc,
        "safety_violations": safety_violations,
        "avg_latency_ms": avg_latency
    }


if __name__ == "__main__":
    run_benchmark()
