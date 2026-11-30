import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Info,
  MessageCircle,
  RefreshCw,
  Share2,
  Sparkles,
  X
} from 'lucide-react';
import { PortalViewId, SubstationRecord } from '../../types/portal';
import { getTodayStr } from '../../data/sartodiMasterData';
import {
  buildDailyWhatsAppReport,
  computeSmartAlerts,
  getRecommendedReportDate,
  getSyncableMonths,
  LiveMonthRollup,
  SmartDashboardAlert
} from '../../utils/automationEngine';
import { computeDailyLossDay, dmyFull, ymd } from '../../utils/portalStorage';

// ==================== 1. SMART DASHBOARD ALERTS BANNER ====================

interface SmartAlertsBannerProps {
  sub: SubstationRecord;
  onNavigate: (view: PortalViewId) => void;
}

export const SmartAlertsBanner: React.FC<SmartAlertsBannerProps> = ({
  sub,
  onNavigate
}) => {
  const alerts = useMemo<SmartDashboardAlert[]>(() => computeSmartAlerts(sub), [sub]);
  const [expanded, setExpanded] = useState(false);

  if (alerts.length === 0) {
    return (
      <div className="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/80 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div className="text-xs">
            <span className="font-extrabold text-emerald-900 dark:text-emerald-200">
              स्मार्ट मॉनिटरिंग: सर्व प्रणाली सामान्य
            </span>
            <span className="text-emerald-700 dark:text-emerald-300/90 ml-1.5">
              • एनर्जी लॉस, DC बॅटरी बँक, रीडिंग्स व उपकरणे सुस्थितीत आहेत.
            </span>
          </div>
        </div>
      </div>
    );
  }

  const criticalCount = alerts.filter((a) => a.severity === 'critical').length;
  const warnCount = alerts.filter((a) => a.severity === 'warn').length;
  const visibleAlerts = expanded ? alerts : alerts.slice(0, 3);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
              <span>स्मार्ट डॅशबोर्ड अलर्ट्स</span>
              {criticalCount > 0 && (
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700">
                  {criticalCount} तातडीचे
                </span>
              )}
              {warnCount > 0 && (
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                  {warnCount} सूचना
                </span>
              )}
            </h2>
          </div>
        </div>

        {alerts.length > 3 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 dark:text-blue-300 hover:underline"
          >
            {expanded ? (
              <>
                <span>कमी दाखवा</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <span>सर्व {alerts.length} अलर्ट्स पहा</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {visibleAlerts.map((al) => {
          const style =
            al.severity === 'critical'
              ? 'bg-rose-50/85 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/80 text-rose-950 dark:text-rose-100'
              : al.severity === 'warn'
              ? 'bg-amber-50/85 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/80 text-amber-950 dark:text-amber-100'
              : 'bg-blue-50/75 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/80 text-blue-950 dark:text-blue-100';

          const icon =
            al.severity === 'critical' ? (
              <AlertOctagon className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            ) : al.severity === 'warn' ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            );

          const btnStyle =
            al.severity === 'critical'
              ? 'bg-rose-600 hover:bg-rose-700 text-white'
              : al.severity === 'warn'
              ? 'bg-amber-600 hover:bg-amber-700 text-white'
              : 'bg-blue-600 hover:bg-blue-700 text-white';

          return (
            <div
              key={al.id}
              className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${style}`}
            >
              <div className="flex items-start gap-2">
                {icon}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    <div className="text-xs font-extrabold leading-snug">{al.title}</div>
                    {al.badge && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/75 dark:bg-slate-900/70 border border-current/15 whitespace-nowrap">
                        {al.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] opacity-85 mt-1 leading-relaxed">
                    {al.detail}
                  </p>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onNavigate(al.targetView)}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-lg transition-colors ${btnStyle}`}
                >
                  {al.actionLabel}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ==================== 2. AUTOMATION HUB (WHATSAPP + MONTHLY SYNC) ====================

interface AutomationHubPanelProps {
  sub: SubstationRecord;
  isAdmin: boolean;
  onNavigate: (view: PortalViewId) => void;
  onSyncMonthlyAnalytics: (months: LiveMonthRollup[]) => void;
  onNotify: (text: string, type?: 'success' | 'warn' | 'error') => void;
}

export const AutomationHubPanel: React.FC<AutomationHubPanelProps> = ({
  sub,
  isAdmin,
  onNavigate,
  onSyncMonthlyAnalytics,
  onNotify
}) => {
  // --- A. Daily WhatsApp Report State ---
  const recommendedDate = useMemo(() => getRecommendedReportDate(sub), [sub]);
  const [reportDate, setReportDate] = useState<string>(recommendedDate);
  const [showWaModal, setShowWaModal] = useState(false);
  const [waDraftText, setWaDraftText] = useState('');
  const [waCopied, setWaCopied] = useState(false);

  const todayStr = getTodayStr();
  const yesterdayStr = useMemo(() => {
    const d = new Date(`${todayStr}T00:00:00`);
    d.setDate(d.getDate() - 1);
    return ymd(d);
  }, [todayStr]);

  const dateQuickStats = useMemo(() => {
    const calc = computeDailyLossDay(sub, reportDate);
    const incVsOg = calc.ls.rows[7];
    const trips = (sub.trips || []).filter((t) => t.date === reportDate).length;
    const hasMm = Boolean(sub.minmax?.[reportDate] && Object.keys(sub.minmax[reportDate]).length > 0);
    return {
      lossPct:
        incVsOg?.pct !== null && incVsOg?.pct !== undefined
          ? `${incVsOg.pct.toFixed(2)}%`
          : 'बाकी',
      trips,
      hasMm
    };
  }, [sub, reportDate]);

  const openWaPreview = () => {
    setWaDraftText(buildDailyWhatsAppReport(sub, reportDate));
    setWaCopied(false);
    setShowWaModal(true);
  };

  const handleCopyWa = async () => {
    try {
      await navigator.clipboard.writeText(waDraftText);
      setWaCopied(true);
      onNotify('दैनिक WhatsApp रिपोर्ट कॉपी झाला!', 'success');
      window.setTimeout(() => setWaCopied(false), 2500);
    } catch {
      onNotify('कॉपी करताना त्रुटी आली.', 'error');
    }
  };

  const handleNativeShareWa = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${sub.name} — दैनिक अहवाल (${dmyFull(reportDate)})`,
          text: waDraftText
        });
      } catch {
        // user cancelled share
      }
    }
  };

  // --- B. Daily -> Monthly Auto-Sync State ---
  const syncableMonths = useMemo(() => getSyncableMonths(sub), [sub]);
  const pendingMonths = useMemo(
    () => syncableMonths.filter((m) => m.needsSync),
    [syncableMonths]
  );
  const [confirmMonthlySync, setConfirmMonthlySync] = useState(false);

  return (
    <div id="sartodi-automation-hub" className="scroll-mt-20 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>स्मार्ट ऑटोमेशन सेंटर</span>
        </h2>
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          WhatsApp रिपोर्ट • मासिक ऑटो-अपडेट
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* CARD 1: Daily WhatsApp Summary Report */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between gap-3">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                    दैनिक WhatsApp समरी रिपोर्ट
                  </h3>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    लॉस, ट्रिपिंग, Min-Max व बॅटरीचा तयार मेसेज
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="flex-1 min-w-[130px] px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold"
              />
              <button
                type="button"
                onClick={() => setReportDate(todayStr)}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border ${
                  reportDate === todayStr
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                आज
              </button>
              <button
                type="button"
                onClick={() => setReportDate(yesterdayStr)}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border ${
                  reportDate === yesterdayStr
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                काल
              </button>
              <button
                type="button"
                onClick={() => setReportDate(recommendedDate)}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border ${
                  reportDate === recommendedDate &&
                  recommendedDate !== todayStr &&
                  recommendedDate !== yesterdayStr
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                ताजी नोंद
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 py-1.5 px-1">
                <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  लॉस %
                </div>
                <div className="text-xs font-black text-slate-900 dark:text-white tabular-nums">
                  {dateQuickStats.lossPct}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 py-1.5 px-1">
                <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  ट्रिपिंग्ज
                </div>
                <div className="text-xs font-black text-slate-900 dark:text-white tabular-nums">
                  {dateQuickStats.trips}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 py-1.5 px-1">
                <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  Min-Max
                </div>
                <div className="text-xs font-black text-slate-900 dark:text-white">
                  {dateQuickStats.hasMm ? 'पूर्ण ✓' : 'बाकी'}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={openWaPreview}
            className="w-full inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-3.5 py-2.5 rounded-xl shadow-sm transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>रिपोर्ट तयार करा व WhatsApp वर पाठवा</span>
          </button>
        </div>

        {/* CARD 2: Daily -> Monthly Analytics Auto-Sync */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between gap-3">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center shrink-0">
                <RefreshCw className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                  दैनिक → मासिक रिपोर्ट ऑटो-अपडेट
                </h3>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  लॉस, ट्रिपिंग व Min-Max वरून मासिक अ‍ॅनालिटिक्स
                </div>
              </div>
            </div>

            {pendingMonths.length > 0 ? (
              <div className="rounded-xl bg-indigo-50/75 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-800 p-2.5 space-y-1.5">
                <div className="text-[11px] font-extrabold text-indigo-800 dark:text-indigo-300">
                  {pendingMonths.length} महिन्यांचा नवीन दैनिक डेटा अपडेटसाठी तयार:
                </div>
                <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
                  {pendingMonths.slice(0, 4).map((m) => (
                    <div
                      key={m.ym}
                      className="flex items-center justify-between gap-2 text-[11px] bg-white/80 dark:bg-slate-900/70 rounded-lg px-2 py-1 border border-indigo-200/60 dark:border-indigo-800/60"
                    >
                      <span className="font-extrabold text-slate-800 dark:text-slate-100">
                        {m.label}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                        {m.lossRow ? `${m.lossRow.lossPct.toFixed(2)}% लॉस` : `${m.fullLossDays} दिवस`} •{' '}
                        {m.totalTrippingSum} ट्रिप
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-emerald-50/75 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-2.5 text-xs text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>सर्व महिन्यांचा मासिक डेटा दैनिक नोंदींशी अद्ययावत आहे!</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && pendingMonths.length > 0 ? (
              !confirmMonthlySync ? (
                <button
                  type="button"
                  onClick={() => setConfirmMonthlySync(true)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold px-3 py-2.5 rounded-xl shadow-sm transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>मासिक रिपोर्ट अपडेट व सेव्ह करा</span>
                </button>
              ) : (
                <div className="w-full rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 p-2.5 space-y-2">
                  <div className="text-[11px] font-bold text-amber-900 dark:text-amber-200">
                    {pendingMonths.map((m) => m.label).join(', ')} चा मासिक इतिहास व लॉस डेटा क्लाउडवर सेव्ह करायचा?
                  </div>
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmMonthlySync(false)}
                      className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-bold"
                    >
                      रद्द करा
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSyncMonthlyAnalytics(pendingMonths);
                        setConfirmMonthlySync(false);
                      }}
                      className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                    >
                      होय, सेव्ह करा
                    </button>
                  </div>
                </div>
              )
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-extrabold px-3 py-2.5 rounded-xl transition-colors"
              >
                <span>मासिक अ‍ॅनालिटिक्स उघडा</span>
              </button>
            )}
          </div>
        </div>

      </div>

      {/* MODAL 1: Daily WhatsApp Summary Preview & Share */}
      {showWaModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-emerald-50/70 dark:bg-emerald-950/30">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    दैनिक WhatsApp समरी रिपोर्ट ({dmyFull(reportDate)})
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    पाठवण्यापूर्वी आवश्यक असल्यास मेसेजमध्ये थेट बदल करू शकता
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowWaModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 flex-1 overflow-y-auto space-y-2.5">
              <textarea
                rows={15}
                value={waDraftText}
                onChange={(e) => setWaDraftText(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs font-mono leading-relaxed p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900/90">
              <button
                type="button"
                onClick={() => setWaDraftText(buildDailyWhatsAppReport(sub, reportDate))}
                className="text-xs font-bold text-slate-600 dark:text-slate-300 hover:underline"
              >
                पुन्हा तयार करा
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyWa()}
                  className="inline-flex items-center gap-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold px-3.5 py-2 rounded-xl"
                >
                  {waCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{waCopied ? 'कॉपी झाले!' : 'कॉपी करा'}</span>
                </button>

                {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                  <button
                    type="button"
                    onClick={() => void handleNativeShareWa()}
                    className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>शेअर करा</span>
                  </button>
                )}

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(waDraftText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl shadow-sm"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp वर पाठवा</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
