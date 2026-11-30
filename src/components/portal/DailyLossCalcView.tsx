import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Lock,
  Pencil,
  Printer,
  RotateCcw,
  Save,
  Settings,
  Share2,
  Trash2
} from 'lucide-react';
import { DailyLossDayRecord, SubstationRecord } from '../../types/portal';
import { DL_METERS, getTodayStr, MONTHS } from '../../data/sartodiMasterData';
import {
  computeDailyLossDay,
  computeLossSet,
  dmyFull,
  fmtNum,
  getMeterMf,
  getPrevFinal,
  pad2,
  toNum,
  ymd
} from '../../utils/portalStorage';
import {
  buildDailyLossSheetData,
  buildLossShareText,
  downloadLossSheetPdf,
  shareLossSheetPdf
} from '../../utils/lossSheetPdf';
import { OfficialLossSheetTable } from './OfficialLossSheetTable';

interface DailyLossCalcViewProps {
  sub: SubstationRecord;
  isAdmin: boolean;
  canDownloadPdf: boolean;
  onPdfLocked: () => void;
  onBack: () => void;
  onSaveDay: (date: string, dayRec: DailyLossDayRecord) => void;
  onClearDay: (date: string) => void;
  onSaveAllMf: (mfMap: Record<string, number>) => void;
  onResetMf: () => void;
  onJumpToMonthlyLossPdf: (ym: string) => void;
}

function triggerDlPrint() {
  document.body.classList.add('print-dl');
  const done = () => {
    document.body.classList.remove('print-dl');
    window.removeEventListener('afterprint', done);
  };
  window.addEventListener('afterprint', done);
  window.print();
}

export const DailyLossCalcView: React.FC<DailyLossCalcViewProps> = ({
  sub,
  isAdmin,
  canDownloadPdf,
  onPdfLocked,
  onBack,
  onSaveDay,
  onClearDay,
  onSaveAllMf,
  onResetMf,
  onJumpToMonthlyLossPdf
}) => {
  const [tab, setTab] = useState<'day' | 'month'>('day');
  const [curDate, setCurDate] = useState(getTodayStr());
  const [curYm, setCurYm] = useState(getTodayStr().slice(0, 7));
  const [showMf, setShowMf] = useState(false);
  const [mfDraft, setMfDraft] = useState<Record<string, string>>({});
  const [confirmClearDay, setConfirmClearDay] = useState(false);
  const [confirmResetMf, setConfirmResetMf] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');
  const [sharingBusy, setSharingBusy] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Explicit draft state — entries only save when user clicks Save button
  const savedDayRec = sub.dailyLosses?.[curDate];
  const [draftDay, setDraftDay] = useState<DailyLossDayRecord>(() => ({
    f: { ...(savedDayRec?.f || {}) },
    i: { ...(savedDayRec?.i || {}) }
  }));
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    const src = sub.dailyLosses?.[curDate];
    setDraftDay({
      f: { ...(src?.f || {}) },
      i: { ...(src?.i || {}) }
    });
    setIsDirty(false);
  }, [curDate, sub.dailyLosses]);

  const updateDraftReading = (
    field: 'i' | 'f',
    meterId: string,
    val: string
  ) => {
    setDraftDay((prev) => {
      const nextFieldMap = { ...(prev[field] || {}) };
      if (val === '') {
        delete nextFieldMap[meterId];
      } else {
        nextFieldMap[meterId] = val;
      }
      return {
        f: prev.f || {},
        i: prev.i || {},
        [field]: nextFieldMap
      };
    });
    setIsDirty(true);
  };

  const handleSaveDraftDay = () => {
    if (!isAdmin) return;
    onSaveDay(curDate, draftDay);
    setIsDirty(false);
  };

  const handleDiscardDraftDay = () => {
    const src = sub.dailyLosses?.[curDate];
    setDraftDay({
      f: { ...(src?.f || {}) },
      i: { ...(src?.i || {}) }
    });
    setIsDirty(false);
  };

  useEffect(() => {
    if (showMf) {
      const draft: Record<string, string> = {};
      DL_METERS.forEach((m) => {
        draft[m.id] = String(getMeterMf(sub, m.id));
      });
      setMfDraft(draft);
    }
  }, [showMf, sub]);

  const shiftDate = (days: number) => {
    const d = new Date(`${curDate}T00:00:00`);
    d.setDate(d.getDate() + days);
    setCurDate(ymd(d));
    setConfirmClearDay(false);
    setShareFeedback('');
  };

  const shiftMonth = (delta: number) => {
    const [y0, m0] = curYm.split('-').map(Number);
    let y = y0;
    let m = m0 + delta;
    if (m < 1) {
      m = 12;
      y -= 1;
    }
    if (m > 12) {
      m = 1;
      y += 1;
    }
    setCurYm(`${y}-${pad2(m)}`);
  };

  // Overlay draftDay on curDate for live preview calculations without mutating saved data
  const previewSub = useMemo<SubstationRecord>(
    () => ({
      ...sub,
      dailyLosses: {
        ...(sub.dailyLosses || {}),
        [curDate]: draftDay
      }
    }),
    [sub, curDate, draftDay]
  );

  const dayCalc = computeDailyLossDay(previewSub, curDate);
  const dailySheetData = buildDailyLossSheetData(previewSub, curDate);
  const warnings = dayCalc.rows
    .filter((r) => r.diff !== null && r.diff < 0)
    .map(
      (r) =>
        `${r.m.name}: Final रीडिंग Initial पेक्षा कमी आहे (मीटर रोलओव्हर/बदल असल्यास Initial तपासा).`
    );

  const handleDownloadDailyPdf = () => {
    if (!canDownloadPdf) {
      onPdfLocked();
      return;
    }
    const filename = downloadLossSheetPdf(dailySheetData);
    setShareFeedback(`✅ ${filename} यशस्वीरीत्या डाउनलोड झाले! आता WhatsApp वरून पाठवता येईल.`);
  };

  const handleShareDailyPdf = async () => {
    if (!canDownloadPdf) {
      onPdfLocked();
      return;
    }
    setSharingBusy(true);
    try {
      const res = await shareLossSheetPdf(dailySheetData);
      if (res.status === 'shared') {
        setShareFeedback(`✅ ${res.filename} शेअर झाले!`);
      } else if (res.status === 'downloaded-copied') {
        setShareFeedback(
          `✅ ${res.filename} डाउनलोड झाले व WhatsApp सारांश कॉपी झाला! आता WhatsApp वर ही PDF फाईल शेअर करा.`
        );
      }
    } finally {
      setSharingBusy(false);
    }
  };

  const handleCopyDailySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildLossShareText(dailySheetData));
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      setShareFeedback('मेसेज कॉपी करताना त्रुटी आली.');
    }
  };

  // Monthly Full Days Table (ALL days 1..daysInMonth, ALL 23 columns)
  const [my, mm] = curYm.split('-').map(Number);
  const daysInMonth = new Date(my, mm, 0).getDate();
  const meterIds = DL_METERS.map((m) => m.id);

  const monthDayEntries: {
    dayNum: number;
    dateKey: string;
    hasData: boolean;
    calc: ReturnType<typeof computeDailyLossDay> | null;
  }[] = [];

  const monthTot: Record<string, number> = {};
  meterIds.forEach((id) => {
    monthTot[id] = 0;
  });
  let fullDaysCount = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const dateKey = `${my}-${pad2(mm)}-${pad2(d)}`;
    const hasData = Boolean(sub.dailyLosses?.[dateKey]);
    if (!hasData) {
      monthDayEntries.push({ dayNum: d, dateKey, hasData: false, calc: null });
      continue;
    }
    const calc = computeDailyLossDay(sub, dateKey);
    if (meterIds.every((id) => calc.c[id] !== null)) {
      fullDaysCount += 1;
      meterIds.forEach((id) => {
        monthTot[id] += calc.c[id] || 0;
      });
    }
    monthDayEntries.push({ dayNum: d, dateKey, hasData: true, calc });
  }
  const monthTotalLoss = computeLossSet(monthTot);

  const shortMeterName = (name: string) =>
    name.replace('POWER ', '').replace('11 K.V. ', '');

  const handleSafePrint = () => {
    if (!canDownloadPdf) {
      onPdfLocked();
      return;
    }
    triggerDlPrint();
  };

  const exportMonthCsv = () => {
    if (!canDownloadPdf) {
      onPdfLocked();
      return;
    }
    const header = [
      'तारीख',
      ...DL_METERS.map((m) => `${shortMeterName(m.name)} kWh (x${getMeterMf(sub, m.id)})`),
      'TOTAL H.V.',
      'TOTAL L.V.',
      'TOTAL O/G',
      'HV-LV T/F1 %',
      'HV-O/G T/F1 %',
      'LV-O/G T/F1 %',
      'HV-LV T/F2 %',
      'HV-O/G T/F2 %',
      'LV-O/G T/F2 %',
      'INC-HV %',
      'INC-O/G %',
      'INC-LV %'
    ];

    const csvRows: string[][] = [header];
    monthDayEntries.forEach((entry) => {
      const label = `${pad2(entry.dayNum)}/${pad2(mm)}`;
      if (!entry.hasData || !entry.calc) {
        csvRows.push([label, ...Array(meterIds.length + 12).fill('')]);
        return;
      }
      const D = entry.calc;
      csvRows.push([
        label,
        ...meterIds.map((id) => (D.c[id] === null ? '' : fmtNum(D.c[id]))),
        fmtNum(D.ls.HV),
        fmtNum(D.ls.LV),
        fmtNum(D.ls.OG),
        ...D.ls.rows.map((r) => (r.pct === null ? '' : fmtNum(r.pct, 2)))
      ]);
    });

    csvRows.push([
      `एकूण (${fullDaysCount} दिवस)`,
      ...meterIds.map((id) => (fullDaysCount ? fmtNum(monthTot[id]) : '')),
      fullDaysCount ? fmtNum(monthTotalLoss.HV) : '',
      fullDaysCount ? fmtNum(monthTotalLoss.LV) : '',
      fullDaysCount ? fmtNum(monthTotalLoss.OG) : '',
      ...monthTotalLoss.rows.map((r) =>
        fullDaysCount && r.pct !== null ? fmtNum(r.pct, 2) : ''
      )
    ]);

    const csvText =
      '\uFEFF' +
      csvRows
        .map((row) =>
          row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
        )
        .join('\n');

    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Daily_Losses_${curYm}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveMfSubmit = () => {
    const next: Record<string, number> = { ...(sub.lossMf || {}) };
    DL_METERS.forEach((m) => {
      const parsed = toNum(mfDraft[m.id]);
      if (parsed !== null && parsed > 0) {
        next[m.id] = parsed;
      }
    });
    onSaveAllMf(next);
    setShowMf(false);
  };

  const stationTitle =
    sub.id === 'sub_284619'
      ? '33/11 K.V. SARTODI SUBSTATION SAPHALA'
      : sub.name.toUpperCase();

  return (
    <section id="view-dlosses" className="space-y-4">
      {/* Header Toolbar (No Print) */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> मुख्य मेन्यू
          </button>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              दैनिक लॉस कॅल्क्युलेशन (Daily Loss Calculation)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              फक्त आजचे 24:00 Final रीडिंग टाका — कालचे रीडिंग Initial म्हणून आपोआप येईल व सर्व ९ लॉस % मोजले जातील.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('day')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              tab === 'day'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            📝 रोजची नोंद
          </button>
          <button
            type="button"
            onClick={() => setTab('month')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              tab === 'month'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            📅 मासिक रजिस्टर
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setShowMf((v) => !v);
                setConfirmResetMf(false);
              }}
              className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg"
            >
              <Settings className="w-3.5 h-3.5" /> M.F. सेटिंग
            </button>
          )}
        </div>
      </div>

      {/* M.F. Editor Panel (Admin Only, No Print) */}
      {isAdmin && showMf && (
        <div className="no-print bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-2xl p-4 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
              मीटरनिहाय Multiplying Factor (M.F.) सेटिंग
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveMfSubmit}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg"
              >
                M.F. सेव्ह
              </button>
              {!confirmResetMf ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetMf(true)}
                  className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg"
                >
                  डिफॉल्ट
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 px-2.5 py-1 rounded-lg text-xs">
                  <span className="font-bold">सर्व M.F. डिफॉल्ट करायचे?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetMf();
                      setConfirmResetMf(false);
                      setShowMf(false);
                    }}
                    className="bg-rose-600 text-white font-bold px-2 py-0.5 rounded"
                  >
                    होय
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetMf(false)}
                    className="bg-slate-200 dark:bg-slate-700 font-bold px-2 py-0.5 rounded"
                  >
                    रद्द
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
            {DL_METERS.map((m) => (
              <div key={m.id}>
                <label className="block font-bold mb-1 truncate text-slate-700 dark:text-slate-200">
                  {m.name}
                </label>
                <input
                  type="number"
                  step="any"
                  value={mfDraft[m.id] ?? String(getMeterMf(sub, m.id))}
                  onChange={(e) =>
                    setMfDraft((prev) => ({ ...prev, [m.id]: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold tabular-nums"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 1: DAILY ENTRY ==================== */}
      {tab === 'day' ? (
        <div id="dlDayWrap" className="space-y-4">
          {/* Date Controls (No Print) */}
          <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2.5 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => shiftDate(-1)}
                className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> मागील दिवस
              </button>
              <input
                type="date"
                value={curDate}
                onChange={(e) => {
                  if (e.target.value) {
                    setCurDate(e.target.value);
                    setConfirmClearDay(false);
                  }
                }}
                className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-lg px-3 py-1.5 text-xs font-bold"
              />
              <button
                type="button"
                onClick={() => shiftDate(1)}
                className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg"
              >
                पुढील दिवस <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurDate(getTodayStr());
                  setConfirmClearDay(false);
                }}
                className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg"
              >
                आज
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadDailyPdf}
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg ${
                  canDownloadPdf
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                    : 'bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                }`}
              >
                {canDownloadPdf ? (
                  <>
                    <Download className="w-3.5 h-3.5" /> Daily Loss PDF
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" /> PDF (परवानगी आवश्यक)
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={sharingBusy}
                onClick={handleShareDailyPdf}
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg disabled:opacity-60 ${
                  canDownloadPdf
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                }`}
              >
                {canDownloadPdf ? (
                  <>
                    <Share2 className="w-3.5 h-3.5" />{' '}
                    {sharingBusy ? 'PDF तयार होत आहे...' : 'PDF शेअर करा (WhatsApp)'}
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" /> शेअर करा
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleSafePrint}
                className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg"
              >
                <Printer className="w-3.5 h-3.5" /> प्रिंट
              </button>
              <button
                type="button"
                onClick={() => onJumpToMonthlyLossPdf(curDate.slice(0, 7))}
                className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg"
              >
                <FileText className="w-3.5 h-3.5" /> मासिक Loss PDF
              </button>
              {isAdmin &&
                (!confirmClearDay ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearDay(true)}
                    className="inline-flex items-center gap-1 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold px-3 py-1.5 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> दिवस नोंद काढा
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 px-2.5 py-1 rounded-lg text-xs">
                    <span className="font-bold text-rose-700 dark:text-rose-300">
                      {dmyFull(curDate)} ची नोंद काढायची?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClearDay(curDate);
                        setConfirmClearDay(false);
                      }}
                      className="bg-rose-600 text-white font-bold px-2 py-0.5 rounded"
                    >
                      होय
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearDay(false)}
                      className="bg-slate-200 dark:bg-slate-700 font-bold px-2 py-0.5 rounded"
                    >
                      रद्द
                    </button>
                  </div>
                ))}
            </div>
          </div>

          {shareFeedback && (
            <div className="no-print bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-xl px-3.5 py-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-200 flex flex-wrap items-center justify-between gap-2">
              <span>{shareFeedback}</span>
              <button
                type="button"
                onClick={() => setShareFeedback('')}
                className="text-[11px] underline text-emerald-700 dark:text-emerald-300"
              >
                बंद करा
              </button>
            </div>
          )}

          {/* Interactive Daily Meter Readings Input Card (No Print — official colorful sheet below prints cleanly) */}
          <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
              <div className="text-left">
                <div className="text-sm font-black text-slate-900 dark:text-white tracking-wide">
                  {stationTitle}
                </div>
                <div className="text-xs font-extrabold text-blue-700 dark:text-blue-400 mt-0.5">
                  दैनिक मीटर रीडिंग नोंद — {dmyFull(curDate)}
                </div>
              </div>
              {isAdmin && (
                <div className="flex flex-wrap items-center gap-2">
                  {isDirty && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 px-2.5 py-1 rounded-lg">
                      ● न सेव्ह केलेले बदल
                    </span>
                  )}
                  {isDirty && (
                    <button
                      type="button"
                      onClick={handleDiscardDraftDay}
                      className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold px-3 py-1.5 rounded-lg"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> रद्द करा
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveDraftDay}
                    className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-4 py-1.5 rounded-lg shadow-sm transition-colors ${
                      isDirty
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-300 dark:ring-emerald-800'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    <Save className="w-3.5 h-3.5" /> रीडिंग्स सेव्ह करा
                  </button>
                </div>
              )}
            </div>

            {warnings.length > 0 && (
              <div className="no-print bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 rounded-xl p-3 text-xs font-bold text-rose-700 dark:text-rose-300 space-y-1">
                {warnings.map((w, i) => (
                  <div key={i}>⚠️ {w}</div>
                ))}
              </div>
            )}

            <div className="dl-table-wrap overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
                  <tr>
                    <th className="px-3 py-2.5 text-left">FEEDER NAME</th>
                    <th className="px-3 py-2.5 text-right">
                      INITIAL READING ({dmyFull(curDate)} @00:00)
                    </th>
                    <th className="px-3 py-2.5 text-right">
                      FINAL READING ({dmyFull(curDate)} @24:00)
                    </th>
                    <th className="px-3 py-2.5 text-right">DIFFERENCE</th>
                    <th className="px-3 py-2.5 text-right">M.F.</th>
                    <th className="px-3 py-2.5 text-right">CONSUMPTION (kWh)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {dayCalc.rows.map((r) => {
                    const rec = draftDay || { f: {}, i: {} };
                    const initStr =
                      rec.i?.[r.m.id] !== undefined
                        ? rec.i[r.m.id]
                        : r.I.v !== null
                        ? String(r.I.v)
                        : '';
                    const finStr = rec.f?.[r.m.id] ?? '';
                    const isManualInit = r.I.src === 'manual';

                    return (
                      <tr
                        key={r.m.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-3 py-2 font-extrabold text-slate-900 dark:text-white">
                          {r.m.name}
                        </td>
                        <td
                          className={`dl-inp ${
                            isManualInit
                              ? 'bg-amber-50 dark:bg-amber-950/30'
                              : ''
                          }`}
                        >
                          <input
                            type="text"
                            inputMode="decimal"
                            disabled={!isAdmin}
                            placeholder={r.I.v !== null ? String(r.I.v) : '—'}
                            value={initStr}
                            onChange={(e) => {
                              const raw = e.target.value.trim();
                              const autoPrev = getPrevFinal(sub, curDate, r.m.id);
                              if (
                                raw === '' ||
                                (autoPrev !== null && Number(raw) === autoPrev)
                              ) {
                                updateDraftReading('i', r.m.id, '');
                              } else {
                                updateDraftReading('i', r.m.id, raw);
                              }
                            }}
                            className={`dl-in ${
                              isManualInit
                                ? 'text-amber-800 dark:text-amber-200'
                                : 'text-slate-500 dark:text-slate-400 font-semibold'
                            }`}
                          />
                        </td>
                        <td className="dl-inp">
                          <input
                            type="text"
                            inputMode="decimal"
                            disabled={!isAdmin}
                            placeholder="24:00 Final"
                            value={finStr}
                            onChange={(e) =>
                              updateDraftReading('f', r.m.id, e.target.value.trim())
                            }
                            className="dl-in text-slate-900 dark:text-white"
                          />
                        </td>
                        <td
                          className={`px-3 py-2 dl-n font-bold ${
                            r.diff !== null && r.diff < 0 ? 'dl-neg' : ''
                          }`}
                        >
                          {r.diff === null ? '' : String(Number(r.diff.toFixed(2)))}
                        </td>
                        <td className="px-3 py-2 dl-n text-slate-500 font-bold">
                          {r.mf}
                        </td>
                        <td className="px-3 py-2 dl-n font-extrabold text-blue-700 dark:text-blue-400">
                          {r.cons === null ? '' : fmtNum(r.cons)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* 9 Losses & 6 Summary Tables Side-by-Side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="dl-table-wrap overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
                    <tr>
                      <th className="px-3 py-2 text-left">LOSS</th>
                      <th className="px-3 py-2 text-right">CALC. (kWh)</th>
                      <th className="px-3 py-2 text-right">LOSS IN %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {dayCalc.ls.rows.map((r) => (
                      <tr key={r.label}>
                        <td className="px-3 py-2 font-bold">{r.label}</td>
                        <td
                          className={`px-3 py-2 dl-n font-semibold ${
                            r.diff !== null && r.diff < 0 ? 'dl-neg' : ''
                          }`}
                        >
                          {r.diff === null ? '' : fmtNum(r.diff)}
                        </td>
                        <td
                          className={`px-3 py-2 dl-n font-extrabold ${
                            r.pct !== null && r.pct < 0
                              ? 'dl-neg'
                              : 'text-indigo-700 dark:text-indigo-400'
                          }`}
                        >
                          {r.pct === null ? '' : `${fmtNum(r.pct, 3)} %`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="dl-table-wrap overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl self-start">
                <table className="w-full text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
                    <tr>
                      <th colSpan={2} className="px-3 py-2 text-left">
                        SUMMARY
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {[
                      ['TOTAL OF H.V. (T/F 1 + T/F 2)', dayCalc.ls.HV],
                      ['TOTAL OF L.V. (T/F 1 + T/F 2)', dayCalc.ls.LV],
                      ['TOTAL OF T/F 1 O/G FDR (+ Sub. T/F)', dayCalc.ls.T1O],
                      ['TOTAL OF T/F 2 O/G FDR', dayCalc.ls.T2O],
                      ['TOTAL OF ALL O/G', dayCalc.ls.OG],
                      ['INCOMER', dayCalc.c.inc]
                    ].map(([label, val]) => (
                      <tr key={String(label)}>
                        <td className="px-3 py-2 font-bold">{label}</td>
                        <td className="px-3 py-2 dl-n font-extrabold">
                          {val === null || val === undefined ? '' : fmtNum(Number(val))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="no-print flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                💡 सूचना: रीडिंग भरल्यानंतर किंवा बदलल्यानंतर खालील <strong>रीडिंग्स सेव्ह करा</strong> बटण दाबल्यावरच डेटा सेव्ह व सिंक होईल.
              </p>
              {isAdmin && (
                <div className="flex items-center gap-2">
                  {isDirty && (
                    <button
                      type="button"
                      onClick={handleDiscardDraftDay}
                      className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold px-3 py-2 rounded-xl"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> बदल रद्द करा
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveDraftDay}
                    className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-5 py-2 rounded-xl shadow-sm transition-colors ${
                      isDirty
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-300 dark:ring-emerald-800'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    <Save className="w-4 h-4" /> {dmyFull(curDate)} रीडिंग्स सेव्ह करा
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Official Colorful MSEDCL Daily Loss PDF Preview & Share Card (Matches Monthly Format 1:1) */}
          <div className="dl-print-card dl-official-print-card mm-page !rounded-2xl shadow-sm space-y-3">
            <div className="no-print flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
              <div>
                <div className="text-xs font-extrabold text-slate-900">
                  अधिकृत Daily Loss PDF फॉरमॅट — {dmyFull(curDate)}
                </div>
                <div className="text-[11px] font-semibold text-slate-500">
                  मासिक Loss शीटप्रमाणेच रंगीत A4 Landscape PDF तयार होते — थेट डाउनलोड किंवा WhatsApp वर शेअर करा.
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyDailySummary}
                  className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3 py-1.5 rounded-lg"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" /> सारांश कॉपी झाला
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> WhatsApp मेसेज कॉपी
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadDailyPdf}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg ${
                    canDownloadPdf
                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                      : 'bg-amber-100 text-amber-800 border border-amber-300'
                  }`}
                >
                  {canDownloadPdf ? (
                    <>
                      <Download className="w-3.5 h-3.5" /> PDF डाउनलोड
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" /> PDF डाउनलोड
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={sharingBusy}
                  onClick={handleShareDailyPdf}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg disabled:opacity-60 ${
                    canDownloadPdf
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-amber-100 text-amber-800 border border-amber-300'
                  }`}
                >
                  {canDownloadPdf ? (
                    <>
                      <Share2 className="w-3.5 h-3.5" /> शेअर करा (WhatsApp)
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" /> शेअर करा
                    </>
                  )}
                </button>
              </div>
            </div>

            <OfficialLossSheetTable data={dailySheetData} />
          </div>
        </div>
      ) : (
        /* ==================== TAB 2: MONTHLY REGISTER (ALL 23 COLUMNS) ==================== */
        <div id="dlMonWrap" className="space-y-4">
          <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2.5 shadow-sm">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold px-2.5 py-1.5 rounded-lg"
              >
                ◀
              </button>
              <input
                type="month"
                value={curYm}
                onChange={(e) => {
                  if (e.target.value) setCurYm(e.target.value);
                }}
                className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-lg px-3 py-1.5 text-xs font-bold"
              />
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold px-2.5 py-1.5 rounded-lg"
              >
                ▶
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSafePrint}
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg ${
                  canDownloadPdf
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                    : 'bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                }`}
              >
                {canDownloadPdf ? (
                  <>
                    <Printer className="w-3.5 h-3.5" /> प्रिंट / PDF
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" /> PDF (परवानगी आवश्यक)
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onJumpToMonthlyLossPdf(curYm)}
                className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg"
              >
                <FileText className="w-3.5 h-3.5" /> मासिक Loss PDF (A4)
              </button>
              <button
                type="button"
                onClick={exportMonthCsv}
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg ${
                  canDownloadPdf
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                }`}
              >
                {canDownloadPdf ? (
                  <>
                    <Download className="w-3.5 h-3.5" /> CSV
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" /> CSV
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="dl-print-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
            <h3 className="text-sm font-extrabold text-center text-slate-900 dark:text-white">
              DAILY &amp; MONTHLY LOSS REGISTER — {MONTHS[mm - 1]} {my}
            </h3>

            <div className="dl-table-wrap overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table id="dlMTbl" className="w-full text-[11px]">
                <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
                  <tr>
                    <th className="px-2 py-2 text-left">तारीख</th>
                    {DL_METERS.map((m) => (
                      <th key={m.id} className="px-2 py-2 dl-n">
                        {shortMeterName(m.name)}
                        <br />
                        <span className="font-semibold text-[10px] text-slate-500 dark:text-slate-400">
                          kWh (×{getMeterMf(sub, m.id)})
                        </span>
                      </th>
                    ))}
                    <th className="px-2 py-2 dl-n">TOTAL H.V.</th>
                    <th className="px-2 py-2 dl-n">TOTAL L.V.</th>
                    <th className="px-2 py-2 dl-n">TOTAL O/G</th>
                    <th className="px-2 py-2 dl-n">
                      HV-LV
                      <br />
                      T/F1 %
                    </th>
                    <th className="px-2 py-2 dl-n">
                      HV-O/G
                      <br />
                      T/F1 %
                    </th>
                    <th className="px-2 py-2 dl-n">
                      LV-O/G
                      <br />
                      T/F1 %
                    </th>
                    <th className="px-2 py-2 dl-n">
                      HV-LV
                      <br />
                      T/F2 %
                    </th>
                    <th className="px-2 py-2 dl-n">
                      HV-O/G
                      <br />
                      T/F2 %
                    </th>
                    <th className="px-2 py-2 dl-n">
                      LV-O/G
                      <br />
                      T/F2 %
                    </th>
                    <th className="px-2 py-2 dl-n">INC-HV %</th>
                    <th className="px-2 py-2 dl-n">INC-O/G %</th>
                    <th className="px-2 py-2 dl-n">INC-LV %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {monthDayEntries.map((entry) => {
                    const dLabel = `${pad2(entry.dayNum)}/${pad2(mm)}`;
                    if (!entry.hasData || !entry.calc) {
                      return (
                        <tr key={entry.dateKey} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="px-2 py-1.5 text-slate-500 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <span>{dLabel}</span>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCurDate(entry.dateKey);
                                    setTab('day');
                                  }}
                                  className="no-print text-blue-600 hover:text-blue-800 p-0.5"
                                  title="नोंद भरा / संपादित करा"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </td>
                          <td
                            colSpan={meterIds.length + 12}
                            className="px-2 py-1.5 text-center text-slate-400"
                          >
                            —
                          </td>
                        </tr>
                      );
                    }
                    const D = entry.calc;
                    return (
                      <tr
                        key={entry.dateKey}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-2 py-1.5 font-bold whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <span>{dLabel}</span>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCurDate(entry.dateKey);
                                  setTab('day');
                                }}
                                className="no-print text-blue-600 hover:text-blue-800 p-0.5"
                                title={`${dLabel} रीडिंग संपादित करा`}
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </td>
                        {meterIds.map((id) => (
                          <td key={id} className="px-2 py-1.5 dl-n">
                            {fmtNum(D.c[id])}
                          </td>
                        ))}
                        <td className="px-2 py-1.5 dl-n">{fmtNum(D.ls.HV)}</td>
                        <td className="px-2 py-1.5 dl-n">{fmtNum(D.ls.LV)}</td>
                        <td className="px-2 py-1.5 dl-n">{fmtNum(D.ls.OG)}</td>
                        {D.ls.rows.map((r) => (
                          <td
                            key={r.label}
                            className={`px-2 py-1.5 dl-n ${
                              r.pct !== null && r.pct < 0 ? 'dl-neg font-bold' : ''
                            }`}
                          >
                            {r.pct === null ? '' : fmtNum(r.pct, 2)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                  <tr className="bg-slate-100 dark:bg-slate-800 font-extrabold">
                    <td className="px-2 py-2">एकूण ({fullDaysCount} दिवस)</td>
                    {meterIds.map((id) => (
                      <td key={id} className="px-2 py-2 dl-n">
                        {fullDaysCount ? fmtNum(monthTot[id]) : ''}
                      </td>
                    ))}
                    <td className="px-2 py-2 dl-n">
                      {fullDaysCount ? fmtNum(monthTotalLoss.HV) : ''}
                    </td>
                    <td className="px-2 py-2 dl-n">
                      {fullDaysCount ? fmtNum(monthTotalLoss.LV) : ''}
                    </td>
                    <td className="px-2 py-2 dl-n">
                      {fullDaysCount ? fmtNum(monthTotalLoss.OG) : ''}
                    </td>
                    {monthTotalLoss.rows.map((r) => (
                      <td
                        key={r.label}
                        className={`px-2 py-2 dl-n ${
                          r.pct !== null && r.pct < 0 ? 'dl-neg' : ''
                        }`}
                      >
                        {fullDaysCount && r.pct !== null ? fmtNum(r.pct, 2) : ''}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
