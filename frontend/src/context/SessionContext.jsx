import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from './AuthContext.jsx';
import { VaniCareWebSocketClient } from '../utils/websocket.js';
import { speechService } from '../utils/speech.js';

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

export function SessionProvider({ children, activeView = 'auth' }) {
  const { currentUser } = useAuth();
  const [cases, setCases] = useState(CLINICAL_CASES);
  const [activeCaseId, setActiveCaseId] = useState(() => {
    return currentUser?.role === 'patient' && currentUser.id ? currentUser.id : "OPD-104";
  });
  const [readBackStatus, setReadBackStatus] = useState("pending");
  const [selectedTiles, setSelectedTiles] = useState([]);
  const [syncChannel, setSyncChannel] = useState(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [calledPatient, setCalledPatient] = useState(null);

  const wsClientRef = useRef(null);
  const casesRef = useRef(cases);
  const syncedSessionIdsRef = useRef(new Set());
  const purgedIdsRef = useRef(new Set());
  useEffect(() => {
    casesRef.current = cases;
  }, [cases]);
  const activeCase = cases.find((c) => c.id === activeCaseId) || cases[0] || null;

  const syncSessionToBackend = useCallback(async (caseObj) => {
    if (!caseObj?.id || purgedIdsRef.current.has(caseObj.id) || syncedSessionIdsRef.current.has(caseObj.id)) {
      return;
    }
    syncedSessionIdsRef.current.add(caseObj.id);
    try {
      await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: caseObj.id,
          patient_name: caseObj.name,
          patient_token: caseObj.token,
          patient_mobile: caseObj.mobile,
          patient_age_sex: caseObj.ageSex || '30'
        })
      });
    } catch {
      syncedSessionIdsRef.current.delete(caseObj.id);
    }
  }, []);

  // Fetch persisted cases from SQLite database on mount if backend is online
  useEffect(() => {
    let isMounted = true;
    async function loadPersistedSessions() {
      try {
        const res = await fetch('/api/sessions');
        if (res.ok) {
          const dbCases = await res.json();
          if (isMounted && Array.isArray(dbCases) && dbCases.length > 0) {
            const normalized = dbCases.map((c) => ({
              ...c,
              messages: Array.isArray(c.messages) ? c.messages : [],
              soap: c.soap && c.soap.subjective ? c.soap : {
                subjective: { chiefComplaint: null, duration: '', severity: '', associatedSymptoms: [], medications: null, allergies: null },
                objective: { vitals: [], disclaimer: 'No clinical exam performed' },
                assessment: { triageLevel: c.triageTitle || 'ROUTINE', redFlags: c.triageRationale || 'None reported' },
                plan: 'Pending attending physician evaluation.'
              },
              auditFeed: Array.isArray(c.auditFeed) ? c.auditFeed : [],
              readBackText: c.readBackText || `${c.name || 'मरीज़'} जी, क्या आपकी तकलीफ़ की जानकारी सही है?`
            }));
            setCases((prev) => {
              const dbIds = new Set(normalized.map((item) => item.id));
              const localOnly = prev.filter(
                (item) => !dbIds.has(item.id) && (item.id === currentUser?.id || item.intakeStatus === 'IN_PROGRESS')
              );
              return [...localOnly, ...normalized];
            });
            console.log(`[VaniCare DB] Loaded ${normalized.length} persistent sessions from SQLite`);
          }
        }
      } catch {
        console.log("[VaniCare DB] Running in offline mode using bundled CLINICAL_CASES");
      }
    }
    loadPersistedSessions();
    return () => {
      isMounted = false;
    };
  }, [currentUser?.id]);

  // BroadcastChannel for cross-tab sync (Doctor <-> Patient screens)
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
        } else if (type === "SAVE_PRESCRIPTION") {
          setCases((prev) =>
            prev.map((c) =>
              c.id === payload.caseId ? { ...c, prescription: payload.prescription } : c
            )
          );
        } else if (type === "COMPLETE_CONSULTATION") {
          setCases((prev) =>
            prev.map((c) =>
              c.id === payload.caseId
                ? { ...c, intakeStatus: "ATTENDED", queueBadge: "COMPLETED" }
                : c
            )
          );
          if (payload.nextCaseId) {
            setActiveCaseId(payload.nextCaseId);
          }
        } else if (type === "CALL_PATIENT") {
          setCalledPatient(payload);
        } else if (type === "DELETE_SESSION") {
          setCases((prev) => prev.filter((c) => c.id !== payload.caseId));
        }
      };
      setSyncChannel(channel);
      return () => channel.close();
    }
  }, []);

  const addMessage = useCallback((caseId, message) => {
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId ? { ...c, messages: [...c.messages, message] } : c
      )
    );
    syncChannel?.postMessage({
      type: "ADD_MESSAGE",
      payload: { caseId, message }
    });
  }, [syncChannel]);

  const updateSoap = useCallback((caseId, newSoap) => {
    setCases((prev) =>
      prev.map((c) => (c.id === caseId ? { ...c, soap: newSoap } : c))
    );
    syncChannel?.postMessage({
      type: "UPDATE_SOAP",
      payload: { caseId, soap: newSoap }
    });
  }, [syncChannel]);

  const setReadBack = useCallback((status) => {
    setReadBackStatus(status);
    syncChannel?.postMessage({
      type: "UPDATE_READBACK",
      payload: { status }
    });
  }, [syncChannel]);

  const addTile = useCallback((tileId) => {
    setSelectedTiles((prev) => [...new Set([...prev, tileId])]);
    syncChannel?.postMessage({
      type: "ADD_TILE",
      payload: { tileId }
    });
  }, [syncChannel]);

  const savePrescription = useCallback(async (caseId, prescriptionData) => {
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              prescription: prescriptionData
            }
          : c
      )
    );

    syncChannel?.postMessage({
      type: "SAVE_PRESCRIPTION",
      payload: { caseId, prescription: prescriptionData }
    });

    try {
      await fetch(`/api/sessions/${caseId}/prescription`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          medicines: prescriptionData.medicines || [],
          clinical_notes: prescriptionData.clinicalNotes || "",
          follow_up_days: prescriptionData.followUpDays || 3
        })
      });
    } catch (e) {
      console.warn("Backend prescription persist fallback:", e);
    }
  }, [syncChannel]);

  const completeConsultation = useCallback(async (caseId, nextCaseId = null) => {
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              intakeStatus: "ATTENDED",
              queueBadge: "COMPLETED"
            }
          : c
      )
    );

    syncChannel?.postMessage({
      type: "COMPLETE_CONSULTATION",
      payload: { caseId, nextCaseId }
    });

    try {
      await fetch(`/api/sessions/${caseId}/complete`, {
        method: "POST"
      });
    } catch (e) {
      console.warn("Backend completion persist fallback:", e);
    }

    if (nextCaseId) {
      setActiveCaseId(nextCaseId);
    }
  }, [syncChannel]);

  const deleteSession = useCallback(async (caseId) => {
    if (!caseId) return;
    purgedIdsRef.current.add(caseId);
    syncedSessionIdsRef.current.delete(caseId);
    setCases((prev) => {
      const remaining = prev.filter((c) => c.id !== caseId);
      if (activeCaseId === caseId) {
        setActiveCaseId(remaining[0]?.id || "");
      }
      return remaining;
    });
    syncChannel?.postMessage({
      type: "DELETE_SESSION",
      payload: { caseId }
    });
    try {
      await fetch(`/api/sessions/${caseId}`, { method: "DELETE" });
    } catch (e) {
      console.warn("Backend delete fallback:", e);
    }
  }, [activeCaseId, syncChannel]);

  const callPatient = useCallback((patientCase, doctorName = "Dr. Rajesh Mehta", room = "OPD Room #3") => {
    const payload = {
      caseId: patientCase.id,
      token: patientCase.token,
      name: patientCase.name,
      doctor: doctorName,
      room: room
    };
    setCalledPatient(payload);
    syncChannel?.postMessage({
      type: "CALL_PATIENT",
      payload
    });
  }, [syncChannel]);

  const clearCalledPatient = useCallback(() => {
    setCalledPatient(null);
  }, []);

  /**
   * Initializes or activates a clean intake session for the logged in patient.
   */
  const initPatientSession = useCallback((patientUser) => {
    if (!patientUser) return null;
    const pId = patientUser.id || `OPD-${Math.floor(105 + Math.random() * 890)}`;
    purgedIdsRef.current.delete(pId);
    const pToken = patientUser.token || `#${pId.replace('OPD-', '')}`;
    const pName = patientUser.name || "मरीज़ (Patient)";
    const pMobile = patientUser.mobile || "+91 98765 00000";
    const pAgeSex = `${patientUser.age || 34}${patientUser.gender?.includes('Female') ? 'F' : 'M'}`;

    // If case already exists in memory with clean messages, activate it
    const existing = casesRef.current.find((c) => c.id === pId);
    if (existing) {
      setActiveCaseId(pId);
      setSelectedTiles([]);
      setReadBackStatus("pending");
      syncSessionToBackend(existing);
      return existing;
    }

    const newCase = {
      id: pId,
      token: pToken,
      name: pName,
      ageSex: pAgeSex,
      mobile: pMobile,
      assignedDoctor: "Dr. Rajesh Mehta",
      assignedRoom: "OPD Room #3",
      triage: "routine",
      intakeStatus: "IN_PROGRESS",
      queueBadge: "Routine Queue",
      triageTitle: "ROUTINE / गैर-आपातकालीन",
      triageRationale: "New patient voice intake session in progress.",
      readBackText: "कृपया अपनी तकलीफ़ बोलकर बताएं।",
      messages: [
        {
          id: "m-welcome",
          sender: "ai",
          hi: `नमस्ते ${pName && !pName.includes("मरीज़") ? pName + " जी" : ""}! मैं वाणी हूँ। आज आपको क्या परेशानी या तकलीफ़ है? आराम से बोलिए।`,
          en: `Namaste ${pName && !pName.includes("मरीज़") ? pName + " ji" : ""}! Main Vani hoon. Aaj aapko kya pareshani ya takleef hai? Aaram se boliye.`
        }
      ],
      soap: {
        subjective: {
          chiefComplaint: null,
          duration: "pending",
          severity: "pending",
          associatedSymptoms: [],
          medications: null,
          allergies: null
        },
        objective: {
          vitals: ["Temp: Not recorded", "BP: Not measured", "Pulse: Not measured"],
          disclaimer: "No clinical exam performed"
        },
        assessment: {
          triageLevel: "Routine Queue",
          redFlags: "None reported yet"
        },
        plan: "Pending doctor evaluation"
      },
      auditFeed: []
    };

    setCases((prev) => [newCase, ...prev.filter((c) => c.id !== pId)]);
    setActiveCaseId(pId);
    setReadBackStatus("pending");
    setSelectedTiles([]);
    syncSessionToBackend(newCase);
    syncChannel?.postMessage({
      type: "SELECT_CASE",
      payload: { id: pId }
    });
    return newCase;
  }, [syncChannel, syncSessionToBackend]);

  /**
   * Initializes a completely fresh patient voice intake session
   */
  const startNewPatientSession = useCallback((patientInfo = {}) => {
    const newId = `OPD-${Math.floor(105 + Math.random() * 890)}`;
    const pName = patientInfo.name || currentUser?.name || "नया मरीज़ (Patient)";
    const pMobile = patientInfo.mobile || currentUser?.mobile || "+91 98765 00000";
    const pAgeSex = patientInfo.ageSex || (currentUser ? `${currentUser.age || 30}${currentUser.gender?.includes('Female') ? 'F' : 'M'}` : "30M");
    const pToken = patientInfo.token || `#${newId.replace('OPD-', '')}`;

    const newCase = {
      id: newId,
      token: pToken,
      name: pName,
      ageSex: pAgeSex,
      mobile: pMobile,
      assignedDoctor: "Dr. Rajesh Mehta",
      assignedRoom: "OPD Room #3",
      triage: "routine",
      intakeStatus: "IN_PROGRESS",
      queueBadge: "Routine Queue",
      triageTitle: "ROUTINE / गैर-आपातकालीन",
      triageRationale: "New patient voice intake session in progress.",
      readBackText: "कृपया अपनी तकलीफ़ बोलकर बताएं।",
      messages: [
        {
          id: "m-welcome",
          sender: "ai",
          hi: `नमस्ते ${pName && !pName.includes("मरीज़") ? pName + " जी" : ""}! मैं वाणी हूँ। आज आपको क्या परेशानी या तकलीफ़ है? आराम से बोलिए।`,
          en: `Namaste ${pName && !pName.includes("मरीज़") ? pName + " ji" : ""}! Main Vani hoon. Aaj aapko kya pareshani ya takleef hai? Aaram se boliye.`
        }
      ],
      soap: {
        subjective: {
          chiefComplaint: null,
          duration: "pending",
          severity: "pending",
          associatedSymptoms: [],
          medications: null,
          allergies: null
        },
        objective: {
          vitals: ["Temp: Not recorded", "BP: Not measured", "Pulse: Not measured"],
          disclaimer: "No clinical exam performed"
        },
        assessment: {
          triageLevel: "Routine Queue",
          redFlags: "None reported yet"
        },
        plan: "Pending doctor evaluation"
      },
      auditFeed: []
    };

    setCases((prev) => [newCase, ...prev.filter((c) => c.id !== newId)]);
    setActiveCaseId(newId);
    setReadBackStatus("pending");
    setSelectedTiles([]);
    syncSessionToBackend(newCase);
    syncChannel?.postMessage({
      type: "SELECT_CASE",
      payload: { id: newId }
    });
    speechService.speak(`नमस्ते ${pName && !pName.includes("मरीज़") ? pName + " जी" : ""}! मैं वाणी हूँ। आज आपको क्या तकलीफ़ है? आराम से बोलिए।`, "hi-IN");
    return newCase;
  }, [currentUser, syncChannel, syncSessionToBackend]);

  // Synchronize activeCase with logged in patient (skip if explicitly purged in this session)
  useEffect(() => {
    if (currentUser?.role === 'patient' && currentUser.id && !purgedIdsRef.current.has(currentUser.id)) {
      const match = cases.find((c) => c.id === currentUser.id);
      if (match) {
        if (activeCaseId !== currentUser.id) {
          setActiveCaseId(currentUser.id);
        }
      } else {
        initPatientSession(currentUser);
      }
    }
  }, [currentUser, initPatientSession, cases, activeCaseId]);

  // Connect to FastAPI WebSocket for the active case when outside the login screen
  useEffect(() => {
    if (typeof window === "undefined" || !activeCaseId || activeView === "auth") {
      setWsConnected(false);
      return;
    }

    const client = new VaniCareWebSocketClient(activeCaseId);

    client.on("open", () => {
      console.log(`[VaniCare WS] Connected to session: ${activeCaseId}`);
      setWsConnected(true);
    });

    client.on("close", () => {
      console.log(`[VaniCare WS] Disconnected from session: ${activeCaseId}`);
      setWsConnected(false);
    });

    client.on("error", (err) => {
      console.warn(`[VaniCare WS] Error on session: ${activeCaseId}`, err);
      setWsConnected(false);
    });

    client.on("assistant_message", (data) => {
      if (!data) return;
      const textHi = data.hi || data.hindi || "नमस्ते! बताइए क्या तकलीफ़ है?";
      const textEn = data.hinglish || data.assistant_text || data.en || "Namaste! Batayein kya takleef hai?";
      const isWelcomeGreeting = textHi.includes("वाणी हूँ") || textEn.includes("Main Vani hoon");

      const currentTarget = casesRef.current.find((c) => c.id === activeCaseId);
      if (isWelcomeGreeting && currentTarget && (currentTarget.messages || []).length > 0) {
        return;
      }

      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== activeCaseId) return c;
          if (isWelcomeGreeting && (c.messages || []).length > 0) {
            return c;
          }
          const aiMsg = {
            id: "ai-" + Date.now(),
            sender: "ai",
            hi: textHi,
            hinglish: textEn,
            en: textEn
          };
          return { ...c, messages: [...c.messages, aiMsg] };
        })
      );

      if (data.speak !== false) {
        speechService.speak(textHi, "hi-IN");
      }
    });

    client.on("soap_update", (soapPayload, fullPacket) => {
      if (!soapPayload) return;
      const soapData = soapPayload.data || soapPayload;
      const incomingReadBack = fullPacket?.read_back_text || soapPayload.read_back_text;
      const toUiTerm = (t, fallback) => {
        if (!t) return fallback || null;
        const verbatim = t.verbatimHi || t.verbatimEn || t.verbatim || t.original || "";
        return {
          term: t.clinical || t.term || fallback?.term || "Symptom",
          hinglish: t.hinglish || fallback?.hinglish || "",
          verbatimHi: verbatim || fallback?.verbatimHi || "",
          verbatimEn: verbatim || fallback?.verbatimEn || "",
          confidence: t.confidence
            ? (typeof t.confidence === "string" ? t.confidence : `${Math.round(t.confidence * 100)}% ASR confidence`)
            : (fallback?.confidence || "96% ASR confidence"),
          timestamp: t.timestamp || "Live Turn"
        };
      };

      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== activeCaseId) return c;
          const nextCc = soapData.S?.chief_complaint
            ? toUiTerm(soapData.S.chief_complaint, c.soap.subjective.chiefComplaint)
            : c.soap.subjective.chiefComplaint;
          const nextAssoc = Array.isArray(soapData.S?.associated_symptoms)
            ? soapData.S.associated_symptoms.map((sym) => toUiTerm(sym))
            : c.soap.subjective.associatedSymptoms;
          const nextVitals = Array.isArray(soapData.O?.vitals_display) && soapData.O.vitals_display.length > 0
            ? soapData.O.vitals_display
            : c.soap.objective.vitals;

          return {
            ...c,
            readBackText: incomingReadBack || c.readBackText,
            soap: {
              ...c.soap,
              subjective: {
                ...c.soap.subjective,
                chiefComplaint: nextCc,
                duration: soapData.S?.duration || c.soap.subjective.duration,
                durationBadge: soapData.S?.duration_audit_tag || c.soap.subjective.durationBadge,
                severity: soapData.S?.severity || c.soap.subjective.severity,
                associatedSymptoms: nextAssoc,
                medications: soapData.S?.medications?.length
                  ? { term: soapData.S.medications.join(", "), original: "Reported" }
                  : c.soap.subjective.medications,
                allergies: soapData.S?.allergies?.length
                  ? { term: soapData.S.allergies.join(", "), original: "Reported" }
                  : c.soap.subjective.allergies
              },
              objective: {
                ...c.soap.objective,
                vitals: nextVitals,
                disclaimer: soapData.O?.note || c.soap.objective.disclaimer
              },
              assessment: {
                ...c.soap.assessment,
                triageLevel: soapData.A?.urgency ? `${soapData.A.urgency.toUpperCase()} TRIAGE` : c.soap.assessment.triageLevel,
                redFlags: soapData.A?.reason || c.soap.assessment.redFlags
              },
              plan: soapData.P || c.soap.plan
            }
          };
        })
      );
    });

    client.on("urgency_update", (urgencyData) => {
      if (!urgencyData) return;
      const lvl = (urgencyData.urgency || "routine").toLowerCase();
      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== activeCaseId) return c;
          const isEmerg = lvl === "emergency";
          const isUrg = lvl === "urgent";
          return {
            ...c,
            triage: lvl,
            queueBadge: isEmerg ? "EMERGENCY STAT" : isUrg ? "Urgent Priority" : "Routine Queue",
            triageTitle: isEmerg
              ? "EMERGENCY / तत्काल आपातकालीन (STAT)"
              : isUrg
              ? "URGENT / त्वरित प्राथमिकता"
              : "ROUTINE / गैर-आपातकालीन",
            triageRationale: urgencyData.rationale || c.triageRationale
          };
        })
      );
    });

    client.on("correction_detected", (corData) => {
      if (!corData) return;
      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== activeCaseId) return c;
          const audit = {
            id: "aud-" + Date.now(),
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            field: corData.field || "Correction",
            change: `${corData.from_val} -> ${corData.to_val}`,
            reason: `Self-correction resolver: replaced preceding token`
          };
          return {
            ...c,
            auditFeed: [audit, ...(c.auditFeed || [])]
          };
        })
      );
    });

    client.on("session_status", (statusData) => {
      if (statusData?.status === "READY FOR DOCTOR") {
        setReadBackStatus("confirmed");
      }
    });

    const connectTimer = setTimeout(() => {
      client.connect();
      wsClientRef.current = client;
    }, 50);

    return () => {
      clearTimeout(connectTimer);
      client.disconnect();
      if (wsClientRef.current === client) {
        wsClientRef.current = null;
      }
    };
  }, [activeCaseId, activeView, addMessage]);

  const selectCase = (caseId) => {
    setActiveCaseId(caseId);
    setReadBackStatus("pending");
    syncChannel?.postMessage({ type: "SELECT_CASE", payload: { id: caseId } });
  };

  /**
   * Resilient Client-Side Clinical Fallback
   * Automatically executes when backend WebSocket is offline or unreachable.
   * Fully supports both Devanagari Hindi and Hinglish script matching.
   */
  const executeLocalClinicalFallback = useCallback((caseId, userText) => {
    const raw = userText.trim();
    const cleanNorm = raw.replace(/[,.।!?\-–—;:()\"\'\\/]/g, ' ').toLowerCase();
    const lower = cleanNorm;
    let isEmergency = false;
    let rationale = "";
    let replyHi = "";
    let replyEn = "";
    let detectedComplaint = null;
    let detectedDuration = null;

    // Helper: checks if text contains any of the search words (Devanagari or English)
    const hasAny = (keywords) => keywords.some((k) => lower.includes(k.toLowerCase()) || raw.toLowerCase().includes(k.toLowerCase()));

    // Negation detection helper for symptoms (e.g. "no fever", "bukhar nahi", "not fever")
    const isNegated = (symKeys) => {
      return symKeys.some((k) => {
        const patterns = [
          new RegExp(`(?:no|without|not|don'?t\\s+have|never\\s+had)\\s+${k}`, 'i'),
          new RegExp(`${k}\\s+(?:nah?i|नहीं|is\\s+not|not\\s+present)`, 'i'),
          new RegExp(`(?:koi|kisi|कोई)\\s+${k}\\s+(?:nah?i|नहीं)`, 'i')
        ];
        return patterns.some((p) => p.test(lower) || p.test(raw));
      });
    };

    const feverNegated = isNegated(["fever", "bukhar", "बुखार", "pyrexia"]);
    const hasPainWord = hasAny(["दर्द", "दुख", "भारी", "dard", "pain", "ache", "takleef", "bhaari"]);
    const hasHead = hasAny(["सर", "सिर", "माथा", "sar", "sir", "head", "forehead", "maatha"]);
    const hasHeadache = (hasHead && hasPainWord) || hasAny(["सर दर्द", "सिर दर्द", "headache", "head pain", "cephalea"]);
    const hasEar = hasAny(["कान", "kaan", "ear", "ears"]);
    const hasEarPain = (hasEar && hasPainWord) || hasAny(["कान दर्द", "कान में दर्द", "ear pain", "otalgia"]);
    const hasTooth = hasAny(["दांत", "दाँत", "मसूड़ा", "मसूड़े", "daant", "dant", "tooth", "teeth", "gum"]);
    const hasToothPain = (hasTooth && hasPainWord) || hasAny(["दांत दर्द", "दांत में दर्द", "toothache", "dental pain"]);
    const hasEye = hasAny(["आंख", "आँख", "आंखों", "aankh", "aankhon", "eye", "eyes"]);
    const hasEyePain = (hasEye && hasPainWord) || hasAny(["आंख दर्द", "आंख में दर्द", "eye pain"]);
    const hasFever = !feverNegated && hasAny(["बुखार", "ताप", "गरम", "थर्मामीटर", "bukhar", "fever", "pyrexia"]);
    const hasCough = hasAny(["खांसी", "खाँसी", "कफ", "बलगम", "khansi", "khaansi", "cough"]);
    const hasVomit = hasAny(["उल्टी", "उलटी", "जी मिचलाना", "वॉमिट", "कै", "ulti", "vomit", "nausea"]);
    const hasAbdominal = hasAny(["पेट दर्द", "पेट में दर्द", "मरोड़", "pet dard", "pet mein", "stomach pain", "abdominal"]) || (hasAny(["पेट", "pet", "stomach", "abdomen"]) && hasPainWord);
    const hasDizziness = hasAny(["चक्कर", "कमजोरी", "कमज़ोरी", "थकान", "घबराहट", "chakkar", "kamzori", "fatigue", "dizziness"]);
    const hasHandPain =
      hasAny(["haath", "haathon", "hath", "hand", "hands", "arm", "arms", "wrist", "finger", "हाथ", "कलाई", "बांह"]) &&
      hasAny(["dard", "pain", "ache", "takleef", "sujan", "soojan", "दर्द", "तकलीफ", "सूजन", "दुख"]);
    const hasLegPain =
      hasAny(["pair", "taang", "ghutn", "leg", "legs", "knee", "knees", "foot", "feet", "पैर", "टांग", "घुटना"]) &&
      hasAny(["dard", "pain", "ache", "takleef", "दर्द", "तकलीफ"]);
    const hasBackPain =
      hasAny(["kamar", "peeth", "back", "spine", "कमर", "पीठ"]) &&
      hasAny(["dard", "pain", "ache", "takleef", "दर्द", "तकलीफ"]);
    const hasJointPain =
      hasAny(["jod", "jodon", "joint", "joints", "जोड़", "गठिया"]) &&
      hasAny(["dard", "pain", "ache", "takleef", "दर्द", "तकलीफ"]);
    const hasBodyPain =
      hasAny(["badan", "sharir", "body ache", "body pain", "बदन", "शरीर"]) &&
      hasAny(["dard", "pain", "ache", "takleef", "दर्द", "तकलीफ"]);
    const hasThroatPain =
      hasAny(["gala", "gale", "throat", "गले", "गला"]) &&
      hasAny(["dard", "kharash", "pain", "sore", "दर्द", "खराश"]);

    // 1. Emergency Red-Flag Detection (Cardiac, Respiratory, Neuro, Bleeding)
    if (hasAny(["सीने में दर्द", "छाती में दर्द", "दिल में दर्द", "जकड़न", "seene mein", "chest pain", "angina"])) {
      isEmergency = true;
      rationale = "Acute Cardiac Red Flag: Chest tightness / chest pain detected.";
      replyHi = "सीने में दर्द या भारीपन गंभीर हो सकता है। मैं तुरंत डॉक्टर को अलर्ट कर रही हूँ। कृपया बैठ जाएं।";
      replyEn = "Seene mein dard gambhir ho sakta hai. Main turant doctor ko alert kar rahi hoon. Kripya baith jayein.";
      detectedComplaint = { term: "Acute Chest Tightness", hinglish: "seene mein dard", verbatimHi: raw };
    } else if (hasAny(["सांस में दिक्कत", "साँस", "सांस फूल", "दम घुट", "saans", "dyspnea", "breathlessness"])) {
      isEmergency = true;
      rationale = "Respiratory Red Flag: Acute dyspnea / shortness of breath detected.";
      replyHi = "सांस में अधिक तकलीफ होने पर तुरंत ऑक्सीजन सहायता की आवश्यकता हो सकती है। डॉक्टर को सूचित किया गया है।";
      replyEn = "Saans mein dikkat hone par turant doctor ko soochit kiya gaya hai.";
      detectedComplaint = { term: "Dyspnea / Respiratory Distress", hinglish: "saans phoolna", verbatimHi: raw };
    } else if (hasAny(["खून की उल्टी", "खून", "बेहोश", "दौरा", "मिर्गी", "khoon", "behosh", "seizure"])) {
      isEmergency = true;
      rationale = "Critical Red Flag: Unconsciousness, severe bleeding, or seizure reported.";
      replyHi = "यह आपातकालीन लक्षण है। कृपया तुरंत 108 पर कॉल करें या इमरजेंसी वार्ड में जाएं।";
      replyEn = "Yeh aapaatkaaleen lakshan hai. Kripya turant emergency room jayein.";
      detectedComplaint = { term: "Critical Neurological / Hemorrhagic Red Flag", hinglish: "emergency", verbatimHi: raw };
    }
    // 2. Read-Back Affirmation
    else if (hasAny(["हाँ", "हां", "बिल्कुल सही", "सही है", "ठीक है", "haan", "sahi", "bilkul", "theek hai", "yes", "ha"])) {
      setReadBackStatus("confirmed");
      replyHi = "धन्यवाद! आपकी सभी जानकारी सफलतापूर्वक दर्ज कर ली गई है और डॉक्टर साहब को भेज दी गई है। कृपया ओपीडी कक्ष के बाहर प्रतीक्षा करें।";
      replyEn = "Dhanyavaad! Aapki sabhi jaankari safaltaapoorvak darj kar li gayi hai aur doctor sahab ko bhej di gayi hai. Kripya OPD room ke baahar prateeksha karein.";
    }
    // 3. Conversational Greeting without symptoms (e.g., "Hello", "Namaste", "हैलो")
    else if (hasAny(["हैलो", "हेलो", "नमस्ते", "नमस्कार", "प्रणाम", "सुप्रभात", "आदाब", "राम राम", "hello", "hi", "hey", "namaste", "namaskar", "pranam", "good morning"]) && !hasHeadache && !hasFever && !hasCough && !hasVomit && !hasAbdominal && !hasDizziness) {
      replyHi = "नमस्ते! बताइए, आज आपको क्या परेशानी या बीमारी महसूस हो रही है? आराम से बोलिए।";
      replyEn = "Namaste! Batayein, aaj aapko kya pareshani ya takleef mehsoos ho rahi hai? Aaram se boliye.";
    }
    // 4. User explicitly says NO FEVER, ONLY HEADACHE (or denies fever and reports headache)
    else if (feverNegated && hasHeadache) {
      detectedComplaint = { term: "Headache / Cephalea", hinglish: "sar dard", verbatimHi: raw };
      replyHi = "जी, मैंने बुखार हटाकर सर दर्द दर्ज कर लिया है। सर दर्द कितने समय से है, और क्या आंखों में भारीपन लग रहा है?";
      replyEn = "Ji, maine bukhar hatakar sar dard note kar liya hai. Sar dard kitne samay se hai, aur kya aankhon mein bhaari pan lag raha hai?";
    }
    // 4. Headache (सर दर्द / Head pain)
    else if (hasHeadache) {
      detectedComplaint = { term: "Headache / Cephalea", hinglish: "sar dard", verbatimHi: raw };
      replyHi = "सर दर्द कितने समय से है, और क्या आंखों में भारीपन लग रहा है या उल्टी का मन हो रहा है?";
      replyEn = "Sar dard kitne samay se hai, aur kya aankhon mein bhaari pan lag raha hai?";
    }
    // 5. Ear Pain (कान में दर्द)
    else if (hasEarPain) {
      detectedComplaint = { term: "Ear Pain / Otalgia", hinglish: "kaan dard", verbatimHi: raw };
      replyHi = "कान में दर्द कितने समय से है, और क्या सुनने में कोई दिक्कत या पानी आ रहा है?";
      replyEn = "Kaan mein dard kitne samay se hai, aur kya sunne mein dikkat hai?";
    }
    // 6. Tooth Pain (दांत में दर्द)
    else if (hasToothPain) {
      detectedComplaint = { term: "Dental Pain / Toothache", hinglish: "daant dard", verbatimHi: raw };
      replyHi = "दांत में दर्द कितने दिन से है, और क्या ठंडा-गर्म लग रहा है या सूजन है?";
      replyEn = "Daant mein dard kitne din se hai, aur kya soojan hai?";
    }
    // 7. Eye Pain (आंख में दर्द)
    else if (hasEyePain) {
      detectedComplaint = { term: "Eye Pain / Ocular Discomfort", hinglish: "aankh dard", verbatimHi: raw };
      replyHi = "आंख में दर्द कितने समय से है, और क्या लालिमा या धुंधला दिख रहा है?";
      replyEn = "Aankh mein dard kitne samay se hai, aur kya laalima hai?";
    }
    // 5. Hand Pain / Pain in hands (हाथ में दर्द)
    else if (hasHandPain) {
      detectedComplaint = { term: "Hand Pain / Arthralgia", hinglish: "haath mein dard", verbatimHi: raw };
      replyHi = "हाथ में दर्द कितने समय से है, और क्या सूजन है या हिलाने में दिक्कत हो रही है?";
      replyEn = "Haath mein dard kitne samay se hai, aur kya soojan ya hilane mein dikkat ho rahi hai?";
    }
    // 6. Leg / Knee Pain (पैर या घुटने में दर्द)
    else if (hasLegPain) {
      detectedComplaint = { term: "Leg Pain / Lower Extremity Pain", hinglish: "pair mein dard", verbatimHi: raw };
      replyHi = "पैर में दर्द कितने समय से है, और क्या चलने में दिक्कत हो रही है?";
      replyEn = "Pair mein dard kitne samay se hai, aur kya chalne mein dikkat ho rahi hai?";
    }
    // 7. Back Pain (कमर दर्द)
    else if (hasBackPain) {
      detectedComplaint = { term: "Back Pain / Lumbago", hinglish: "kamar dard", verbatimHi: raw };
      replyHi = "कमर दर्द कब से हो रहा है? क्या झुकने या चलने पर दर्द बढ़ जाता है?";
      replyEn = "Kamar dard kab se ho raha hai? Kya jhukne par dard badhta hai?";
    }
    // 8. Joint Pain (जोड़ों में दर्द)
    else if (hasJointPain) {
      detectedComplaint = { term: "Joint Pain / Arthralgia", hinglish: "jodon mein dard", verbatimHi: raw };
      replyHi = "जोड़ों में दर्द कितने दिन से है? क्या सुबह अकड़न या सूजन रहती है?";
      replyEn = "Jodon mein dard kitne din se hai? Kya subah akad ya soojan rehti hai?";
    }
    // 9. Generalized Body Ache (बदन दर्द)
    else if (hasBodyPain) {
      detectedComplaint = { term: "Generalized Body Ache / Myalgia", hinglish: "badan dard", verbatimHi: raw };
      replyHi = "बदन दर्द कितने दिन से है? क्या कमजोरी या हल्का बुखार भी लग रहा है?";
      replyEn = "Badan dard kitne din se hai? Kya kamzori ya bukhar bhi lag raha hai?";
    }
    // 10. Sore Throat (गले में दर्द / खराश)
    else if (hasThroatPain) {
      detectedComplaint = { term: "Sore Throat / Pharyngitis", hinglish: "gale mein dard", verbatimHi: raw };
      replyHi = "गले में दर्द या खराश कितने दिन से है, और क्या निगलने में दिक्कत है?";
      replyEn = "Gale mein dard ya kharash kitne din se hai, aur kya nigalne mein dikkat hai?";
    }
    // 5. User negates fever without specifying other symptom yet
    else if (feverNegated) {
      replyHi = "जी, बुखार नहीं है। कृपया बताइए आपको क्या तकलीफ़ हो रही है? जैसे सर दर्द, खांसी, या उल्टी?";
      replyEn = "Ji, bukhar nahi hai. Kripya batayein aapko kya takleef ho rahi hai?";
    }
    // 6. Fever / Pyrexia (बुखार - only if NOT negated)
    else if (hasFever) {
      detectedComplaint = { term: "Fever / Pyrexia", hinglish: "bukhar", verbatimHi: raw };
      replyHi = "बुखार कितने दिन से है, और क्या ठंड या कंपकंपी भी छूट रही है?";
      replyEn = "Bukhar kitne din se hai, aur kya thand ya kampkampi bhi chhoot rahi hai?";
    }
    // 7. Vomiting / Nausea (उल्टी)
    else if (hasVomit) {
      detectedComplaint = { term: "Vomiting / Nausea", hinglish: "ulti aana", verbatimHi: raw };
      replyHi = "उल्टी कितनी बार हुई है, और क्या पेट में दर्द या चक्कर भी आ रहे हैं?";
      replyEn = "Ulti kitni baar hui hai, aur kya pet mein dard ya chakkar bhi aa rahe hain?";
    }
    // 8. Cough / Respiratory (खांसी)
    else if (hasCough) {
      detectedComplaint = { term: "Cough / Bronchial Symptoms", hinglish: "khaansi", verbatimHi: raw };
      replyHi = "खांसी सूखी है या बलगम आ रहा है? यह कितने दिन से हो रही है?";
      replyEn = "Khaansi sookhi hai ya balgam aa raha hai? Yeh kitne din se ho rahi hai?";
    }
    // 9. Abdominal Pain (पेट दर्द)
    else if (hasAbdominal) {
      detectedComplaint = { term: "Abdominal Pain", hinglish: "pet dard", verbatimHi: raw };
      replyHi = "पेट में दर्द किस जगह है, और क्या उल्टी या दस्त भी हो रहे हैं?";
      replyEn = "Pet mein dard kis jagah hai, aur kya ulti ya dast bhi ho rahe hain?";
    }
    // 10. Dizziness & Generalized Weakness (चक्कर / कमजोरी)
    else if (hasDizziness) {
      detectedComplaint = { term: "Dizziness / Generalized Weakness", hinglish: "chakkar aana", verbatimHi: raw };
      replyHi = "चक्कर कब से आ रहे हैं? क्या खड़े होने पर अंधेरा छाता है या घबराहट होती है?";
      replyEn = "Chakkar kab se aa rahe hain? Kya khade hone par andhera chaata hai ya ghabrahat hoti hai?";
    }
    // 20. Generic / Isolated Pain Disambiguation
    else if (hasPainWord) {
      detectedComplaint = { term: "Generalized Pain / Discomfort", hinglish: "dard", verbatimHi: raw };
      replyHi = "जी, दर्द किस जगह हो रहा है? जैसे सर में, पेट में, छाती में या हाथ-पैर में?";
      replyEn = "Ji, dard kis jagah ho raha hai? Jaise sar mein, pet mein, chhati mein ya haath-pair mein?";
    }
    // 21. Duration Detection
    else if (hasAny(["दिन", "घंटे", "घण्टे", "हफ्ते", "महीने", "din", "days", "ghante", "hours", "hafte", "weeks"])) {
      detectedDuration = raw;
      replyHi = "तकलीफ़ हल्की है या बहुत तेज है? क्या आपने इसके लिए कोई दवा ली है?";
      replyEn = "Takleef halki hai ya bahut tez hai? Kya aapne iske liye koi dawai li hai?";
    }
    // 22. General Responsive Follow-Up (Anti-Looping)
    else {
      const activeObj = casesRef.current.find((c) => c.id === caseId);
      const existingCc = activeObj?.soap?.subjective?.chiefComplaint?.term;
      if (!existingCc && !detectedComplaint) {
        replyHi = "माफ़ कीजिए, मैं ठीक से समझ नहीं पाई। क्या आपको बुखार, सर दर्द, पेट दर्द, खांसी या उल्टी जैसी कोई तकलीफ़ है? (या नीचे दिए गए लक्षणों को छूकर चुनें)";
        replyEn = "Maaf kijiye, main theek se samajh nahi payi. Kya aapko bukhar, sar dard, pet dard, khaansi ya ulti jaisi takleef hai?";
      } else {
        replyHi = "जी, आपकी बात नोट कर ली गई है। क्या इसके अलावा कोई और तकलीफ़ है?";
        replyEn = "Ji, aapki baat note kar li gayi hai. Kya iske alawa koi aur takleef hai?";
      }
    }

    // Update SOAP card in state
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const updatedSoap = { ...c.soap };

        // If fever was explicitly negated, remove any pre-existing fever from SOAP
        if (feverNegated) {
          const currentCc = updatedSoap.subjective?.chiefComplaint?.term || "";
          if (currentCc.toLowerCase().includes("fever") || currentCc.toLowerCase().includes("bukhar") || currentCc.toLowerCase().includes("pyrexia")) {
            updatedSoap.subjective = {
              ...updatedSoap.subjective,
              chiefComplaint: null
            };
          }
        }

        if (detectedComplaint) {
          updatedSoap.subjective = {
            ...updatedSoap.subjective,
            chiefComplaint: {
              term: detectedComplaint.term,
              hinglish: detectedComplaint.hinglish,
              verbatimHi: detectedComplaint.verbatimHi,
              verbatimEn: detectedComplaint.verbatimHi,
              confidence: "98% ASR confidence",
              timestamp: "Live Voice Intake"
            }
          };
          // If the newly stated complaint is NOT fever, remove any stale mock fever
          if (!detectedComplaint.term.toLowerCase().includes("fever") && !detectedComplaint.term.toLowerCase().includes("pyrexia")) {
            updatedSoap.subjective.associatedSymptoms = (updatedSoap.subjective.associatedSymptoms || []).filter(
              (s) => !s.term?.toLowerCase().includes("fever") && !s.term?.toLowerCase().includes("pyrexia")
            );
          }
        }

        if (detectedDuration) {
          updatedSoap.subjective = {
            ...updatedSoap.subjective,
            duration: detectedDuration
          };
        }

        if (isEmergency) {
          return {
            ...c,
            triage: "emergency",
            queueBadge: "EMERGENCY STAT",
            triageTitle: "EMERGENCY / तत्काल आपातकालीन (STAT)",
            triageRationale: rationale,
            soap: {
              ...updatedSoap,
              assessment: {
                ...updatedSoap.assessment,
                triageLevel: "RED — Immediate Emergency Escalation",
                redFlags: rationale
              }
            }
          };
        }

        return {
          ...c,
          soap: updatedSoap
        };
      })
    );

    // Add assistant response and speak aloud
    const aiMsg = {
      id: "ai-" + Date.now(),
      sender: "ai",
      hi: replyHi,
      hinglish: replyEn
    };
    addMessage(caseId, aiMsg);
    speechService.speak(replyHi, "hi-IN");
  }, [addMessage]);

  /**
   * Primary patient utterance handler (Speech Recognition or Text Input).
   */
  const processPatientUtterance = useCallback(async (caseId, userText) => {
    if (!userText || !userText.trim()) return;
    const cleanText = userText.trim();

    // 1. Add patient message to chat stream
    addMessage(caseId, {
      id: "p-" + Date.now(),
      sender: "patient",
      hi: cleanText,
      hinglish: cleanText
    });

    // 2. Dispatch to WebSocket if connected
    const sent = wsClientRef.current?.send("transcript_final", { text: cleanText });
    if (!sent) {
      // 3. Fallback to resilient client-side conversational AI
      executeLocalClinicalFallback(caseId, cleanText);
    }
  }, [addMessage, executeLocalClinicalFallback]);

  /**
   * Readback confirmation handler (Buttons or Spoken confirmation)
   */
  const handleReadBackConfirmation = useCallback((confirmed) => {
    if (confirmed) {
      if (readBackStatus === "confirmed") return;
      setReadBackStatus("confirmed");
      addMessage(activeCaseId, {
        id: "conf-" + Date.now(),
        sender: "patient",
        hi: "हाँ, बिल्कुल सही है।",
        hinglish: "Haan, bilkul sahi hai.",
        en: "Haan, bilkul sahi hai."
      });

      const completeHi = "धन्यवाद! आपकी सभी जानकारी सफलतापूर्वक दर्ज कर ली गई है और डॉक्टर साहब को भेज दी गई है। कृपया ओपीडी कक्ष के बाहर प्रतीक्षा करें।";
      const completeEn = "Dhanyavaad! Aapki sabhi jaankari safaltaapoorvak darj kar li gayi hai aur doctor sahab ko bhej di gayi hai. Kripya OPD room ke baahar prateeksha karein.";

      const sent = wsClientRef.current?.send("readback_confirm", { confirmed: true });
      if (!sent) {
        addMessage(activeCaseId, {
          id: "ai-conf-" + Date.now(),
          sender: "ai",
          hi: completeHi,
          hinglish: completeEn,
          en: completeEn
        });
        speechService.speak(completeHi, "hi-IN");
      }
    } else {
      setReadBackStatus("rejected");
      addMessage(activeCaseId, {
        id: "rej-" + Date.now(),
        sender: "patient",
        hi: "नहीं, इसमें थोड़ा बदलाव करना है।",
        hinglish: "Nahi, ismein thoda badlaav karna hai.",
        en: "Nahi, ismein thoda badlaav karna hai."
      });

      const askHi = "जी, कृपया फिर से बोलकर बताएं या नीचे लक्षण चुनें।";
      const askEn = "Ji, kripya phir se bolkar batayein ya neeche lakshan chunein.";

      const sent = wsClientRef.current?.send("readback_confirm", { confirmed: false });
      if (!sent) {
        addMessage(activeCaseId, {
          id: "ai-rej-" + Date.now(),
          sender: "ai",
          hi: askHi,
          hinglish: askEn,
          en: askEn
        });
        speechService.speak(askHi, "hi-IN");
      }
    }
  }, [activeCaseId, addMessage, readBackStatus]);

  /**
   * Symptom touch tile selection handler
   */
  const handleSymptomTileSelection = useCallback((sym) => {
    addTile(sym.id);
    const utterance = `मुझे ${sym.hi} भी है।`;
    processPatientUtterance(activeCaseId, utterance);
  }, [activeCaseId, addTile, processPatientUtterance]);

  return (
    <SessionContext.Provider
      value={{
        cases,
        activeCase,
        selectCase,
        readBackStatus,
        selectedTiles,
        wsConnected,
        calledPatient,
        clearCalledPatient,
        savePrescription,
        completeConsultation,
        deleteSession,
        callPatient,
        startNewPatientSession,
        initPatientSession,
        processPatientUtterance,
        handleReadBackConfirmation,
        handleSymptomTileSelection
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
