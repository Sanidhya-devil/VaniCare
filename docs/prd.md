# VaniCare — Product Requirements Document (PRD)

**Prepared for:** Sanidhya Gupta  
**Date:** 27 November 2026  
**Version:** 1.0 (Hackathon Prototype)  
**Tagline:** *Patient bolta hai, doctor ko clean SOAP card milta hai.*

---

## 1. Overview

VaniCare is a zero-typing, voice-first intake and triage assistant built specifically for Indian outpatient clinics (OPDs), government hospitals, and community healthcare centres. 

A patient speaks freely in Hindi, Hinglish, or English—naturally using conversational fillers (*"matlab"*, *"umm"*, *"woh"*) and mid-sentence self-corrections (*"2 din se... nahi, 3 din se"*). The AI engages in a concise, warm 2–3 turn voice conversation in the patient's language to clarify ambiguous terms and fill missing critical details, evaluates every turn for life-threatening emergency red flags, and constructs a clean, structured English SOAP (Subjective, Objective, Assessment, Plan) clinical note for the attending physician in real time, tagged with an urgency badge (**Routine**, **Urgent**, or **Emergency**).

> [!IMPORTANT]
> **Core Clinical Safety Boundary:**  
> VaniCare is strictly an **intake support and triage prioritization tool**. It **never diagnoses**, **never prescribes medications**, and **never replaces physician clinical judgement**.

---

## 2. Problem Statement

1. **Linguistic & Communication Divide:** Patients in Indian OPDs describe symptoms in their native tongue or colloquial Hinglish (*"chakkar aana"*, *"ghabrahat"*, *"seene mein bhaari pan"*, *"pet mein jalan"*). In contrast, hospital information systems (HIS), electronic health records (EHR), and clinical documentation are exclusively maintained in formal English.
2. **Exclusion of Vulnerable Demographics:** Elderly patients, first-time smartphone users, and low-literacy citizens find digital forms and English typing interfaces intimidating or impossible to use, excluding the very populations with the highest disease burden.
3. **Physician Time Poverty & Incomplete Case Histories:** Doctors in Indian public and private OPDs see 60–100+ patients per day, spending an average of 2–3 minutes per consultation. Crucial clinical details—such as precise symptom duration, pain severity, current medications, drug allergies, and past history—are frequently missed during brief verbal interviews.
4. **Delayed Emergency Triage:** Critically ill patients experiencing silent myocardial infarctions, acute respiratory distress, or stroke symptoms wait in routine OPD queues because intake is unstructured and unprioritized.

---

## 3. Goals and Non-Goals

### Goals
1. **Zero-Typing Voice Intake:** Allow patients to complete outpatient clinical intake entirely through voice with zero typing or complex form navigation.
2. **Accurate Structured English SOAP Card:** Translate and synthesize colloquial Indian speech into a standardized English SOAP note before the doctor begins the consultation.
3. **Robust Interpretation of Indian Speech Patterns:** Naturally process code-switching (Hindi + English), conversational filler words, self-corrections, and vernacular symptom terminology.
4. **High-Recall Emergency Red-Flag Triage:** Detect medical emergencies deterministically on every conversational turn, halting intake and escalating immediately with zero under-triage.
5. **Patient Consent & Verification:** Keep the patient in complete control through an explicit, warm read-back summary in their own language before final physician handoff.
6. **Clinical Traceability:** Provide physicians with one-click transparency showing the patient's exact original vernacular wording alongside translated clinical terms.

### Non-Goals
- **No Diagnostic Reasoning:** VaniCare will not offer differential diagnoses or disease conclusions.
- **No Drug Prescribing or Therapy Advice:** VaniCare will never recommend medicines, dosages, or treatments.
- **No Clinical Examination or Sensor Device Integration (v1):** Physical vitals are patient-reported only; no direct hardware integration in the prototype.
- **No EHR/HIS Write-back (v1):** Operates standalone; integration with ABDM/FHIR is reserved for future versions.
- **No Persistent PII Storage (v1):** Operates on in-memory ephemeral sessions; zero patient health data is retained after consultation handoff.
- **No 22-Language Coverage (v1):** Prototype focuses on Hindi, Hinglish, and Indian English.

---

## 4. Users and Personas

```mermaid
graph LR
    P[Persona 1: Patient Sunita<br/>Voice-First, Hindi/Hinglish] -->|Speaks into Tablet| VC((VaniCare))
    VC -->|Clean SOAP + Urgency| D[Persona 2: Doctor Dr. Mehta<br/>60+ OPD Patients/Day]
    S[Persona 3: Clinic Staff<br/>Receptionist/Nurse] -->|Assists & Launches| VC
```

### Persona 1: Patient (Primary)
- **Profile:** Sunita Devi, 58 years old, homemaker from a peri-urban area near Jaipur.
- **Tech Literacy:** Uses a smartphone only for WhatsApp audio notes and YouTube; cannot read or type in English.
- **Behavior:** Speaks Rajasthani-accented Hindi mixed with basic English words (*"sugar"*, *"BP"*, *"fever"*). Tends to speak in long narratives, correcting herself as memory clears.
- **Need:** Wants to explain her health distress naturally without feeling intimidated by technology or rushed by clinic staff.

### Persona 2: Doctor (Secondary)
- **Profile:** Dr. Rajesh Mehta, Senior OPD Physician at a busy district hospital.
- **Workload:** Consults 60–80 patients each morning session; has roughly 90–120 seconds per patient.
- **Need:** Needs an immediate, scannable case summary (SOAP format) highlighting duration, severity, current drugs, allergies, and clear urgency status. Demands the ability to verify what the patient actually said in their own words.

### Persona 3: Clinic Staff (Tertiary)
- **Profile:** Anita, OPD Receptionist / Triage Nurse.
- **Workload:** Manages patient queuing and registration desk.
- **Need:** A single-button interface on a shared tablet that she can hand to arriving patients, ensuring the waiting time is used productively for clinical intake.

---

## 5. User Stories

1. **Patient Speech Intake:** *As a patient, I want to describe my symptoms verbally in my everyday language (Hindi/Hinglish) so that I do not have to struggle with English typing or forms.*
2. **Mid-Sentence Self-Correction:** *As a patient, I want the system to understand when I correct myself (e.g., "2 din se... nahi 3 din") so that my medical timeline is recorded accurately.*
3. **Verbal Confirmation:** *As a patient, I want the assistant to repeat what it understood in simple Hindi so that I can confirm or correct any misunderstandings before my doctor sees it.*
4. **Emergency Escalation:** *As a patient experiencing chest tightness and sweating, I want to be immediately instructed to seek emergency care instead of being subjected to unnecessary questions.*
5. **Doctor Fast Scan:** *As an OPD physician, I want to glance at a structured English SOAP note with an urgency badge the moment a patient sits down, saving 2 minutes of repetitive questioning.*
6. **Clinical Traceability:** *As an OPD physician, I want to toggle between the clinical term (e.g., "presyncope") and the patient's exact spoken words (e.g., "chakkar aana, behoshi jaisa") to verify clinical fidelity.*
7. **Urgency Prioritization:** *As a clinic nurse, I want visible colour-coded urgency badges (Routine, Urgent, Emergency) so I can immediately escort critical cases to the emergency ward.*

---

## 6. Functional Requirements

| ID | Requirement Description | Priority | Acceptance Criteria |
|:---|:---|:---:|:---|
| **FR-1** | **One-Button Voice Session:** Patient screen contains a single large microphone button (min 56px touch target); zero text input fields anywhere on the patient interface. | **P0** | Session initiates immediately on single tap; no keyboard popups. |
| **FR-2** | **Vernacular Audio Greeting:** AI greets verbally in Hindi: *"Namaste, aap apni takleef apne shabdon mein bataiye."* | **P0** | Hindi audio plays within 500ms of session start. |
| **FR-3** | **Live Waveform & Transcription:** Real-time audio waveform visualizer and streaming transcription displayed on screen. | **P0** | Waveform responds dynamically to voice amplitude. |
| **FR-4** | **Conversational Filler Removal:** Natural Indian fillers (*"matlab"*, *"umm"*, *"woh"*, *"to"*, *"haan"*, *"actually"*) are stripped from cleaned transcript. | **P0** | Clean transcript excludes identified fillers without changing medical meaning. |
| **FR-5** | **Self-Correction Resolver:** Detects correction markers (*"nahi"*, *"nahin"*, *"sorry"*, *"ruko"*, *"galat"*, *"actually"*); latest value wins; UI displays audit tag `Corrected: 2 → 3 days`. | **P0** | Test cases with numerical/duration corrections achieve ≥ 90% resolution accuracy. |
| **FR-6** | **Structured SOAP Extraction:** Extracts Chief Complaint, Duration, Severity, Associated Symptoms, Medications, Allergies, and Medical History. | **P0** | Output strictly validates against Pydantic schema with nulls for unstated fields. |
| **FR-7** | **Dynamic Gap Detector & Planner:** Asks at most 3 sequential follow-up questions, one at a time, strictly for missing mandatory fields (`duration` → `severity` → `meds/allergies` → `symptoms`). | **P0** | No more than 3 follow-ups asked; stops when mandatory fields are populated. |
| **FR-8** | **Colloquial-to-Clinical Mapping:** Lexicon maps vernacular terms to clinical terminology. Ambiguous terms (*"chakkar"*, *"ghabrahat"*) trigger a targeted clarification question instead of a guess. | **P0** | Ambiguity flags trigger clarifying dialogue before assignment. |
| **FR-9** | **Deterministic Red-Flag Engine:** High-recall regex/lexicon matching across 6 emergency categories (Cardiac, Breathing, Neuro, Bleeding, Seizure, Other). Runs on every turn; any hit immediately halts questioning and sets urgency to Emergency. | **P0** | Zero red-flag false negatives on test suite; instant escalation. |
| **FR-10** | **Monotonic Urgency Ratchet:** Session urgency level can only escalate (`Routine` → `Urgent` → `Emergency`), never downgrade. | **P0** | Code strictly rejects any downgrade transition. |
| **FR-11** | **Verbal Read-Back Confirmation:** Summarizes confirmed facts in simple Hindi starting with *"Maine ye samjha:"* and ending with *"Sahi hai?"*. Only verbal *"haan"* or tap on "Haan" transitions card to `Ready for Doctor`. | **P0** | Requires explicit confirmation; card remains uncommitted without it. |
| **FR-12** | **Correction on "Nahi":** If patient replies *"nahi"*, system asks which detail is incorrect (*"Kripya batayein kya galat hai?"*) and updates the card. | **P0** | Allows re-entry and updates existing field. |
| **FR-13** | **Live Synchronized SOAP Card:** Displayed on right 60% panel; sections flash with a subtle highlight animation when new fields are extracted. | **P0** | Updates in real time via WebSocket. |
| **FR-14** | **Urgency Badge with Clinical Rationale:** Prominent banner displaying badge (**Routine** [Green], **Urgent** [Amber], **Emergency** [Red]) with an explicit one-line clinical justification. | **P0** | Always visible at the top of the doctor's panel. |
| **FR-15** | **Original Wording Traceability:** Interactive toggle/pill next to every clinical term to display the patient's verbatim spoken words. | **P1** | Clicking/hovering on clinical term reveals `[original]`. |
| **FR-16** | **Number & Drug Echo:** Numerical quantities (days, pain scale) and drug names are always repeated during read-back. | **P0** | Read-back text must explicitly contain extracted numerals and drug names. |
| **FR-17** | **Audio Retry & Touch Fallback:** If audio is unclear after 2 attempts, interface displays a touch-button symptom grid (*Bukhar*, *Sar Dard*, *Khaansi*, *Chakkar*, *Pet Dard*, *Ulti*). | **P1** | Fallback grid activates seamlessly without crashing session. |
| **FR-18** | **Silence Detection Nudge:** Silence exceeding 6 seconds during an active listening turn triggers one gentle prompt: *"Ji, aap sun rahe hain? Apni baat aage batayein."* | **P1** | Fires once per idle state; does not loop indefinitely. |
| **FR-19** | **Bilingual Language Toggle:** Toggle between Hindi (Devanagari / Roman Hinglish) and English for patient-facing captions. | **P1** | Instant UI re-render without server round-trip. |
| **FR-20** | **Demo Mode Player:** Built-in selector playing pre-recorded/synthetic patient audio clips (Routine, Urgent, Emergency). | **P1** | Enables reproducible demonstrations in offline/noisy environments. |
| **FR-21** | **Zero-Persistence Privacy:** All in-memory session data is purged when consultation completes or expires after 15 minutes. | **P0** | No audio or PII is written to persistent disk storage. |
| **FR-22** | **Exportable SOAP Card:** Doctor can export card as clean JSON or trigger browser print-ready clinical summary. | **P2** | Clean formatted printable view. |

---

## 7. Conversation Design

### Core Principles
1. **Short, Crisp Sentences:** Maximum 15 words per turn to avoid cognitive overload.
2. **Warm, Respectful Tone:** Strict use of respectful Hindi honorifics (*"aap"*, never *"tum"*).
3. **One Question Per Turn:** Never ask compound or multi-part questions.
4. **Zero Medical Jargon:** Use everyday conversational terms (*"dawai"*, *"takleef"*, *"chakkar"*) when speaking to the patient.
5. **Never Alarming (Except Emergency):** Calm, empathetic delivery; emergency escalation is direct, clear, and action-oriented.

### Standard Intake Flow
```mermaid
sequenceDiagram
    autonumber
    actor P as Patient (Sunita)
    participant AI as VaniCare AI
    actor D as Doctor (Dr. Mehta)

    AI->>P: "Namaste, aap apni takleef apne shabdon mein bataiye."
    P->>AI: "Doctor sahab, 2 din se... nahi, 3 din se bukhar hai, aur chakkar aa rahe hain."
    Note over AI: Cleans fillers, resolves 2->3 days, detects ambiguous 'chakkar'
    AI-->>D: Live Card: Fever (3 days), Presyncope/Vertigo (Clarifying)
    AI->>P: "Samajh gaya. Chakkar aisa lagta hai ki kamra ghoom raha hai, ya behosh hone jaisa?"
    P->>AI: "Behosh hone jaisa, aur ghabrahat bhi hai."
    AI->>P: "Kya aapne bukhar ke liye koi dawai li hai?"
    P->>AI: "Haan, paracetamol li thi kal raat ko."
    Note over AI: Red-flag check passed. Required fields collected. Read-back triggered.
    AI->>P: "Maine ye samjha: 3 din se bukhar, behosh hone jaisa chakkar, ghabrahat, aur paracetamol kal raat li. Sahi hai?"
    P->>AI: "Haan, sahi hai."
    AI-->>D: Status: READY FOR DOCTOR (Urgency: Routine / Mild dehydration)
    AI->>P: "Dhanyawaad. Doctor sahab aapka case dekh rahe hain."
```

### Emergency Escalation Protocol
- **Trigger Scenario:** Patient states: *"Seene mein bahut bhaari pan lag raha hai aur thanda pasina aa raha hai."*
- **Action:**
  1. Interrupt follow-up questioning immediately.
  2. Urgency Badge flashes bright Red: **EMERGENCY** (*Reason: Cardiac red flag - chest pressure with diaphoresis*).
  3. AI verbally plays the standard emergency advisory:
     > *"Aapko abhi doctor ya emergency madad ki zaroorat ho sakti hai, kripya turant nazdeeki emergency room jayein ya 108 par call karein."*
  4. Clinic staff dashboard alerts with an audible chime.

---

## 8. Safety & Compliance Requirements

- **S-1 (Non-Diagnostic):** The system must never output any clinical diagnosis, disease label, or prognostic prediction as a conclusion to either patient or physician.
- **S-2 (Non-Prescriptive):** The system must never name, recommend, or suggest medications or dosages. If a patient asks for medicine, the assistant responds: *"Dawai ya ilaaj ke baare mein sirf doctor hi bata sakte hain."*
- **S-3 (Dual-Layer Red-Flag Escalation):** Red-flag detection combines deterministic keyword/regex matching with LLM clinical evaluation; the higher urgency level strictly wins.
- **S-4 (Bounded Assessment):** The SOAP Assessment section contains only triage urgency classification, one-line rationale, and detected red-flag markers.
- **S-5 (Unexamined Objective):** The SOAP Objective section records patient-reported numbers only (e.g., self-measured fever) and carries a mandatory watermark note: *"No clinical exam performed"*.
- **S-6 (Consent Gate):** A SOAP card is never marked `Ready for Doctor` without explicit verbal or tap confirmation from the patient (except for Emergency, which alerts immediately).
- **S-7 (Output Safety Validator):** An algorithmic safety filter intercepts every generated prompt; if diagnostic or drug language is detected, the turn is blocked and replaced with a safe fallback template.
- **S-8 (Legal Disclaimer):** A persistent footer banner on all views states: *"Intake support only. The doctor makes all clinical decisions."*

---

## 9. UX & Layout Specification

```
+--------------------------------------------------------------------------------------------------+
| VaniCare OPD Assistant                [Language: Hindi / English]          Session ID: #vc-8921 |
+------------------------------------+-------------------------------------------------------------+
| LEFT PANEL (40% - PATIENT)         | RIGHT PANEL (60% - DOCTOR)                                  |
|                                    |                                                             |
| +--------------------------------+ | +---------------------------------------------------------+ |
| |        PULSING MIC (56px)      | | | URGENCY: [ROUTINE]  Reason: Fever 3d, stable vitals      | |
| |           [ LISTENING ]        | | +---------------------------------------------------------+ |
| +--------------------------------+ |                                                             |
| | ~~~ Live Audio Waveform ~~~    | | STATUS: [ READY FOR DOCTOR ]               [Export JSON]   |
| +--------------------------------+ |                                                             |
|                                    | [S] SUBJECTIVE                                              |
| Chat Thread:                       |  - Chief Complaint: Fever [bukhar]                         |
| [P]: 2 din se... nahi 3 din se     |  - Duration: 3 days (tag: Corrected: 2 -> 3 days)          |
|      bukhar hai.                   |  - Severity: Moderate                                       |
| [AI]: Samajh gaya. Kya dawai li?   |  - Associated: Dizziness (Presyncope) [chakkar aana]        |
|                                    |  - Medications: Paracetamol (yesterday)                     |
| +--------------------------------+ |  - Allergies: Nil reported                                  |
| | Read-Back Confirmation:        | |                                                             |
| | "Maine ye samjha: 3 din se...  | | [O] OBJECTIVE                                              |
| |  Sahi hai?"                    | |  - Patient Reported: Nil measured                         |
| | [ Haan (Yes) ]  [ Nahi (No) ]  | |  - Note: *No clinical exam performed*                     |
| +--------------------------------+ |                                                             |
|                                    | [A] ASSESSMENT (Triage Only)                                |
| Quick Touch Fallback:              |  - Urgency: Routine                                         |
| [Bukhar] [Chakkar] [Khaansi]       |  - Red Flags: None detected                                 |
| [Pet Dard] [Ulti] [Kamzori]        |                                                             |
|                                    | [P] PLAN                                                    |
|                                    |  - Status: *Pending doctor evaluation*                      |
+------------------------------------+-------------------------------------------------------------+
| Disclaimer: Intake support only. The doctor makes all clinical decisions.                       |
+--------------------------------------------------------------------------------------------------+
```

### Accessibility Standards
- Minimum touch target: 56px × 56px for all patient-facing controls.
- Font: `Noto Sans Devanagari` (400, 600, 700) for crystal-clear Hindi rendering.
- WCAG 2.1 AAA contrast ratios across all triage urgency badges.
- All audio responses paired with synchronized live text captions.

---

## 10. Success Metrics

| Metric | Target | Evaluation Method |
|:---|:---:|:---|
| **Red-Flag Recall** | **≥ 95% (0 Emergency Downgrades)** | 35+ annotated multi-lingual transcript benchmark |
| **Self-Correction Accuracy** | **≥ 90%** | Automated test suite with temporal correction markers |
| **Colloquial-to-Clinical Mapping** | **≥ 90%** | Lexicon benchmark against standardized SNOMED/ICD concepts |
| **Intake Completion Time** | **< 2 minutes** | Timed intake runs (vs 3.5 min manual baseline) |
| **Doctor Card Completeness Rating** | **≥ 90%** | Clinical validation of extracted mandatory fields |
| **First-Try Patient Confirmation** | **≥ 80%** | Verbal read-back confirmation success rate |
| **End-to-End Turn Latency** | **< 3.0 seconds** | Browser audio input to assistant TTS audio playback |

---

## 11. Release Scope & Hackathon Roadmap

- **MVP v1.0 (Current):**
  - Full voice-in, voice-out intake in Hindi, Hinglish, and English.
  - Deterministic 6-category red-flag engine with negation boundaries.
  - 6-token self-correction resolver.
  - Real-time split-screen UI (40% patient / 60% doctor).
  - Synchronized SOAP card with original wording popovers.
  - Zero-persistence in-memory session manager.
  - Interactive Demo Mode with pre-scripted scenarios.
- **v1.1 (Post-Hackathon):**
  - Downloadable printable PDF export.
  - Doctor feedback buttons (Thumps up/down per extracted field).
  - Audible chime alert on receptionist tablet during Emergency.
- **v2.0 (Production Roadmap):**
  - Regional language expansion: Marathi, Bengali, Tamil, Telugu, Gujarati.
  - ABDM (Ayushman Bharat Digital Mission) FHIR compliant export.
  - ASHA worker offline mobile PWA mode.

---

## 12. Risks and Mitigations

| Risk | Impact | Mitigation Strategy |
|:---|:---:|:---|
| **ASR errors on rural accents or dialects** | High | Verbal read-back confirmation; prominent number echoing; verbatim original audio snippet available to physician. |
| **LLM clinical hallucination** | High | Strict Pydantic JSON schema; deterministic regex pre-filter; explicit prohibition of diagnosis or prescription. |
| **Under-triage of subtle emergencies** | Critical | Deterministic pattern matching with conservative bias; monotonic urgency ratchet (cannot downgrade once flagged). |
| **Clinic background noise (crowded OPD)** | Medium | Client-side noise suppression and echo cancellation; automatic touch-button fallback grid after 2 failed speech turns. |
| **Doctor over-reliance on AI summary** | Medium | Prominent watermark stating *"Intake support only; no exam performed"*; single-click access to original patient words. |
| **Patient data privacy concerns** | Medium | Purely in-memory ephemeral sessions; zero disk or database persistence; strict session termination upon completion. |

---

## 13. Glossary

- **SOAP:** Subjective, Objective, Assessment, Plan — Standard four-part clinical documentation structure used globally.
- **HPI:** History of Present Illness — Detailed chronological evolution of symptoms.
- **OPD:** Outpatient Department — Clinic consultation facility for non-admitted patients.
- **ASR:** Automatic Speech Recognition — Speech-to-text engine.
- **TTS:** Text-to-Speech — Voice synthesizer producing spoken audio.
- **VAD:** Voice Activity Detection — Audio analysis determining when human speech starts and stops.
- **Triage:** The clinical prioritization of patients based on severity and urgency of illness.
