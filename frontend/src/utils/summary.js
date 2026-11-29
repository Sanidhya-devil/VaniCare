/**
 * Dynamic Clinical Read-Back Summary Generator.
 * Formulates a culturally empathetic, conversational Hindi summary of extracted SOAP fields.
 * Path: vanicare/frontend/src/utils/summary.js
 */

const HINDI_SYMPTOM_MAP = {
  headache: 'सर दर्द',
  'sar dard': 'सर दर्द',
  fever: 'बुखार',
  bukhar: 'बुखार',
  pyrexia: 'बुखार',
  cough: 'खांसी',
  khaansi: 'खांसी',
  khansi: 'खांसी',
  'dry cough': 'सूखी खांसी',
  vomiting: 'उल्टी',
  ulti: 'उल्टी',
  nausea: 'जी मिचलाना',
  dizziness: 'चक्कर',
  chakkar: 'चक्कर',
  weakness: 'कमजोरी',
  kamzori: 'कमजोरी',
  fatigue: 'थकान',
  'chest pain': 'सीने में दर्द',
  'seene mein dard': 'सीने में दर्द',
  'chest tightness': 'सीने में भारीपन / जकड़न',
  dyspnea: 'सांस फूलना',
  'saans phoolna': 'सांस में तकलीफ',
  breathlessness: 'सांस फूलना',
  'abdominal pain': 'पेट दर्द',
  'pet dard': 'पेट दर्द',
  diarrhea: 'दस्त',
  dast: 'दस्त',
  'body ache': 'बदन दर्द',
  'body pain': 'बदन दर्द',
  cold: 'सर्दी जुकाम'
};

export function translateSymptomToHindi(term) {
  if (!term) return '';
  const clean = term.toLowerCase().trim();
  for (const [k, v] of Object.entries(HINDI_SYMPTOM_MAP)) {
    if (clean === k || clean.includes(k)) {
      return v;
    }
  }
  return term;
}

export function translateDurationToHindi(duration) {
  if (!duration || duration === 'pending' || duration === 'none' || duration === '—') return '';
  let d = duration.toLowerCase().trim();
  d = d
    .replace(/days?/g, 'दिन')
    .replace(/hours?/g, 'घंटे')
    .replace(/weeks?/g, 'हफ्ते')
    .replace(/months?/g, 'महीने');
  return d;
}

export function generateReadBackSummary(soap, patientName = 'मरीज़') {
  if (!soap || !soap.subjective) {
    return `${patientName} जी, कृपया अपनी तकलीफ़ बोलकर बताएं।`;
  }

  const subj = soap.subjective;
  const parts = [];

  // 1. Chief Complaint & Duration
  const rawCc = subj.chiefComplaint?.hinglish || subj.chiefComplaint?.term || '';
  const ccHindi = translateSymptomToHindi(rawCc);

  const rawDur = subj.duration;
  const durHindi = translateDurationToHindi(rawDur);

  if (ccHindi) {
    if (durHindi) {
      parts.push(`${durHindi} से ${ccHindi} की परेशानी है`);
    } else {
      parts.push(`${ccHindi} की परेशानी है`);
    }
  }

  // 2. Associated Symptoms
  const assoc = subj.associatedSymptoms || [];
  if (assoc.length > 0) {
    const assocHindi = assoc
      .map((s) => translateSymptomToHindi(s.hinglish || s.term || s.clinical || ''))
      .filter(Boolean);
    if (assocHindi.length > 0) {
      parts.push(`साथ ही ${assocHindi.join(' और ')} भी हो रहा है`);
    }
  }

  // 3. Medications
  let medTerm = '';
  if (typeof subj.medications === 'string') {
    medTerm = subj.medications;
  } else if (subj.medications && typeof subj.medications === 'object') {
    medTerm = subj.medications.term || '';
  }
  if (medTerm && !medTerm.toLowerCase().includes('none') && medTerm !== 'pending') {
    parts.push(`दवा में ${medTerm} ली थी`);
  }

  if (parts.length > 0) {
    return `${patientName} जी, मैंने यह समझा: ${parts.join(', ')}। क्या यह विवरण बिल्कुल सही है?`;
  }

  return `${patientName} जी, कृपया अपनी तकलीफ़ बोलकर बताएं।`;
}
