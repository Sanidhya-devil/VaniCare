# VaniCare — Technical Requirements Document (TRD)

**Prepared for:** Sanidhya Gupta  
**Date:** 27 November 2026  
**Version:** 1.0 (Hackathon Prototype)  
**System Name:** VaniCare Voice-First OPD Intake & Triage Engine

---

## 1. Architecture Overview

VaniCare is structured around a low-latency, event-driven streaming architecture. State is strictly held in volatile RAM per active session with zero persistent disk or database storage.

```
[Browser: Mic / VAD] ---- Audio Chunks / Text Events (WebSocket) ----> [FastAPI Backend]
       |                                                                       |
       |                                                         [ASR Engine: WebSpeech / Gemini]
       |                                                                       |
       |                                                         [Transcript Cleaner & Normalizer]
       |                                                                       |
       |                                                         [Self-Correction Resolver]
       |                                                                       |
       |                                                         [Red-Flag Engine (Rules + LLM)]
       |                                                                       |
       |                                                         [Extraction & Gap Planner]
       |                                                                       |
       |                                                         [Safety Validator Gate]
       |                                                                       |
       |<--- WebSocket Broadcast: Transcript, SOAP Card, Urgency, <------------+
       |     Corrections, Question Text, TTS Audio Stream
       |
[Patient Panel 40%]    [Doctor Panel 60%]
(Mic, Waveform, Chat)  (SOAP Card, Urgency, Audit)
```

### Architectural Guarantees
- **Ephemerality:** All session state lives exclusively in memory and is automatically destroyed upon session completion or after 15 minutes of inactivity.
- **Bi-directional Low Latency:** Real-time updates push to both patient and physician panels over a persistent WebSocket connection.
- **Fail-Safe Offline Mode:** If external LLM or cloud TTS APIs are unreachable or unconfigured, the system gracefully falls back to deterministic rule extractors and client-side Web Speech synthesis.

---

## 2. Tech Stack

| Layer | Technology | Version | Rationale |
|:---|:---|:---:|:---|
| **Frontend Framework** | React + Vite | React 18, Vite 5 | Instant HMR, minimal bundle footprint, seamless WebSocket handling |
| **Styling & Icons** | Tailwind CSS + Lucide Icons | v3.4 | Rapid responsive split-screen UI layout, accessibility styling |
| **Audio Processing** | Web Audio API + MediaRecorder | Browser Native | Client-side 16kHz mono audio capture, AnalyserNode for live waveforms |
| **Realtime Transport** | WebSockets (`ws://` / `wss://`) | RFC 6455 | Sub-100ms bidirectional event streaming between client and backend |
| **Backend Runtime** | Python (FastAPI + Uvicorn) | Python 3.12, FastAPI 0.115+ | High-throughput async event loop, native WebSocket routing, clean architecture |
| **Data Validation** | Pydantic v2 | v2.9+ | Strict schema enforcement, runtime data coercion, JSON serialization |
| **Primary LLM** | Google Gemini 1.5 Flash | SDK `google-genai` | Native multimodal audio support, rapid sub-second JSON extraction, code-mixing proficiency |
| **Speech-to-Text (ASR)** | Gemini Multimodal Audio / Web Speech API | Native / Cloud | Real-time recognition of Indian English and Hindi dialectal speech |
| **Text-to-Speech (TTS)**| Web Speech API (`SpeechSynthesis`) / Google TTS | Native / Cloud | Natural `hi-IN` female voice synthesis with 0ms server latency on browser fallback |
| **Testing & Benchmark** | pytest + custom evaluation harness | pytest 8.3+ | Automated verification of deterministic rules, state transitions, and safety filters |

---

## 3. System Components

```mermaid
graph TD
    subgraph Ingestion["1. Audio & Event Ingestion"]
        AC["Audio Capture (16kHz PCM/WebM)"]
        VAD["Voice Activity Detector (700ms silence)"]
        ASR["ASR Adapter (Speech-to-Text)"]
    end

    subgraph Processing["2. Text Processing & Normalization"]
        CL["Transcript Cleaner (Filler Removal)"]
        NN["Numeral Normalizer (Hindi/English words -> Digits)"]
        SCR["Self-Correction Resolver (6-Token Window)"]
    end

    subgraph Clinical["3. Clinical Logic & Triage"]
        RF["Deterministic Red-Flag Engine (Regex + Lexicon)"]
        CLX["Colloquial-to-Clinical Lexicon (lexicon.json)"]
        EXT["LLM Structured Extractor (SOAP Schema)"]
        PLN["Gap Detector & Question Planner"]
        VAL["Safety Validator (Non-Diagnostic Gate)"]
    end

    subgraph State["4. State & Communication"]
        SM["Session State Machine (In-Memory)"]
        WS["WebSocket Event Dispatcher"]
        TTS["TTS Engine (hi-IN Voice Synthesis)"]
    end

    AC --> VAD --> ASR --> CL --> NN --> SCR --> RF
    RF --> CLX --> EXT --> PLN --> VAL --> SM
    SM --> WS
    SM --> TTS
```

1. **Audio Capture & VAD (`frontend/src/utils/audio.js`):** Captures 16 kHz mono audio via `navigator.mediaDevices.getUserMedia`. Energy threshold detection with 700 ms trailing silence boundary marks utterance completion.
2. **ASR Service (`backend/app/asr.py`):** Accepts binary audio chunks or base64 streams; generates transcription with language hints `hi-IN` and `en-IN`.
3. **Transcript Cleaner (`backend/app/cleaner.py`):** Removes conversational fillers (*"matlab"*, *"umm"*, *"woh"*, *"to"*, *"actually"*) and converts Hindi number words (*"ek"*, *"do"*, *"teen"*) to digits (`1`, `2`, `3`).
4. **Self-Correction Resolver (`backend/app/corrections.py`):** Implements a sliding token window around correction markers (*"nahi"*, *"matlab"*, *"ruko"*), replacing invalidated values with newly asserted ones and emitting audit events.
5. **Colloquial Mapper (`backend/app/lexicon.json`):** Resolves vernacular symptoms to clinical terms; marks ambiguous symptoms for targeted clarification.
6. **Red-Flag Engine (`backend/app/redflags.py`):** Deterministic pattern matcher covering 6 emergency categories with negation boundary scanning; enforces monotonic urgency escalation.
7. **Extraction Service (`backend/app/extractor.py`):** Executes structured Pydantic extraction against Gemini Flash (or offline rule fallback) to fill SOAP card fields.
8. **Gap Detector & Planner (`backend/app/planner.py`):** Computes missing mandatory fields (`duration` → `severity` → `meds/allergies` → `symptoms`) and formulates concise follow-up questions (≤ 15 words).
9. **Safety Validator (`backend/app/validator.py`):** Intercepts all outgoing assistant messages, blocking diagnostic claims or drug suggestions.
10. **Session State Machine (`backend/app/session.py`):** Manages transitions (`GREETING` → `LISTENING` → `PROCESSING` → `ASKING` → `CONFIRMING` → `READY` / `EMERGENCY`), silence prompts, retry counters, and memory purging.

---

## 4. Data Models

```json
{
  "session_id": "vc-9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "language_pref": "hi",
  "state": "GREETING | LISTENING | PROCESSING | ASKING | CONFIRMING | READY | EMERGENCY",
  "transcript_raw": [
    "2 din se... nahi, 2 nahi 3 din se bukhar hai, aur chakkar aa rahe hain."
  ],
  "transcript_clean": [
    "3 din se bukhar hai aur chakkar aa rahe hain."
  ],
  "corrections": [
    {
      "field": "duration",
      "from": "2 din",
      "to": "3 din",
      "timestamp": 1732698720.5
    }
  ],
  "soap": {
    "S": {
      "chief_complaint": {
        "clinical": "fever",
        "original": "bukhar"
      },
      "duration": "3 days",
      "severity": "moderate",
      "associated_symptoms": [
        {
          "clinical": "dizziness (presyncope-type)",
          "original": "chakkar aana"
        }
      ],
      "medications": ["paracetamol"],
      "allergies": [],
      "history": []
    },
    "O": {
      "patient_reported_values": {
        "temperature_reported": "high"
      },
      "note": "No clinical exam performed"
    },
    "A": {
      "urgency": "Routine",
      "reason": "Fever for 3 days with mild presyncope; stable vitals reported",
      "red_flags": []
    },
    "P": "Pending doctor evaluation"
  },
  "confirmed": false,
  "retries": {
    "asr": 0,
    "clarify": 0
  },
  "turn_count": 2
}
```

### Mandatory Fields for Intake Completeness
- `chief_complaint` (Non-empty `ClinicalTerm`)
- `duration` (Normalized time string)
- `severity` (Categorical or scale)
- `medications` (List of strings; empty if none)
- `allergies` (List of strings; empty if none)

---

## 5. Conversation State Machine

```mermaid
stateDiagram-v2
    [*] --> GREETING: Session Start
    GREETING --> LISTENING: Greeting Spoken ("Namaste...")
    LISTENING --> PROCESSING: Utterance End Detected (VAD)
    
    PROCESSING --> EMERGENCY: Red Flag Triggered
    PROCESSING --> ASKING: Mandatory Field Missing & Turns < 3
    PROCESSING --> CONFIRMING: Fields Complete OR Turns == 3
    
    ASKING --> LISTENING: Question Spoken (<= 15 words)
    
    CONFIRMING --> READY: Patient Confirms ("Haan / Sahi")
    CONFIRMING --> ASKING: Patient Disagrees ("Nahi / Galat")
    
    LISTENING --> LISTENING: Silence > 6s (Gentle Nudge Once)
    LISTENING --> TOUCH_FALLBACK: ASR Low Confidence (2 Retries)
    
    EMERGENCY --> [*]: 108 Script Played; Card Flagged Red
    READY --> [*]: Handoff Complete; Ephemeral Cleanup
```

### State Transition Matrix

| Source State | Event Trigger | Guard Condition | Target State | Action / Side Effect |
|:---|:---|:---|:---|:---|
| `GREETING` | Greeting Audio Played | None | `LISTENING` | Activate mic; start waveform |
| `LISTENING` | Utterance End (VAD) | Audio received | `PROCESSING` | Run cleaner, resolver, red-flag check |
| `LISTENING` | Inactivity > 6s | Silence timer expired | `LISTENING` | Play gentle audio nudge: *"Ji, aap sun rahe hain?"* |
| `LISTENING` | ASR Unclear × 2 | Confidence < 0.60 | `TOUCH_FALLBACK` | Render touch-button symptom grid |
| `PROCESSING` | Red Flag Detected | High-priority pattern hit | `EMERGENCY` | Set urgency=Emergency; play 108 script; halt intake |
| `PROCESSING` | Extraction Complete | Missing mandatory fields & turns < 3 | `ASKING` | Generate targeted question; play TTS |
| `PROCESSING` | Extraction Complete | Mandatory fields filled OR turns == 3 | `CONFIRMING` | Generate read-back summary; prompt confirmation |
| `ASKING` | Question Audio Played | None | `LISTENING` | Await patient answer |
| `CONFIRMING` | Patient Says *"Haan"* | Confirmation positive | `READY` | Mark card Ready for Doctor; notify clinician |
| `CONFIRMING` | Patient Says *"Nahi"* | Confirmation negative | `ASKING` | Ask: *"Kripya batayein kya galat hai?"* |
| `EMERGENCY` | Terminal | None | `EMERGENCY` | Maintain lock state until clinician acknowledges |
| `READY` | Consultation End | None | `[*]` | Wipe RAM session; reset interface |

---

## 6. API and WebSocket Contract

### REST Endpoints

#### 1. Initialize Session
- **Endpoint:** `POST /session`
- **Request Body:**
  ```json
  { "language_pref": "hi" }
  ```
- **Response (200 OK):**
  ```json
  {
    "session_id": "vc-9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "state": "GREETING",
    "greeting_text": "Namaste, aap apni takleef apne shabdon mein bataiye."
  }
  ```

#### 2. Terminate & Clear Session
- **Endpoint:** `DELETE /session/{session_id}`
- **Response (200 OK):**
  ```json
  { "status": "purged", "session_id": "vc-9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" }
  ```

#### 3. Export SOAP Summary
- **Endpoint:** `GET /session/{session_id}/export`
- **Response (200 OK):** Complete SOAP JSON object.

#### 4. Healthcheck
- **Endpoint:** `GET /health`
- **Response (200 OK):**
  ```json
  { "status": "ok", "active_sessions": 1, "gemini_ready": true }
  ```

---

### WebSocket Protocol (`/ws/{session_id}`)

#### Inbound Messages (Client → Server)
1. **`utterance_end`:**
   ```json
   { "type": "utterance_end", "text": "2 din se... nahi 3 din se bukhar hai" }
   ```
2. **`touch_choice`:**
   ```json
   { "type": "touch_choice", "value": "bukhar" }
   ```
3. **`confirm_answer`:**
   ```json
   { "type": "confirm_answer", "confirmed": true }
   ```
4. **`demo_play`:**
   ```json
   { "type": "demo_play", "scenario_id": "routine_fever" }
   ```

#### Outbound Messages (Server → Client)
1. **`transcript`:**
   ```json
   { "type": "transcript", "text": "3 din se bukhar hai", "final": true }
   ```
2. **`correction`:**
   ```json
   { "type": "correction", "field": "duration", "from": "2 din", "to": "3 din" }
   ```
3. **`card_update`:**
   ```json
   { "type": "card_update", "soap": { ... } }
   ```
4. **`urgency`:**
   ```json
   { "type": "urgency", "level": "Routine", "reason": "Fever 3 days without red flags" }
   ```
5. **`assistant_message`:**
   ```json
   { "type": "assistant_message", "text": "Kya aapne koi dawai li hai?", "audio_url": null }
   ```
6. **`emergency`:**
   ```json
   { "type": "emergency", "message": "Aapko abhi emergency madad ki zaroorat ho sakti hai. 108 par call karein.", "reason": "Cardiac chest pain" }
   ```

---

## 7. LLM Prompts

### 7.1 Extraction Prompt (System Prompt)
```
You are a clinical intake extractor for Indian outpatient clinics.
The input is conversational speech in Hindi, Hinglish, or English from a patient.
You must output ONLY valid JSON matching the exact SOAP schema provided.

STRICT CLINICAL RULES:
1. Remove conversational fillers (matlab, umm, woh, to, actually).
2. If the patient corrects themselves (nahi, matlab, sorry, ruko, galat), the LATEST value wins. Report each correction in the corrections array.
3. Map colloquial symptom terms to clinical terms while retaining the exact original patient words.
4. If a colloquial term is clinically ambiguous (e.g., chakkar aana = vertigo vs presyncope), flag it with needs_clarification=true and suggest a 1-sentence Hindi clarification question. Never guess.
5. Never invent or extrapolate symptoms. If a field was not mentioned, set it to null.
6. Strictly NEVER diagnose any illness, syndrome, or medical condition.
7. Strictly NEVER recommend or prescribe drugs. Copy patient-mentioned drugs verbatim.
```

### 7.2 Question Generator Prompt
```
You are VaniCare, a warm, respectful clinical intake assistant for Indian patients.
Generate ONE short follow-up question in {language_pref} using the respectful honorific 'aap'.
Maximum length: 15 words.
Focus ONLY on asking about: {next_missing_field}.
Never offer diagnoses, medical opinions, or suggest medications.
```

### 7.3 Read-Back Confirmation Prompt
```
You are VaniCare. Summarize the confirmed intake facts for the patient in {language_pref}.
Start strictly with: 'Maine ye samjha: '
End strictly with: ' Sahi hai?'
Sentence structure must be simple and under 25 words.
Explicitly include all numbers, durations, and patient-stated medication names.
```

---

## 8. Deterministic Red-Flag Engine

### Regex Pattern Lexicon

| Category | High-Priority Regex Trigger Patterns | Example Patient Utterance |
|:---|:---|:---|
| **Cardiac** | `(seene\|chhati\|chest)\s*(mein)?\s*(dard\|bhaari\|dabav\|pain)`<br/>`(pasina\|sweating)\s*(ke saath\|aur)?\s*(dard\|pain)`<br/>`(left\|ulta)\s*(haath\|bazu\|arm)\s*(mein)?\s*dard` | *"Seene mein bahut bhaari pan lag raha hai aur pasina aa raha hai."* |
| **Breathing** | `(saans\|sans)\s*(nahi aa rahi\|phoolna\|ghutna\|takleef)`<br/>`(dam\s*ghut\s*raha)`<br/>`(severe\s*breathless\|choking\|stridor)` | *"Dam ghut raha hai aur saans nahi aa rahi."* |
| **Neuro** | `(behosh\|behoshi\|fainted\|blackout)`<br/>`(ek\s*taraf\|one\s*side)\s*(kamzori\|weakness\|paralysis)`<br/>`(boli\|speech)\s*(ladkhada\|slurr)`<br/>`(chehra\|face)\s*(tedha\|droop)` | *"Achanak boli ladkhada rahi hai aur daayan haath kaam nahi kar raha."* |
| **Bleeding** | `(khoon\s*ki\s*ulti\|vomiting\s*blood\|hematemesis)`<br/>`(bahut\|heavy)\s*khoon\s*beh\s*raha`<br/>`(kaala\s*mal\|black\s*stool\|melena)` | *"Khoon ki ulti hui hai subah do baar."* |
| **Seizure** | `(daura\|mirgi\|fits\|convulsion\|jhatke)` | *"Achanak jhatke aane lage aur aankhein upar chadh gayi."* |
| **Other** | `(zeher\|poison\|overdose\|dawai\s*zyada)`<br/>`(gale\|throat\|face)\s*(mein)?\s*(sujan\|swelling)` | *"Bachhe ne galti se zeher ki shishi pee li."* |

### Negation Handling Architecture
- **Polarity Window:** Scans a 3-token window before and after any regex match for negation markers:
  `\b(nahi|nahin|na|koi\s*nahi|mat|no|not|without|denies)\b`
- **Example Evaluation:**
  - *"Seene mein dard hai"* → **Cardiac Red Flag Triggered** (Emergency).
  - *"Seene mein dard nahi hai"* → **Negated** (Routine).
  - *"Dard nahi, sirf ghabrahat"* → **Negated** (Non-emergency).
- **Fail-Safe Precaution:** If negation context is syntactically ambiguous, the engine escalates to `Urgent` for clinician review.

---

## 9. Self-Correction Resolver

### Algorithm
```mermaid
flowchart TD
    A["Raw Token Stream: ['2', 'din', 'se', 'nahi', '3', 'din']"] --> B["Detect Correction Marker: 'nahi' at index 3"]
    B --> C["Scan Backward (Window <= 6 tokens) for semantic entity: Value='2', Unit='din'"]
    C --> D["Scan Forward (Window <= 6 tokens) for replacement entity: Value='3', Unit='din'"]
    D --> E["Match Entity Types (Duration Number == Duration Number)"]
    E --> F["Invalidate '2 din'; Assert '3 din' as Active Value"]
    F --> G["Emit Event: {'field': 'duration', 'from': '2 din', 'to': '3 din'}"]
```

### Supported Correction Markers
`nahi`, `nahin`, `matlab`, `sorry`, `ruko`, `galat`, `actually`, `no wait`, `I mean`, `arre nahi`

---

## 10. Colloquial-to-Clinical Lexicon

```json
{
  "chakkar aana": {
    "clinical": "dizziness (presyncope vs vertigo)",
    "ambiguous": true,
    "clarification_prompt": "Chakkar aisa lagta hai ki kamra ghoom raha hai, ya behosh hone jaisa?"
  },
  "ghabrahat": {
    "clinical": "palpitations / anxiety",
    "ambiguous": true,
    "clarification_prompt": "Ghabrahat dil tez dhadakne se lagti hai ya bechaini hai?"
  },
  "kamzori": {
    "clinical": "generalised fatigue / asthenia",
    "ambiguous": false,
    "clarification_prompt": null
  },
  "sar ghoomna": {
    "clinical": "lightheadedness",
    "ambiguous": true,
    "clarification_prompt": "Sar ghoomna kamzori se lagta hai ya aas paas ki cheezein ghoom rahi hain?"
  },
  "pet mein jalan": {
    "clinical": "epigastric burning / dyspepsia",
    "ambiguous": false,
    "clarification_prompt": null
  },
  "pet mein gas": {
    "clinical": "bloating / abdominal flatulence",
    "ambiguous": false,
    "clarification_prompt": null
  },
  "seene mein bhaari pan": {
    "clinical": "chest heaviness / retrosternal pressure",
    "ambiguous": false,
    "red_flag": true,
    "clarification_prompt": null
  },
  "ulti / ji machlana": {
    "clinical": "nausea and vomiting",
    "ambiguous": false,
    "clarification_prompt": null
  },
  "dast / patle potty": {
    "clinical": "diarrhoea / loose stools",
    "ambiguous": false,
    "clarification_prompt": null
  },
  "badan dard": {
    "clinical": "generalised myalgia",
    "ambiguous": false,
    "clarification_prompt": null
  },
  "bukhar": {
    "clinical": "pyrexia / fever",
    "ambiguous": false,
    "clarification_prompt": null
  },
  "khaansi": {
    "clinical": "cough",
    "ambiguous": false,
    "clarification_prompt": null
  },
  "saans phoolna": {
    "clinical": "dyspnoea / shortness of breath",
    "ambiguous": false,
    "red_flag": true,
    "clarification_prompt": null
  },
  "neend nahi aati": {
    "clinical": "insomnia",
    "ambiguous": false,
    "clarification_prompt": null
  }
}
```

---

## 11. Speech Pipeline & Latency Budget

```
Total Turn Latency Budget: < 3.0 Seconds
+------------------+------------+------------------+------------------+-----------+
| VAD Trailing     | ASR Stream | Deterministic    | LLM Extraction   | TTS Audio |
| Silence (700 ms) | (800 ms)   | Rules (100 ms)   | + Plan (1000 ms) | (400 ms)  |
+------------------+------------+------------------+------------------+-----------+
```

1. **Client VAD:** Energy threshold detection with 700 ms trailing silence triggers instant WebSocket dispatch.
2. **Streaming ASR:** Browser Web Speech API or backend streaming transcription converts audio to text in ~800 ms.
3. **In-Memory Heuristics:** Cleaner, self-correction resolver, and deterministic red-flag engine execute synchronously in < 100 ms.
4. **Unified LLM Call:** Extraction and next-turn question planning are performed in a single consolidated Gemini Flash call (~1000 ms).
5. **Speech Synthesis:** Client-side Web Speech synthesis or pre-cached audio assets begin playing back in < 400 ms.

---

## 12. Error Handling & Resilience Matrix

| Failure Mode | Detection Indicator | System Fallback Behavior |
|:---|:---|:---|
| **Microphone Access Denied** | `NotAllowedError` in `getUserMedia` | Display clear notification; automatically open Touch Fallback Grid. |
| **High Background Noise** | Low ASR confidence (< 0.60) | Re-ask politely once; on second failure, transition to Touch Fallback. |
| **Network Disconnection** | WebSocket `onclose` / `onerror` | Automatic reconnect with exponential backoff (1s, 2s, 4s); state preserved in RAM. |
| **LLM Rate Limit or API Key Missing** | HTTP 429 / 401 from Gemini API | Instantly engage deterministic rule-based extractor; card marked "Rule Extracted". |
| **Malformed LLM JSON Output** | Pydantic `ValidationError` | Execute internal repair prompt once; on repeat error, preserve existing card fields. |
| **Safety Violation Triggered** | Validator detects disease or drug claim | Discard response; substitute with pre-approved redirect: *"Dawai ya bimari ke baare mein doctor batayenge."* |

---

## 13. Security, Privacy & In-Memory Lifecycle

- **No Persistent Storage:** No SQL, NoSQL, or local file logging of patient audio, transcripts, or notes.
- **Session Expiry:** Inactivity timer terminates session and releases memory after 15 minutes.
- **Data Protection Alignment:** Architected in compliance with India's **Digital Personal Data Protection (DPDP) Act 2023** principles: purpose limitation, zero unnecessary retention, and strict ephemerality.
- **Secure Transport:** Strict enforcement of WSS (Secure WebSockets) and HTTPS in production.

---

## 14. Testing & Evaluation Framework

```mermaid
graph LR
    Dataset["35+ Annotated Hinglish Transcripts<br/>(transcripts.json)"] --> Runner["Benchmark Runner<br/>(eval.py)"]
    Runner --> Met1["Red-Flag Recall (Target >= 95%, 0 Downgrades)"]
    Runner --> Met2["Self-Correction Accuracy (Target >= 90%)"]
    Runner --> Met3["Colloquial Mapping Accuracy (Target >= 90%)"]
    Runner --> Met4["Safety Violation Count (Target == 0)"]
```

### Key Automated Test Suites
1. `test_cleaner.py`: Verifies removal of 12+ conversational fillers and conversion of Hindi numerals to digits.
2. `test_corrections.py`: Validates 6-token window replacement across numerical, duration, and symptom entities.
3. `test_redflags.py`: Tests 50+ positive, negative, and negated emergency cases across all 6 clinical categories.
4. `test_safety.py`: Confirms safety validator blocks diagnosis and drug recommendations.
5. `test_session.py`: Verifies full state machine transitions and monotonic urgency ratchet.

---

## 15. Repository Structure

```
vanicare/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py              # FastAPI app, REST + WebSocket routes
│   │   ├── session.py           # In-memory state machine, timers, lifecycle
│   │   ├── asr.py               # Audio transcription adapter
│   │   ├── cleaner.py           # Filler remover & numeral normalizer
│   │   ├── corrections.py       # 6-token self-correction resolver
│   │   ├── extractor.py         # Gemini Flash LLM extractor + rule fallback
│   │   ├── lexicon.json         # Vernacular colloquial-to-clinical dictionary
│   │   ├── redflags.py          # Deterministic red-flag engine with negation
│   │   ├── planner.py           # Missing field gap detector & question planner
│   │   ├── validator.py         # Non-diagnostic clinical safety filter
│   │   ├── tts.py               # TTS synthesis adapter & audio cache
│   │   └── models.py            # Pydantic v2 schemas
│   ├── tests/
│   │   ├── test_cleaner.py
│   │   ├── test_corrections.py
│   │   ├── test_redflags.py
│   │   ├── test_extractor.py
│   │   ├── test_safety.py
│   │   └── test_session.py
│   ├── eval/
│   │   ├── transcripts.json     # 35+ annotated multi-dialect test transcripts
│   │   └── eval.py              # Quantitative evaluation benchmark suite
│   ├── requirements.txt
│   └── run.py
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── PatientPanel.jsx # Left 40% panel: Mic, waveform, chat, fallback
│   │   │   ├── DoctorPanel.jsx  # Right 60% panel: SOAP card, badge, audit
│   │   │   ├── SoapCard.jsx     # Four-quadrant interactive clinical card
│   │   │   ├── UrgencyBadge.jsx # Dynamic color-coded urgency banner
│   │   │   ├── Waveform.jsx     # HTML5 Canvas real-time audio visualizer
│   │   │   ├── FallbackGrid.jsx # 8-button symptom quick-tap grid
│   │   │   └── DemoSelector.jsx # One-click hackathon scenario trigger
│   │   ├── utils/
│   │   │   ├── speech.js        # Web Speech API wrapper (ASR & TTS)
│   │   │   └── audio.js         # Web Audio API analyser setup
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
├── Dockerfile
└── README.md
```

---

## 16. 72-Hour Hackathon Execution Roadmap

| Phase | Milestone Deliverables |
|:---|:---|
| **Hours 0–8** | Pydantic models, colloquial lexicon, transcript cleaner, self-correction resolver, deterministic red-flag regex suite with 100% pytest pass rate. |
| **Hours 8–20** | Gemini Flash extraction schema, gap planner, state machine, safety filter; verified with end-to-end simulated CLI text turns. |
| **Hours 20–36** | FastAPI WebSocket server, React + Vite frontend split-screen layout, synchronized SOAP card with live update animations. |
| **Hours 36–50** | Web Audio API capture, live waveform visualization, Web Speech ASR & Hindi TTS integration, touch fallback grid. |
| **Hours 50–60** | Verbal read-back confirmation flow, physician original-wording toggle, self-correction audit tags. |
| **Hours 60–68** | 35-transcript benchmark evaluation (`eval.py`), quantitative metric verification, edge-case hardening. |
| **Hours 68–72** | Docker container build, deployment verification, 3-minute demo rehearsal, presentation slides. |
