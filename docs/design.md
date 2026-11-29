# VaniCare — System & UI/UX Design Specification (`design.md`)

**Prepared for:** Sanidhya Gupta  
**Date:** 27 November 2026  
**Version:** 1.0 (Hackathon Prototype)  
**System:** VaniCare Voice-First OPD Intake & Triage Interface

---

## 1. Executive Design Overview

VaniCare bridges the communication divide in Indian Outpatient Departments (OPDs) by providing a **zero-typing, voice-first split-screen interface**:
- **Left 40% (Patient View):** A simple, accessible, voice-driven interface tailored for rural, elderly, or low-literacy patients who speak Hindi or Hinglish.
- **Right 60% (Doctor View):** A high-density, structured clinical dashboard presenting an auto-updating English SOAP note, triage urgency status, self-correction audit tags, and one-click patient word traceability.

```
+----------------------------------------------------------------------------------------------------+
|  VaniCare OPD Assistant                [Lang: Hindi / Eng]       Session: #vc-9b1d   [Status: Active] |
+-------------------------------------+--------------------------------------------------------------+
| LEFT PANEL (40% - PATIENT INTERFACE)| RIGHT PANEL (60% - DOCTOR CLINICAL DASHBOARD)                |
|                                     |                                                              |
|   +-----------------------------+   | +----------------------------------------------------------+ |
|   |     PULSING MIC (72px)      |   | | [URGENCY: ROUTINE]  Reason: Mild fever 3d; vitals stable | |
|   |        [ LISTENING ]        |   | +----------------------------------------------------------+ |
|   +-----------------------------+   |                                                              |
|   | ~~~ Live Audio Waveform ~~~ |   | Status: [ READY FOR DOCTOR ]                [Export JSON]    |
|   +-----------------------------+   |                                                              |
|                                     | [S] SUBJECTIVE                                               |
| Chat Thread:                        |  - Chief Complaint: Fever [bukhar]                          |
| [P]: 2 din se... nahi 3 din se      |  - Duration: 3 days (tag: Corrected: 2 -> 3 days)           |
|      bukhar hai.                    |  - Severity: Moderate                                        |
| [AI]: Samajh gaya. Kya koi dawai li?|  - Associated: Dizziness (Presyncope) [chakkar aana]         |
|                                     |  - Medications: Paracetamol (yesterday)                      |
| +---------------------------------+ |  - Allergies: Nil reported                                   |
| | Read-Back Confirmation:         | |                                                              |
| | "Maine ye samjha: 3 din se...   | | [O] OBJECTIVE                                               |
| |  Sahi hai?"                     | |  - Patient Reported: Nil measured                          |
| | [ Haan (Yes) ]   [ Nahi (No) ]  | |  - Note: *No clinical exam performed*                      |
| +---------------------------------+ |                                                              |
|                                     | [A] ASSESSMENT (Triage Only)                                 |
| Quick Touch Fallback:               |  - Urgency: Routine                                          |
| [Bukhar]  [Chakkar]  [Khaansi]      |  - Red Flags: None detected                                  |
| [PetDard] [Ulti]     [Kamzori]      |                                                              |
|                                     | [P] PLAN                                                     |
| Demo Mode Scenarios:                |  - Status: *Pending doctor evaluation*                       |
| [1: Routine] [2: Urgent] [3: Emerg] |                                                              |
+-------------------------------------+--------------------------------------------------------------+
| Disclaimer: Intake support only. The doctor makes all clinical decisions.                          |
+----------------------------------------------------------------------------------------------------+
```

---

## 2. Split-Screen Layout Specification

### 2.1 Viewport Allocation
- **Desktop / Clinic Tablet (Default):** Two-column horizontal flexbox (`grid grid-cols-12 min-h-screen`).
  - **Left 40% (`col-span-5`):** Patient-facing voice ingestion and confirmation.
  - **Right 60% (`col-span-7`):** Clinician-facing live SOAP card and triage monitor.
- **Mobile Viewport (< 768px):** Tabbed interface with an upper persistent urgency status chip and segmented controls toggling between **"Patient (Voice)"** and **"Doctor (SOAP)"** views.

### 2.2 Color Psychology & Urgency Design Tokens

| Token Name | Hex Code | Tailwind Equivalent | Semantic Purpose |
|:---|:---:|:---:|:---|
| **Urgency Routine** | `#10B981` | `emerald-500` | Non-acute, standard OPD consultation queue |
| **Urgency Urgent** | `#F59E0B` | `amber-500` | High fever > 3d, persistent vomiting, vulnerable age; prioritize |
| **Urgency Emergency** | `#EF4444` | `red-500` | Life-threatening (cardiac, breathing, stroke); instant 108 escalation |
| **Patient Background** | `#F8FAFC` | `slate-50` | Calming, low-stress neutral surface |
| **Doctor Background** | `#FFFFFF` | `white` | High-contrast clinical paper-like readability |
| **Accent Primary** | `#0284C7` | `sky-600` | Interactive audio buttons, active state highlights |
| **Text Primary** | `#0F172A` | `slate-900` | WCAG AAA high-contrast clinical text |
| **Field Highlight Pulse** | `#E0F2FE` | `sky-100` | Subtle background flash when SOAP fields update |

---

## 3. Left Panel: Patient Interface Detailed Design

The patient panel is designed around **extreme simplicity**, ensuring zero cognitive load for first-time or illiterate users.

```mermaid
graph TD
    A["Patient Panel Container"] --> B["Header: Audio & Language State"]
    A --> C["Centerpiece: 72px Pulse Mic Button"]
    A --> D["Real-Time Audio Waveform Canvas"]
    A --> E["Bilingual Chat Message Stream"]
    A --> F["Verbal Read-Back Action Card"]
    A --> G["Touch Symptom Fallback Grid"]
    A --> H["Demo Mode Scenario Trigger Bar"]
```

### 3.1 Pulse Microphone Button
- **Dimension:** Circular, 72px diameter (`w-18 h-18` or `w-20 h-20`), with a minimum touch surface of 56px.
- **Visual States:**
  1. **Idle:** Solid teal (`bg-sky-600`), microphone icon, subtle hover ring.
  2. **Listening:** Deep crimson / emerald ring with active double-pulse CSS animation (`animate-ping` / CSS keyframe ripple).
  3. **Processing:** Amber ring with rotating spinner icon (`animate-spin`).
  4. **Speaking (AI):** Pulsing sound wave icon indicating TTS audio playback.

```css
@keyframes mic-pulse {
  0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(2, 132, 199, 0.7); }
  70% { transform: scale(1.06); box-shadow: 0 0 0 16px rgba(2, 132, 199, 0); }
  100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(2, 132, 199, 0); }
}
```

### 3.2 Live Audio Waveform Canvas (`Waveform.jsx`)
- Built using HTML5 `<canvas>` coupled to the Web Audio API `AnalyserNode`.
- Visualizes 32 frequency bins as rounded vertical bars in real time.
- Amplitude dynamically controls bar height and color gradient (Teal `#0284C7` to Cyan `#06B6D4`), giving the patient immediate visual confirmation that their voice is being captured.

### 3.3 Bilingual Chat Bubble Stream
- **Patient Speech Bubble:** Right-aligned, soft sky background (`bg-sky-50 text-slate-800`), user icon, displaying live streaming transcript.
- **AI Response Bubble:** Left-aligned, white card with subtle shadow (`bg-white border border-slate-200 text-slate-900`), bot icon, accompanied by TTS speaker wave indicator.
- **Transliteration Toggle:** Allows switching patient-facing text between Devanagari Hindi (*"२ दिन से बुखार है"*) and Romanized Hinglish (*"2 din se bukhar hai"*).

### 3.4 Verbal Read-Back Confirmation Banner
- When the assistant completes the gap-fill turns, a prominent confirmation banner appears:
  > *"Maine ye samjha: 3 din se bukhar, behosh hone jaisa chakkar, paracetamol kal li. Sahi hai?"*
- Features two large, high-contrast action buttons:
  - **"Haan (Sahi hai)"** [`bg-emerald-600 text-white`]: Confirms intake and advances card to `READY FOR DOCTOR`.
  - **"Nahi (Galat hai)"** [`bg-slate-200 text-slate-800`]: Reopens listening to clarify what is wrong.

### 3.5 Quick Touch Fallback Grid (`FallbackGrid.jsx`)
- Automatically revealed after 2 failed/unclear speech turns, or accessible via a *"Tap to choose"* expander.
- Contains 8 large, self-explanatory symptom tiles with dual Hindi/English labels:
  1. **Bukhar / Fever** 🌡️
  2. **Sar Dard / Headache** 🤕
  3. **Khaansi / Cough** 🗣️
  4. **Chakkar / Dizziness** 💫
  5. **Pet Dard / Stomach Ache** 🤢
  6. **Ulti / Vomiting** 🤮
  7. **Kamzori / Weakness** 🔋
  8. **Saans Dikkat / Breathing Issue** 🫁

---

## 4. Right Panel: Doctor Clinical Dashboard Detailed Design

The clinician dashboard prioritizes **instant scannability**, **clinical traceability**, and **zero-clutter information architecture**.

```mermaid
graph TD
    A["Doctor Clinical Dashboard"] --> B["Top Banner: Urgency Badge & Clinical Reason"]
    A --> C["Session Status & Live Export Action Bar"]
    A --> D["Interactive SOAP Note: S - O - A - P"]
    D --> E["Section S: Subjective with Traceability Popover"]
    D --> F["Section O: Objective with 'No Exam' Watermark"]
    D --> G["Section A: Assessment with Triage Breakdown"]
    D --> H["Section P: Plan ('Pending Doctor Evaluation')"]
    A --> I["Self-Correction Audit Log Feed"]
    A --> J["Bottom Persistent Safety Disclaimer"]
```

### 4.1 Triage Urgency Header (`UrgencyBadge.jsx`)
Prominent, full-width header chip at the top of the clinician view:
- **Routine (Green):**
  - Icon: Shield Check
  - Badge: `ROUTINE / गैर-आपातकालीन`
  - Rationale: *"Mild symptoms; fever < 3 days; no hemodynamic red flags."*
- **Urgent (Amber):**
  - Icon: Alert Triangle
  - Badge: `URGENT / प्राथमिकता`
  - Rationale: *"High fever for 4 days with dehydration in elderly patient."*
- **Emergency (Red - Pulsing):**
  - Icon: Flame / Siren
  - Badge: `EMERGENCY / तत्काल आपातकालीन`
  - Rationale: *"Cardiac Red Flag: Acute retrosternal chest heaviness with diaphoresis."*

### 4.2 Interactive SOAP Card (`SoapCard.jsx`)

#### Section S — Subjective
- **Chief Complaint:** Displayed in bold clinical English (`Fever`), flanked by an interactive pill badge `[bukhar]`.
- **Duration:** Normalized (`3 days`). If corrected during the session, marked with an inline amber badge: `Corrected: 2 → 3 days`.
- **Severity:** Categorical badge (`Mild`, `Moderate`, `Severe`, or numeric `1-10`).
- **Associated Symptoms:** Tag cloud of clinical symptoms (`Presyncope-type dizziness [chakkar aana]`, `Palpitations [ghabrahat]`).
- **Medications:** Bulleted list of patient-reported drugs (`Paracetamol 650mg taken yesterday`).
- **Allergies:** Highlighted red badge if positive (`Penicillin`), or clean gray chip (`Nil reported`).
- **History:** Self-reported chronic conditions (`Type 2 Diabetes, Hypertension`).

#### Section O — Objective
- **Patient-Reported Vitals:** Self-measured temperature or blood pressure (if mentioned).
- **Mandatory Clinical Guardrail Note:** Displayed in italicized slate text:
  > *⚠️ "Patient-reported values only. No clinical examination performed."*

#### Section A — Assessment
- Triage Urgency Level & Rationale.
- Red-Flag Assessment checklist.
- **Strict Guardrail:** No disease name or diagnosis is ever displayed here.

#### Section P — Plan
- Standard status chip:
  > *"Pending doctor clinical evaluation and prescription."*

### 4.3 Clinical Traceability Toggle
- Next to every translated clinical concept (e.g., `Dyspnoea`), a small icon button allows the clinician to see:
  - Exact vernacular audio transcript segment: *"Dam ghut raha hai"*
  - Timestamp of utterance: `Turn 1 @ 00:14s`
  - Confidence score of ASR extraction: `98%`

### 4.4 Self-Correction Audit Log
- Positioned in a collapsible sidebar or bottom section of the doctor panel.
- Displays chronological list of patient self-corrections:
  - `[00:12s] Field: Duration | Changed '2 days' → '3 days' | Trigger: "nahi, 3 din"`
  - `[00:28s] Field: Associated | Added 'ghabrahat' | Trigger: "aur ghabrahat bhi"`

---

## 5. Audio Pipeline & Real-Time Interaction Design

```mermaid
sequenceDiagram
    autonumber
    actor Patient
    participant Mic as Web Audio (Browser)
    participant WS as WebSocket Client
    participant Svr as FastAPI Backend
    participant Doc as Doctor Panel

    Patient->>Mic: Speaks: "2 din se nahi 3 din se bukhar hai"
    Mic->>Mic: VAD detects 700ms silence
    Mic->>WS: Sends utterance_end event
    WS->>Svr: Forward audio / text payload
    Note over Svr: Cleaner -> Resolver -> Red Flag -> Extractor
    Svr-->>Doc: WS broadcast: card_update (SOAP fields flash)
    Svr-->>Doc: WS broadcast: correction (2 -> 3 days tag)
    Svr-->>WS: WS broadcast: assistant_message ("Kya dawai li?")
    WS->>Patient: Plays audio via Web Speech API
```

---

## 6. Accessibility & Design Standards

1. **Touch Ergonomics:** All buttons have a minimum hit-box of 56px × 56px to ensure effortless operation on low-cost clinic tablets.
2. **Typography:**
   - Devanagari Hindi: `Noto Sans Devanagari` (weights: 400, 600, 700) for maximum legibility of complex conjunct characters.
   - English & Numerals: `Inter` or `Plus Jakarta Sans`.
3. **Contrast Compliance:** All text and badges adhere strictly to WCAG 2.1 AAA contrast ratios (minimum 7:1 for body copy, 4.5:1 for large headers and badges).
4. **Multimodal Feedback:** Every voice prompt is simultaneously rendered as real-time text captions on the screen.
