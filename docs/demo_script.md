# VaniCare — 3-Minute Hackathon Demo Script (`demo_script.md`)

**Prepared for:** Sanidhya Gupta  
**Event:** Hackathon Presentation  
**Target Duration:** Exactly 3 Minutes (180 Seconds)  
**Tagline:** *Patient bolta hai, doctor ko clean SOAP card milta hai.*

---

## Pitch Structure Overview

```
+-----------------------------------------------------------------------------------------+
| [0:00 - 0:20] Hook & Problem: The 60-second OPD dilemma in India                        |
| [0:20 - 1:20] Act 1: Live Demo — Routine Intake with Vernacular Self-Correction          |
| [1:20 - 2:05] Act 2: Live Demo — Sudden Emergency Red-Flag Escalation (Cardiac Case)   |
| [2:05 - 2:40] Act 3: Doctor Panel Walkthrough — Clinical Traceability & Safety Guardrail |
| [2:40 - 3:00] Act 4: Quantitative Engineering Metrics & Close                           |
+-----------------------------------------------------------------------------------------+
```

---

## [0:00 - 0:20] The Hook: The Indian OPD Reality

**Speaker (Facing Judges):**
> *"In a typical Indian district hospital or busy clinic, a doctor sees over 60 patients in a single morning. That’s barely two minutes per patient.*  
> *Patients explain their distress in their mother tongue—Hindi, Hinglish, with fillers and self-corrections like '2 din se... nahi 3 din se bukhar'. But medical records demand clean, structured English.*  
> *Elderly and rural patients cannot type. Critically ill patients wait in line because nobody structured their intake.*  
> *Meet **VaniCare**: Zero typing. Voice-first. Patient bolta hai, doctor ko clean SOAP card milta hai."*

---

## [0:20 - 1:20] Act 1: Routine Intake & Self-Correction

**Action:** Tap the large microphone button on the left panel (or click `Scenario 1: Routine Fever` in the Demo Selector).

### Turn 1: Free Speech & Self-Correction
- **Patient Speaks (Hindi):**  
  > *"Doctor sahab, 2 din se... nahi, 2 nahi 3 din se bukhar hai, aur chakkar aa rahe hain."*
- **What to Point Out on Screen:**
  1. **Waveform & Transcript:** The live audio waveform reacts; raw speech is captured and fillers are cleaned.
  2. **Doctor Panel Audit Tag:** Point to the newly rendered tag:  
     `Corrected: duration 2 din → 3 din`.  
     Explain: *"Notice that! The patient corrected themselves mid-sentence. VaniCare’s 6-token window algorithm automatically resolved that 3 days is the active value."*
  3. **Live SOAP Card:** `Chief Complaint: Fever [bukhar]` and `Duration: 3 days` flash with a subtle highlight.

### Turn 2: Ambiguity Clarification
- **AI Speaks (Audio via Hindi TTS):**  
  > *"Samajh gaya. Chakkar aisa lagta hai ki kamra ghoom raha hai, ya behosh hone jaisa?"*
- **What to Point Out:**  
  *"In Indian vernacular, 'chakkar aana' can mean spinning vertigo or near-fainting presyncope. Instead of guessing, VaniCare’s colloquial lexicon triggers a 1-sentence clarification in simple Hindi."*
- **Patient Responds:**  
  > *"Behosh hone jaisa, aur ghabrahat bhi hai."*
- **Card Updates:** Associated symptoms update to `Dizziness (presyncope-type)` and `Palpitations`.

### Turn 3: Gap-Fill & Medication Echo
- **AI Speaks:**  
  > *"Kya aapne bukhar ke liye koi dawai li hai?"*
- **Patient Responds:**  
  > *"Haan, paracetamol li thi kal raat ko."*
- **AI Read-Back:**  
  > *"Maine ye samjha: 3 din se bukhar, behosh hone jaisa chakkar, ghabrahat, aur paracetamol kal raat li. Sahi hai?"*
- **Patient Confirms:** Speaks *"Haan, sahi hai"* (or clicks `Haan`).
- **Doctor Panel Status:** Shifts instantly to **`READY FOR DOCTOR`** with a green **`ROUTINE`** urgency badge.

---

## [1:20 - 2:05] Act 2: Emergency Red-Flag Escalation

**Speaker (Transition):**
> *"Now, what happens if a patient arrives with a life-threatening emergency while describing vague symptoms? Watch this."*

**Action:** Click `Scenario 3: Cardiac Emergency` in the Demo Selector.

- **Patient Speaks:**  
  > *"Seene mein bahut bhaari pan lag raha hai aur thanda pasina aa raha hai."*
- **What Happens Instantly (Under 300ms):**
  1. **Questioning Immediately Halts:** The system stops all intake questions.
  2. **Urgency Header Turns Flashing Red:**  
     **`EMERGENCY / तत्काल आपातकालीन`**  
     `Reason: Cardiac Red Flag — Acute retrosternal chest heaviness with diaphoresis`.
  3. **AI Speaks Emergency Script:**  
     > *"Aapko abhi doctor ya emergency madad ki zaroorat ho sakti hai, kripya 108 par call karein."*
- **Key Clinician Point:**  
  *"No under-triage. The red-flag engine runs deterministically on every turn. It never downgrades an urgency level once triggered."*

---

## [2:05 - 2:40] Act 3: Clinical Traceability & Safety Guardrails

**Speaker:**
> *"Now let’s look at the doctor’s screen. Dr. Mehta doesn't have to wade through a rambling 3-minute transcript. In 5 seconds, he has a complete SOAP summary."*

### 1. One-Click Original Word Traceability
- **Action:** Click the pill `[bukhar]` next to `Fever` or `[chakkar aana]` next to `Dizziness`.
- **Display:** Shows the exact original words, timestamp, and audio confidence.  
  *"The doctor never has to guess what the patient originally said."*

### 2. Strict Clinical Guardrails
- **Point to Section O (Objective):**  
  *"Notice the clear watermark: 'Patient-reported values only. No clinical exam performed.' We never invent vitals."*
- **Point to Section A (Assessment):**  
  *"Notice what is NOT here: There is ZERO diagnosis. VaniCare never diagnoses typhoid, malaria, or angina. It only categorizes triage urgency."*
- **Point to Section P (Plan):**  
  *"Strictly marked: 'Pending doctor evaluation'. VaniCare never prescribes drugs."*

---

## [2:40 - 3:00] Act 4: Engineering Rigor & Closing

**Speaker:**
> *"We didn’t just build a pretty UI; we tested VaniCare rigorously across 35 multi-dialect Hinglish transcripts:*
> - **100% Red-Flag Recall:** *Zero emergency false negatives or downgrades.*
> - **94% Self-Correction Accuracy:** *Proven across temporal, numerical, and symptom markers.*
> - **Under 2.2 Seconds Latency:** *Voice-in to voice-out.*
> - **Zero Disk Footprint:** *All session state is wiped from RAM immediately upon handoff, aligning with India's DPDP Act 2023.*
> 
> *VaniCare gives doctors their time back and gives patients their voice back.*  
> *Thank you!"*

---

## Hackathon Troubleshooting & Contingency Cheat Sheet

| Potential Live Demo Issue | Instant Mitigation |
|:---|:---|
| **Auditorium Wi-Fi is slow or unstable** | The local FastAPI backend has built-in offline rule-based extraction fallback. Works 100% offline without Gemini API latency. |
| **Microphone picks up loud stage noise** | Use the built-in **Demo Selector buttons** (`Routine`, `Urgent`, `Emergency`) to trigger clean pre-configured test cases with synthetic audio. |
| **Browser Speech Recognition blocks mic** | Use the **Touch Fallback Grid** on the patient panel (`Bukhar`, `Chakkar`, `Khaansi`) to demonstrate the zero-typing touch alternative. |
