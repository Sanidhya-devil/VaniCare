# VaniCare — REST API and WebSocket Protocol Specification (`api.md`)

**Prepared for:** Sanidhya Gupta  
**Date:** 27 November 2026  
**Version:** 1.0 (Hackathon Prototype)  
**System:** VaniCare Realtime Intake & Triage Interface

---

## 1. Overview & Base URLs

VaniCare provides a hybrid communication interface:
- **REST API (`http://` / `https://`):** Lightweight session lifecycle management (creation, status check, export, and memory purging).
- **WebSocket Protocol (`ws://` / `wss://`):** Real-time, full-duplex streaming of audio transcripts, self-correction events, SOAP card deltas, urgency badge shifts, and conversational audio.

### Default Endpoints (Local & Production)
- **Local Development:**
  - REST Base URL: `http://localhost:8000`
  - WebSocket URL: `ws://localhost:8000/ws/{session_id}`
- **Production (Cloud Run / Render):**
  - REST Base URL: `https://vanicare-backend.run.app`
  - WebSocket URL: `wss://vanicare-backend.run.app/ws/{session_id}`

---

## 2. REST API Reference

### 2.1 Create New Session
Initializes an ephemeral in-memory session. Returns a unique UUID and initial greeting text.

- **Method / Path:** `POST /session`
- **Headers:** `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "language_pref": "hi"
  }
  ```
- **Response (201 Created):**
  ```json
  {
    "session_id": "vc-9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "state": "GREETING",
    "language_pref": "hi",
    "greeting_text": "Namaste, aap apni takleef apne shabdon mein bataiye.",
    "created_at": 1732698700.12
  }
  ```

---

### 2.2 Get Session Snapshot
Retrieves the complete in-memory representation of an active session, including all raw/clean transcripts, resolved self-corrections, and the current SOAP card.

- **Method / Path:** `GET /session/{session_id}`
- **Response (200 OK):**
  ```json
  {
    "session_id": "vc-9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "language_pref": "hi",
    "state": "ASKING",
    "transcript_raw": [
      "2 din se... nahi, 3 din se bukhar hai, aur chakkar aa rahe hain."
    ],
    "transcript_clean": [
      "3 din se bukhar hai aur chakkar aa rahe hain."
    ],
    "corrections": [
      {
        "field": "duration",
        "from_val": "2 din",
        "to_val": "3 din",
        "timestamp": 1732698715.4
      }
    ],
    "soap": {
      "S": {
        "chief_complaint": {
          "clinical": "fever",
          "original": "bukhar",
          "ambiguous": false,
          "needs_clarification": false
        },
        "duration": "3 days",
        "severity": "moderate",
        "associated_symptoms": [
          {
            "clinical": "dizziness (presyncope-type)",
            "original": "chakkar aana",
            "ambiguous": true,
            "needs_clarification": false
          }
        ],
        "medications": ["paracetamol"],
        "allergies": [],
        "history": []
      },
      "O": {
        "patient_reported_values": {},
        "note": "No clinical exam performed"
      },
      "A": {
        "urgency": "Routine",
        "reason": "Fever for 3 days; no acute hemodynamic red flags",
        "red_flags": []
      },
      "P": "Pending doctor evaluation"
    },
    "confirmed": false,
    "turn_count": 2
  }
  ```
- **Error (404 Not Found):**
  ```json
  {
    "detail": "Session vc-9b1deb4d not found or already purged."
  }
  ```

---

### 2.3 Terminate & Purge Session
Explicitly wipes the session from server RAM immediately upon consultation handoff.

- **Method / Path:** `DELETE /session/{session_id}`
- **Response (200 OK):**
  ```json
  {
    "status": "purged",
    "session_id": "vc-9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "message": "Session state and audio successfully purged from RAM."
  }
  ```

---

### 2.4 Export SOAP Note
Returns the clinical SOAP note in clean, unnested format suitable for printing or integration.

- **Method / Path:** `GET /session/{session_id}/export`
- **Query Parameters:** `format=json` (default) or `format=text`
- **Response (200 OK - JSON format):**
  ```json
  {
    "session_id": "vc-9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "generated_at": "2026-11-27T10:30:00Z",
    "urgency": "Routine",
    "urgency_rationale": "Fever for 3 days; no acute red flags",
    "soap_card": {
      "Subjective": {
        "Chief Complaint": "Fever [bukhar]",
        "Duration": "3 days (Corrected: 2 -> 3 days)",
        "Severity": "Moderate",
        "Associated Symptoms": ["Dizziness (presyncope-type) [chakkar aana]"],
        "Current Medications": ["Paracetamol 650mg"],
        "Allergies": "Nil reported",
        "History": "Nil reported"
      },
      "Objective": {
        "Patient Reported": "Nil",
        "Clinical Disclaimer": "No clinical examination performed."
      },
      "Assessment": {
        "Triage Category": "Routine",
        "Red Flags": []
      },
      "Plan": "Pending doctor evaluation"
    }
  }
  ```

---

### 2.5 Health & Readiness Check
- **Method / Path:** `GET /health`
- **Response (200 OK):**
  ```json
  {
    "status": "healthy",
    "version": "1.0.0",
    "active_sessions": 1,
    "gemini_api_configured": true,
    "uptime_seconds": 1240
  }
  ```

---

## 3. WebSocket Realtime Protocol (`/ws/{session_id}`)

### 3.1 Connection Handshake & Lifecycle
1. **Connect:** Client initiates WebSocket connection to `ws://localhost:8000/ws/{session_id}`.
2. **Server Accept:** Backend validates `session_id` against active RAM registry.
3. **Greeting Broadcast:** Server sends the initial `assistant_message` containing the Hindi greeting.
4. **Heartbeat:** Standard WebSocket ping/pong every 30 seconds to maintain connection through NAT/load balancers.

---

### 3.2 Inbound Client Messages (Client → Server)

All client events follow the envelope structure:
```json
{
  "type": "<EVENT_TYPE>",
  ...payload
}
```

#### 1. `utterance_end`
Sent when the patient finishes speaking an utterance.
```json
{
  "type": "utterance_end",
  "text": "Doctor sahab, 2 din se... nahi 3 din se bukhar hai aur chakkar aa rahe hain."
}
```

#### 2. `touch_choice`
Sent when the patient taps an option in the Touch Fallback Grid.
```json
{
  "type": "touch_choice",
  "value": "bukhar"
}
```

#### 3. `confirm_answer`
Sent in response to the read-back confirmation prompt.
```json
{
  "type": "confirm_answer",
  "confirmed": true
}
```

#### 4. `demo_play`
Triggers an automated simulated patient turn for hackathon demonstrations.
```json
{
  "type": "demo_play",
  "scenario_id": "routine_fever"
}
```
*Supported `scenario_id` values:*
- `routine_fever`: 3-day fever with self-correction ("2 din se... nahi 3 din") and paracetamol read-back.
- `urgent_elderly`: 4-day high fever with severe weakness and dehydration in an elderly patient.
- `emergency_cardiac`: Sudden chest tightness with cold sweating ("seene mein bhaari pan aur pasina").

#### 5. `set_language`
Updates the session language preference.
```json
{
  "type": "set_language",
  "language_pref": "en"
}
```

---

### 3.3 Outbound Server Messages (Server → Client)

All server events follow the envelope structure:
```json
{
  "type": "<EVENT_TYPE>",
  ...payload
}
```

#### 1. `transcript`
Broadcasts real-time streaming speech recognition tokens.
```json
{
  "type": "transcript",
  "raw": "2 din se... nahi 3 din se bukhar hai",
  "clean": "3 din se bukhar hai",
  "final": true
}
```

#### 2. `correction`
Emitted immediately when a self-correction is detected and applied.
```json
{
  "type": "correction",
  "field": "duration",
  "from": "2 din",
  "to": "3 din",
  "tag": "Corrected: 2 → 3 days"
}
```

#### 3. `card_update`
Broadcasts the full or delta updated SOAP note to synchronize the physician dashboard.
```json
{
  "type": "card_update",
  "soap": {
    "S": {
      "chief_complaint": { "clinical": "fever", "original": "bukhar" },
      "duration": "3 days",
      "severity": "moderate",
      "associated_symptoms": [
        { "clinical": "dizziness (presyncope-type)", "original": "chakkar aana" }
      ],
      "medications": ["paracetamol"],
      "allergies": [],
      "history": []
    },
    "O": {
      "patient_reported_values": {},
      "note": "No clinical exam performed"
    },
    "A": {
      "urgency": "Routine",
      "reason": "Fever for 3 days; no acute red flags",
      "red_flags": []
    },
    "P": "Pending doctor evaluation"
  }
}
```

#### 4. `urgency`
Broadcasts changes to the triage urgency classification.
```json
{
  "type": "urgency",
  "level": "Urgent",
  "reason": "Fever exceeding 3 days with severe weakness in elderly patient",
  "red_flags": []
}
```

#### 5. `assistant_message`
Directs the client to display and synthesize verbal speech.
```json
{
  "type": "assistant_message",
  "text": "Samajh gaya. Chakkar aisa lagta hai ki kamra ghoom raha hai, ya behosh hone jaisa?",
  "audio_url": null,
  "is_readback": false
}
```

#### 6. `emergency`
Emitted when an emergency red flag triggers instant escalation.
```json
{
  "type": "emergency",
  "category": "Cardiac",
  "reason": "Cardiac red flag: chest heaviness / pressure with cold sweating",
  "message": "Aapko abhi emergency madad ki zaroorat ho sakti hai, kripya 108 par call karein."
}
```

#### 7. `state`
Broadcasts conversation state machine progression.
```json
{
  "type": "state",
  "state": "CONFIRMING",
  "turn_count": 2
}
```

#### 8. `error`
Broadcasts operational warnings or errors.
```json
{
  "type": "error",
  "code": 4002,
  "message": "Malformed message received from client."
}
```

---

## 4. WebSocket Close Codes

| Code | Meaning | System Reaction |
|:---:|:---|:---|
| **1000** | Normal Closure | Session completed and purged cleanly. |
| **4001** | Session Not Found | Client attempted to connect with an expired or invalid `session_id`. |
| **4002** | Malformed Payload | JSON parsing failed on inbound message. |
| **4003** | Inactivity Timeout | Session terminated after 15 minutes of idle time. |

---

## 5. Frontend React Client Integration Example

```javascript
// src/hooks/useVaniCareWS.js
import { useEffect, useRef, useState } from 'react';

export function useVaniCareWS(sessionId) {
  const ws = useRef(null);
  const [state, setState] = useState('GREETING');
  const [soap, setSoap] = useState(null);
  const [urgency, setUrgency] = useState({ level: 'Routine', reason: '' });
  const [messages, setMessages] = useState([]);
  const [corrections, setCorrections] = useState([]);

  useEffect(() => {
    if (!sessionId) return;
    
    const wsUrl = `ws://localhost:8000/ws/${sessionId}`;
    ws.current = new WebSocket(wsUrl);

    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      switch (data.type) {
        case 'state':
          setState(data.state);
          break;
        case 'card_update':
          setSoap(data.soap);
          break;
        case 'urgency':
          setUrgency({ level: data.level, reason: data.reason });
          break;
        case 'correction':
          setCorrections((prev) => [...prev, data]);
          break;
        case 'assistant_message':
          setMessages((prev) => [...prev, { role: 'ai', text: data.text }]);
          break;
        case 'emergency':
          setUrgency({ level: 'Emergency', reason: data.reason });
          break;
        default:
          break;
      }
    };

    return () => {
      if (ws.current) ws.current.close();
    };
  }, [sessionId]);

  const sendUtterance = (text) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: 'utterance_end', text }));
    }
  };

  const sendConfirmation = (confirmed) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: 'confirm_answer', confirmed }));
    }
  };

  return { state, soap, urgency, messages, corrections, sendUtterance, sendConfirmation };
}
```
