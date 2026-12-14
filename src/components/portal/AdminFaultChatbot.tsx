import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  Check,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  Copy,
  Info,
  Mic,
  MicOff,
  PlusCircle,
  RotateCcw,
  Save,
  Send,
  ShieldAlert,
  Square,
  TrendingUp,
  Wrench,
  X
} from 'lucide-react';
import {
  FaultRecord,
  PortalViewId,
  SubstationRecord,
  TripRecord
} from '../../types/portal';
import { getTodayStr } from '../../data/sartodiMasterData';
import { calcDurationLabel, ymd } from '../../utils/portalStorage';
import {
  DIAGNOSTIC_CATEGORIES,
  DiagnosticCategory,
  DiagnosticResponse,
  QUICK_TOPICS,
  diagnoseSubstationQuery,
  formatDiagnosticForShare
} from '../../utils/faultDiagnosticEngine';
import {
  AGENT_FAULT_EQUIPMENTS,
  AGENT_FAULT_SYMPTOM_TYPES,
  AGENT_TRIP_FEEDERS,
  AGENT_TRIP_TYPES,
  AgentDraftAction,
  formatDailyAuditForShare,
  parseAgentCommandToDraft,
  runDailyDataAudit
} from '../../utils/adminAgentEngine';
import {
  BrowserSpeechRecognition,
  createSpeechRecognition,
  isSpeechRecognitionSupported
} from '../../utils/tripVoiceParser';
import {
  diagnoseDailyLossDate,
  formatLossDiagnosisForShare,
  scanDailyLossHistory
} from '../../utils/dailyLossDiagnosticEngine';

type AgentModeTab = 'diagnose' | 'autolog' | 'audit' | 'lossdiag';

interface AdminFaultChatbotProps {
  sub: SubstationRecord;
  isAdmin: boolean;
  onNavigate: (view: PortalViewId) => void;
  onAddTrip: (rec: TripRecord) => void;
  onAddFault: (rec: FaultRecord) => void;
  onNotify?: (text: string, type?: 'success' | 'warn' | 'error') => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  time: string;
  text?: string;
  diagnosis?: DiagnosticResponse;
  draft?: AgentDraftAction;
  draftSaved?: boolean;
}

function getCurrentTime24(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function getYesterdayDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return ymd(d);
}

export const AdminFaultChatbot: React.FC<AdminFaultChatbotProps> = ({
  sub,
  isAdmin,
  onNavigate,
  onAddTrip,
  onAddFault,
  onNotify
}) => {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AgentModeTab>('diagnose');
  const [selectedCat, setSelectedCat] = useState<DiagnosticCategory>('live');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Voice input state (100% free browser speech recognition)
  const [listening, setListening] = useState(false);
  const speechRef = useRef<BrowserSpeechRecognition | null>(null);
  const speechSupported = useMemo(() => isSpeechRecognitionSupported(), []);

  // Structured Auto-Log + Diagnose form state
  const [logKind, setLogKind] = useState<'trip' | 'fault'>('trip');
  const [tripType, setTripType] = useState<string>(AGENT_TRIP_TYPES[0].label);
  const [tripFeeder, setTripFeeder] = useState<string>(AGENT_TRIP_FEEDERS[5]);
  const [tripOffTime, setTripOffTime] = useState<string>(() => getCurrentTime24());
  const [tripOnTime, setTripOnTime] = useState<string>('');
  const [tripFaultCurrent, setTripFaultCurrent] = useState<string>('');
  const [faultEquipIdx, setFaultEquipIdx] = useState<number>(0);
  const [symptomId, setSymptomId] = useState<string>(AGENT_FAULT_SYMPTOM_TYPES[0].id);
  const [formRemark, setFormRemark] = useState<string>('');

  // Daily Data Audit state
  const [auditDate, setAuditDate] = useState<string>(() => getTodayStr());
  const [copiedAudit, setCopiedAudit] = useState(false);

  // Daily Loss Variance Diagnostic state
  const scannedLossDays = useMemo(() => scanDailyLossHistory(sub), [sub]);
  const abnormalLossDays = useMemo(
    () => scannedLossDays.filter((d) => d.status === 'critical' || d.status === 'warn'),
    [scannedLossDays]
  );
  const [lossDiagDate, setLossDiagDate] = useState<string>(() => {
    const firstAbn = scannedLossDays.find((d) => d.status === 'critical' || d.status === 'warn');
    return firstAbn?.date || scannedLossDays[0]?.date || getTodayStr();
  });
  const [copiedLossDiag, setCopiedLossDiag] = useState(false);

  const lossReport = useMemo(
    () => diagnoseDailyLossDate(sub, lossDiagDate),
    [sub, lossDiagDate]
  );

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const todayAudit = useMemo(() => runDailyDataAudit(sub, getTodayStr()), [sub]);
  const selectedAudit = useMemo(() => runDailyDataAudit(sub, auditDate), [sub, auditDate]);
  const attentionCount = todayAudit.criticalCount;

  // Initialize welcome live scan on first open
  useEffect(() => {
    if (!open || !isAdmin) return;
    if (messages.length === 0) {
      const initialScan = diagnoseSubstationQuery('उपकेंद्राची लाइव्ह सद्यस्थिती स्कॅन करा', sub);
      setMessages([
        {
          id: `welcome_${Date.now()}`,
          sender: 'bot',
          time: getCurrentTime24(),
          diagnosis: initialScan
        }
      ]);
    }
  }, [open, isAdmin]);

  // Focus input when switching to diagnose tab
  useEffect(() => {
    if (open && activeTab === 'diagnose') {
      const t = window.setTimeout(() => inputRef.current?.focus(), 100);
      return () => window.clearTimeout(t);
    }
  }, [open, activeTab]);

  // Escape key closes drawer; stop voice on unmount/close
  useEffect(() => {
    if (!open) {
      speechRef.current?.stop();
      setListening(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (open && activeTab === 'diagnose') {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, open, activeTab]);

  // Strict Admin-only guard
  if (!isAdmin) return null;

  const filteredTopics = QUICK_TOPICS.filter((t) => t.category === selectedCat);

  const submitQuery = (rawText: string, explicitDraft?: AgentDraftAction) => {
    const text = rawText.trim();
    if (!text) return;
    const now = getCurrentTime24();

    // If user asks specifically for daily audit inside chat, switch to Audit tab seamlessly too
    if (/(दैनिक ऑडिट|daily audit|डेटा ऑडिट|ऑडिट करा)/i.test(text) && !explicitDraft) {
      setActiveTab('audit');
      setInput('');
      return;
    }

    // If user asks specifically for daily loss variance root-cause analysis, switch to Loss Diagnosis tab
    if (/(डेली लॉस|दैनिक लॉस|लॉस फरक|लॉस जास्ती|loss variance|daily loss)/i.test(text) && !explicitDraft) {
      setActiveTab('lossdiag');
      setInput('');
      return;
    }

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: 'user',
      time: now,
      text
    };

    const draft = explicitDraft ?? parseAgentCommandToDraft(text) ?? undefined;
    const diagnosis = diagnoseSubstationQuery(draft?.diagnoseQuery || text, sub);

    const botMsg: ChatMessage = {
      id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: 'bot',
      time: now,
      diagnosis,
      draft,
      draftSaved: false
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setActiveTab('diagnose');
    setInput('');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuery(input);
  };

  const toggleVoiceInput = () => {
    if (!speechSupported) {
      onNotify?.('या ब्राउझरमध्ये व्हॉइस इनपुट उपलब्ध नाही. कृपया Chrome किंवा Edge वापरा.', 'warn');
      return;
    }
    if (listening) {
      speechRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = createSpeechRecognition('mr-IN');
    if (!rec) return;
    speechRef.current = rec;
    setListening(true);

    rec.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0]?.transcript || '';
      }
      if (transcript.trim()) {
        setInput(transcript.trim());
      }
    };
    rec.onerror = () => {
      setListening(false);
      onNotify?.('आवाज ओळखताना अडचण आली. कृपया पुन्हा प्रयत्न करा.', 'warn');
    };
    rec.onend = () => {
      setListening(false);
    };
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const handleSaveDraftMessage = (msgId: string, draft: AgentDraftAction) => {
    if (draft.kind === 'trip') {
      const rec: TripRecord = {
        id: `tr_${Date.now()}`,
        ...draft.trip
      };
      onAddTrip(rec);
    } else {
      const rec: FaultRecord = {
        id: `flt_${Date.now()}`,
        ...draft.fault
      };
      onAddFault(rec);
    }
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, draftSaved: true } : m))
    );
  };

  const handleGuidedSubmit = (saveRecord: boolean) => {
    const symptom =
      AGENT_FAULT_SYMPTOM_TYPES.find((s) => s.id === symptomId) ||
      AGENT_FAULT_SYMPTOM_TYPES[0];
    const eqInfo = AGENT_FAULT_EQUIPMENTS[faultEquipIdx] || AGENT_FAULT_EQUIPMENTS[0];

    if (saveRecord) {
      if (logKind === 'trip') {
        const dur =
          tripOffTime && tripOnTime
            ? calcDurationLabel(tripOffTime, tripOnTime)
            : 'चालू / प्रलंबित';
        onAddTrip({
          id: `tr_${Date.now()}`,
          date: getTodayStr(),
          type: tripType,
          feeder: tripFeeder,
          offTime: tripOffTime || getCurrentTime24(),
          onTime: tripOnTime,
          duration: dur,
          relay: symptom.relay,
          faultCurrent: tripFaultCurrent.trim(),
          remark: formRemark.trim() || `${symptom.label} — ॲडमिन एजंटद्वारे नोंदवले`
        });
      } else {
        onAddFault({
          id: `flt_${Date.now()}`,
          date: getTodayStr(),
          equip: eqInfo.equip,
          bay: eqInfo.bay,
          fault: `${symptom.label}${formRemark.trim() ? ` — ${formRemark.trim()}` : ''}`,
          action: 'ॲडमिन एजंटद्वारे निदान तपासणी सुरू',
          status: 'बिघाड (Open)',
          restored: '',
          oldSn: '',
          newSn: '',
          ref: '',
          remark: 'ॲडमिन स्मार्ट एजंटद्वारे नोंदवले'
        });
      }
      setFormRemark('');
      setTripFaultCurrent('');
    }

    const promptText =
      logKind === 'trip'
        ? `${tripFeeder} — ${symptom.label}${saveRecord ? ' (नोंद सेव्ह झाली)' : ''}`
        : `${eqInfo.equip} (${eqInfo.bay}) — ${symptom.label}${saveRecord ? ' (बिघाड सेव्ह झाला)' : ''}`;

    const now = getCurrentTime24();
    const diag = diagnoseSubstationQuery(`${promptText} ${symptom.query}`, sub);
    setMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, sender: 'user', time: now, text: promptText },
      { id: `b_${Date.now()}_d`, sender: 'bot', time: now, diagnosis: diag }
    ]);
    setActiveTab('diagnose');
  };

  const handleResetChat = () => {
    const freshScan = diagnoseSubstationQuery('उपकेंद्राची लाइव्ह सद्यस्थिती स्कॅन करा', sub);
    setCheckedSteps({});
    setMessages([
      {
        id: `reset_${Date.now()}`,
        sender: 'bot',
        time: getCurrentTime24(),
        diagnosis: freshScan
      }
    ]);
  };

  const toggleStep = (msgId: string, stepIdx: number) => {
    const key = `${msgId}_${stepIdx}`;
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCopyDiagnosis = async (diag: DiagnosticResponse) => {
    try {
      await navigator.clipboard.writeText(formatDiagnosticForShare(diag, sub.name));
      setCopiedId(diag.id);
      onNotify?.('फॉल्ट निदान चेकलिस्ट क्लिपबोर्डवर कॉपी झाली!', 'success');
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === diag.id ? null : curr));
      }, 2200);
    } catch {
      onNotify?.('कॉपी करताना अडचण आली.', 'warn');
    }
  };

  const handleCopyAudit = async () => {
    try {
      await navigator.clipboard.writeText(formatDailyAuditForShare(selectedAudit, sub));
      setCopiedAudit(true);
      onNotify?.('दैनिक डेटा ऑडिट अहवाल WhatsApp साठी कॉपी झाला!', 'success');
      window.setTimeout(() => setCopiedAudit(false), 2200);
    } catch {
      onNotify?.('कॉपी करताना अडचण आली.', 'warn');
    }
  };

  const handleCopyLossDiagnosis = async () => {
    try {
      await navigator.clipboard.writeText(formatLossDiagnosisForShare(lossReport, sub));
      setCopiedLossDiag(true);
      onNotify?.('दैनिक लॉस फरक निदान अहवाल WhatsApp साठी कॉपी झाला!', 'success');
      window.setTimeout(() => setCopiedLossDiag(false), 2200);
    } catch {
      onNotify?.('कॉपी करताना अडचण आली.', 'warn');
    }
  };

  const openLossDiagnosisForDate = (targetDate: string) => {
    setLossDiagDate(targetDate);
    setActiveTab('lossdiag');
  };

  const handleJumpToView = (view: PortalViewId) => {
    setOpen(false);
    onNavigate(view);
  };

  const getSeverityStyles = (severity: DiagnosticResponse['severity']) => {
    if (severity === 'critical') {
      return {
        labelClass: 'text-rose-700 dark:text-rose-300',
        borderClass: 'border-rose-200 dark:border-rose-800/80',
        headerBg: 'bg-rose-50/70 dark:bg-rose-950/30',
        Icon: ShieldAlert
      };
    }
    if (severity === 'warning') {
      return {
        labelClass: 'text-amber-700 dark:text-amber-300',
        borderClass: 'border-amber-200 dark:border-amber-800/80',
        headerBg: 'bg-amber-50/70 dark:bg-amber-950/30',
        Icon: AlertTriangle
      };
    }
    return {
      labelClass: 'text-blue-700 dark:text-blue-300',
      borderClass: 'border-slate-200 dark:border-slate-700',
      headerBg: 'bg-slate-50 dark:bg-slate-800/60',
      Icon: Info
    };
  };

  return (
    <>
      {/* Admin & Operator Floating Smart Agent Button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="उपकेंद्र स्मार्ट एजंट उघडा"
          className="no-print fixed bottom-20 lg:bottom-5 right-3.5 lg:right-5 z-40 inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs sm:text-sm font-bold shadow-lg border border-slate-700 dark:border-blue-400/40 transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
        >
          <Bot className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">स्मार्ट उपकेंद्र एजंट</span>
          <span className="sm:hidden">स्मार्ट एजंट</span>
          {attentionCount > 0 && (
            <span className="ml-0.5 px-1.5 py-0.5 text-[11px] font-extrabold rounded bg-rose-600 text-white tabular-nums">
              {attentionCount}
            </span>
          )}
        </button>
      )}

      {/* Slide-Over Admin & Operator Smart Agent Drawer */}
      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="स्मार्ट उपकेंद्र एजंट"
        >
          <div className="flex-1" onClick={() => setOpen(false)} aria-hidden="true" />

          <aside className="w-full max-w-xl h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
            {/* Header */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50/80 dark:bg-slate-900">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                    स्मार्ट उपकेंद्र एजंट
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    कोड {sub.code} · ॲडमिन व ऑपरेटर · ऑफलाईन व १००% मोफत
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {activeTab === 'diagnose' && (
                  <button
                    type="button"
                    onClick={handleResetChat}
                    title="नवीन तपासणी सुरू करा"
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="बंद करा"
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 4 Primary Agent Mode Tabs */}
            <div className="px-4 sm:px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setActiveTab('diagnose')}
                  className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                    activeTab === 'diagnose'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Wrench className="w-3.5 h-3.5 shrink-0" />
                  <span>फॉल्ट निदान</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('lossdiag')}
                  className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                    activeTab === 'lossdiag'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                  <span>लॉस निदान</span>
                  {abnormalLossDays.length > 0 && (
                    <span className="text-[11px] font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
                      ({abnormalLossDays.length})
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('autolog')}
                  className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                    activeTab === 'autolog'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>ऑटो-नोंद</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('audit')}
                  className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                    activeTab === 'audit'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>दैनिक ऑडिट</span>
                  {todayAudit.criticalCount + todayAudit.warnCount > 0 && (
                    <span className="text-[11px] font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">
                      ({todayAudit.criticalCount + todayAudit.warnCount})
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* ==================== TAB 1: FAULT DIAGNOSIS & COMMAND CHAT ==================== */}
            {activeTab === 'diagnose' && (
              <>
                {/* Category Filter + 1-Tap Topics */}
                <div className="px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 space-y-2">
                  <div
                    className="flex items-center gap-1 overflow-x-auto pb-0.5"
                    role="tablist"
                    aria-label="फॉल्ट वर्ग निवडा"
                  >
                    {DIAGNOSTIC_CATEGORIES.map((cat) => {
                      const active = selectedCat === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setSelectedCat(cat.id)}
                          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-slate-900 dark:bg-blue-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {filteredTopics.map((topic) => (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => submitQuery(topic.query)}
                        className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-blue-50 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-300 dark:hover:border-blue-600 transition-colors text-left"
                      >
                        {topic.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Conversation Thread */}
                <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4 bg-slate-50/50 dark:bg-slate-950/40">
                  {messages.map((msg) => {
                    if (msg.sender === 'user') {
                      return (
                        <div key={msg.id} className="flex justify-end">
                          <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-slate-900 dark:bg-blue-600 text-white px-4 py-2.5">
                            <p className="text-sm font-medium leading-relaxed">{msg.text}</p>
                            <div className="text-[11px] text-slate-300 dark:text-blue-100/80 mt-1 text-right tabular-nums">
                              {msg.time}
                            </div>
                          </div>
                        </div>
                      );
                    }

                    const d = msg.diagnosis;
                    const draft = msg.draft;
                    const sev = d ? getSeverityStyles(d.severity) : null;
                    const SevIcon = sev?.Icon || Info;

                    return (
                      <div key={msg.id} className="space-y-3">
                        {/* Auto-Log Action Draft Card when command detected */}
                        {draft && (
                          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <div className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                                <PlusCircle className="w-4 h-4 shrink-0" />
                                <span>
                                  {draft.kind === 'trip'
                                    ? 'ऑटो ट्रिपिंग नोंद तयार आहे'
                                    : 'ऑटो उपकरण बिघाड नोंद तयार आहे'}
                                </span>
                              </div>
                              {msg.draftSaved && (
                                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
                                  <Check className="w-3.5 h-3.5" />
                                  सेव्ह झाले
                                </span>
                              )}
                            </div>

                            {draft.kind === 'trip' ? (
                              <div className="text-xs text-slate-800 dark:text-slate-200 space-y-1 tabular-nums">
                                <div>
                                  <span className="font-bold">फीडर:</span> {draft.trip.feeder}
                                </div>
                                <div>
                                  <span className="font-bold">प्रकार:</span> {draft.trip.type} ·{' '}
                                  <span className="font-bold">वेळ:</span> {draft.trip.offTime}
                                  {draft.trip.onTime ? ` ते ${draft.trip.onTime} (${draft.trip.duration})` : ' (चालू)'}
                                </div>
                                <div>
                                  <span className="font-bold">रिले:</span> {draft.trip.relay}
                                  {draft.trip.faultCurrent ? ` · फॉल्ट करंट: ${draft.trip.faultCurrent}` : ''}
                                </div>
                              </div>
                            ) : (
                              <div className="text-xs text-slate-800 dark:text-slate-200 space-y-1">
                                <div>
                                  <span className="font-bold">उपकरण:</span> {draft.fault.equip} ({draft.fault.bay})
                                </div>
                                <div>
                                  <span className="font-bold">बिघाड:</span> {draft.fault.fault}
                                </div>
                              </div>
                            )}

                            {!msg.draftSaved && (
                              <div className="flex flex-wrap gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => handleSaveDraftMessage(msg.id, draft)}
                                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                                >
                                  <Save className="w-3.5 h-3.5" />
                                  <span>थेट रजिस्टर व क्लाउडवर सेव्ह करा</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('autolog')}
                                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold whitespace-nowrap"
                                >
                                  तपशील बदला
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Diagnosis Card */}
                        {d && sev && (
                          <div
                            className={`rounded-2xl border ${sev.borderClass} bg-white dark:bg-slate-900 overflow-hidden`}
                          >
                            <div className={`px-4 py-3 border-b ${sev.borderClass} ${sev.headerBg}`}>
                              <div className={`flex items-center gap-1.5 text-xs font-bold mb-1 ${sev.labelClass}`}>
                                <SevIcon className="w-3.5 h-3.5 shrink-0" />
                                <span>{d.severityLabel}</span>
                                <span aria-hidden="true" className="text-slate-400">·</span>
                                <span className="text-slate-500 dark:text-slate-400 font-medium tabular-nums">
                                  {msg.time}
                                </span>
                              </div>
                              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                                {d.title}
                              </h3>
                              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                                {d.subtitle}
                              </p>
                            </div>

                            <div className="p-4 space-y-4 text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
                              <p>{d.summary}</p>

                              {d.causes.length > 0 && (
                                <div>
                                  <h4 className="text-xs font-extrabold text-slate-900 dark:text-white mb-2">
                                    {d.category === 'live' ? 'मुख्य निष्कर्ष व तपशील' : 'संभाव्य कारणे'}
                                  </h4>
                                  <ul className="space-y-1.5 list-disc pl-4 text-slate-700 dark:text-slate-300">
                                    {d.causes.map((cause, idx) => (
                                      <li key={idx} className="tabular-nums">
                                        {cause}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {d.steps.length > 0 && (
                                <div>
                                  <h4 className="text-xs font-extrabold text-slate-900 dark:text-white mb-2">
                                    पायरी-दर-पायरी तपासणी चेकलिस्ट
                                  </h4>
                                  <div className="space-y-1.5">
                                    {d.steps.map((step, idx) => {
                                      const checked = Boolean(checkedSteps[`${msg.id}_${idx}`]);
                                      return (
                                        <button
                                          key={idx}
                                          type="button"
                                          onClick={() => toggleStep(msg.id, idx)}
                                          className={`w-full flex items-start gap-2.5 p-2 rounded-lg text-left transition-colors ${
                                            checked
                                              ? 'bg-emerald-50/80 dark:bg-emerald-950/30 text-slate-500 dark:text-slate-400 line-through'
                                              : 'bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                                          }`}
                                        >
                                          {checked ? (
                                            <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                          ) : (
                                            <Square className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                                          )}
                                          <span className="tabular-nums">
                                            <span className="font-bold mr-1">{idx + 1}.</span>
                                            {step}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {d.safetyNote && (
                                <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-800/80 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200 text-xs leading-relaxed flex items-start gap-2">
                                  <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                                  <span>{d.safetyNote}</span>
                                </div>
                              )}

                              {d.sartodiContext && d.sartodiContext.length > 0 && (
                                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                                  <div className="font-bold text-slate-800 dark:text-slate-200">
                                    सरतोडी उपकेंद्र संदर्भ
                                  </div>
                                  {d.sartodiContext.map((note, idx) => (
                                    <div key={idx} className="tabular-nums">
                                      {note}
                                    </div>
                                  ))}
                                </div>
                              )}

                              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleCopyDiagnosis(d)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
                                >
                                  {copiedId === d.id ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                      <span>कॉपी झाले</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>चेकलिस्ट कॉपी करा</span>
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setActiveTab('autolog')}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold whitespace-nowrap"
                                >
                                  <PlusCircle className="w-3.5 h-3.5" />
                                  <span>ऑटो-नोंद करा</span>
                                </button>

                                {d.category === 'dfccil_loss' && (
                                  <button
                                    type="button"
                                    onClick={() => setActiveTab('lossdiag')}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800 text-xs font-bold whitespace-nowrap"
                                  >
                                    <TrendingUp className="w-3.5 h-3.5" />
                                    <span>१०-मीटर लॉस निदान पहा</span>
                                  </button>
                                )}

                                {d.followUps.map((action, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => {
                                      if (action.navigateTo) {
                                        handleJumpToView(action.navigateTo);
                                      } else if (action.query) {
                                        submitQuery(action.query);
                                      }
                                    }}
                                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                                      action.navigateTo
                                        ? 'bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/50 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                                        : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                                    }`}
                                  >
                                    <span>{action.label}</span>
                                    {action.navigateTo && <ArrowUpRight className="w-3.5 h-3.5" />}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <div ref={listEndRef} />
                </div>

                {/* Chat + Marathi Voice Composer */}
                <form
                  onSubmit={handleFormSubmit}
                  className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={toggleVoiceInput}
                        title={listening ? 'बोलणे थांबवा' : 'मराठीत बोलून फॉल्ट सांगा'}
                        aria-label={listening ? 'बोलणे थांबवा' : 'मराठीत बोलून फॉल्ट सांगा'}
                        className={`min-h-[44px] min-w-[44px] rounded-xl border inline-flex items-center justify-center transition-colors shrink-0 ${
                          listening
                            ? 'bg-rose-600 border-rose-500 text-white'
                            : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      </button>
                    )}
                    <input
                      ref={inputRef}
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={
                        listening
                          ? 'ऐकत आहे... (उदा. सफाळा फीडर 10:15 O/C ट्रिप नोंदवा)'
                          : 'फॉल्ट सांगा किंवा नोंदवा (उदा. सफाळा 10:15 O/C ट्रिप नोंदवा)...'
                      }
                      className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="submit"
                      disabled={!input.trim()}
                      aria-label="फॉल्ट तपासा"
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Send className="w-4 h-4" />
                      <span>पाठवा</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    उदा. &quot;सफाळा 205 10:15 ते 10:25 O/C 450A ट्रिप नोंदवा&quot; किंवा &quot;T/F-1 Buchholz ट्रिप&quot;
                  </p>
                </form>
              </>
            )}

            {/* ==================== TAB 2: GUIDED AUTO-LOG + INSTANT DIAGNOSIS ==================== */}
            {activeTab === 'autolog' && (
              <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4 bg-slate-50/50 dark:bg-slate-950/40">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                      फॉल्ट प्रकार निवडा — थेट नोंद व निदान
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                      उपकेंद्रातील कोणता फीडर/उपकरण आणि कोणत्या प्रकारचा फॉल्ट झाला ते निवडा — एजंट थेट रजिस्टर व क्लाउडवर नोंद सेव्ह करेल आणि लगेच त्याचे निदान देईल.
                    </p>
                  </div>

                  {/* Trip vs Equipment Fault toggle */}
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setLogKind('trip')}
                      className={`min-h-[38px] rounded-lg text-xs font-bold transition-colors ${
                        logKind === 'trip'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      ट्रिपिंग नोंद (Tripping)
                    </button>
                    <button
                      type="button"
                      onClick={() => setLogKind('fault')}
                      className={`min-h-[38px] rounded-lg text-xs font-bold transition-colors ${
                        logKind === 'fault'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      उपकरण बिघाड (Fault)
                    </button>
                  </div>

                  {logKind === 'trip' ? (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                          कोणत्या फीडर / बे वर ट्रिपिंग झाले?
                        </label>
                        <select
                          value={tripFeeder}
                          onChange={(e) => setTripFeeder(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
                        >
                          {AGENT_TRIP_FEEDERS.map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            इंटरप्शन प्रकार
                          </label>
                          <select
                            value={tripType}
                            onChange={(e) => setTripType(e.target.value)}
                            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
                          >
                            {AGENT_TRIP_TYPES.map((t) => (
                              <option key={t.code} value={t.label}>
                                {t.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            फॉल्ट करंट (ऐच्छिक)
                          </label>
                          <input
                            type="text"
                            value={tripFaultCurrent}
                            onChange={(e) => setTripFaultCurrent(e.target.value)}
                            placeholder="उदा. R: 450 A किंवा 1.2 kA"
                            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            बंद वेळ (OFF Time)
                          </label>
                          <input
                            type="time"
                            value={tripOffTime}
                            onChange={(e) => setTripOffTime(e.target.value)}
                            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            चालू वेळ (ON Time — ऐच्छिक)
                          </label>
                          <input
                            type="time"
                            value={tripOnTime}
                            onChange={(e) => setTripOnTime(e.target.value)}
                            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs tabular-nums"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        कोणत्या उपकरणात बिघाड झाला?
                      </label>
                      <select
                        value={faultEquipIdx}
                        onChange={(e) => setFaultEquipIdx(Number(e.target.value))}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
                      >
                        {AGENT_FAULT_EQUIPMENTS.map((item, idx) => (
                          <option key={item.equip} value={idx}>
                            {item.equip} — {item.bay}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Fault Type / Relay Symptom Selector */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      कोणत्या प्रकारचा फॉल्ट / रिले फ्लॅग आला आहे?
                    </label>
                    <select
                      value={symptomId}
                      onChange={(e) => setSymptomId(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
                    >
                      {AGENT_FAULT_SYMPTOM_TYPES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label} ({s.relay})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Additional Notes */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      अतिरिक्त निरीक्षण / शेरा (ऐच्छिक)
                    </label>
                    <input
                      type="text"
                      value={formRemark}
                      onChange={(e) => setFormRemark(e.target.value)}
                      placeholder="उदा. R-Phase इन्सुलेटर स्पार्क, पेट्रोलिंग सुरू..."
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleGuidedSubmit(true)}
                      className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Save className="w-4 h-4 shrink-0" />
                      <span>नोंद सेव्ह करा + निदान पहा</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGuidedSubmit(false)}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Wrench className="w-4 h-4 shrink-0" />
                      <span>फक्त निदान पहा</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== TAB 3: AUTOMATED DAILY DATA AUDIT ==================== */}
            {activeTab === 'audit' && (
              <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4 bg-slate-50/50 dark:bg-slate-950/40">
                {/* Date Bar + Copy Report */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                        दैनिक उपकेंद्र डेटा ऑडिट
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        तारीख: {selectedAudit.dateFormatted} · ७ प्रमुख रजिस्टर तपासण्या
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyAudit()}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      {copiedAudit ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>ऑडिट कॉपी झाले</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>WhatsApp ऑडिट कॉपी</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Quick Date Selector */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAuditDate(getTodayStr())}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        auditDate === getTodayStr()
                          ? 'bg-slate-900 dark:bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      आज
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuditDate(getYesterdayDateStr())}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        auditDate === getYesterdayDateStr()
                          ? 'bg-slate-900 dark:bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      काल
                    </button>
                    <input
                      type="date"
                      value={auditDate}
                      onChange={(e) => setAuditDate(e.target.value || getTodayStr())}
                      aria-label="ऑडिट तारीख निवडा"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold tabular-nums"
                    />
                  </div>

                  {/* 3-Metric Summary Strip */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/30">
                      <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                        सामान्य (OK)
                      </div>
                      <div className="text-lg font-extrabold text-emerald-900 dark:text-emerald-100 tabular-nums">
                        {selectedAudit.okCount}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/60 dark:bg-amber-950/30">
                      <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                        लक्ष आवश्यक
                      </div>
                      <div className="text-lg font-extrabold text-amber-900 dark:text-amber-100 tabular-nums">
                        {selectedAudit.warnCount}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50/60 dark:bg-rose-950/30">
                      <div className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                        गंभीर / त्रुटी
                      </div>
                      <div className="text-lg font-extrabold text-rose-900 dark:text-rose-100 tabular-nums">
                        {selectedAudit.criticalCount}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 7-Point Daily Audit List */}
                <div className="space-y-2.5">
                  {selectedAudit.items.map((item) => {
                    const isCrit = item.status === 'critical';
                    const isWarn = item.status === 'warn';
                    const borderCls = isCrit
                      ? 'border-rose-200 dark:border-rose-800/80'
                      : isWarn
                      ? 'border-amber-200 dark:border-amber-800/80'
                      : 'border-slate-200 dark:border-slate-800';
                    const statusTextCls = isCrit
                      ? 'text-rose-700 dark:text-rose-300'
                      : isWarn
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-emerald-700 dark:text-emerald-300';
                    const StatusIcon = isCrit
                      ? ShieldAlert
                      : isWarn
                      ? AlertTriangle
                      : CheckCircle2;

                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl border ${borderCls} bg-white dark:bg-slate-900 p-4 space-y-2`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className={`text-xs font-bold flex items-center gap-1.5 ${statusTextCls}`}>
                              <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                              <span>{item.module}</span>
                              <span aria-hidden="true" className="text-slate-400">·</span>
                              <span className="tabular-nums">{item.statusLabel}</span>
                            </div>
                            <div className="text-sm font-bold text-slate-900 dark:text-white mt-1 leading-snug">
                              {item.headline}
                            </div>
                          </div>
                        </div>

                        {item.details.length > 0 && (
                          <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400 list-disc pl-4">
                            {item.details.map((det, i) => (
                              <li key={i} className="tabular-nums">
                                {det}
                              </li>
                            ))}
                          </ul>
                        )}

                        <div className="pt-1 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleJumpToView(item.targetView)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/50 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold whitespace-nowrap"
                          >
                            <span>{item.actionLabel}</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>

                          {item.id === 'audit_loss' ? (
                            <button
                              type="button"
                              onClick={() => openLossDiagnosisForDate(auditDate)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800 text-xs font-bold whitespace-nowrap"
                            >
                              <TrendingUp className="w-3.5 h-3.5" />
                              <span>लॉस फरक निदान पहा</span>
                            </button>
                          ) : item.diagnoseQuery ? (
                            <button
                              type="button"
                              onClick={() => submitQuery(item.diagnoseQuery!)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold whitespace-nowrap"
                            >
                              <Wrench className="w-3.5 h-3.5" />
                              <span>निदान पहा</span>
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ==================== TAB 4: 10-METER DAILY LOSS VARIANCE DIAGNOSIS ==================== */}
            {activeTab === 'lossdiag' && (
              <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4 bg-slate-50/50 dark:bg-slate-950/40">
                {/* Date Picker & Abnormal Days Scanner */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                        दैनिक लॉस फरक निदान (१०-मीटर टप्पा विश्लेषण)
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        जास्त (&gt;2%) किंवा निगेटिव्ह (-%) लॉस कोणत्या टप्प्यामुळे व मीटरमुळे आला ते तात्काळ शोधा.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyLossDiagnosis()}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      {copiedLossDiag ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>कॉपी झाले</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>WhatsApp कॉपी</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Date Input + Direct Open Daily Loss */}
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="date"
                      value={lossDiagDate}
                      onChange={(e) => setLossDiagDate(e.target.value || getTodayStr())}
                      aria-label="लॉस निदान तारीख निवडा"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => handleJumpToView('dlosses')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/50 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold whitespace-nowrap"
                    >
                      <span>दैनिक लॉस कॅल्क्युलेटर उघडा</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Auto-detected Abnormal Loss Dates */}
                  {abnormalLossDays.length > 0 ? (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        जास्तीचा फरक / त्रुटी आढळलेले दिवस ({abnormalLossDays.length}) — तपासायला क्लिक करा:
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
                        {abnormalLossDays.slice(0, 12).map((d) => {
                          const active = d.date === lossDiagDate;
                          return (
                            <button
                              key={d.date}
                              type="button"
                              onClick={() => setLossDiagDate(d.date)}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors tabular-nums whitespace-nowrap ${
                                active
                                  ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-500'
                                  : d.status === 'critical'
                                  ? 'bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800'
                                  : 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800'
                              }`}
                            >
                              {d.dateFormatted} ·{' '}
                              {d.overallLossPct !== null ? `${d.overallLossPct.toFixed(2)}%` : 'अपूर्ण'}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : scannedLossDays.length > 0 ? (
                    <div className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>नोंदवलेल्या सर्व {scannedLossDays.length} दिवसांचा दैनिक लॉस सामान्य मर्यादेत आहे.</span>
                    </div>
                  ) : null}
                </div>

                {/* Overall Verdict Card */}
                {(() => {
                  const isCrit = lossReport.overallStatus === 'critical';
                  const isWarn = lossReport.overallStatus === 'warn';
                  const borderCls = isCrit
                    ? 'border-rose-200 dark:border-rose-800/80'
                    : isWarn
                    ? 'border-amber-200 dark:border-amber-800/80'
                    : 'border-emerald-200 dark:border-emerald-800/80';
                  const bgCls = isCrit
                    ? 'bg-rose-50/70 dark:bg-rose-950/30'
                    : isWarn
                    ? 'bg-amber-50/70 dark:bg-amber-950/30'
                    : 'bg-emerald-50/70 dark:bg-emerald-950/30';
                  const textCls = isCrit
                    ? 'text-rose-800 dark:text-rose-200'
                    : isWarn
                    ? 'text-amber-800 dark:text-amber-200'
                    : 'text-emerald-800 dark:text-emerald-200';
                  const VerdictIcon = isCrit
                    ? ShieldAlert
                    : isWarn
                    ? AlertTriangle
                    : CheckCircle2;

                  return (
                    <div className={`rounded-2xl border ${borderCls} bg-white dark:bg-slate-900 overflow-hidden`}>
                      <div className={`px-4 py-3 border-b ${borderCls} ${bgCls}`}>
                        <div className={`text-xs font-bold flex items-center gap-1.5 ${textCls}`}>
                          <VerdictIcon className="w-4 h-4 shrink-0" />
                          <span>तारीख: {lossReport.dateFormatted}</span>
                          <span aria-hidden="true" className="text-slate-400">·</span>
                          <span className="tabular-nums">
                            {lossReport.completedMeters}/{lossReport.totalMeters} मीटर्स
                          </span>
                        </div>
                        <div className="text-sm font-extrabold text-slate-900 dark:text-white mt-1 leading-snug">
                          {lossReport.overallVerdict}
                        </div>
                      </div>

                      {lossReport.hasData && (
                        <div className="p-4 space-y-4">
                          {/* 4 Key KPIs */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
                              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                33 kV इनकमर
                              </div>
                              <div className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                                {lossReport.incomerKwh !== null
                                  ? `${Math.round(lossReport.incomerKwh).toLocaleString('en-IN')}`
                                  : '—'}
                              </div>
                            </div>
                            <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
                              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                एकूण आउटगोइंग
                              </div>
                              <div className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                                {lossReport.outgoingKwh !== null
                                  ? `${Math.round(lossReport.outgoingKwh).toLocaleString('en-IN')}`
                                  : '—'}
                              </div>
                            </div>
                            <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
                              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                फरक (kWh)
                              </div>
                              <div className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                                {lossReport.diffKwh !== null
                                  ? `${Math.round(lossReport.diffKwh).toLocaleString('en-IN')}`
                                  : '—'}
                              </div>
                            </div>
                            <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
                              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                दैनिक लॉस %
                              </div>
                              <div className={`text-sm font-extrabold tabular-nums ${textCls}`}>
                                {lossReport.overallLossPct !== null
                                  ? `${lossReport.overallLossPct.toFixed(2)}%`
                                  : '—'}
                              </div>
                            </div>
                          </div>

                          {/* Root Causes */}
                          <div>
                            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white mb-1.5">
                              फरक येण्याची अचूक कारणे
                            </h4>
                            <ul className="space-y-1.5 list-disc pl-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                              {lossReport.rootCauses.map((c, idx) => (
                                <li key={idx} className="tabular-nums">
                                  {c}
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Action Checklist */}
                          <div>
                            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white mb-1.5">
                              दुरुस्तीसाठी तपासणी उपाय
                            </h4>
                            <ul className="space-y-1.5 list-decimal pl-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                              {lossReport.actionChecklist.map((a, idx) => (
                                <li key={idx} className="tabular-nums">
                                  {a}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Flagged Specific Meters */}
                {lossReport.meterAnomalies.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-extrabold text-slate-900 dark:text-white px-1">
                      संशयित / दोषयुक्त मीटर्स ({lossReport.meterAnomalies.length})
                    </h4>
                    {lossReport.meterAnomalies.map((m) => (
                      <div
                        key={m.meterId}
                        className={`rounded-2xl border p-3.5 bg-white dark:bg-slate-900 space-y-1.5 ${
                          m.severity === 'critical'
                            ? 'border-rose-200 dark:border-rose-800/80'
                            : 'border-amber-200 dark:border-amber-800/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                            {m.meterName}
                          </span>
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                            MF {m.mf}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-rose-700 dark:text-rose-300 tabular-nums">
                          {m.headline}
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                          Initial: {m.initialVal ?? '—'} · Final: {m.finalVal ?? '—'} · युनिट्स:{' '}
                          {m.consKwh !== null ? `${Math.round(m.consKwh).toLocaleString('en-IN')} kWh` : '—'}
                          {m.baselineKwh !== null
                            ? ` (सरासरी ~${Math.round(m.baselineKwh).toLocaleString('en-IN')} kWh)`
                            : ''}
                        </div>
                        <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed pt-1 border-t border-slate-100 dark:border-slate-800">
                          <span className="font-bold">उपाय:</span> {m.fixHint}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 7-Stage Electrical Balance Breakdown */}
                {lossReport.hasData && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-extrabold text-slate-900 dark:text-white px-1">
                      टप्प्यानुसार एनर्जी बॅलन्स तपासणी (कुठे फरक आला?)
                    </h4>
                    <div className="space-y-2">
                      {lossReport.stages.slice(1).map((st) => {
                        const isCrit = st.status === 'critical';
                        const isWarn = st.status === 'warn';
                        const stBorder = isCrit
                          ? 'border-rose-200 dark:border-rose-800/80'
                          : isWarn
                          ? 'border-amber-200 dark:border-amber-800/80'
                          : 'border-slate-200 dark:border-slate-800';
                        const pctColor = isCrit
                          ? 'text-rose-700 dark:text-rose-300'
                          : isWarn
                          ? 'text-amber-700 dark:text-amber-300'
                          : st.status === 'ok'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-slate-500 dark:text-slate-400';

                        return (
                          <div
                            key={st.id}
                            className={`rounded-xl border ${stBorder} bg-white dark:bg-slate-900 p-3 space-y-1`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900 dark:text-white">
                                {st.label}
                              </span>
                              <span className={`text-xs font-extrabold tabular-nums whitespace-nowrap ${pctColor}`}>
                                {st.lossPct !== null ? `${st.lossPct.toFixed(2)}%` : 'अपूर्ण'}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              इनपुट: {st.inputKwh !== null ? Math.round(st.inputKwh).toLocaleString('en-IN') : '—'} · आउटपुट:{' '}
                              {st.outputKwh !== null ? Math.round(st.outputKwh).toLocaleString('en-IN') : '—'} · फरक:{' '}
                              {st.diffKwh !== null ? `${Math.round(st.diffKwh).toLocaleString('en-IN')} kWh` : '—'} · सामान्य:{' '}
                              {st.normalRange}
                            </div>
                            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                              {st.explanation}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
};
