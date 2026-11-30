// Free 100% client-side Marathi & English Voice Parser for Substation Tripping Register

export interface ParsedTripVoice {
  relay: string;
  faultCurrent: string;
  remark: string;
  rawNormalized: string;
}

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9'
};

export function normalizeDigits(input: string): string {
  return (input || '').replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);
}

// Normalize thousands commas inside numbers e.g. "1,250" -> "1250" without affecting "450, 420"
function normalizeNumericCommas(input: string): string {
  return input.replace(/(\d),(\d{3})(?!\d)/g, '$1$2');
}

interface RelayRule {
  label: string;
  patterns: RegExp[];
}

const RELAY_RULES: RelayRule[] = [
  {
    label: 'O/C',
    patterns: [
      /(?<![a-zA-Z])o\s*\/?\s*c(?![a-zA-Z])/gi,
      /(?<![a-zA-Z])over\s*-?\s*current(?![a-zA-Z])/gi,
      /ओव्हर\s*करंट/gi,
      /ओवर\s*करंट/gi,
      /(?<![\u0900-\u097F])ओ\s*सी(?:\s+रिले)?(?![\u0900-\u097F])/gi
    ]
  },
  {
    label: 'E/F',
    patterns: [
      /(?<![a-zA-Z])e\s*\/?\s*f(?![a-zA-Z])/gi,
      /(?<![a-zA-Z])earth\s*-?\s*fault(?![a-zA-Z])/gi,
      /अर्थ\s*फॉल्ट/gi,
      /अर्थिंग\s*फॉल्ट/gi,
      /(?<![\u0900-\u097F])ई\s*एफ(?:\s+रिले)?(?![\u0900-\u097F])/gi
    ]
  },
  {
    label: 'Inst.',
    patterns: [
      /(?<![a-zA-Z])inst(?:antaneous)?\.?(?![a-zA-Z])/gi,
      /इन्स्टंट(?:ेनिअस)?/gi,
      /तात्काळ\s*ट्रिप/gi
    ]
  },
  {
    label: 'Buchholz',
    patterns: [/(?<![a-zA-Z])buchholz(?![a-zA-Z])/gi, /बुकहोल्झ/gi, /बखोल्झ/gi]
  },
  {
    label: 'Diff. (87)',
    patterns: [/(?<![a-zA-Z])differential(?![a-zA-Z])/gi, /(?<!\d)87(?!\d)/g, /डिफरन्शियल/gi]
  },
  {
    label: 'Master Trip (86)',
    patterns: [
      /(?<![a-zA-Z])master\s*trip(?![a-zA-Z])/gi,
      /(?<!\d)86\s*relay(?![a-zA-Z])/gi,
      /मास्टर\s*ट्रिप/gi
    ]
  },
  {
    label: 'U/V',
    patterns: [
      /(?<![a-zA-Z])under\s*-?\s*voltage(?![a-zA-Z])/gi,
      /(?<![a-zA-Z])u\s*\/\s*v(?![a-zA-Z])/gi,
      /अंडर\s*व्होल्टेज/gi
    ]
  },
  {
    label: 'O/V',
    patterns: [
      /(?<![a-zA-Z])over\s*-?\s*voltage(?![a-zA-Z])/gi,
      /(?<![a-zA-Z])o\s*\/\s*v(?![a-zA-Z])/gi,
      /ओव्हर\s*व्होल्टेज/gi
    ]
  },
  {
    label: 'WTI',
    patterns: [/(?<![a-zA-Z])wti(?![a-zA-Z])/gi, /winding\s*temp/gi, /वायंडिंग\s*तापमान/gi]
  },
  {
    label: 'OTI',
    patterns: [/(?<![a-zA-Z])oti(?![a-zA-Z])/gi, /oil\s*temp/gi, /ऑईल\s*तापमान/gi]
  },
  {
    label: 'PRV',
    patterns: [/(?<![a-zA-Z])prv(?![a-zA-Z])/gi, /pressure\s*relief/gi]
  },
  {
    label: 'LC / Permit',
    patterns: [/(?<![a-zA-Z])l\.?\s*c\.?(?![a-zA-Z])/gi, /एल\s*सी/gi, /लाइन\s*क्लियर/gi]
  }
];

// Full Marathi & English unit pattern with strict trailing boundary so 'a' never steals from 'and'
const UNIT_CORE =
  '(?:k\\s*a|kilo\\s*amp(?:ere)?s?|के\\s*ए|किलो\\s*(?:एम्पिअर|एम्पियर|एंपियर|अँपिअर|अँपियर|ॲम्पिअर|ॲम्पियर)|amp(?:ere|ier)?s?|a|एम्पिअर|एम्पियर|एंपियर|अँपिअर|अँपियर|अॅम्पिअर|अॅम्पियर|ॲम्पिअर|ॲम्पियर|ॲंपियर|अँप|एम्प|एंप|अॅम्प|ॲम्प|ॲंप)';
const UNIT_BOUNDED = `(?:${UNIT_CORE})(?![a-zA-Z\\u0900-\\u097F])`;

const PHASE_WORD_REQ = '\\s*-?\\s*(?:phase|face|ph|फेज|फेस|फेझ)';
const PHASE_WORD_OPT = `(?:${PHASE_WORD_REQ})?`;
const MARATHI_SUFFIX_OPT = '(?:चा|ची|चे|ला|वर|मध्ये|मधे|ने)?';
const FILLER_BETWEEN =
  '(?:\\s*(?:[:=\\-]|वर|मध्ये|मधे|ला|चे|चा|ची|फॉल्ट\\s*करंट|करंट|fault\\s*current|current|is|at|equals?))*';

type PhaseKey = 'R' | 'Y' | 'B' | 'N';

const PHASE_SPECS: { key: PhaseKey; token: string }[] = [
  {
    key: 'R',
    token:
      `(?:(?<![a-zA-Z])(?:(?:r|red)${PHASE_WORD_OPT}|(?:ar|are|aar)${PHASE_WORD_REQ})(?![a-zA-Z])|(?<![\\u0900-\\u097F])(?:आर|आर्|रेड|लाल)${PHASE_WORD_OPT}${MARATHI_SUFFIX_OPT}(?![\\u0900-\\u097F]))`
  },
  {
    key: 'Y',
    token:
      `(?:(?<![a-zA-Z])(?:(?:y|yellow)${PHASE_WORD_OPT}|(?:why|wai|wi)${PHASE_WORD_REQ})(?![a-zA-Z])|(?<![\\u0900-\\u097F])(?:वाय|व्हाय|वाई|वाए|येलो|पिवळा)${PHASE_WORD_OPT}${MARATHI_SUFFIX_OPT}(?![\\u0900-\\u097F]))`
  },
  {
    key: 'B',
    token:
      `(?:(?<![a-zA-Z])(?:(?:b|blue)${PHASE_WORD_OPT}|(?:be|bee|bi)${PHASE_WORD_REQ})(?![a-zA-Z])|(?<![\\u0900-\\u097F])(?:बी|बि|भी|ब्लू|ब्लु|निळा)${PHASE_WORD_OPT}${MARATHI_SUFFIX_OPT}(?![\\u0900-\\u097F]))`
  },
  {
    key: 'N',
    token:
      `(?:(?<![a-zA-Z])(?:(?:neutral|earth\\s*current|earth|n|e)${PHASE_WORD_OPT}|en${PHASE_WORD_REQ})(?![a-zA-Z])|(?<![\\u0900-\\u097F])(?:न्यूट्रल|न्युट्रल|न्यूटल|नूट्रल|अर्थ\\s*करंट|अर्थिंग|अर्थ|एन|आय\\s*एन|आय\\s*ई)${PHASE_WORD_OPT}${MARATHI_SUFFIX_OPT}(?![\\u0900-\\u097F]))`
  }
];

function formatUnit(rawUnit: string): 'kA' | 'A' {
  const u = (rawUnit || '').toLowerCase().trim();
  if (u.includes('k') || u.includes('के') || u.includes('किलो')) return 'kA';
  return 'A';
}

function parsePhaseMap(text: string): {
  map: Partial<Record<PhaseKey, string>>;
  strippedText: string;
} {
  let working = normalizeNumericCommas(normalizeDigits(text));
  const found: Partial<Record<PhaseKey, string>> = {};

  // Pass 1: Phase BEFORE number (e.g., "आर फेज 450 एम्पिअर", "वाय फेजचा करंट 420", "B phase 380A")
  for (const spec of PHASE_SPECS) {
    const rxForward = new RegExp(
      `(${spec.token})${FILLER_BETWEEN}\\s*(\\d+(?:\\.\\d+)?)\\s*(${UNIT_BOUNDED})?`,
      'gi'
    );
    working = working.replace(rxForward, (_full, _ph, num, unit) => {
      const u = formatUnit(unit || '');
      found[spec.key] = `${num} ${u}`;
      return ' ';
    });
  }

  // Pass 2: Number BEFORE phase (e.g., "450 एम्पिअर आर फेज", "420 A Y phase")
  for (const spec of PHASE_SPECS) {
    const rxReverse = new RegExp(
      `(\\d+(?:\\.\\d+)?)\\s*(${UNIT_BOUNDED})?\\s*(?:चा|ची|चे|for|on|in)?\\s*(${spec.token})`,
      'gi'
    );
    working = working.replace(rxReverse, (_full, num, unit) => {
      if (!found[spec.key]) {
        const u = formatUnit(unit || '');
        found[spec.key] = `${num} ${u}`;
      }
      return ' ';
    });
  }

  return { map: found, strippedText: working };
}

function formatPhaseMap(map: Partial<Record<PhaseKey, string>>): string {
  const orderedKeys: PhaseKey[] = ['R', 'Y', 'B', 'N'];
  return orderedKeys
    .filter((k) => Boolean(map[k]))
    .map((k) => `${k}: ${map[k]}`)
    .join(', ');
}

export function extractFaultCurrent(transcript: string): {
  formatted: string;
  strippedText: string;
} {
  const { map, strippedText } = parsePhaseMap(transcript);
  let working = strippedText;
  const phaseFormatted = formatPhaseMap(map);

  // Also check if there are any additional explicit unit-bearing current values (e.g. "450 A, 420 A, 380 A")
  const extraMatches: string[] = [];
  const genericRx = new RegExp(
    `(?:फॉल्ट\\s*करंट|fault\\s*current|करंट|current)?\\s*[:=\\-]?\\s*(\\d+(?:\\.\\d+)?)\\s*(${UNIT_BOUNDED})`,
    'gi'
  );
  working = working.replace(genericRx, (_full, num, unit) => {
    extraMatches.push(`${num} ${formatUnit(unit || '')}`);
    return ' ';
  });

  if (phaseFormatted) {
    const combined =
      extraMatches.length > 0
        ? `${phaseFormatted}, ${extraMatches.join(', ')}`
        : phaseFormatted;
    return { formatted: combined, strippedText: working };
  }

  if (extraMatches.length > 0) {
    return { formatted: extraMatches.join(', '), strippedText: working };
  }

  // Fallback: "फॉल्ट करंट 450, 420, 380" (multiple bare numbers right after fault current phrase)
  const bareListRx =
    /(?:फॉल्ट\s*करंट|fault\s*current)\s*(?:[:=\-]|आहे)?\s*(\d+(?:\.\d+)?(?:\s*(?:,|आणि|व|and|\s)\s*\d+(?:\.\d+)?)*)/gi;
  const bareMatches: string[] = [];
  working = working.replace(bareListRx, (_full, numList: string) => {
    const nums = numList.match(/\d+(?:\.\d+)?/g) || [];
    nums.forEach((n) => bareMatches.push(`${n} A`));
    return ' ';
  });

  return {
    formatted: bareMatches.join(', '),
    strippedText: working
  };
}

// Merge previously entered fault currents with newly spoken ones (updates matching phases, appends new ones!)
export function mergeFaultCurrents(existing: string, incoming: string): string {
  const prevClean = (existing || '').trim();
  const nextClean = (incoming || '').trim();
  if (!nextClean) return prevClean;
  if (!prevClean || prevClean === '—') return nextClean;

  const prevParsed = parsePhaseMap(prevClean);
  const nextParsed = parsePhaseMap(nextClean);
  const prevHasPhases = Object.keys(prevParsed.map).length > 0;
  const nextHasPhases = Object.keys(nextParsed.map).length > 0;

  if (prevHasPhases && nextHasPhases) {
    const mergedMap: Partial<Record<PhaseKey, string>> = {
      ...prevParsed.map,
      ...nextParsed.map
    };
    return formatPhaseMap(mergedMap);
  }

  // Avoid exact duplicate string
  if (prevClean.toLowerCase().includes(nextClean.toLowerCase())) {
    return prevClean;
  }

  return `${prevClean}, ${nextClean}`;
}

export function parseTripVoiceTranscript(transcript: string): ParsedTripVoice {
  const normalized = normalizeNumericCommas(normalizeDigits(transcript))
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) {
    return { relay: '', faultCurrent: '', remark: '', rawNormalized: '' };
  }

  // 1. Extract fault current first (so phase letters + numbers are cleanly separated)
  const { formatted: faultCurrent, strippedText: afterCurrent } =
    extractFaultCurrent(normalized);

  // 2. Extract relay indications
  const relays: string[] = [];
  let afterRelay = afterCurrent;
  for (const rule of RELAY_RULES) {
    let matched = false;
    for (const pat of rule.patterns) {
      if (pat.test(afterRelay)) {
        matched = true;
        afterRelay = afterRelay.replace(pat, ' ');
      }
      pat.lastIndex = 0;
    }
    if (matched) relays.push(rule.label);
  }

  // 3. Clean remaining text as reason/remark
  let reason = afterRelay
    .replace(/(?<![a-zA-Z])(?:relay|fault\s*current|reason|remark|indication)(?![a-zA-Z])/gi, ' ')
    .replace(/(?:रिले\s*इंडिकेशन|रिले|फॉल्ट\s*करंट|इंडिकेशन|आणि\s*कारण|कारण|शेरा)/gi, ' ')
    .replace(/^[\s,.:;\-–—]+|[\s,.:;\-–—]+$/g, '')
    .replace(/\s*,\s*,+/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();

  reason = reason
    .replace(/^(?:(?:आणि|व|तसेच|आला|आले|झाला|झाले|आहे|and|with)(?:\s+|$))+/gi, '')
    .replace(/(?:(?:^|\s+)(?:आणि|व|आहे|and))+$/gi, '')
    .trim();

  if (!reason && !faultCurrent && relays.length === 0) {
    reason = normalized;
  }

  return {
    relay: relays.join(', '),
    faultCurrent,
    remark: reason,
    rawNormalized: normalized
  };
}

export function formatFaultCurrentOnlyVoice(transcript: string): string {
  const { formatted } = extractFaultCurrent(transcript);
  if (formatted) return formatted;

  // If user clicked the dedicated Fault Current mic and spoke multiple bare numbers like "450 420 380"
  const norm = normalizeNumericCommas(normalizeDigits(transcript)).trim();
  const bareNums = norm.match(/\d+(?:\.\d+)?/g);
  if (bareNums && bareNums.length > 0 && /^[\d\s,.\-–/आणिवand]+$/i.test(norm)) {
    return bareNums.map((n) => `${n} A`).join(', ');
  }
  return norm.replace(/\s+/g, ' ');
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onresult: ((ev: {
    resultIndex: number;
    results: ArrayLike<{
      isFinal: boolean;
      0: { transcript: string };
    }>;
  }) => void) | null;
}

export function createSpeechRecognition(
  lang: 'mr-IN' | 'en-IN'
): BrowserSpeechRecognition | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = lang;
  // Continuous listening lets operators speak R, Y, B, N fault currents + reason naturally without getting cut off
  rec.continuous = true;
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  return rec;
}
