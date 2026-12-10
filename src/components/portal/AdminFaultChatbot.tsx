import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  Check,
  CheckSquare,
  Copy,
  Info,
  RotateCcw,
  Send,
  ShieldAlert,
  Square,
  Wrench,
  X
} from 'lucide-react';
import { PortalViewId, SubstationRecord } from '../../types/portal';
import {
  DIAGNOSTIC_CATEGORIES,
  DiagnosticCategory,
  DiagnosticResponse,
  QUICK_TOPICS,
  diagnoseSubstationQuery,
  formatDiagnosticForShare
} from '../../utils/faultDiagnosticEngine';

interface AdminFaultChatbotProps {
  sub: SubstationRecord;
  isAdmin: boolean;
  onNavigate: (view: PortalViewId) => void;
  onNotify?: (text: string, type?: 'success' | 'warn' | 'error') => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  time: string;
  text?: string;
  diagnosis?: DiagnosticResponse;
}

function getCurrentTime24(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export const AdminFaultChatbot: React.FC<AdminFaultChatbotProps> = ({
  sub,
  isAdmin,
  onNavigate,
  onNotify
}) => {
  const [open, setOpen] = useState(false);
  const [selectedCat, setSelectedCat] = useState<DiagnosticCategory>('live');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const pendingFaultCount = useMemo(
    () =>
      sub.faults.filter(
        (f) => !/पूर्ण|resolved|closed|ok|दुरुस्त/i.test(f.status || '')
      ).length,
    [sub.faults]
  );

  // Initialize welcome + live scan once when Admin opens the assistant for the first time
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
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [open, isAdmin]);

  // Close drawer with Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, open]);

  // Strict Admin-only guard
  if (!isAdmin) return null;

  const filteredTopics = QUICK_TOPICS.filter((t) => t.category === selectedCat);

  const submitQuery = (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;
    const now = getCurrentTime24();
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: 'user',
      time: now,
      text
    };
    const diagnosis = diagnoseSubstationQuery(text, sub);
    const botMsg: ChatMessage = {
      id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: 'bot',
      time: now,
      diagnosis
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuery(input);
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
    const text = formatDiagnosticForShare(diag, sub.name);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(diag.id);
      onNotify?.('फॉल्ट निदान चेकलिस्ट क्लिपबोर्डवर कॉपी झाली!', 'success');
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === diag.id ? null : curr));
      }, 2200);
    } catch {
      onNotify?.('कॉपी करताना अडचण आली.', 'warn');
    }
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
      {/* Admin-Only Floating Trigger Button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="ॲडमिन फॉल्ट निदान असिस्टंट उघडा"
          className="no-print fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs sm:text-sm font-bold shadow-lg border border-slate-700 dark:border-blue-400/40 transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
        >
          <Wrench className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">फॉल्ट निदान असिस्टंट</span>
          <span className="sm:hidden">फॉल्ट बॉट</span>
          {pendingFaultCount > 0 && (
            <span className="ml-0.5 px-1.5 py-0.5 text-[11px] font-extrabold rounded bg-rose-600 text-white tabular-nums">
              {pendingFaultCount}
            </span>
          )}
        </button>
      )}

      {/* Slide-Over Admin Diagnostic Drawer */}
      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="ॲडमिन उपकेंद्र फॉल्ट निदान असिस्टंट"
        >
          {/* Backdrop Click Area */}
          <div
            className="flex-1"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <aside className="w-full max-w-xl h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
            {/* Drawer Header */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50/80 dark:bg-slate-900">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                    ॲडमिन फॉल्ट निदान असिस्टंट
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {sub.code} · फक्त ॲडमिन · ऑफलाईन व मोफत
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleResetChat}
                  title="नवीन तपासणी सुरू करा"
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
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

            {/* Category Tabs + 1-Tap Quick Fault Selectors */}
            <div className="px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 space-y-2.5">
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

            {/* Chat Conversation Body */}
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
                if (!d) return null;
                const sev = getSeverityStyles(d.severity);
                const SevIcon = sev.Icon;

                return (
                  <div
                    key={msg.id}
                    className={`rounded-2xl border ${sev.borderClass} bg-white dark:bg-slate-900 overflow-hidden`}
                  >
                    {/* Card Header */}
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

                    {/* Card Content */}
                    <div className="p-4 space-y-4 text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
                      <p>{d.summary}</p>

                      {/* Probable Causes / Findings */}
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

                      {/* Interactive Field Checklist */}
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

                      {/* Safety Warning */}
                      {d.safetyNote && (
                        <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-800/80 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200 text-xs leading-relaxed flex items-start gap-2">
                          <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                          <span>{d.safetyNote}</span>
                        </div>
                      )}

                      {/* Sartodi Live Substation Context */}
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

                      {/* Actions & Follow-Ups */}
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
                );
              })}
              <div ref={listEndRef} />
            </div>

            {/* Chat Composer Footer */}
            <form
              onSubmit={handleFormSubmit}
              className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0"
            >
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="फॉल्ट किंवा रिले लिहा (उदा. Buchholz, O/C, VCB, DC, DFCCIL)..."
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label="फॉल्ट तपासा"
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span>तपासा</span>
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}
    </>
  );
};
