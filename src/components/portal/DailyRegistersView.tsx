import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Printer,
  Filter,
  RotateCcw,
  BatteryCharging,
  Copy,
  Sparkles,
  Eye,
  Lock,
  Clock,
  Zap,
  Gauge,
  Pencil,
  Save,
  X,
  Mic,
  MicOff,
  Square
} from 'lucide-react';
import {
  BatteryCellReading,
  BatteryRecord,
  EnergyRecord,
  HandoverRecord,
  IORecord,
  LoadRecord,
  SubstationRecord,
  TripRecord
} from '../../types/portal';
import {
  calcDurationLabel,
  calcMinutesDiff,
  dmyFull,
  formatYmTitle,
  pad2
} from '../../utils/portalStorage';
import { getTodayStr, MONTHS } from '../../data/sartodiMasterData';
import { Time24Input } from './Time24Input';
import {
  BrowserSpeechRecognition,
  createSpeechRecognition,
  formatFaultCurrentOnlyVoice,
  isSpeechRecognitionSupported,
  mergeFaultCurrents,
  normalizeDigits,
  parseTripVoiceTranscript
} from '../../utils/tripVoiceParser';

const inputCls =
  'w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs';

const TRIP_TYPES = [
  { code: 'TP', label: 'TP - Tripping (फॉल्ट ट्रिपिंग)' },
  { code: 'HT', label: 'HT - Hand Trip (हॅण्ड ट्रिप)' },
  { code: 'SD', label: 'SD - Shutdown / LC (शटडाउन)' },
  { code: 'BD', label: 'BD - Breakdown (ब्रेकडाउन)' },
  { code: 'LS', label: 'LS - Load Shedding (लोडशेडिंग)' },
  { code: 'PL', label: 'PL - Plan Load Shedding (नियोजित लोडशेडिंग)' }
] as const;

const TRIP_FEEDERS = [
  '33 KV INCOMMER',
  'POWER T/F NO.1',
  'POWER T/F NO. 2',
  '11 K.V. INCOMMER L.V. NO. 1',
  '11 K.V. INCOMMER L.V. NO. 2',
  '11 K.V. SAPHALA FEEDER (205)',
  '11 K.V. DFCC RAILWAY FEEDER (204)',
  '11 K.V. NAVGHAR FEEDER (203)',
  '11 K.V. PARGAON FEEDER (201)'
] as const;

const getTripCode = (typeStr: string): string => {
  const prefix = (typeStr || '').trim().split(/\s+/)[0]?.toUpperCase() || '';
  return prefix;
};

const formatTotalOutage = (totalMins: number): string => {
  if (totalMins <= 0) return '0 मि.';
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h === 0) return `${m} मि.`;
  return `${h} तास ${m} मि. (${totalMins} मि.)`;
};

// ==================== MODULE 4: TRIPPING ====================
interface TrippingViewProps {
  sub: SubstationRecord;
  isAdmin: boolean;
  canDownloadPdf: boolean;
  onPdfLocked: () => void;
  onBack: () => void;
  onAdd: (rec: TripRecord) => void;
  onUpdate: (rec: TripRecord) => void;
  onDelete: (id: string) => void;
}

export const TrippingView: React.FC<TrippingViewProps> = ({
  sub,
  isAdmin,
  canDownloadPdf,
  onPdfLocked,
  onBack,
  onAdd,
  onUpdate,
  onDelete
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState(getTodayStr());
  const [type, setType] = useState<string>(TRIP_TYPES[0].label);
  const [feeder, setFeeder] = useState<string>('11 K.V. SAPHALA FEEDER (205)');
  const [offTime, setOffTime] = useState('09:00');
  const [onTime, setOnTime] = useState('09:15');
  const [relay, setRelay] = useState('');
  const [faultCurrent, setFaultCurrent] = useState('');
  const [remark, setRemark] = useState('');

  // Free Browser Voice Assistant (Web Speech API — Marathi / English)
  const [voiceLang, setVoiceLang] = useState<'mr-IN' | 'en-IN'>('mr-IN');
  const [listeningTarget, setListeningTarget] = useState<
    null | 'smart' | 'relay' | 'faultCurrent' | 'remark'
  >(null);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [voiceFeedback, setVoiceFeedback] = useState<{
    type: 'info' | 'success' | 'error';
    text: string;
  } | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const speechSupported = useMemo(() => isSpeechRecognitionSupported(), []);

  const clearSilenceTimer = () => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };

  const stopVoice = () => {
    clearSilenceTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore already stopped
      }
      recognitionRef.current = null;
    }
    setListeningTarget(null);
  };

  useEffect(() => {
    return () => {
      clearSilenceTimer();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const startVoiceFor = (target: 'smart' | 'relay' | 'faultCurrent' | 'remark') => {
    if (listeningTarget === target) {
      stopVoice();
      return;
    }
    stopVoice();

    if (!speechSupported) {
      setVoiceFeedback({
        type: 'error',
        text: 'या ब्राउझरमध्ये Voice Input उपलब्ध नाही. कृपया Google Chrome किंवा Android Chrome वापरा.'
      });
      return;
    }

    const rec = createSpeechRecognition(voiceLang);
    if (!rec) {
      setVoiceFeedback({
        type: 'error',
        text: 'माइक सेवा सुरू करता आली नाही.'
      });
      return;
    }

    let latestFullText = '';
    setLiveTranscript('');
    setVoiceFeedback({
      type: 'info',
      text:
        target === 'smart'
          ? 'ऐकत आहे... सर्व फेजचे फॉल्ट करंट, रिले व कारण सलग बोला (बोलून झाल्यावर ‘थांबवा’ दाबा किंवा ४ सेकंद थांबा)'
          : target === 'faultCurrent'
          ? 'ऐकत आहे... R, Y, B, N सर्व फॉल्ट करंट सलग बोला (उदा. आर फेज 450, वाय फेज 420, बी फेज 380, न्यूट्रल 120)'
          : target === 'relay'
          ? 'ऐकत आहे... रिले इंडिकेशन बोला (उदा. ओव्हर करंट, अर्थ फॉल्ट)'
          : 'ऐकत आहे... ट्रिपिंगचे कारण / शेरा बोला...'
    });
    setListeningTarget(target);
    recognitionRef.current = rec;

    rec.onresult = (ev) => {
      // Rebuild complete transcript from index 0 (avoids duplicate/dropped segments on Android Chrome)
      const segments: string[] = [];
      for (let i = 0; i < ev.results.length; i++) {
        const piece = (ev.results[i]?.[0]?.transcript || '').trim();
        if (piece) segments.push(piece);
      }
      const combined = segments.join(' ').trim();
      latestFullText = combined;
      setLiveTranscript(normalizeDigits(combined));

      // Auto-stop gracefully after 4 seconds of silence once speaking has started
      clearSilenceTimer();
      silenceTimerRef.current = window.setTimeout(() => {
        if (recognitionRef.current === rec) {
          try {
            rec.stop();
          } catch {
            // ignore
          }
        }
      }, 4000);
    };

    rec.onerror = (ev) => {
      clearSilenceTimer();
      const code = ev?.error || '';
      if (code === 'aborted') {
        setListeningTarget(null);
        recognitionRef.current = null;
        return;
      }
      let msg = 'आवाज ओळखताना अडचण आली. कृपया पुन्हा प्रयत्न करा.';
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        msg = 'मायक्रोफोनची परवानगी (Microphone Permission) नाकारली गेली आहे. कृपया ब्राउझरमध्ये माइक Allow करा.';
      } else if (code === 'no-speech') {
        msg = 'कोणताही आवाज ऐकू आला नाही. कृपया माइकजवळ स्पष्ट बोला.';
      } else if (code === 'network') {
        msg = 'व्हॉइस ओळखण्यासाठी इंटरनेट कनेक्शन आवश्यक आहे.';
      }
      setVoiceFeedback({ type: 'error', text: msg });
      setListeningTarget(null);
      recognitionRef.current = null;
    };

    rec.onend = () => {
      clearSilenceTimer();
      const spoken = latestFullText.trim();
      setListeningTarget(null);
      recognitionRef.current = null;

      if (!spoken) return;

      if (target === 'smart') {
        const parsed = parseTripVoiceTranscript(spoken);
        if (parsed.relay) setRelay(parsed.relay);
        if (parsed.faultCurrent) {
          setFaultCurrent((prev) => mergeFaultCurrents(prev, parsed.faultCurrent));
        }
        if (parsed.remark) setRemark(parsed.remark);

        const filledParts: string[] = [];
        if (parsed.relay) filledParts.push(`रिले: ${parsed.relay}`);
        if (parsed.faultCurrent) filledParts.push(`फॉल्ट करंट: ${parsed.faultCurrent}`);
        if (parsed.remark) filledParts.push(`कारण: ${parsed.remark}`);

        setVoiceFeedback({
          type: 'success',
          text:
            filledParts.length > 0
              ? `ऑटो-फिल झाले (${filledParts.join(' • ')}) — कृपया तपासून 'नोंद सेव्ह करा' दाबा.`
              : 'मजकूर भरला गेला — कृपया तपासून सेव्ह करा.'
        });
      } else if (target === 'faultCurrent') {
        const formatted = formatFaultCurrentOnlyVoice(spoken);
        setFaultCurrent((prev) => mergeFaultCurrents(prev, formatted));
        setVoiceFeedback({
          type: 'success',
          text: `फॉल्ट करंट जोडला गेला: ${formatted} (आणखी फेज जोडण्यासाठी पुन्हा माइक दाबून बोलू शकता)`
        });
      } else if (target === 'relay') {
        const parsed = parseTripVoiceTranscript(spoken);
        const val = parsed.relay || normalizeDigits(spoken);
        setRelay(val);
        setVoiceFeedback({
          type: 'success',
          text: `रिले इंडिकेशन भरले गेले: ${val}`
        });
      } else {
        const cleanReason = normalizeDigits(spoken);
        setRemark((prev) => (prev.trim() ? `${prev.trim()}, ${cleanReason}` : cleanReason));
        setVoiceFeedback({
          type: 'success',
          text: 'ट्रिपिंगचे कारण / शेरा भरला गेला.'
        });
      }
    };

    try {
      rec.start();
    } catch {
      clearSilenceTimer();
      setVoiceFeedback({
        type: 'error',
        text: 'माइक सुरू करता आला नाही. कृपया पुन्हा क्लिक करा.'
      });
      setListeningTarget(null);
      recognitionRef.current = null;
    }
  };

  // Filters for viewing & PDF printing
  const [filterMonth, setFilterMonth] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterFeeder, setFilterFeeder] = useState<string>('ALL');

  const feederFilterOptions = useMemo(() => {
    const set = new Set<string>(TRIP_FEEDERS);
    sub.trips.forEach((t) => {
      if (t.feeder) set.add(t.feeder);
    });
    return Array.from(set);
  }, [sub.trips]);

  const filteredTrips = useMemo(() => {
    return [...sub.trips]
      .filter((t) => {
        if (filterMonth && !(t.date || '').startsWith(filterMonth)) return false;
        if (filterType !== 'ALL' && getTripCode(t.type) !== filterType) return false;
        if (filterFeeder !== 'ALL' && t.feeder !== filterFeeder) return false;
        return true;
      })
      .sort((a, b) => {
        const dCmp = (b.date || '').localeCompare(a.date || '');
        if (dCmp !== 0) return dCmp;
        return (b.offTime || '').localeCompare(a.offTime || '');
      });
  }, [sub.trips, filterMonth, filterType, filterFeeder]);

  const summary = useMemo(() => {
    const counts: Record<string, number> = {
      TP: 0,
      HT: 0,
      SD: 0,
      BD: 0,
      LS: 0,
      PL: 0
    };
    let totalMins = 0;
    filteredTrips.forEach((t) => {
      const c = getTripCode(t.type);
      if (c in counts) counts[c] += 1;
      totalMins += calcMinutesDiff(t.offTime, t.onTime);
    });
    return {
      total: filteredTrips.length,
      counts,
      totalMins
    };
  }, [filteredTrips]);

  const hasActiveFilters = filterMonth !== '' || filterType !== 'ALL' || filterFeeder !== 'ALL';

  const resetFilters = () => {
    setFilterMonth('');
    setFilterType('ALL');
    setFilterFeeder('ALL');
  };

  const handlePrintTrips = () => {
    if (!canDownloadPdf) {
      onPdfLocked();
      return;
    }
    document.body.classList.add('print-trip');
    const cleanup = () => {
      document.body.classList.remove('print-trip');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => window.print(), 80);
  };

  const resetTripForm = () => {
    stopVoice();
    setEditingId(null);
    setDate(getTodayStr());
    setType(TRIP_TYPES[0].label);
    setFeeder('11 K.V. SAPHALA FEEDER (205)');
    setOffTime('09:00');
    setOnTime('09:15');
    setRelay('');
    setFaultCurrent('');
    setRemark('');
    setLiveTranscript('');
    setVoiceFeedback(null);
  };

  const startEditTrip = (t: TripRecord) => {
    stopVoice();
    setEditingId(t.id);
    setDate(t.date || getTodayStr());
    const matchedType = TRIP_TYPES.find(
      (tt) => tt.label === t.type || tt.code === getTripCode(t.type)
    );
    setType(matchedType ? matchedType.label : t.type || TRIP_TYPES[0].label);
    setFeeder(t.feeder || '11 K.V. SAPHALA FEEDER (205)');
    setOffTime(t.offTime || '09:00');
    setOnTime(t.onTime || '09:15');
    setRelay(t.relay === '—' ? '' : t.relay || '');
    setFaultCurrent(t.faultCurrent === '—' ? '' : t.faultCurrent || '');
    setRemark(t.remark === '—' ? '' : t.remark || '');
    setLiveTranscript('');
    setVoiceFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    stopVoice();
    const payload: TripRecord = {
      id: editingId || `tr_${Date.now()}`,
      date,
      type,
      feeder,
      offTime,
      onTime,
      duration: calcDurationLabel(offTime, onTime),
      relay: relay.trim() || '—',
      faultCurrent: faultCurrent.trim() || '—',
      remark: remark.trim() || '—'
    };
    if (editingId) {
      onUpdate(payload);
      resetTripForm();
    } else {
      onAdd(payload);
      setRelay('');
      setFaultCurrent('');
      setRemark('');
      setLiveTranscript('');
      setVoiceFeedback(null);
    }
  };

  const periodLabel = filterMonth ? formatYmTitle(filterMonth) : 'सर्व नोंदी (All Records)';
  const activeTypeLabel =
    filterType === 'ALL'
      ? 'सर्व प्रकार'
      : TRIP_TYPES.find((x) => x.code === filterType)?.label || filterType;

  return (
    <section className="space-y-4">
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> मुख्यपृष्ठ
          </button>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              दैनिक ट्रिपिंग / हॅण्ड ट्रिप / शटडाउन / ब्रेकडाउन रजिस्टर
            </h2>
            <p className="text-xs text-slate-500">
              ऑटो कालावधी गणना • मॉड्यूल ९ मासिक अहवालाशी संलग्न • A4 PDF प्रिंट सुविधा
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handlePrintTrips}
          className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-2 rounded-xl shadow-sm transition-colors ${
            canDownloadPdf
              ? 'bg-blue-600 hover:bg-blue-700 text-white'
              : 'bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
          }`}
        >
          {canDownloadPdf ? (
            <>
              <Printer className="w-4 h-4" /> ट्रिपिंग रजिस्टर PDF (A4)
            </>
          ) : (
            <>
              <Lock className="w-4 h-4" /> PDF (ॲडमिन परवानगी आवश्यक)
            </>
          )}
        </button>
      </div>

      {isAdmin && (
        <form
          onSubmit={handleSubmit}
          className={`no-print bg-white dark:bg-slate-900 border rounded-2xl p-4 shadow-sm space-y-3 text-xs ${
            editingId
              ? 'border-amber-400 dark:border-amber-600 ring-2 ring-amber-200/60 dark:ring-amber-900/50'
              : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              {editingId ? (
                <>
                  <Pencil className="w-3.5 h-3.5 text-amber-600" />
                  <span className="text-amber-700 dark:text-amber-300">
                    ट्रिपिंग नोंद संपादन सुरू (Edit Mode) — बदल करून सेव्ह करा
                  </span>
                </>
              ) : (
                <span>नवीन ट्रिपिंग / शटडाउन / ब्रेकडाउन नोंद जोडा</span>
              )}
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetTripForm}
                className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-bold px-2.5 py-1 rounded-lg"
              >
                <X className="w-3.5 h-3.5" /> संपादन रद्द करा
              </button>
            )}
          </div>
          {/* Free Smart Voice Assistant Bar */}
          <div className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-600 text-white shrink-0">
                  {speechSupported ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                </span>
                <div>
                  <div className="font-extrabold text-indigo-950 dark:text-indigo-100">
                    व्हॉइस असिस्टंट (फॉल्ट करंट व कारण बोलून भरा)
                  </div>
                  <div className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80">
                    उदा. “ओव्हर करंट अर्थ फॉल्ट, आर फेज 450 एम्पिअर, वाय फेज 420 एम्पिअर, झाडाची फांदी पडल्याने ट्रिप”
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-indigo-300 dark:border-indigo-700 overflow-hidden bg-white dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setVoiceLang('mr-IN')}
                    className={`px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      voiceLang === 'mr-IN'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    मराठी
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoiceLang('en-IN')}
                    className={`px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      voiceLang === 'en-IN'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    English
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => startVoiceFor('smart')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-extrabold text-xs shadow-sm transition-colors ${
                    listeningTarget === 'smart'
                      ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  {listeningTarget === 'smart' ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>थांबवा (ऐकत आहे...)</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5" />
                      <span>स्मार्ट व्हॉइस एंट्री</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {liveTranscript && (
              <div className="rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 px-3 py-1.5 text-[11px] text-slate-700 dark:text-slate-200">
                <span className="font-bold text-indigo-600 dark:text-indigo-400">ऐकलेला मजकूर: </span>
                <span>{liveTranscript}</span>
              </div>
            )}

            {voiceFeedback && (
              <div
                className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold border ${
                  voiceFeedback.type === 'error'
                    ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                    : voiceFeedback.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                }`}
              >
                {voiceFeedback.text}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block font-bold mb-1">दिनांक</label>
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="block font-bold mb-1">प्रकार (Type)</label>
              <select value={type} onChange={(e) => setType(e.target.value)} className={inputCls}>
                {TRIP_TYPES.map((tt) => (
                  <option key={tt.code} value={tt.label}>
                    {tt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">फिडर / उपकरण</label>
              <select value={feeder} onChange={(e) => setFeeder(e.target.value)} className={inputCls}>
                {feederFilterOptions.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold mb-1">बंद वेळ (24 तास)</label>
                <Time24Input
                  required
                  value={offTime}
                  onChange={setOffTime}
                  showNowButton
                  ariaLabel="बंद वेळ"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">चालू वेळ (24 तास)</label>
                <Time24Input
                  required
                  value={onTime}
                  onChange={setOnTime}
                  showNowButton
                  ariaLabel="चालू वेळ"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold mb-1">रिले इंडिकेशन</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="उदा. O/C, E/F, LC"
                  value={relay}
                  onChange={(e) => setRelay(e.target.value)}
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => startVoiceFor('relay')}
                  title="रिले इंडिकेशन बोलून भरा"
                  aria-label="रिले इंडिकेशन बोलून भरा"
                  className={`shrink-0 px-2.5 rounded-lg border transition-colors ${
                    listeningTarget === 'relay'
                      ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                      : 'bg-slate-100 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {listeningTarget === 'relay' ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block font-bold mb-1">फॉल्ट करंट (Fault Current)</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="उदा. R: 450 A, Y: 420 A, B: 380 A, N: 120 A"
                  value={faultCurrent}
                  onChange={(e) => setFaultCurrent(e.target.value)}
                  className={`${inputCls} font-mono`}
                />
                {faultCurrent && (
                  <button
                    type="button"
                    onClick={() => setFaultCurrent('')}
                    title="फॉल्ट करंट साफ करा"
                    aria-label="फॉल्ट करंट साफ करा"
                    className="shrink-0 px-2 rounded-lg border bg-slate-100 hover:bg-rose-100 dark:bg-slate-800 dark:hover:bg-rose-950/60 text-slate-500 hover:text-rose-600 border-slate-300 dark:border-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => startVoiceFor('faultCurrent')}
                  title="फॉल्ट करंट बोलून भरा (R, Y, B, N)"
                  aria-label="फॉल्ट करंट बोलून भरा"
                  className={`shrink-0 px-2.5 rounded-lg border transition-colors ${
                    listeningTarget === 'faultCurrent'
                      ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                      : 'bg-slate-100 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {listeningTarget === 'faultCurrent' ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold mb-1">ट्रिपिंगचे कारण / शेरा व परमिट तपशील</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="उदा. झाडाची फांदी पडल्याने अर्थ फॉल्ट / इन्सुलेटर पंक्चर..."
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => startVoiceFor('remark')}
                  title="कारण / शेरा बोलून भरा"
                  aria-label="कारण / शेरा बोलून भरा"
                  className={`shrink-0 px-2.5 rounded-lg border transition-colors ${
                    listeningTarget === 'remark'
                      ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                      : 'bg-slate-100 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {listeningTarget === 'remark' ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div className="sm:col-span-2 lg:col-span-4 flex justify-end items-center gap-2 pt-1">
              {editingId && (
                <button
                  type="button"
                  onClick={resetTripForm}
                  className="bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-100 font-bold py-2 px-4 rounded-lg"
                >
                  रद्द करा
                </button>
              )}
              <button
                type="submit"
                className={`inline-flex items-center justify-center gap-1.5 text-white font-bold py-2 px-5 rounded-lg shadow-sm ${
                  editingId
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {editingId ? (
                  <>
                    <Save className="w-3.5 h-3.5" /> बदल सेव्ह करा ({calcDurationLabel(offTime, onTime)})
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" /> नोंद सेव्ह करा ({calcDurationLabel(offTime, onTime)})
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter Toolbar (Hidden in PDF) */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-sm">
        <div className="flex flex-wrap items-end gap-3 text-xs">
          <div className="flex items-center gap-1.5 font-extrabold text-slate-700 dark:text-slate-200 self-center pr-1">
            <Filter className="w-3.5 h-3.5 text-blue-600" /> फिल्टर व PDF निवड:
          </div>
          <div className="min-w-[160px]">
            <label className="block font-bold text-[11px] text-slate-500 mb-1">महिना निवडा (सर्व साठी रिकामा)</label>
            <input
              type="month"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="min-w-[175px]">
            <label className="block font-bold text-[11px] text-slate-500 mb-1">प्रकार (Type)</label>
            <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className={inputCls}>
              <option value="ALL">सर्व प्रकार (All Types)</option>
              {TRIP_TYPES.map((tt) => (
                <option key={tt.code} value={tt.code}>
                  {tt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-[200px] flex-1">
            <label className="block font-bold text-[11px] text-slate-500 mb-1">फिडर / उपकरण</label>
            <select value={filterFeeder} onChange={(e) => setFilterFeeder(e.target.value)} className={inputCls}>
              <option value="ALL">सर्व फिडर / बे (All Feeders)</option>
              {feederFilterOptions.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold px-3 py-1.5 rounded-lg"
            >
              <RotateCcw className="w-3.5 h-3.5" /> सर्व दाखवा
            </button>
          )}
        </div>
      </div>

      {/* Printable Register Area */}
      <div
        id="tripPrintArea"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm"
      >
        {/* Print-only Official MSEDCL Header */}
        <div className="print-only-block text-center border-b-2 border-slate-800 pb-2 mb-3">
          <div className="text-[11px] font-bold tracking-wide uppercase">
            MAHARASHTRA STATE ELECTRICITY DISTRIBUTION CO. LTD. (MSEDCL)
          </div>
          <div className="text-base font-extrabold mt-0.5">
            {sub.name} (CODE: {sub.code}) — दैनिक ट्रिपिंग व ब्रेकडाउन रजिस्टर
          </div>
          <div className="text-[11px] font-semibold mt-0.5">{sub.division}</div>
          <div className="text-[10px] mt-1 flex flex-wrap justify-between gap-2 border-t border-slate-400 pt-1">
            <span>अवधी: <strong>{periodLabel}</strong></span>
            <span>प्रकार: <strong>{activeTypeLabel}</strong></span>
            <span>फिडर: <strong>{filterFeeder === 'ALL' ? 'सर्व फिडर' : filterFeeder}</strong></span>
            <span>प्रिंट दिनांक: <strong>{dmyFull(getTodayStr())}</strong></span>
          </div>
        </div>

        {/* Summary Strip (Visible on screen & in PDF) */}
        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5 font-bold">
            <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white dark:bg-slate-700">
              एकूण नोंदी: {summary.total}
            </span>
            <span className="px-2 py-1 rounded-lg bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
              TP: {summary.counts.TP}
            </span>
            <span className="px-2 py-1 rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              HT: {summary.counts.HT}
            </span>
            <span className="px-2 py-1 rounded-lg bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
              SD: {summary.counts.SD}
            </span>
            <span className="px-2 py-1 rounded-lg bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300">
              BD: {summary.counts.BD}
            </span>
            <span className="px-2 py-1 rounded-lg bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300">
              LS: {summary.counts.LS}
            </span>
            <span className="px-2 py-1 rounded-lg bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
              PL: {summary.counts.PL}
            </span>
          </div>
          <div className="font-extrabold text-slate-800 dark:text-slate-100 tabular-nums">
            एकूण खंडित कालावधी: <span className="text-rose-600 dark:text-rose-400">{formatTotalOutage(summary.totalMins)}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
              <tr>
                <th className="px-2.5 py-2.5 text-center w-10">अ.क्र.</th>
                <th className="px-3 py-2.5">दिनांक</th>
                <th className="px-3 py-2.5">प्रकार</th>
                <th className="px-3 py-2.5">फिडर / बे</th>
                <th className="px-3 py-2.5">बंद वेळ</th>
                <th className="px-3 py-2.5">चालू वेळ</th>
                <th className="px-3 py-2.5">कालावधी</th>
                <th className="px-3 py-2.5">रिले इंडिकेशन</th>
                <th className="px-3 py-2.5">फॉल्ट करंट</th>
                <th className="px-3 py-2.5">कारण / शेरा</th>
                {isAdmin && <th className="no-print px-3 py-2.5 text-right">कृती</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
              {filteredTrips.map((t, idx) => (
                <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-2.5 py-2 text-center font-semibold text-slate-500">{idx + 1}</td>
                  <td className="px-3 py-2 font-semibold whitespace-nowrap">{dmyFull(t.date)}</td>
                  <td className="px-3 py-2 font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap">{t.type}</td>
                  <td className="px-3 py-2 font-bold whitespace-nowrap">{t.feeder}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{t.offTime}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{t.onTime}</td>
                  <td className="px-3 py-2 font-bold whitespace-nowrap">{t.duration}</td>
                  <td className="px-3 py-2 font-semibold">{t.relay}</td>
                  <td className="px-3 py-2 font-mono font-semibold text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                    {t.faultCurrent || '—'}
                  </td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{t.remark}</td>
                  {isAdmin && (
                    <td className="no-print px-3 py-2 text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditTrip(t)}
                          className={`p-1 rounded transition-colors ${
                            editingId === t.id
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                              : 'text-blue-600 hover:text-blue-800'
                          }`}
                          title="नोंद संपादित करा"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(t.id);
                            if (editingId === t.id) resetTripForm();
                          }}
                          className="text-rose-600 hover:text-rose-800 p-1"
                          title="नोंद हटवा"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </span>
                    </td>
                  )}
                </tr>
              ))}
              {filteredTrips.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 11 : 10} className="p-6 text-center text-slate-500">
                    {hasActiveFilters
                      ? 'निवडलेल्या फिल्टरसाठी कोणतीही ट्रिपिंग / ब्रेकडाउन नोंद उपलब्ध नाही.'
                      : 'अद्याप कोणतीही नोंद नाही.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Print-only Signature Row */}
        <div className="print-only-flex justify-between items-end pt-10 px-4 text-[11px] font-bold">
          <div className="text-center">
            <div className="border-t border-slate-800 pt-1 px-6">उपकेंद्र सहाय्यक / ऑपरेटर स्वाक्षरी</div>
          </div>
          <div className="text-center">
            <div className="border-t border-slate-800 pt-1 px-6">कनिष्ठ अभियंता (JE) स्वाक्षरी</div>
          </div>
          <div className="text-center">
            <div className="border-t border-slate-800 pt-1 px-6">उपकार्यकारी अभियंता (Dy.EE) स्वाक्षरी</div>
          </div>
        </div>
      </div>
    </section>
  );
};

// ==================== MODULE 5: ENERGY & LOSS ====================
const ENERGY_METERS = [
  { label: '33 KV INCOMMER (M32450021966)', cat: '33kV_IN', mf: 600 },
  { label: 'T/F NO. 1 H.V. (X1095238)', cat: 'TF_HV', mf: 900 },
  { label: 'T/F NO. 2 H.V. (X1095384)', cat: 'TF_HV', mf: 600 },
  { label: 'T/F NO. 1 L.V. (XD596070)', cat: '11kV_LV', mf: 80 },
  { label: 'T/F NO. 2 L.V. (X0400243)', cat: '11kV_LV', mf: 60 },
  { label: '11 KV SAPHALA FDR 205 (M32450003003)', cat: '11kV_OUT', mf: 40 },
  { label: '11 KV DFCC RAILWAY FDR 204 (M32450003452)', cat: '11kV_OUT', mf: 40 },
  { label: '11 KV NAVGHAR FDR 203 (M32450003001)', cat: '11kV_OUT', mf: 40 },
  { label: '11 KV PARGAON FDR 201 (M32450003002)', cat: '11kV_OUT', mf: 40 }
];

export const EnergyView: React.FC<{
  sub: SubstationRecord;
  isAdmin: boolean;
  onBack: () => void;
  onAdd: (rec: EnergyRecord) => void;
  onUpdate?: (rec: EnergyRecord) => void;
  onDelete: (id: string) => void;
}> = ({ sub, isAdmin, onBack, onAdd, onUpdate, onDelete }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState(getTodayStr());
  const [meterIdx, setMeterIdx] = useState(0);
  const [openVal, setOpenVal] = useState('');
  const [closeVal, setCloseVal] = useState('');

  const mInfo = ENERGY_METERS[meterIdx];
  const calcUnits =
    openVal !== '' && closeVal !== ''
      ? Math.round((Number(closeVal) - Number(openVal)) * mInfo.mf * 100) / 100
      : 0;

  const totalIn = sub.energy.filter((e) => e.cat === '33kV_IN').reduce((s, e) => s + e.units, 0);
  const totalLv = sub.energy.filter((e) => e.cat === '11kV_LV').reduce((s, e) => s + e.units, 0);
  const totalOut = sub.energy.filter((e) => e.cat === '11kV_OUT').reduce((s, e) => s + e.units, 0);
  const lossPct = totalIn > 0 ? (((totalIn - totalOut) / totalIn) * 100).toFixed(2) : '0.00';

  const resetEnergyForm = () => {
    setEditingId(null);
    setDate(getTodayStr());
    setMeterIdx(0);
    setOpenVal('');
    setCloseVal('');
  };

  const startEditEnergy = (r: EnergyRecord) => {
    setEditingId(r.id);
    setDate(r.date || getTodayStr());
    const idx = ENERGY_METERS.findIndex((m) => m.label === r.meter);
    setMeterIdx(idx >= 0 ? idx : 0);
    setOpenVal(String(r.open));
    setCloseVal(String(r.close));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: EnergyRecord = {
      id: editingId || `en_${Date.now()}`,
      date,
      meter: mInfo.label,
      cat: mInfo.cat,
      open: Number(openVal),
      close: Number(closeVal),
      mf: mInfo.mf,
      units: calcUnits
    };
    if (editingId && onUpdate) {
      onUpdate(payload);
      resetEnergyForm();
    } else {
      onAdd(payload);
      setOpenVal('');
      setCloseVal('');
    }
  };

  return (
    <section className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3 shadow-sm">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 text-xs font-bold px-3 py-1.5 rounded-lg">
          <ArrowLeft className="w-3.5 h-3.5" /> मुख्यपृष्ठ
        </button>
        <div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">दैनिक / मासिक एनर्जी व लॉसेस रजिस्टर</h2>
          <p className="text-xs text-slate-500">ऑटो M.F. (600, 900, 80, 60, 40) व युनिट्स गणना</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5">
          <div className="text-[11px] font-bold text-slate-500">33kV इन्कमर एकूण</div>
          <div className="text-lg font-black text-blue-600 dark:text-blue-400 tabular-nums">{totalIn.toLocaleString('en-IN')} kWh</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5">
          <div className="text-[11px] font-bold text-slate-500">11kV LV इन्कमर एकूण</div>
          <div className="text-lg font-black text-indigo-600 dark:text-indigo-400 tabular-nums">{totalLv.toLocaleString('en-IN')} kWh</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5">
          <div className="text-[11px] font-bold text-slate-500">11kV आउटगोइंग एकूण</div>
          <div className="text-lg font-black text-emerald-600 dark:text-emerald-400 tabular-nums">{totalOut.toLocaleString('en-IN')} kWh</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5">
          <div className="text-[11px] font-bold text-slate-500">एकूण उपकेंद्र लॉस</div>
          <div className="text-lg font-black text-rose-600 dark:text-rose-400 tabular-nums">{lossPct}%</div>
        </div>
      </div>

      {isAdmin && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs items-end">
          <div>
            <label className="block font-bold mb-1">दिनांक</label>
            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          </div>
          <div className="lg:col-span-2">
            <label className="block font-bold mb-1">मीटर (Auto M.F. {mInfo.mf})</label>
            <select value={meterIdx} onChange={(e) => setMeterIdx(Number(e.target.value))} className={inputCls}>
              {ENERGY_METERS.map((m, idx) => (
                <option key={m.label} value={idx}>{m.label} — MF {m.mf}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold mb-1">Opening</label>
            <input type="number" step="any" required value={openVal} onChange={(e) => setOpenVal(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block font-bold mb-1">Closing</label>
            <input type="number" step="any" required value={closeVal} onChange={(e) => setCloseVal(e.target.value)} className={inputCls} />
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="submit"
              className={`flex-1 text-white font-bold py-2 px-3 rounded-lg ${
                editingId
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {editingId ? `बदल सेव्ह (${calcUnits} kWh)` : `+ सेव्ह (${calcUnits} kWh)`}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetEnergyForm}
                className="bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold py-2 px-2.5 rounded-lg"
              >
                रद्द
              </button>
            )}
          </div>
        </form>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
              <tr>
                <th className="px-3 py-2.5">दिनांक</th>
                <th className="px-3 py-2.5">मीटर</th>
                <th className="px-3 py-2.5 text-right">Opening</th>
                <th className="px-3 py-2.5 text-right">Closing</th>
                <th className="px-3 py-2.5 text-right">M.F.</th>
                <th className="px-3 py-2.5 text-right">युनिट्स (kWh)</th>
                {isAdmin && <th className="px-3 py-2.5 text-right">कृती</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
              {sub.energy.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2">{r.date}</td>
                  <td className="px-3 py-2 font-bold">{r.meter}</td>
                  <td className="px-3 py-2 text-right">{r.open}</td>
                  <td className="px-3 py-2 text-right">{r.close}</td>
                  <td className="px-3 py-2 text-right">{r.mf}</td>
                  <td className="px-3 py-2 text-right font-extrabold text-blue-700 dark:text-blue-400">
                    {r.units.toLocaleString('en-IN')}
                  </td>
                  {isAdmin && (
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        {onUpdate && (
                          <button
                            type="button"
                            onClick={() => startEditEnergy(r)}
                            className="text-blue-600 hover:text-blue-800 p-1"
                            title="नोंद संपादित करा"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(r.id);
                            if (editingId === r.id) resetEnergyForm();
                          }}
                          className="text-rose-600 p-1"
                          title="नोंद हटवा"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </span>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

// ==================== MODULE 6: VOLTAGE & LOAD MAXIMUM ====================
const getCurrentHmTime = (): string => {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

export const LoadsView: React.FC<{
  sub: SubstationRecord;
  isAdmin: boolean;
  onBack: () => void;
  onAdd: (rec: LoadRecord) => void;
  onDelete: (id: string) => void;
}> = ({ sub, isAdmin, onBack, onAdd, onDelete }) => {
  const [entryMode, setEntryMode] = useState<'voltage' | 'load' | 'both'>('both');
  const [viewFilter, setViewFilter] = useState<'all' | 'voltage' | 'load'>('all');

  const [date, setDate] = useState(getTodayStr());
  const [time, setTime] = useState<string>(() => getCurrentHmTime());

  // Independent Voltage inputs (kV)
  const [v33Min, setV33Min] = useState('');
  const [v33Max, setV33Max] = useState('');
  const [v11Min, setV11Min] = useState('');
  const [v11Max, setV11Max] = useState('');

  // Independent Load Maximum inputs (Amp)
  const [inc33Amp, setInc33Amp] = useState('');
  const [tf1Amp, setTf1Amp] = useState('');
  const [tf2Amp, setTf2Amp] = useState('');
  const [saphalaAmp, setSaphalaAmp] = useState('');
  const [dfccAmp, setDfccAmp] = useState('');
  const [navgharAmp, setNavgharAmp] = useState('');
  const [pargaonAmp, setPargaonAmp] = useState('');
  const [remark, setRemark] = useState('');

  const fmtKvPair = (minV: string, maxV: string): string => {
    const a = minV.trim();
    const b = maxV.trim();
    if (a && b) return `${a} / ${b} kV`;
    if (b) return `Max ${b} kV`;
    if (a) return `Min ${a} kV`;
    return '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const includeVoltage = entryMode === 'voltage' || entryMode === 'both';
    const includeLoad = entryMode === 'load' || entryMode === 'both';

    const v33Str = includeVoltage ? fmtKvPair(v33Min, v33Max) : '';
    const v11Str = includeVoltage ? fmtKvPair(v11Min, v11Max) : '';

    const tfParts: string[] = [];
    if (includeLoad && inc33Amp.trim()) tfParts.push(`33kV: ${inc33Amp.trim()} A`);
    if (includeLoad && tf1Amp.trim()) tfParts.push(`TF1: ${tf1Amp.trim()} A`);
    if (includeLoad && tf2Amp.trim()) tfParts.push(`TF2: ${tf2Amp.trim()} A`);

    const f1Parts: string[] = [];
    if (includeLoad && saphalaAmp.trim()) f1Parts.push(`205: ${saphalaAmp.trim()} A`);
    if (includeLoad && dfccAmp.trim()) f1Parts.push(`204: ${dfccAmp.trim()} A`);

    const f2Parts: string[] = [];
    if (includeLoad && navgharAmp.trim()) f2Parts.push(`203: ${navgharAmp.trim()} A`);
    if (includeLoad && pargaonAmp.trim()) f2Parts.push(`201: ${pargaonAmp.trim()} A`);

    onAdd({
      id: `ld_${Date.now()}`,
      date,
      time: time || getCurrentHmTime(),
      recordType: entryMode,
      v33: v33Str || '—',
      v11: v11Str || '—',
      v33Min: includeVoltage ? v33Min.trim() : '',
      v33Max: includeVoltage ? v33Max.trim() : '',
      v11Min: includeVoltage ? v11Min.trim() : '',
      v11Max: includeVoltage ? v11Max.trim() : '',
      inc33Amp: includeLoad ? inc33Amp.trim() : '',
      tf1Amp: includeLoad ? tf1Amp.trim() : '',
      tf2Amp: includeLoad ? tf2Amp.trim() : '',
      saphalaAmp: includeLoad ? saphalaAmp.trim() : '',
      dfccAmp: includeLoad ? dfccAmp.trim() : '',
      navgharAmp: includeLoad ? navgharAmp.trim() : '',
      pargaonAmp: includeLoad ? pargaonAmp.trim() : '',
      tfLoad: tfParts.join(' | ') || '—',
      f1: f1Parts.join(' | ') || '—',
      f2: f2Parts.join(' | ') || '—',
      remark: remark.trim()
    });

    setV33Min('');
    setV33Max('');
    setV11Min('');
    setV11Max('');
    setInc33Amp('');
    setTf1Amp('');
    setTf2Amp('');
    setSaphalaAmp('');
    setDfccAmp('');
    setNavgharAmp('');
    setPargaonAmp('');
    setRemark('');
  };

  const sortedLoads = useMemo(() => {
    return [...sub.loads]
      .filter((l) => {
        if (viewFilter === 'all') return true;
        if (viewFilter === 'voltage') {
          return (
            l.recordType === 'voltage' ||
            l.recordType === 'both' ||
            Boolean(l.v33Min || l.v33Max || l.v11Min || l.v11Max || (l.v33 && l.v33 !== '—') || (l.v11 && l.v11 !== '—'))
          );
        }
        return (
          l.recordType === 'load' ||
          l.recordType === 'both' ||
          Boolean(
            l.inc33Amp ||
              l.tf1Amp ||
              l.tf2Amp ||
              l.saphalaAmp ||
              l.dfccAmp ||
              l.navgharAmp ||
              l.pargaonAmp ||
              (l.tfLoad && l.tfLoad !== '—') ||
              (l.f1 && l.f1 !== '—') ||
              (l.f2 && l.f2 !== '—')
          )
        );
      })
      .sort((a, b) => {
        const dCmp = (b.date || '').localeCompare(a.date || '');
        if (dCmp !== 0) return dCmp;
        return (b.time || '').localeCompare(a.time || '');
      });
  }, [sub.loads, viewFilter]);

  return (
    <section className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> मुख्यपृष्ठ
          </button>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              व्होल्टेज व लोड मॅक्झिमम रजिस्टर (Voltage &amp; Load Max)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              व्होल्टेज (33 kV / 11 kV) व लोड मॅक्झिमम (Amp) साठी स्वतंत्र व सुटसुटीत नोंद • घड्याळ वेळ निवडक
            </p>
          </div>
        </div>

        {/* Table View Filter */}
        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1 text-xs font-bold">
          {(
            [
              { id: 'all', label: 'सर्व नोंदी' },
              { id: 'voltage', label: 'फक्त व्होल्टेज' },
              { id: 'load', label: 'फक्त लोड' }
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setViewFilter(f.id)}
              className={`px-3 py-1 rounded-lg transition-colors ${
                viewFilter === f.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {isAdmin && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-4 text-xs"
        >
          {/* Mode Selector + Date & Clock Time Row */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                नोंद विभाग निवडा (स्वतंत्र किंवा एकत्र)
              </div>
              <div className="inline-flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setEntryMode('voltage')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-extrabold border transition-colors ${
                    entryMode === 'voltage'
                      ? 'bg-amber-500 text-white border-amber-500'
                      : 'bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" /> फक्त व्होल्टेज (kV)
                </button>
                <button
                  type="button"
                  onClick={() => setEntryMode('load')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-extrabold border transition-colors ${
                    entryMode === 'load'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-blue-50/70 dark:bg-blue-950/30 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-800'
                  }`}
                >
                  <Gauge className="w-3.5 h-3.5" /> फक्त लोड मॅक्झिमम (Amp)
                </button>
                <button
                  type="button"
                  onClick={() => setEntryMode('both')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-extrabold border transition-colors ${
                    entryMode === 'both'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  दोन्ही एकत्र (व्होल्टेज + लोड)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:min-w-[340px]">
              <div>
                <label className="block font-bold mb-1">दिनांक</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block font-bold mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>वेळ (२४ तास घड्याळ)</span>
                </label>
                <Time24Input
                  required
                  value={time}
                  onChange={setTime}
                  showNowButton
                  accent="blue"
                  ariaLabel="नोंद वेळ"
                />
              </div>
            </div>
          </div>

          {/* Separate Section 1: Voltage (kV) */}
          {(entryMode === 'voltage' || entryMode === 'both') && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/40 dark:bg-amber-950/20 p-3.5 space-y-3">
              <div className="flex items-center gap-1.5 font-extrabold text-amber-900 dark:text-amber-200">
                <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>विभाग १: व्होल्टेज नोंदी (33 kV व 11 kV — स्वतंत्र Min / Max)</span>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">
                    33 kV किमान (Min kV)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="उदा. 31.2"
                    value={v33Min}
                    onChange={(e) => setV33Min(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">
                    33 kV कमाल (Max kV)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="उदा. 33.8"
                    value={v33Max}
                    onChange={(e) => setV33Max(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">
                    11 kV किमान (Min kV)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="उदा. 10.3"
                    value={v11Min}
                    onChange={(e) => setV11Min(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">
                    11 kV कमाल (Max kV)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="उदा. 11.7"
                    value={v11Max}
                    onChange={(e) => setV11Max(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Separate Section 2: Load Maximum (Amp) */}
          {(entryMode === 'load' || entryMode === 'both') && (
            <div className="rounded-xl border border-blue-200 dark:border-blue-900/70 bg-blue-50/40 dark:bg-blue-950/20 p-3.5 space-y-3">
              <div className="flex items-center gap-1.5 font-extrabold text-blue-900 dark:text-blue-200">
                <Gauge className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>विभाग २: लोड मॅक्झिमम नोंदी (Amp — प्रत्येक फिडरसाठी स्वतंत्र रकाना)</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">
                    33 kV इन्कमर (A)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="उदा. 92"
                    value={inc33Amp}
                    onChange={(e) => setInc33Amp(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">
                    T/F No. 1 (A)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="उदा. 45"
                    value={tf1Amp}
                    onChange={(e) => setTf1Amp(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">
                    T/F No. 2 (A)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="उदा. 42"
                    value={tf2Amp}
                    onChange={(e) => setTf2Amp(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">
                    सफाळा 205 (A)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="उदा. 125"
                    value={saphalaAmp}
                    onChange={(e) => setSaphalaAmp(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">
                    DFCC 204 (A)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="उदा. 2"
                    value={dfccAmp}
                    onChange={(e) => setDfccAmp(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">
                    नवघर 203 (A)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="उदा. 68"
                    value={navgharAmp}
                    onChange={(e) => setNavgharAmp(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">
                    पारगाव 201 (A)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="उदा. 70"
                    value={pargaonAmp}
                    onChange={(e) => setPargaonAmp(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Remark + Save Button */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label className="block font-bold mb-1">शेरा (ऐच्छिक)</label>
              <input
                type="text"
                placeholder="उदा. संध्याकाळचा Peak Load / नियमित व्होल्टेज तपासणी"
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                className={inputCls}
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold px-5 py-2 rounded-xl shadow-sm whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>
                {entryMode === 'voltage'
                  ? 'व्होल्टेज नोंद सेव्ह करा'
                  : entryMode === 'load'
                  ? 'लोड मॅक्झिमम नोंद सेव्ह करा'
                  : 'व्होल्टेज व लोड नोंद सेव्ह करा'}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Clean Separated Register Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
            व्होल्टेज व लोड मॅक्झिमम नोंदी ({sortedLoads.length})
          </h3>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            सर्व नोंदी दिनांक व घड्याळ वेळेनुसार (नवीन प्रथम)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
              <tr>
                <th className="px-3 py-2.5 whitespace-nowrap">दिनांक व वेळ</th>
                <th className="px-2 py-2.5 whitespace-nowrap">प्रकार</th>
                {(viewFilter === 'all' || viewFilter === 'voltage') && (
                  <>
                    <th className="px-2.5 py-2.5 whitespace-nowrap bg-amber-50/70 dark:bg-amber-950/30">
                      33 kV (Min / Max)
                    </th>
                    <th className="px-2.5 py-2.5 whitespace-nowrap bg-amber-50/70 dark:bg-amber-950/30">
                      11 kV (Min / Max)
                    </th>
                  </>
                )}
                {(viewFilter === 'all' || viewFilter === 'load') && (
                  <>
                    <th className="px-2 py-2.5 text-right whitespace-nowrap bg-blue-50/70 dark:bg-blue-950/30">
                      33kV Inc
                    </th>
                    <th className="px-2 py-2.5 text-right whitespace-nowrap bg-blue-50/70 dark:bg-blue-950/30">
                      T/F-1 / T/F-2
                    </th>
                    <th className="px-2 py-2.5 text-right whitespace-nowrap bg-blue-50/70 dark:bg-blue-950/30">
                      सफाळा (205)
                    </th>
                    <th className="px-2 py-2.5 text-right whitespace-nowrap bg-blue-50/70 dark:bg-blue-950/30">
                      DFCC (204)
                    </th>
                    <th className="px-2 py-2.5 text-right whitespace-nowrap bg-blue-50/70 dark:bg-blue-950/30">
                      नवघर (203)
                    </th>
                    <th className="px-2 py-2.5 text-right whitespace-nowrap bg-blue-50/70 dark:bg-blue-950/30">
                      पारगाव (201)
                    </th>
                  </>
                )}
                {isAdmin && <th className="px-2.5 py-2.5 text-right">काढा</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
              {sortedLoads.map((l) => {
                const hasStructuredLoad = Boolean(
                  l.inc33Amp || l.tf1Amp || l.tf2Amp || l.saphalaAmp || l.dfccAmp || l.navgharAmp || l.pargaonAmp
                );
                const typeBadge =
                  l.recordType === 'voltage'
                    ? { txt: 'व्होल्टेज', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' }
                    : l.recordType === 'load'
                    ? { txt: 'लोड Max', cls: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300' }
                    : { txt: 'दोन्ही', cls: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300' };

                return (
                  <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2 whitespace-nowrap">
                      <div className="font-bold text-slate-900 dark:text-white">{dmyFull(l.date)}</div>
                      <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                        <Clock className="w-3 h-3" /> {l.time}
                      </div>
                      {l.remark && (
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 max-w-[160px] truncate">
                          {l.remark}
                        </div>
                      )}
                    </td>
                    <td className="px-2 py-2 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-0.5 rounded-md text-[10.5px] font-extrabold ${typeBadge.cls}`}>
                        {typeBadge.txt}
                      </span>
                    </td>
                    {(viewFilter === 'all' || viewFilter === 'voltage') && (
                      <>
                        <td className="px-2.5 py-2 font-bold text-amber-800 dark:text-amber-300 whitespace-nowrap">
                          {l.v33Min || l.v33Max
                            ? `${l.v33Min || '—'} / ${l.v33Max || '—'} kV`
                            : l.v33 || '—'}
                        </td>
                        <td className="px-2.5 py-2 font-bold text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                          {l.v11Min || l.v11Max
                            ? `${l.v11Min || '—'} / ${l.v11Max || '—'} kV`
                            : l.v11 || '—'}
                        </td>
                      </>
                    )}
                    {(viewFilter === 'all' || viewFilter === 'load') &&
                      (hasStructuredLoad ? (
                        <>
                          <td className="px-2 py-2 text-right font-bold whitespace-nowrap">
                            {l.inc33Amp ? `${l.inc33Amp} A` : '—'}
                          </td>
                          <td className="px-2 py-2 text-right whitespace-nowrap">
                            {l.tf1Amp || l.tf2Amp
                              ? `${l.tf1Amp || '—'} / ${l.tf2Amp || '—'} A`
                              : '—'}
                          </td>
                          <td className="px-2 py-2 text-right font-semibold whitespace-nowrap">
                            {l.saphalaAmp ? `${l.saphalaAmp} A` : '—'}
                          </td>
                          <td className="px-2 py-2 text-right whitespace-nowrap">
                            {l.dfccAmp ? `${l.dfccAmp} A` : '—'}
                          </td>
                          <td className="px-2 py-2 text-right font-semibold whitespace-nowrap">
                            {l.navgharAmp ? `${l.navgharAmp} A` : '—'}
                          </td>
                          <td className="px-2 py-2 text-right font-semibold whitespace-nowrap">
                            {l.pargaonAmp ? `${l.pargaonAmp} A` : '—'}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-2 py-2 text-right">—</td>
                          <td className="px-2 py-2 text-right whitespace-nowrap">{l.tfLoad || '—'}</td>
                          <td colSpan={2} className="px-2 py-2 text-right whitespace-nowrap">
                            {l.f1 || '—'}
                          </td>
                          <td colSpan={2} className="px-2 py-2 text-right whitespace-nowrap">
                            {l.f2 || '—'}
                          </td>
                        </>
                      ))}
                    {isAdmin && (
                      <td className="px-2.5 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => onDelete(l.id)}
                          className="text-rose-600 hover:text-rose-800 p-1"
                          title="नोंद हटवा"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
              {sortedLoads.length === 0 && (
                <tr>
                  <td colSpan={11} className="p-6 text-center text-slate-500">
                    निवडलेल्या प्रकारासाठी अद्याप कोणतीही नोंद नाही.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

// ==================== MODULE 7: SHIFT HANDOVER ====================
export const HandoverView: React.FC<{
  sub: SubstationRecord;
  isAdmin: boolean;
  onBack: () => void;
  onAdd: (rec: HandoverRecord) => void;
  onUpdate: (rec: HandoverRecord) => void;
  onDelete: (id: string) => void;
}> = ({ sub, isAdmin, onBack, onAdd, onUpdate, onDelete }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState(getTodayStr());
  const [shift, setShift] = useState('प्रथम शिफ्ट (00:00 ते 08:00)');
  const [relieved, setRelieved] = useState('');
  const [relieving, setRelieving] = useState('');
  const [running, setRunning] = useState('T/F-1 व T/F-2 ON; फिडर 205, 204, 203, 201 ON');
  const [permits, setPermits] = useState('कोणतेही प्रलंबित LC नाही');
  const [bat, setBat] = useState('118.4 V DC');
  const [notes, setNotes] = useState('');

  const resetHandoverForm = () => {
    setEditingId(null);
    setDate(getTodayStr());
    setShift('प्रथम शिफ्ट (00:00 ते 08:00)');
    setRelieved('');
    setRelieving('');
    setRunning('T/F-1 व T/F-2 ON; फिडर 205, 204, 203, 201 ON');
    setPermits('कोणतेही प्रलंबित LC नाही');
    setBat('118.4 V DC');
    setNotes('');
  };

  const startEditHandover = (h: HandoverRecord) => {
    setEditingId(h.id);
    setDate(h.date || getTodayStr());
    setShift(h.shift || 'प्रथम शिफ्ट (00:00 ते 08:00)');
    setRelieved(h.relieved || '');
    setRelieving(h.relieving || '');
    setRunning(h.running || '');
    setPermits(h.permits || '');
    setBat(h.bat || '');
    setNotes(h.notes || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: HandoverRecord = {
      id: editingId || `ho_${Date.now()}`,
      date,
      shift,
      relieved: relieved.trim(),
      relieving: relieving.trim(),
      running: running.trim(),
      permits: permits.trim(),
      bat: bat.trim(),
      notes: notes.trim()
    };
    if (editingId) {
      onUpdate(payload);
      resetHandoverForm();
    } else {
      onAdd(payload);
      setRelieved('');
      setRelieving('');
      setNotes('');
    }
  };

  return (
    <section className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3 shadow-sm">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 text-xs font-bold px-3 py-1.5 rounded-lg">
          <ArrowLeft className="w-3.5 h-3.5" /> मुख्यपृष्ठ
        </button>
        <h2 className="text-base font-extrabold text-slate-900 dark:text-white">शिफ्ट चार्ज हँडओव्हर रजिस्टर (Shift Handover)</h2>
      </div>

      {isAdmin && (
        <form
          onSubmit={handleSubmit}
          className={`bg-white dark:bg-slate-900 border rounded-2xl p-4 space-y-3 text-xs shadow-sm ${
            editingId
              ? 'border-amber-400 dark:border-amber-600 ring-2 ring-amber-200/60 dark:ring-amber-900/50'
              : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          {editingId && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-amber-200 dark:border-amber-800/60">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-amber-700 dark:text-amber-300">
                <Pencil className="w-3.5 h-3.5" /> हँडओव्हर नोंद संपादन सुरू — बदल करून सेव्ह बटण दाबा
              </span>
              <button
                type="button"
                onClick={resetHandoverForm}
                className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-bold px-2.5 py-1 rounded-lg"
              >
                <X className="w-3.5 h-3.5" /> रद्द करा
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <div><label className="block font-bold mb-1">दिनांक</label><input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} /></div>
            <div>
              <label className="block font-bold mb-1">शिफ्ट</label>
              <select value={shift} onChange={(e) => setShift(e.target.value)} className={inputCls}>
                <option>प्रथम शिफ्ट (00:00 ते 08:00)</option>
                <option>द्वितीय शिफ्ट (08:00 ते 16:00)</option>
                <option>तृतीय शिफ्ट (16:00 ते 24:00)</option>
              </select>
            </div>
            <div><label className="block font-bold mb-1">चार्ज देणारे (Relieved)</label><input type="text" required value={relieved} onChange={(e) => setRelieved(e.target.value)} className={inputCls} /></div>
            <div><label className="block font-bold mb-1">चार्ज घेणारे (Relieving)</label><input type="text" required value={relieving} onChange={(e) => setRelieving(e.target.value)} className={inputCls} /></div>
            <div className="sm:col-span-2"><label className="block font-bold mb-1">चालू फिडर्स व उपकरणे</label><input type="text" value={running} onChange={(e) => setRunning(e.target.value)} className={inputCls} /></div>
            <div><label className="block font-bold mb-1">प्रलंबित परमिट (LC)</label><input type="text" value={permits} onChange={(e) => setPermits(e.target.value)} className={inputCls} /></div>
            <div><label className="block font-bold mb-1">DC व्होल्टेज</label><input type="text" value={bat} onChange={(e) => setBat(e.target.value)} className={inputCls} /></div>
            <div className="sm:col-span-3"><label className="block font-bold mb-1">विशेष सूचना / टिपणी</label><input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} /></div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className={`flex-1 inline-flex items-center justify-center gap-1.5 text-white font-bold py-2 px-3 rounded-lg ${
                  editingId ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {editingId ? (
                  <>
                    <Save className="w-3.5 h-3.5" /> बदल सेव्ह करा
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" /> हँडओव्हर सेव्ह करा
                  </>
                )}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetHandoverForm}
                  className="bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold py-2 px-3 rounded-lg"
                >
                  रद्द
                </button>
              )}
            </div>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {sub.handovers.map((h) => (
          <div key={h.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <div className="font-extrabold text-slate-900 dark:text-white">
                {h.date} • <span className="text-violet-600 dark:text-violet-400">{h.shift}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-emerald-700 dark:text-emerald-400">DC: {h.bat}</span>
                {isAdmin && (
                  <span className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEditHandover(h)}
                      className={`p-1 rounded transition-colors ${
                        editingId === h.id
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                          : 'text-blue-600 hover:text-blue-800'
                      }`}
                      title="हँडओव्हर संपादित करा"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(h.id);
                        if (editingId === h.id) resetHandoverForm();
                      }}
                      className="text-rose-600 p-1"
                      title="नोंद हटवा"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </span>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div><span className="text-slate-500">ऑपरेटर:</span> <strong>{h.relieved}</strong> → <strong>{h.relieving}</strong></div>
              <div><span className="text-slate-500">प्रलंबित LC:</span> <strong>{h.permits}</strong></div>
              <div className="md:col-span-2"><span className="text-slate-500">चालू स्थिती:</span> {h.running}</div>
              {h.notes && <div className="md:col-span-2 text-slate-600 dark:text-slate-400">टिपणी: {h.notes}</div>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

// ==================== MODULE 8: BATTERY BANK (5 BATTERIES: 1 VOLTAGE EACH + 3 CELL SP.GR. EACH) ====================
const BATTERY_COUNT = 5;
const CELLS_PER_BATTERY = 3;
const TOTAL_CELLS = BATTERY_COUNT * CELLS_PER_BATTERY; // 15 Sp.Gr. cells

const createDefaultBatteryVoltages = (batVolt = '6.54'): string[] =>
  Array.from({ length: BATTERY_COUNT }, () => batVolt);

const createDefaultBatteryCells = (spGr = '1210'): BatteryCellReading[] =>
  Array.from({ length: TOTAL_CELLS }, (_, idx) => ({
    batteryNo: Math.floor(idx / CELLS_PER_BATTERY) + 1,
    cellNo: idx + 1,
    localCellNo: (idx % CELLS_PER_BATTERY) + 1,
    volt: '',
    spGr
  }));

const parseSpGrNumeric = (raw: string): number | null => {
  const n = parseFloat(String(raw || '').trim());
  if (!Number.isFinite(n) || n <= 0) return null;
  // Support both 1.210 and 1210 notation cleanly
  return n < 10 ? Math.round(n * 1000) : Math.round(n);
};

// Backward-compatible extractor: reads per-battery voltage from batteryVoltages, batteryTotals, or legacy 3-cell voltages
const extractBatteryVoltages = (rec: BatteryRecord | null): string[] => {
  if (!rec) return Array.from({ length: BATTERY_COUNT }, () => '');
  if (Array.isArray(rec.batteryVoltages) && rec.batteryVoltages.length === BATTERY_COUNT) {
    return rec.batteryVoltages.map((v) => String(v ?? '').trim());
  }
  if (Array.isArray(rec.batteryTotals) && rec.batteryTotals.length === BATTERY_COUNT) {
    return rec.batteryTotals.map((v) => (v === '—' ? '' : String(v ?? '').trim()));
  }
  const cells = rec.cells || [];
  return Array.from({ length: BATTERY_COUNT }, (_, bIdx) => {
    const bNo = bIdx + 1;
    let sum = 0;
    let cnt = 0;
    for (let lc = 1; lc <= CELLS_PER_BATTERY; lc++) {
      const c = cells.find((x) => x.batteryNo === bNo && x.localCellNo === lc);
      const v = parseFloat(String(c?.volt || '').trim());
      if (Number.isFinite(v) && v > 0) {
        sum += v;
        cnt += 1;
      }
    }
    return cnt > 0 ? sum.toFixed(2) : '';
  });
};

const computeBatteryStats = (batteryVoltages: string[], cells: BatteryCellReading[]) => {
  let totalVolt = 0;
  let voltCount = 0;
  let minVolt = Infinity;
  let maxVolt = -Infinity;
  let minVoltBat = 0;
  let maxVoltBat = 0;

  let spGrSum = 0;
  let spGrCount = 0;
  let minSpGr = Infinity;
  let maxSpGr = -Infinity;
  let minSpGrCell = 0;
  let maxSpGrCell = 0;

  const weakBatteries: number[] = [];
  const weakCells: number[] = [];
  const batteryTotals: string[] = [];
  const batterySpGrAvg: string[] = [];

  for (let b = 1; b <= BATTERY_COUNT; b++) {
    const rawV = String(batteryVoltages[b - 1] ?? '').trim();
    const v = parseFloat(rawV);
    if (Number.isFinite(v) && v > 0) {
      totalVolt += v;
      voltCount += 1;
      if (v < minVolt) {
        minVolt = v;
        minVoltBat = b;
      }
      if (v > maxVolt) {
        maxVolt = v;
        maxVoltBat = b;
      }
      if (v < 6.0) {
        weakBatteries.push(b);
      }
      batteryTotals.push(v.toFixed(2));
    } else {
      batteryTotals.push('—');
    }

    let bSpSum = 0;
    let bSpCnt = 0;
    for (let lc = 1; lc <= CELLS_PER_BATTERY; lc++) {
      const cell = cells.find((c) => c.batteryNo === b && c.localCellNo === lc);
      if (!cell) continue;

      const sg = parseSpGrNumeric(cell.spGr);
      if (sg !== null) {
        bSpSum += sg;
        bSpCnt += 1;
        spGrSum += sg;
        spGrCount += 1;
        if (sg < minSpGr) {
          minSpGr = sg;
          minSpGrCell = cell.cellNo;
        }
        if (sg > maxSpGr) {
          maxSpGr = sg;
          maxSpGrCell = cell.cellNo;
        }
        if (sg < 1180) {
          weakCells.push(cell.cellNo);
        }
      }
    }

    batterySpGrAvg.push(bSpCnt > 0 ? String(Math.round(bSpSum / bSpCnt)) : '—');
  }

  return {
    totalVolt: voltCount > 0 ? totalVolt : null,
    avgVolt: voltCount > 0 ? totalVolt / voltCount : null,
    minVolt: minVolt === Infinity ? null : minVolt,
    maxVolt: maxVolt === -Infinity ? null : maxVolt,
    minVoltBat,
    maxVoltBat,
    avgSpGr: spGrCount > 0 ? Math.round(spGrSum / spGrCount) : null,
    minSpGr: minSpGr === Infinity ? null : minSpGr,
    maxSpGr: maxSpGr === -Infinity ? null : maxSpGr,
    minSpGrCell,
    maxSpGrCell,
    weakBatteries,
    weakCells,
    batteryTotals,
    batterySpGrAvg
  };
};

export const BatteryView: React.FC<{
  sub: SubstationRecord;
  isAdmin: boolean;
  canDownloadPdf: boolean;
  onPdfLocked: () => void;
  onBack: () => void;
  onAdd: (rec: BatteryRecord) => void;
  onUpdate: (rec: BatteryRecord) => void;
  onDelete: (id: string) => void;
}> = ({ sub, isAdmin, canDownloadPdf, onPdfLocked, onBack, onAdd, onUpdate, onDelete }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState(getTodayStr());
  const [time, setTime] = useState<string>(() => getCurrentHmTime());
  const [charger, setCharger] = useState('Float Mode • 1.8 A');
  const [manualDcVolt, setManualDcVolt] = useState('');
  const [remark, setRemark] = useState('');
  const [batteryVoltages, setBatteryVoltages] = useState<string[]>(() =>
    createDefaultBatteryVoltages('6.54')
  );
  const [cells, setCells] = useState<BatteryCellReading[]>(() =>
    createDefaultBatteryCells('1210')
  );

  const sortedRecords = useMemo(() => {
    return [...sub.battery].sort((a, b) => {
      const dCmp = (b.date || '').localeCompare(a.date || '');
      if (dCmp !== 0) return dCmp;
      return (b.time || '').localeCompare(a.time || '');
    });
  }, [sub.battery]);

  const [selectedRecordId, setSelectedRecordId] = useState<string>(() => {
    const firstDetailed = sub.battery.find(
      (r) =>
        (Array.isArray(r.cells) && r.cells.length === TOTAL_CELLS) ||
        (Array.isArray(r.batteryVoltages) && r.batteryVoltages.length === BATTERY_COUNT)
    );
    return firstDetailed?.id || sub.battery[0]?.id || '';
  });

  const activeRecord = useMemo(() => {
    return sortedRecords.find((r) => r.id === selectedRecordId) || sortedRecords[0] || null;
  }, [sortedRecords, selectedRecordId]);

  const formStats = useMemo(
    () => computeBatteryStats(batteryVoltages, cells),
    [batteryVoltages, cells]
  );
  const autoDcVoltStr = formStats.totalVolt !== null ? `${formStats.totalVolt.toFixed(2)} V` : '—';

  const activeBatteryVoltages = useMemo(
    () => extractBatteryVoltages(activeRecord),
    [activeRecord]
  );

  const activeRecordStats = useMemo(() => {
    if (!activeRecord) return null;
    const hasDetails =
      (Array.isArray(activeRecord.cells) && activeRecord.cells.length > 0) ||
      activeBatteryVoltages.some((v) => v !== '');
    if (!hasDetails) return null;
    return computeBatteryStats(activeBatteryVoltages, activeRecord.cells || []);
  }, [activeRecord, activeBatteryVoltages]);

  const updateBatteryVoltage = (batteryIndex: number, value: string) => {
    setBatteryVoltages((prev) => prev.map((v, i) => (i === batteryIndex ? value : v)));
  };

  const updateCellSpGr = (cellNo: number, value: string) => {
    setCells((prev) =>
      prev.map((c) => (c.cellNo === cellNo ? { ...c, spGr: value } : c))
    );
  };

  const handleCopyLastRecord = () => {
    const latest = sortedRecords.find(
      (r) =>
        (Array.isArray(r.cells) && r.cells.length === TOTAL_CELLS) ||
        (Array.isArray(r.batteryVoltages) && r.batteryVoltages.length === BATTERY_COUNT)
    );
    if (!latest) return;
    const prevVolts = extractBatteryVoltages(latest);
    setBatteryVoltages(prevVolts.map((v) => v || '6.54'));
    if (latest.cells && latest.cells.length === TOTAL_CELLS) {
      setCells(latest.cells.map((c) => ({ ...c, volt: '' })));
    }
    setCharger(latest.charger || 'Float Mode • 1.8 A');
  };

  const handleFillStandard = () => {
    setBatteryVoltages(createDefaultBatteryVoltages('6.54'));
    setCells(createDefaultBatteryCells('1210'));
    setManualDcVolt('');
  };

  const handlePrintBatteryPdf = () => {
    if (!canDownloadPdf) {
      onPdfLocked();
      return;
    }
    document.body.classList.add('print-bat');
    const cleanup = () => {
      document.body.classList.remove('print-bat');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => window.print(), 80);
  };

  const resetBatteryForm = () => {
    setEditingId(null);
    setDate(getTodayStr());
    setTime(getCurrentHmTime());
    setCharger('Float Mode • 1.8 A');
    setManualDcVolt('');
    setRemark('');
    setBatteryVoltages(createDefaultBatteryVoltages('6.54'));
    setCells(createDefaultBatteryCells('1210'));
  };

  const startEditBattery = (rec: BatteryRecord) => {
    setEditingId(rec.id);
    setDate(rec.date || getTodayStr());
    setTime(rec.time || getCurrentHmTime());
    setCharger(rec.charger || 'Float Mode • 1.8 A');
    const extractedVolts = extractBatteryVoltages(rec);
    const hasVolts = extractedVolts.some((v) => v !== '');
    setBatteryVoltages(hasVolts ? extractedVolts.map((v) => v || '6.54') : createDefaultBatteryVoltages('6.54'));
    if (Array.isArray(rec.cells) && rec.cells.length === TOTAL_CELLS) {
      setCells(rec.cells.map((c) => ({ ...c, volt: '' })));
    } else {
      setCells(createDefaultBatteryCells('1210'));
    }
    setManualDcVolt(rec.dcVolt || '');
    setRemark(rec.remark || '');
    setSelectedRecordId(rec.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalDcVolt = manualDcVolt.trim() || autoDcVoltStr;
    const vRange =
      formStats.minVolt !== null && formStats.maxVolt !== null && formStats.avgVolt !== null
        ? `बॅटरी V: ${formStats.minVolt.toFixed(2)}–${formStats.maxVolt.toFixed(2)} V (Avg ${formStats.avgVolt.toFixed(2)} V)`
        : 'बॅटरी V: —';
    const sgRange =
      formStats.minSpGr !== null && formStats.maxSpGr !== null
        ? `Sp.Gr: ${formStats.minSpGr}–${formStats.maxSpGr}`
        : 'Sp.Gr: —';

    const alerts: string[] = [];
    if (formStats.weakBatteries.length > 0) {
      alerts.push(`कमी व्होल्टेज बॅटरी: ${formStats.weakBatteries.map((b) => `B${b}`).join(', ')}`);
    }
    if (formStats.weakCells.length > 0) {
      alerts.push(`कमी Sp.Gr. सेल्स: ${formStats.weakCells.map((c) => `C${c}`).join(', ')}`);
    }
    const autoRemark =
      alerts.length > 0
        ? alerts.join(' | ')
        : 'सर्व ५ बॅटरी व्होल्टेज व १५ सेल्स Sp.Gr. सामान्य स्थितीत';

    const cleanBatVolts = batteryVoltages.map((v) => v.trim());
    const recId = editingId || `bt_${Date.now()}`;
    const payload: BatteryRecord = {
      id: recId,
      date,
      time,
      dcVolt: finalDcVolt,
      charger: charger.trim() || 'Float Mode',
      cellVolt: `${vRange} | ${sgRange}`,
      remark: remark.trim() || autoRemark,
      batteryVoltages: cleanBatVolts,
      batteryTotals: formStats.batteryTotals,
      cells: cells.map((c) => ({ ...c, volt: '' }))
    };

    if (editingId) {
      onUpdate(payload);
      setSelectedRecordId(recId);
      resetBatteryForm();
    } else {
      onAdd(payload);
      setSelectedRecordId(recId);
      setRemark('');
      setManualDcVolt('');
    }
  };

  const hasPreviousDetailed = sortedRecords.some(
    (r) =>
      (Array.isArray(r.cells) && r.cells.length === TOTAL_CELLS) ||
      (Array.isArray(r.batteryVoltages) && r.batteryVoltages.length === BATTERY_COUNT)
  );

  return (
    <section className="space-y-4">
      {/* Header Bar (Hidden in Print) */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> मुख्यपृष्ठ
          </button>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <BatteryCharging className="w-5 h-5 text-teal-600" />
              बॅटरी बँक रजिस्टर (५ बॅटरी स्वतंत्र व्होल्टेज • १५ सेल्स Sp.Gr.)
            </h2>
            <p className="text-xs text-slate-500">
              प्रत्येक बॅटरीचे एक स्वतंत्र व्होल्टेज (V) व आतील ३ सेल्सची स्वतंत्र स्पेसिफिक ग्रॅव्हिटी (Sp.Gr.) • ऑटो एकूण DC व्होल्टेज • A4 PDF
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handlePrintBatteryPdf}
          className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-2 rounded-xl shadow-sm transition-colors ${
            canDownloadPdf
              ? 'bg-teal-600 hover:bg-teal-700 text-white'
              : 'bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
          }`}
        >
          {canDownloadPdf ? (
            <>
              <Printer className="w-4 h-4" /> बॅटरी रजिस्टर PDF (A4)
            </>
          ) : (
            <>
              <Lock className="w-4 h-4" /> PDF (ॲडमिन परवानगी आवश्यक)
            </>
          )}
        </button>
      </div>

      {/* Admin 5-Battery (1 Voltage per Battery + 3 Sp.Gr. Cells per Battery) Entry Form */}
      {isAdmin && (
        <form
          onSubmit={handleSubmit}
          className={`no-print bg-white dark:bg-slate-900 border rounded-2xl p-4 shadow-sm space-y-4 text-xs ${
            editingId
              ? 'border-amber-400 dark:border-amber-600 ring-2 ring-amber-200/60 dark:ring-amber-900/50'
              : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div>
              <div className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                {editingId ? (
                  <>
                    <Pencil className="w-4 h-4 text-amber-600" />
                    <span className="text-amber-700 dark:text-amber-300">
                      बॅटरी तपासणी नोंद संपादन सुरू — बदल करून खालील सेव्ह बटण दाबा
                    </span>
                  </>
                ) : (
                  <span>नवीन बॅटरी बँक तपासणी नोंद (५ बॅटरी × १ व्होल्टेज + ३ सेल्स Sp.Gr.)</span>
                )}
              </div>
              <p className="text-[11px] text-slate-500">
                प्रत्येक बॅटरीचे टर्मिनल व्होल्टेज एकदाच नोंदवा व त्या बॅटरीतील ३ सेल्सची स्वतंत्र स्पेसिफिक ग्रॅव्हिटी (उदा. 1210 किंवा 1.210) भरा.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={resetBatteryForm}
                  className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-bold px-2.5 py-1.5 rounded-lg"
                >
                  <X className="w-3.5 h-3.5" /> संपादन रद्द करा
                </button>
              )}
              {hasPreviousDetailed && !editingId && (
                <button
                  type="button"
                  onClick={handleCopyLastRecord}
                  className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold px-2.5 py-1.5 rounded-lg"
                >
                  <Copy className="w-3.5 h-3.5" /> मागील नोंद कॉपी करा
                </button>
              )}
              <button
                type="button"
                onClick={handleFillStandard}
                className="inline-flex items-center gap-1 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 font-bold px-2.5 py-1.5 rounded-lg"
              >
                <Sparkles className="w-3.5 h-3.5" /> मानक मूल्ये (6.54V / 1210)
              </button>
            </div>
          </div>

          {/* General Inspection Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block font-bold mb-1">दिनांक</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block font-bold mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>तपासणी वेळ (२४ तास)</span>
              </label>
              <Time24Input
                required
                value={time}
                onChange={setTime}
                showNowButton
                accent="teal"
                ariaLabel="तपासणी वेळ"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">चार्जर स्थिती</label>
              <input
                type="text"
                value={charger}
                onChange={(e) => setCharger(e.target.value)}
                placeholder="Float Mode • 1.8 A"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">
                एकूण बँक व्होल्टेज <span className="text-teal-600 font-extrabold">(ऑटो: {autoDcVoltStr})</span>
              </label>
              <input
                type="text"
                value={manualDcVolt}
                onChange={(e) => setManualDcVolt(e.target.value)}
                placeholder={`रिकामे ठेवल्यास ${autoDcVoltStr}`}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">शेरा / डिस्टिल्ड वॉटर टॉप-अप</label>
              <input
                type="text"
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="उदा. सर्व ५ बॅटरी सामान्य"
                className={inputCls}
              />
            </div>
          </div>

          {/* 5 Batteries Cards: 1 Independent Voltage + 3 Independent Cell Sp.Gr. */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {Array.from({ length: BATTERY_COUNT }, (_, bIdx) => {
              const batteryNo = bIdx + 1;
              const batCells = cells.filter((c) => c.batteryNo === batteryNo);
              const batVoltRaw = batteryVoltages[bIdx] ?? '';
              const batVNum = parseFloat(batVoltRaw);
              const isLowBatVolt = Number.isFinite(batVNum) && batVNum > 0 && batVNum < 6.0;
              const batAvgSg = formStats.batterySpGrAvg[bIdx];

              return (
                <div
                  key={batteryNo}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 overflow-hidden"
                >
                  <div className="px-3 py-2 bg-teal-600 text-white flex items-center justify-between">
                    <span className="font-extrabold text-xs">बॅटरी क्र. {batteryNo}</span>
                    <span className="text-[11px] font-bold bg-teal-800/70 px-2 py-0.5 rounded tabular-nums">
                      {batVoltRaw ? `${batVoltRaw} V` : '—'}
                    </span>
                  </div>
                  <div className="p-2.5 space-y-2.5">
                    {/* Single Independent Battery Voltage Input */}
                    <div className="rounded-lg bg-white dark:bg-slate-900 border border-teal-200 dark:border-teal-800/70 p-2">
                      <label className="block text-[10.5px] font-extrabold text-teal-800 dark:text-teal-300 mb-1">
                        बॅटरी व्होल्टेज (V) — स्वतंत्र
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="30"
                        required
                        value={batVoltRaw}
                        onChange={(e) => updateBatteryVoltage(bIdx, e.target.value)}
                        placeholder="उदा. 6.54"
                        className={`w-full px-2 py-1.5 rounded-md border text-xs font-extrabold tabular-nums ${
                          isLowBatVolt
                            ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                            : 'border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                        }`}
                      />
                    </div>

                    {/* 3 Independent Cell Specific Gravity Inputs */}
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 px-0.5">
                        ३ सेल्सची स्वतंत्र स्पेसिफिक ग्रॅव्हिटी (Sp.Gr.)
                      </div>
                      {batCells.map((cell) => {
                        const sgNum = parseSpGrNumeric(cell.spGr);
                        const lowSg = sgNum !== null && sgNum < 1180;

                        return (
                          <div
                            key={cell.cellNo}
                            className="grid grid-cols-[62px_1fr] gap-1.5 items-center"
                          >
                            <div className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 leading-tight">
                              सेल {cell.localCellNo}{' '}
                              <span className="text-[9.5px] font-semibold text-slate-400">
                                (C{cell.cellNo})
                              </span>
                            </div>
                            <input
                              type="text"
                              required
                              value={cell.spGr}
                              onChange={(e) => updateCellSpGr(cell.cellNo, e.target.value)}
                              placeholder="1210"
                              className={`w-full px-2 py-1 rounded-md border text-xs font-bold tabular-nums ${
                                lowSg
                                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                                  : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white'
                              }`}
                            />
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-1.5 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-[10px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                      <span>सरासरी Sp.Gr: {batAvgSg}</span>
                      <span>सेल्स C{(batteryNo - 1) * 3 + 1}–C{batteryNo * 3}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Summary Bar & Submit */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tabular-nums">
              <span className="px-2.5 py-1 rounded-lg bg-teal-100 text-teal-900 dark:bg-teal-950/70 dark:text-teal-200">
                एकूण बँक व्होल्टेज: {autoDcVoltStr}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                बॅटरी V (Min–Max):{' '}
                {formStats.minVolt !== null && formStats.maxVolt !== null
                  ? `${formStats.minVolt.toFixed(2)}V (B${formStats.minVoltBat}) – ${formStats.maxVolt.toFixed(2)}V (B${formStats.maxVoltBat})`
                  : '—'}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                Sp.Gr (Min–Max):{' '}
                {formStats.minSpGr !== null && formStats.maxSpGr !== null
                  ? `${formStats.minSpGr} (C${formStats.minSpGrCell}) – ${formStats.maxSpGr} (C${formStats.maxSpGrCell})`
                  : '—'}
              </span>
              {formStats.weakBatteries.length > 0 || formStats.weakCells.length > 0 ? (
                <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-200">
                  ⚠ तपासा:{' '}
                  {[
                    formStats.weakBatteries.length > 0
                      ? `बॅटरी ${formStats.weakBatteries.map((b) => `B${b}`).join(', ')}`
                      : '',
                    formStats.weakCells.length > 0
                      ? `सेल्स ${formStats.weakCells.map((c) => `C${c}`).join(', ')}`
                      : ''
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200">
                  ✓ सर्व ५ बॅटरी व १५ सेल्स मानक मर्यादेत
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={resetBatteryForm}
                  className="bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-100 font-bold px-4 py-2.5 rounded-xl"
                >
                  रद्द करा
                </button>
              )}
              <button
                type="submit"
                className={`inline-flex items-center gap-1.5 text-white font-extrabold px-5 py-2.5 rounded-xl shadow-sm transition-colors ${
                  editingId
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-teal-600 hover:bg-teal-700'
                }`}
              >
                {editingId ? (
                  <>
                    <Save className="w-4 h-4" /> बदल सेव्ह करा
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" /> बॅटरी तपासणी सेव्ह करा
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Printable Detailed 5-Battery Voltage + 15-Cell Sp.Gr. Inspection Sheet (#batteryPrintArea) */}
      <div
        id="batteryPrintArea"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-4"
      >
        {/* Print-only Official MSEDCL Header */}
        <div className="print-only-block text-center border-b-2 border-slate-800 pb-2 mb-2">
          <div className="text-[11px] font-bold tracking-wide uppercase">
            MAHARASHTRA STATE ELECTRICITY DISTRIBUTION CO. LTD. (MSEDCL)
          </div>
          <div className="text-base font-extrabold mt-0.5">
            {sub.name} (CODE: {sub.code}) — बॅटरी बँक तपासणी रजिस्टर (५ बॅटरी स्वतंत्र व्होल्टेज • १५ सेल्स Sp.Gr.)
          </div>
          <div className="text-[11px] font-semibold mt-0.5">{sub.division}</div>
        </div>

        {/* Selected Record Title Strip */}
        {activeRecord ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  तपशीलवार बॅटरी व्होल्टेज व १५-सेल स्पेसिफिक ग्रॅव्हिटी अहवाल — दिनांक: {dmyFull(activeRecord.date)}
                  {activeRecord.time ? ` (${activeRecord.time})` : ''}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  चार्जर स्थिती: <strong>{activeRecord.charger}</strong> • एकूण बँक व्होल्टेज:{' '}
                  <strong className="text-teal-700 dark:text-teal-400">{activeRecord.dcVolt}</strong> • शेरा:{' '}
                  <strong>{activeRecord.remark}</strong>
                </p>
              </div>
              {activeRecordStats && (
                <div className="flex flex-wrap gap-2 text-xs font-bold tabular-nums">
                  <span className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800">
                    बॅटरी व्होल्टेज: {activeRecordStats.minVolt?.toFixed(2) ?? '—'}–{activeRecordStats.maxVolt?.toFixed(2) ?? '—'} V (सरासरी {activeRecordStats.avgVolt?.toFixed(2) ?? '—'} V)
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800">
                    Sp.Gr: {activeRecordStats.minSpGr ?? '—'}–{activeRecordStats.maxSpGr ?? '—'} (सरासरी {activeRecordStats.avgSpGr ?? '—'})
                  </span>
                </div>
              )}
            </div>

            {activeRecordStats ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-center border-collapse tabular-nums">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 font-extrabold">
                      <th className="px-3 py-2.5 border border-slate-200 dark:border-slate-700 text-left">
                        बॅटरी क्र.
                      </th>
                      <th className="px-3 py-2.5 border border-slate-200 dark:border-slate-700 bg-teal-50 dark:bg-teal-950/40">
                        बॅटरी व्होल्टेज (V)
                      </th>
                      <th className="px-2.5 py-2.5 border border-slate-200 dark:border-slate-700">
                        सेल १ Sp.Gr.
                      </th>
                      <th className="px-2.5 py-2.5 border border-slate-200 dark:border-slate-700">
                        सेल २ Sp.Gr.
                      </th>
                      <th className="px-2.5 py-2.5 border border-slate-200 dark:border-slate-700">
                        सेल ३ Sp.Gr.
                      </th>
                      <th className="px-2.5 py-2.5 border border-slate-200 dark:border-slate-700 bg-sky-50 dark:bg-sky-950/40">
                        सरासरी Sp.Gr.
                      </th>
                      <th className="px-2.5 py-2.5 border border-slate-200 dark:border-slate-700">
                        स्थिती
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: BATTERY_COUNT }, (_, bIdx) => {
                      const batteryNo = bIdx + 1;
                      const batVStr = activeRecordStats.batteryTotals[bIdx];
                      const batVNum = parseFloat(batVStr);
                      const isLowBatV = Number.isFinite(batVNum) && batVNum > 0 && batVNum < 6.0;
                      const rowCells = [1, 2, 3].map((lc) =>
                        activeRecord.cells?.find((c) => c.batteryNo === batteryNo && c.localCellNo === lc)
                      );
                      const hasLowSgInBat = rowCells.some((c) => {
                        const sg = c ? parseSpGrNumeric(c.spGr) : null;
                        return sg !== null && sg < 1180;
                      });

                      return (
                        <tr key={batteryNo} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="px-3 py-2 border border-slate-200 dark:border-slate-700 text-left font-extrabold whitespace-nowrap">
                            बॅटरी क्र. {batteryNo}{' '}
                            <span className="text-[10px] font-semibold text-slate-500">
                              (C{(batteryNo - 1) * 3 + 1}–C{batteryNo * 3})
                            </span>
                          </td>
                          <td
                            className={`px-3 py-2 border border-slate-200 dark:border-slate-700 font-extrabold whitespace-nowrap ${
                              isLowBatV
                                ? 'text-rose-700 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-300'
                                : 'text-teal-700 dark:text-teal-300 bg-teal-50/50 dark:bg-teal-950/20'
                            }`}
                          >
                            {batVStr !== '—' ? `${batVStr} V` : '—'}
                          </td>
                          {rowCells.map((cell, cIdx) => {
                            const sgNum = cell ? parseSpGrNumeric(cell.spGr) : null;
                            const isLowSg = sgNum !== null && sgNum < 1180;
                            const cellLabel = `C${(batteryNo - 1) * 3 + cIdx + 1}`;
                            return (
                              <td
                                key={cIdx}
                                className={`px-2.5 py-2 border border-slate-200 dark:border-slate-700 font-bold ${
                                  isLowSg ? 'text-amber-700 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-300' : ''
                                }`}
                              >
                                {cell?.spGr || '—'}
                                <span className="block text-[9px] font-normal text-slate-400">
                                  {cellLabel}
                                </span>
                              </td>
                            );
                          })}
                          <td className="px-2.5 py-2 border border-slate-200 dark:border-slate-700 font-bold text-sky-700 dark:text-sky-300 bg-sky-50/50 dark:bg-sky-950/20">
                            {activeRecordStats.batterySpGrAvg[bIdx] ?? '—'}
                          </td>
                          <td className="px-2.5 py-2 border border-slate-200 dark:border-slate-700 font-bold whitespace-nowrap">
                            {isLowBatV || hasLowSgInBat ? (
                              <span className="text-rose-600 dark:text-rose-400">⚠ तपासा</span>
                            ) : (
                              <span className="text-emerald-700 dark:text-emerald-400">✓ सामान्य</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {/* Overall 5-Battery / 15-Cell Summary Row */}
                    <tr className="bg-slate-100 dark:bg-slate-800 font-extrabold">
                      <td className="px-3 py-2.5 border border-slate-200 dark:border-slate-700 text-left">
                        एकूण बँक सारांश (५ बॅटरी)
                      </td>
                      <td className="px-3 py-2.5 border border-slate-200 dark:border-slate-700 text-teal-800 dark:text-teal-200 whitespace-nowrap">
                        {activeRecord.dcVolt}
                      </td>
                      <td colSpan={3} className="px-2.5 py-2.5 border border-slate-200 dark:border-slate-700 text-left">
                        बॅटरी V: <strong>{activeRecordStats.minVolt?.toFixed(2) ?? '—'} V (B{activeRecordStats.minVoltBat || '-'})</strong> ते{' '}
                        <strong>{activeRecordStats.maxVolt?.toFixed(2) ?? '—'} V (B{activeRecordStats.maxVoltBat || '-'})</strong> •
                        Sp.Gr: <strong>{activeRecordStats.minSpGr ?? '—'} (C{activeRecordStats.minSpGrCell || '-'})</strong> ते{' '}
                        <strong>{activeRecordStats.maxSpGr ?? '—'} (C{activeRecordStats.maxSpGrCell || '-'})</strong>
                      </td>
                      <td className="px-2.5 py-2.5 border border-slate-200 dark:border-slate-700 text-sky-800 dark:text-sky-200">
                        {activeRecordStats.avgSpGr ?? '—'}
                      </td>
                      <td className="px-2.5 py-2.5 border border-slate-200 dark:border-slate-700">
                        {activeRecordStats.weakBatteries.length === 0 &&
                        activeRecordStats.weakCells.length === 0
                          ? 'उत्तम'
                          : 'तपासा'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-600 dark:text-slate-300">
                या जुन्या नोंदीमध्ये स्वतंत्र बॅटरी तपशील जतन केलेला नाही ({activeRecord.cellVolt}). नवीन नोंद जोडल्यास ५ बॅटरींचे स्वतंत्र व्होल्टेज व १५ सेल्सची Sp.Gr. येथे दिसेल.
              </div>
            )}

            {/* Print-only Signatures */}
            <div className="print-only-flex justify-between items-end pt-10 px-4 text-[11px] font-bold">
              <div className="text-center">
                <div className="border-t border-slate-800 pt-1 px-6">उपकेंद्र सहाय्यक / ऑपरेटर स्वाक्षरी</div>
              </div>
              <div className="text-center">
                <div className="border-t border-slate-800 pt-1 px-6">कनिष्ठ अभियंता (JE) स्वाक्षरी</div>
              </div>
              <div className="text-center">
                <div className="border-t border-slate-800 pt-1 px-6">उपकार्यकारी अभियंता (Dy.EE) स्वाक्षरी</div>
              </div>
            </div>
          </>
        ) : (
          <div className="p-6 text-center text-xs text-slate-500">
            अद्याप कोणतीही बॅटरी तपासणी नोंद नाही.
          </div>
        )}
      </div>

      {/* Inspection History List (Hidden in Print) */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
            मागील बॅटरी तपासणी इतिहास ({sortedRecords.length} नोंदी) — तपशील पाहण्यासाठी किंवा PDF साठी नोंद निवडा
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
              <tr>
                <th className="px-3 py-2.5">दिनांक / वेळ</th>
                <th className="px-3 py-2.5">एकूण DC व्होल्टेज</th>
                <th className="px-3 py-2.5">५ बॅटरी व्होल्टेज (B1–B5)</th>
                <th className="px-3 py-2.5">चार्जर</th>
                <th className="px-3 py-2.5">व्होल्टेज व Sp.Gr. सारांश</th>
                <th className="px-3 py-2.5">शेरा</th>
                <th className="px-3 py-2.5 text-right">कृती</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
              {sortedRecords.map((b) => {
                const isSelected = activeRecord?.id === b.id;
                const bVolts = extractBatteryVoltages(b);
                const hasVolts = bVolts.some((v) => v !== '');

                return (
                  <tr
                    key={b.id}
                    onClick={() => setSelectedRecordId(b.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-teal-50/80 dark:bg-teal-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-3 py-2 font-bold whitespace-nowrap">
                      {dmyFull(b.date)}
                      {b.time && <span className="text-slate-500 font-normal ml-1">({b.time})</span>}
                    </td>
                    <td className="px-3 py-2 font-extrabold text-teal-700 dark:text-teal-400 whitespace-nowrap">
                      {b.dcVolt}
                    </td>
                    <td className="px-3 py-2 text-[11px] font-semibold whitespace-nowrap">
                      {hasVolts
                        ? bVolts.map((v, i) => `B${i + 1}:${v || '—'}V`).join(' | ')
                        : '—'}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">{b.charger}</td>
                    <td className="px-3 py-2">{b.cellVolt}</td>
                    <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{b.remark}</td>
                    <td className="px-3 py-2 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedRecordId(b.id)}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold ${
                            isSelected
                              ? 'bg-teal-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" /> {isSelected ? 'निवडलेले' : 'तपशील पहा'}
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => startEditBattery(b)}
                              className={`p-1 rounded transition-colors ${
                                editingId === b.id
                                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                                  : 'text-blue-600 hover:text-blue-800'
                              }`}
                              title="नोंद संपादित करा"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(b.id);
                                if (editingId === b.id) resetBatteryForm();
                              }}
                              className="text-rose-600 hover:text-rose-800 p-1"
                              title="नोंद हटवा"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {sortedRecords.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-slate-500">
                    अद्याप कोणतीही बॅटरी तपासणी नोंद नाही.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

// ==================== MODULE 9: INWARD/OUTWARD + A4 MONTHLY PDF ====================
export const PdfAndIoView: React.FC<{
  sub: SubstationRecord;
  isAdmin: boolean;
  canDownloadPdf: boolean;
  onPdfLocked: () => void;
  onBack: () => void;
  onAddIo: (rec: IORecord) => void;
  onUpdateIo: (rec: IORecord) => void;
  onDeleteIo: (id: string) => void;
}> = ({ sub, isAdmin, canDownloadPdf, onPdfLocked, onBack, onAddIo, onUpdateIo, onDeleteIo }) => {
  const currentYr = new Date().getFullYear();
  const [pdfYear, setPdfYear] = useState(Math.max(2026, currentYr));
  const [pdfMonthIdx, setPdfMonthIdx] = useState(new Date().getMonth());

  // IO form
  const [editingIoId, setEditingIoId] = useState<string | null>(null);
  const [date, setDate] = useState(getTodayStr());
  const [type, setType] = useState('आवक (Inward)');
  const [ref, setRef] = useState('');
  const [party, setParty] = useState('');
  const [subject, setSubject] = useState('');

  const maxPdfYear = Math.max(
    currentYr + 1,
    2027,
    ...(sub.lossHistory || []).map((l) => l.year),
    ...(sub.monthlySummary || []).map((m) => m.year)
  );
  const availableYears = Array.from(
    new Set([
      ...Array.from({ length: maxPdfYear - 2024 + 1 }, (_, i) => 2024 + i),
      ...(sub.lossHistory || []).map((l) => l.year),
      ...(sub.monthlySummary || []).map((m) => m.year)
    ])
  ).sort((a, b) => b - a);

  const lossRow = sub.lossHistory.find((l) => l.year === pdfYear && l.monthIdx === pdfMonthIdx);
  const feederRows = sub.monthlySummary
    .filter((r) => r.year === pdfYear && r.monthIdx === pdfMonthIdx)
    .sort((a, b) => a.feederIdx - b.feederIdx);

  const resetIoForm = () => {
    setEditingIoId(null);
    setDate(getTodayStr());
    setType('आवक (Inward)');
    setRef('');
    setParty('');
    setSubject('');
  };

  const startEditIo = (r: IORecord) => {
    setEditingIoId(r.id);
    setDate(r.date || getTodayStr());
    setType(r.type || 'आवक (Inward)');
    setRef(r.ref || '');
    setParty(r.party || '');
    setSubject(r.subject || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddIo = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: IORecord = {
      id: editingIoId || `io_${Date.now()}`,
      date,
      type,
      ref: ref.trim(),
      party: party.trim(),
      subject: subject.trim()
    };
    if (editingIoId) {
      onUpdateIo(payload);
      resetIoForm();
    } else {
      onAddIo(payload);
      setRef('');
      setParty('');
      setSubject('');
    }
  };

  return (
    <section id="view-pdf" className="space-y-4">
      {/* Top Bar (No Print) */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> मुख्य मेन्यू (Back to Home)
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">अहवाल महिना:</span>
          <select
            value={pdfYear}
            onChange={(e) => setPdfYear(Number(e.target.value))}
            className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-lg px-3 py-1.5 text-xs font-bold"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <select
            value={pdfMonthIdx}
            onChange={(e) => setPdfMonthIdx(Number(e.target.value))}
            className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-lg px-3 py-1.5 text-xs font-bold"
          >
            {MONTHS.map((m, i) => (
              <option key={m} value={i}>{m}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              if (!canDownloadPdf) {
                onPdfLocked();
                return;
              }
              window.print();
            }}
            className={`inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-lg ${
              canDownloadPdf
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
            }`}
          >
            {canDownloadPdf ? (
              <>
                <Printer className="w-4 h-4" /> प्रिंट / PDF सेव्ह करा (A4)
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" /> PDF (ॲडमिन परवानगी आवश्यक)
              </>
            )}
          </button>
        </div>
      </div>

      {/* Inward / Outward Register Card (No Print) */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-sm">
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
          📁 आवक-जावक पत्रव्यवहार रजिस्टर (Inward / Outward Register) — ({sub.io.length})
        </h3>

        {isAdmin && (
          <form
            onSubmit={handleAddIo}
            className={`space-y-2.5 p-3 rounded-xl border ${
              editingIoId
                ? 'border-amber-400 dark:border-amber-600 bg-amber-50/40 dark:bg-amber-950/20'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30'
            }`}
          >
            {editingIoId && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-extrabold text-amber-700 dark:text-amber-300">
                  <Pencil className="w-3.5 h-3.5" /> आवक-जावक नोंद संपादन सुरू — बदल करून सेव्ह करा
                </span>
                <button
                  type="button"
                  onClick={resetIoForm}
                  className="inline-flex items-center gap-1 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold px-2 py-0.5 rounded-md"
                >
                  <X className="w-3.5 h-3.5" /> रद्द करा
                </button>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs items-end">
              <div>
                <label className="block font-bold mb-1">दिनांक</label>
                <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block font-bold mb-1">प्रकार</label>
                <select value={type} onChange={(e) => setType(e.target.value)} className={inputCls}>
                  <option value="आवक (Inward)">आवक (Inward)</option>
                  <option value="जावक (Outward)">जावक (Outward)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">पत्र / संदर्भ क्र.</label>
                <input type="text" required placeholder="Sartodi/284619/..." value={ref} onChange={(e) => setRef(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block font-bold mb-1">कार्यालय / व्यक्ती</label>
                <input type="text" required placeholder="उपकार्यकारी अभियंता, सफाळा" value={party} onChange={(e) => setParty(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block font-bold mb-1">विषय</label>
                <input type="text" required placeholder="पत्राचा विषय..." value={subject} onChange={(e) => setSubject(e.target.value)} className={inputCls} />
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="submit"
                  className={`flex-1 inline-flex items-center justify-center gap-1 text-white font-bold py-2 px-3 rounded-lg ${
                    editingIoId ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {editingIoId ? (
                    <>
                      <Save className="w-3.5 h-3.5" /> बदल सेव्ह करा
                    </>
                  ) : (
                    <>+ आवक-जावक सेव्ह करा</>
                  )}
                </button>
                {editingIoId && (
                  <button
                    type="button"
                    onClick={resetIoForm}
                    className="bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold py-2 px-2.5 rounded-lg"
                  >
                    रद्द
                  </button>
                )}
              </div>
            </div>
          </form>
        )}

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
              <tr>
                <th className="px-3 py-2.5">दिनांक</th>
                <th className="px-3 py-2.5">प्रकार</th>
                <th className="px-3 py-2.5">संदर्भ क्र.</th>
                <th className="px-3 py-2.5">कार्यालय / व्यक्ती</th>
                <th className="px-3 py-2.5">विषय</th>
                {isAdmin && <th className="px-3 py-2.5 text-right">कृती</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {sub.io.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 font-bold whitespace-nowrap">{r.date}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        r.type.includes('आवक')
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {r.type}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-bold font-mono">{r.ref}</td>
                  <td className="px-3 py-2">{r.party}</td>
                  <td className="px-3 py-2">{r.subject}</td>
                  {isAdmin && (
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditIo(r)}
                          className={`p-1 rounded transition-colors ${
                            editingIoId === r.id
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                              : 'text-blue-600 hover:text-blue-800'
                          }`}
                          title="आवक-जावक नोंद संपादित करा"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteIo(r.id);
                            if (editingIoId === r.id) resetIoForm();
                          }}
                          className="text-rose-600 p-1"
                          title="नोंद हटवा"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </span>
                    </td>
                  )}
                </tr>
              ))}
              {sub.io.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="p-4 text-center text-slate-500">
                    अद्याप कोणतीही आवक-जावक नोंद नाही.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* A4 Printable Monthly Report (#pdfPrintArea matching renderPdfReport() in index_1.html) */}
      <div
        id="pdfPrintArea"
        className="bg-white text-slate-900 border border-slate-300 rounded-xl p-6 shadow-sm space-y-4"
      >
        <div className="border-b-2 border-slate-900 pb-2.5 text-center">
          <div className="text-[11px] font-extrabold text-slate-600">
            महाराष्ट्र राज्य विद्युत वितरण कंपनी मर्यादित (MSEDCL)
          </div>
          <h2 className="text-lg font-extrabold my-0.5 text-slate-900">
            {sub.name} — कोड: {sub.code}
          </h2>
          <div className="text-xs font-bold text-slate-800">
            {sub.division} • मासिक तांत्रिक व कामकाज अहवाल (माहे: {MONTHS[pdfMonthIdx]} {pdfYear})
          </div>
        </div>

        {/* Section 1: 4-box Loss Summary */}
        <div>
          <h4 className="text-xs font-extrabold mb-1.5 text-slate-900">
            १. मासिक उपकेंद्र एनर्जी व लॉस सारांश (Substation Loss Summary)
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
            <div className="border border-slate-400 p-2 rounded-md">
              <strong>33kV इनकमर युनिट्स:</strong>
              <br />
              {lossRow ? `${Number(lossRow.incomerKwh).toLocaleString('en-IN')} kWh` : 'N/A'}
            </div>
            <div className="border border-slate-400 p-2 rounded-md">
              <strong>11kV आउटगोइंग युनिट्स:</strong>
              <br />
              {lossRow ? `${Number(lossRow.outgoingKwh).toLocaleString('en-IN')} kWh` : 'N/A'}
            </div>
            <div className="border border-slate-400 p-2 rounded-md">
              <strong>फरक युनिट्स (Diff):</strong>
              <br />
              {lossRow ? `${Number(lossRow.diffKwh).toLocaleString('en-IN')} kWh` : 'N/A'}
            </div>
            <div className="border border-slate-400 p-2 rounded-md">
              <strong>एकूण उपकेंद्र लॉस %:</strong>
              <br />
              {lossRow ? `${lossRow.lossPct} %` : 'N/A'}
            </div>
          </div>
        </div>

        {/* Section 2: 13-Column Feeder Summary Table */}
        <div>
          <h4 className="text-xs font-extrabold mb-1.5 text-slate-900">
            २. फिडरनिहाय मासिक ट्रिपिंग, लोड व व्होल्टेज सारांश ({MONTHS[pdfMonthIdx]} {pdfYear})
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse border border-slate-400 tabular-nums">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-400 px-2 py-1 text-left">फिडर / उपकरण</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-center">Max A</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-center">Min A</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-center">Avg A</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-center">Max kV</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-center">Min kV</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-center">TP</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-center">HT</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-center">SD</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-center">BD</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-center">LS</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-center">Total</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-center">Min</th>
                </tr>
              </thead>
              <tbody>
                {feederRows.map((r) => (
                  <tr key={r.id}>
                    <td className="border border-slate-400 px-2 py-1 font-bold">{r.feeder}</td>
                    <td className="border border-slate-400 px-1.5 py-1 text-center">{r.maxLoad}</td>
                    <td className="border border-slate-400 px-1.5 py-1 text-center">{r.minLoad}</td>
                    <td className="border border-slate-400 px-1.5 py-1 text-center">{r.avgLoad}</td>
                    <td className="border border-slate-400 px-1.5 py-1 text-center">{r.maxVolt || '-'}</td>
                    <td className="border border-slate-400 px-1.5 py-1 text-center">{r.minVolt || '-'}</td>
                    <td className="border border-slate-400 px-1.5 py-1 text-center">{r.tp}</td>
                    <td className="border border-slate-400 px-1.5 py-1 text-center">{r.ht}</td>
                    <td className="border border-slate-400 px-1.5 py-1 text-center">{r.sd}</td>
                    <td className="border border-slate-400 px-1.5 py-1 text-center">{r.bd}</td>
                    <td className="border border-slate-400 px-1.5 py-1 text-center">{r.ls}</td>
                    <td className="border border-slate-400 px-1.5 py-1 text-center font-bold">{r.totalTripping}</td>
                    <td className="border border-slate-400 px-1.5 py-1 text-center">{r.durationMin}</td>
                  </tr>
                ))}
                {feederRows.length === 0 && (
                  <tr>
                    <td colSpan={13} className="border border-slate-400 p-3 text-center">
                      या महिन्याचा डेटा उपलब्ध नाही
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 3: Full SECURE Meter & Auxiliary Master Table */}
        <div>
          <h4 className="text-xs font-extrabold mb-1.5 text-slate-900">
            ३. SECURE मीटर सिरीयल नंबर, CT Ratio, MF व रिले सेटिंग मास्टर
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse border border-slate-400">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-400 px-2 py-1 text-left">बे / फिडर</th>
                  <th className="border border-slate-400 px-2 py-1 text-left">मीटर व कंपनी</th>
                  <th className="border border-slate-400 px-2 py-1 text-left">Serial No.</th>
                  <th className="border border-slate-400 px-2 py-1 text-left">तांत्रिक तपशील (CT Ratio / MF / Relay)</th>
                </tr>
              </thead>
              <tbody>
                {(sub.nameplates.aux || []).map((a) => (
                  <tr key={a.id}>
                    <td className="border border-slate-400 px-2 py-1">{a.bay}</td>
                    <td className="border border-slate-400 px-2 py-1">{a.name}</td>
                    <td className="border border-slate-400 px-2 py-1 font-bold font-mono">{a.serialNo}</td>
                    <td className="border border-slate-400 px-2 py-1">{a.spec}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Signatures matching index_1.html */}
        <div className="flex justify-between pt-8 text-xs font-extrabold text-slate-900">
          <span>यंत्रचालक / शिफ्ट ऑपरेटर स्वाक्षरी</span>
          <span>सहाय्यक अभियंता / उपकार्यकारी अभियंता स्वाक्षरी</span>
        </div>
      </div>
    </section>
  );
};
