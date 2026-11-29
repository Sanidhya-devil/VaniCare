import React, { createContext, useContext, useState, useEffect } from 'react';

const SessionContext = createContext(null);

export const CLINICAL_CASES = [
  {
    id: "OPD-104",
    token: "OPD #104",
    name: "Ramesh Kumar",
    ageSex: "34M",
    mobile: "+91 98765 43210",
    queueBadge: "Routine Queue",
    triage: "routine",
    intakeStatus: "READY FOR DOCTOR",
    triageTitle: "ROUTINE / गैर-आपातकालीन",
    triageRationale: "Uncomplicated acute febrile illness (3 days) without red-flag respiratory or hemodynamic signs.",
    readBackText: "रमेश जी, मैंने यह समझा: 3 दिन से बुखार है, थोड़ा सर दर्द और चक्कर आ रहे हैं, और कल रात पैरासिटामोल 500mg ली थी। क्या यह सही है?",
    messages: [
      {
        id: "m1",
        sender: "ai",
        hi: "नमस्ते रमेश जी! मैं वाणी हूँ। आज आपको क्या तकलीफ़ है? आराम से बोलिए।",
        en: "Namaste Ramesh ji! Main Vani hoon. Aaj aapko kya takleef hai? Aaram se boliye."
      },
      {
        id: "m2",
        sender: "patient",
        hi: "दो दिन से... नहीं ३ दिन से बुखार आ रहा है, थोड़ा सर दर्द और चक्कर भी है।",
        en: "Do din se... nahi 3 din se bukhar aa raha hai, thoda sar dard aur chakkar bhi hai."
      },
      {
        id: "m3",
        sender: "ai",
        hi: "ठीक है। क्या चक्कर खड़े होने पर आते हैं या कमरा घूमता हुआ लगता है? कोई दवा ली है?",
        en: "Theek hai. Kya chakkar khade hone par aate hain ya kamra ghoomta hua lagta hai? Koi dawa li hai?"
      },
      {
        id: "m4",
        sender: "patient",
        hi: "खड़े होने पर कमजोरी जैसा लगता है। कल रात पैरासिटामोल ५०० खाई थी।",
        en: "Khade hone par kamzori jaisa lagta hai. Kal raat Paracetamol 500 khayi thi."
      }
    ],
    soap: {
      subjective: {
        chiefComplaint: {
          term: "Fever",
          hinglish: "bukhar",
          verbatimHi: "दो दिन से... नहीं ३ दिन से बुखार आ रहा है और चक्कर आते हैं।",
          verbatimEn: "2 din se... nahi 3 din se bukhar aa raha hai aur chakkar aate hain.",
          confidence: "98% ASR confidence",
          timestamp: "Turn 1 @ 09:14 AM"
        },
        duration: "3 days",
        durationBadge: "Corrected: 2 -> 3 days",
        severity: "Moderate (38.4°C reported)",
        associatedSymptoms: [
          {
            term: "Headache",
            hinglish: "sar dard",
            verbatimHi: "माथे के आगे हल्का सर दर्द भी बना हुआ है।",
            verbatimEn: "Maathe ke aage halka sar dard bhi bana hua hai.",
            confidence: "96% ASR confidence",
            timestamp: "Turn 1 @ 09:14 AM"
          },
          {
            term: "Dizziness",
            hinglish: "chakkar aana",
            verbatimHi: "खड़े होने पर थोड़ा चक्कर जैसा महसूस होता है।",
            verbatimEn: "Khade hone par thoda chakkar jaisa mehsoos hota hai.",
            confidence: "95% ASR confidence",
            timestamp: "Turn 2 @ 09:15 AM"
          }
        ],
        medications: {
          term: "Paracetamol 500mg (1 tab last night)",
          original: "kal raat Paracetamol khayi thi"
        },
        allergies: {
          term: "No known drug allergies",
          original: "koi allergy nahi hai"
        }
      },
      objective: {
        vitals: [
          "Temp: 101.2°F (patient-reported)",
          "Pulse: Not measured at intake",
          "SpO2: Not measured at intake"
        ],
        disclaimer: "No clinical exam performed"
      },
      assessment: {
        triageLevel: "Routine OPD Queue",
        redFlags: "None reported (no chest pain, breathlessness, or altered sensorium)."
      },
      plan: "Pending attending physician examination and clinical orders."
    },
    auditFeed: [
      {
        id: "a1",
        time: "09:14 AM",
        field: "Duration",
        change: "2 -> 3 days",
        reason: "Patient clarified symptom onset during read-back"
      },
      {
        id: "a2",
        time: "09:15 AM",
        field: "Medications",
        change: "None -> Paracetamol 500mg",
        reason: "Captured patient self-medication history"
      }
    ]
  },

  {
    id: "OPD-109",
    token: "OPD #109",
    name: "Shanti Devi",
    ageSex: "68F",
    mobile: "+91 98112 34567",
    queueBadge: "Urgent Priority",
    triage: "urgent",
    intakeStatus: "READY FOR DOCTOR",
    triageTitle: "URGENT / प्राथमिकता",
    triageRationale: "Elderly patient (68y) with persistent dry cough, postural dizziness on standing, and reduced oral intake.",
    readBackText: "शांति जी, मैंने यह समझा: 5 दिन से सूखी खाँसी है, उठने पर बहुत चक्कर आते हैं, और बीपी की गोली सुबह ली थी। क्या यह सही है?",
    messages: [
      {
        id: "m1",
        sender: "ai",
        hi: "नमस्ते माताजी! आपको क्या परेशानी हो रही है?",
        en: "Namaste Mataji! Aapko kya pareshani ho rahi hai?"
      },
      {
        id: "m2",
        sender: "patient",
        hi: "पाँच दिन से सूखी खाँसी है और उठने पर बहुत चक्कर आते हैं।",
        en: "Paanch din se sookhi khaansi hai aur uthne par bahut chakkar aate hain."
      },
      {
        id: "m3",
        sender: "ai",
        hi: "क्या आपको बीपी या शुगर की दवा चल रही है? साँस फूलती है क्या?",
        en: "Kya aapko BP ya sugar ki dawa chal rahi hai? Saans phoolti hai kya?"
      },
      {
        id: "m4",
        sender: "patient",
        hi: "बीपी की गोली सुबह ली थी। हल्की साँस फूलती है, कमज़ोरी बहुत है।",
        en: "BP ki goli subah li thi. Halki saans phoolti hai, kamzori bahut hai."
      }
    ],
    soap: {
      subjective: {
        chiefComplaint: {
          term: "Dry Cough & Dizziness",
          hinglish: "sookhi khaansi aur chakkar",
          verbatimHi: "पाँच दिन से सूखी खाँसी है और उठने पर बहुत चक्कर आते हैं।",
          verbatimEn: "Paanch din se sookhi khaansi hai aur uthne par bahut chakkar aate hain.",
          confidence: "97% ASR confidence",
          timestamp: "Turn 1 @ 09:22 AM"
        },
        duration: "5 days",
        durationBadge: "Corrected: 3 -> 5 days",
        severity: "Moderate-Severe (Orthostatic)",
        associatedSymptoms: [
          {
            term: "Exertional Dyspnea (mild)",
            hinglish: "halki saans phoolna",
            verbatimHi: "हल्की साँस फूलती है जब चलती हूँ।",
            verbatimEn: "Halki saans phoolti hai jab chalti hoon.",
            confidence: "94% ASR confidence",
            timestamp: "Turn 2 @ 09:23 AM"
          },
          {
            term: "Generalized Weakness",
            hinglish: "kamzori bahut hai",
            verbatimHi: "कमज़ोरी बहुत ज़्यादा है, भूख नहीं लग रही।",
            verbatimEn: "Kamzori bahut zyada hai, bhookh nahi lag rahi.",
            confidence: "96% ASR confidence",
            timestamp: "Turn 2 @ 09:23 AM"
          }
        ],
        medications: {
          term: "Antihypertensive (morning dose)",
          original: "BP ki goli subah li thi"
        },
        allergies: {
          term: "Sulfa drugs (patient-reported rash)",
          original: "sulfa se daane nikal aate hain"
        }
      },
      objective: {
        vitals: [
          "Temp: Afebrile (patient-reported)",
          "Postural symptoms: Positive on standing",
          "BP / SpO2: Priority nurse check needed"
        ],
        disclaimer: "No clinical exam performed"
      },
      assessment: {
        triageLevel: "Urgent Priority (Senior Citizen)",
        redFlags: "Orthostatic dizziness in 68F on antihypertensives + mild dyspnea; needs prompt vitals & fall precaution."
      },
      plan: "Pending attending physician examination and clinical orders."
    },
    auditFeed: [
      {
        id: "a1",
        time: "09:22 AM",
        field: "Duration",
        change: "3 -> 5 days",
        reason: "Updated cough onset after family confirmation"
      },
      {
        id: "a2",
        time: "09:23 AM",
        field: "Allergies",
        change: "Unknown -> Sulfa drugs",
        reason: "Captured prior drug rash history"
      }
    ]
  },

  {
    id: "OPD-112",
    token: "OPD #112",
    name: "Arvind Mehta",
    ageSex: "56M",
    mobile: "+91 97234 56789",
    queueBadge: "EMERGENCY STAT",
    triage: "emergency",
    intakeStatus: "EMERGENCY",
    triageTitle: "EMERGENCY / तत्काल आपातकालीन (STAT)",
    triageRationale: "Acute central chest tightness radiating to left arm with diaphoresis and dyspnea (<1 hr onset) — immediate triage escalation.",
    readBackText: "अरविंद जी, सीने में तेज जकड़न, बाएं हाथ में दर्द और पसीना आ रहा है। तुरंत डॉक्टर और ईसीजी बे भेजा जा रहा है।",
    messages: [
      {
        id: "m1",
        sender: "ai",
        hi: "नमस्ते! बताइए क्या तकलीफ़ है? आराम से बोलिए।",
        en: "Namaste! Batayein kya takleef hai? Aaram se boliye."
      },
      {
        id: "m2",
        sender: "patient",
        hi: "आधे घंटे से सीने में बहुत जकड़न है, पसीना आ रहा है और साँस नहीं आ रही।",
        en: "Aadhe ghante se seene mein bahut jakdan hai, paseena aa raha hai aur saans nahi aa rahi."
      },
      {
        id: "m3",
        sender: "ai",
        hi: "क्या दर्द बाएँ हाथ या जबड़े की तरफ जा रहा है? मैं अभी डॉक्टर को अलर्ट कर रही हूँ।",
        en: "Kya dard baayein haath ya jabde ki taraf ja raha hai? Main abhi doctor ko alert kar rahi hoon."
      },
      {
        id: "m4",
        sender: "patient",
        hi: "हाँ, बाएँ कंधे और हाथ में जा रहा है, बहुत घबराहट हो रही है।",
        en: "Haan, baayein kandhe aur haath mein ja raha hai, bahut ghabrahat ho rahi hai."
      }
    ],
    soap: {
      subjective: {
        chiefComplaint: {
          term: "Acute Chest Tightness",
          hinglish: "seene mein jakdan",
          verbatimHi: "आधे घंटे से सीने में बहुत जकड़न है और पसीना आ रहा है।",
          verbatimEn: "Aadhe ghante se seene mein bahut jakdan hai aur paseena aa raha hai.",
          confidence: "99% ASR confidence",
          timestamp: "Turn 1 @ 09:31 AM"
        },
        duration: "35 minutes (acute onset)",
        durationBadge: "Corrected: 15m -> 35m",
        severity: "Severe (9/10, crushing)",
        associatedSymptoms: [
          {
            term: "Left Arm Radiation",
            hinglish: "baayein haath mein dard",
            verbatimHi: "बाएं कंधे और हाथ की तरफ दर्द जा रहा है।",
            verbatimEn: "Baayein kandhe aur haath ki taraf dard ja raha hai.",
            confidence: "98% ASR confidence",
            timestamp: "Turn 2 @ 09:31 AM"
          },
          {
            term: "Diaphoresis",
            hinglish: "paseena aana",
            verbatimHi: "माथे और शरीर पर बहुत ठंडा पसीना आ रहा है।",
            verbatimEn: "Maathe aur shareer par bahut thanda paseena aa raha hai.",
            confidence: "99% ASR confidence",
            timestamp: "Turn 1 @ 09:31 AM"
          },
          {
            term: "Dyspnea",
            hinglish: "saans lene mein dikkat",
            verbatimHi: "साँस अंदर खींचने में बहुत घुटन हो रही है।",
            verbatimEn: "Saans andar kheenchne mein bahut ghutan ho rahi hai.",
            confidence: "97% ASR confidence",
            timestamp: "Turn 1 @ 09:31 AM"
          }
        ],
        medications: {
          term: "Metformin 500mg daily (Type 2 DM)",
          original: "sugar ki goli roz lete hain"
        },
        allergies: {
          term: "None reported",
          original: "koi allergy nahi hai"
        }
      },
      objective: {
        vitals: [
          "Distress: Visible diaphoresis & dyspnea (reported)",
          "12-Lead ECG / SpO2 / BP: STAT required in Bay 1"
        ],
        disclaimer: "No clinical exam performed"
      },
      assessment: {
        triageLevel: "RED — Immediate Emergency Escalation",
        redFlags: "Chest tightness + left arm radiation + diaphoresis + dyspnea (< 1 hr onset). Immediate physician & ECG bay."
      },
      plan: "Immediate emergency transfer to Resuscitation Bay / Cardiology."
    },
    auditFeed: [
      {
        id: "a1",
        time: "09:31 AM",
        field: "Duration",
        change: "15m -> 35m",
        reason: "Refined acute symptom onset time"
      },
      {
        id: "a2",
        time: "09:31 AM",
        field: "Triage",
        change: "Urgent -> Emergency",
        reason: "Cardiac Red Flag: Left arm radiation + diaphoresis detected"
      }
    ]
  }
];

export function SessionProvider({ children }) {
  const [cases, setCases] = useState(CLINICAL_CASES);
  const [activeCaseId, setActiveCaseId] = useState("OPD-104");
  const [readBackStatus, setReadBackStatus] = useState("pending");
  const [selectedTiles, setSelectedTiles] = useState(["bukhar", "sar_dard"]);
  const [syncChannel, setSyncChannel] = useState(null);

  const activeCase = cases.find((c) => c.id === activeCaseId) || cases[0];

  useEffect(() => {
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      const channel = new BroadcastChannel("vanicare_session");
      channel.onmessage = (event) => {
        const { type, payload } = event.data || {};
        if (type === "SELECT_CASE") {
          setActiveCaseId(payload.id);
        } else if (type === "ADD_MESSAGE") {
          setCases((prev) =>
            prev.map((c) =>
              c.id === payload.caseId
                ? { ...c, messages: [...c.messages, payload.message] }
                : c
            )
          );
        } else if (type === "UPDATE_SOAP") {
          setCases((prev) =>
            prev.map((c) =>
              c.id === payload.caseId ? { ...c, soap: payload.soap } : c
            )
          );
        } else if (type === "UPDATE_READBACK") {
          setReadBackStatus(payload.status);
        } else if (type === "ADD_TILE") {
          setSelectedTiles((prev) => [...new Set([...prev, payload.tileId])]);
        }
      };
      setSyncChannel(channel);
      return () => channel.close();
    }
  }, []);

  const selectCase = (caseId) => {
    setActiveCaseId(caseId);
    setReadBackStatus("pending");
    syncChannel?.postMessage({ type: "SELECT_CASE", payload: { id: caseId } });
  };

  const addMessage = (caseId, message) => {
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId ? { ...c, messages: [...c.messages, message] } : c
      )
    );
    syncChannel?.postMessage({
      type: "ADD_MESSAGE",
      payload: { caseId, message }
    });
  };

  const updateSoap = (caseId, newSoap) => {
    setCases((prev) =>
      prev.map((c) => (c.id === caseId ? { ...c, soap: newSoap } : c))
    );
    syncChannel?.postMessage({
      type: "UPDATE_SOAP",
      payload: { caseId, soap: newSoap }
    });
  };

  const setReadBack = (status) => {
    setReadBackStatus(status);
    syncChannel?.postMessage({
      type: "UPDATE_READBACK",
      payload: { status }
    });
  };

  const addTile = (tileId) => {
    setSelectedTiles((prev) => [...new Set([...prev, tileId])]);
    syncChannel?.postMessage({
      type: "ADD_TILE",
      payload: { tileId }
    });
  };

  return (
    <SessionContext.Provider
      value={{
        cases,
        activeCase,
        activeCaseId,
        selectCase,
        addMessage,
        updateSoap,
        readBackStatus,
        setReadBack,
        selectedTiles,
        addTile
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSession must be used within a SessionProvider");
  }
  return context;
}
