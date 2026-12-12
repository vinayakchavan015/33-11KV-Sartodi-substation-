import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  Eye,
  Lock,
  Moon,
  Paintbrush,
  Printer,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  UserPlus,
  Users
} from 'lucide-react';
import {
  AttendanceStaffRow,
  MonthlyAttendanceSheet,
  SubstationRecord
} from '../../types/portal';
import {
  createAttendanceMonthTemplate,
  createNov2026AttendanceSheet,
  formatYmDateRange,
  getDaysInYm
} from '../../data/nov2026AttendanceSeed';

interface AttendanceViewProps {
  sub: SubstationRecord;
  isAdmin: boolean;
  canDownloadPdf: boolean;
  onPdfLocked: () => void;
  onBack: () => void;
  onSaveMonth: (ym: string, sheet: MonthlyAttendanceSheet) => void;
  onDeleteMonth: (ym: string) => void;
  onNotify: (msg: string, type?: 'success' | 'warn' | 'error') => void;
}

const MARATHI_MONTHS = [
  'जानेवारी',
  'फेब्रुवारी',
  'मार्च',
  'एप्रिल',
  'मे',
  'जून',
  'जुलै',
  'ऑगस्ट',
  'सप्टेंबर',
  'ऑक्टोबर',
  'नोव्हेंबर',
  'डिसेंबर'
];

const DEV_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toMarathiNum = (n: number, padZero = false): string => {
  const s = padZero ? String(n).padStart(2, '0') : String(n);
  return s.replace(/[0-9]/g, (d) => DEV_DIGITS[Number(d)] ?? d);
};

const formatMarathiMonthLabel = (ym: string): string => {
  const [y, m] = ym.split('-');
  const idx = Number(m) - 1;
  return `${MARATHI_MONTHS[idx] || m} ${y}`;
};

const shiftYm = (ym: string, deltaMonths: number): string => {
  const [yStr, mStr] = ym.split('-');
  const d = new Date(Number(yStr), Number(mStr) - 1 + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const ATT_BRUSHES = [
  { key: '__CYCLE__', label: 'सायकल (P→OFF→EL)', color: 'bg-slate-800 text-white' },
  { key: 'P', label: 'P (हजर)', color: 'bg-emerald-600 text-white' },
  { key: 'OFF', label: 'OFF (आ.सु.)', color: 'bg-amber-500 text-white' },
  { key: 'EL', label: 'EL (नि.र.)', color: 'bg-rose-600 text-white' },
  { key: 'CL', label: 'CL', color: 'bg-orange-600 text-white' },
  { key: 'ML', label: 'ML', color: 'bg-purple-600 text-white' },
  { key: 'SL', label: 'SL', color: 'bg-indigo-600 text-white' },
  { key: 'Sports', label: 'Sports', color: 'bg-sky-600 text-white' },
  { key: 'A', label: 'A (गै.ह.)', color: 'bg-red-700 text-white' },
  { key: '', label: 'रिकामे करा', color: 'bg-slate-200 text-slate-800' }
];

const DUTY_BRUSHES = [
  { key: '__CYCLE__', label: 'सायकल (A→B→C→G→OFF)', color: 'bg-slate-800 text-white' },
  { key: 'A', label: 'A (Night)', color: 'bg-indigo-700 text-white' },
  { key: 'B', label: 'B (Morning)', color: 'bg-sky-600 text-white' },
  { key: 'C', label: 'C (Evening)', color: 'bg-teal-600 text-white' },
  { key: 'G', label: 'G (General)', color: 'bg-emerald-600 text-white' },
  { key: 'OFF', label: 'OFF', color: 'bg-amber-500 text-white' },
  { key: '', label: 'रिकामे करा', color: 'bg-slate-200 text-slate-800' }
];

const attCycleOrder = ['P', 'OFF', 'EL', 'CL', 'A', ''];
const dutyCycleOrder = ['A', 'B', 'C', 'G', 'OFF', ''];

const attCellClass = (val: string): string => {
  const v = (val || '').trim();
  if (!v) return 'bg-white dark:bg-slate-900 text-slate-400';
  if (v === 'P')
    return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 font-bold';
  if (v === 'OFF')
    return 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 font-black';
  if (v === 'EL' || v === 'CL' || v === 'ML' || v === 'SL')
    return 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 font-black';
  if (v === 'A')
    return 'bg-red-200 dark:bg-red-950/80 text-red-900 dark:text-red-300 font-black';
  return 'bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 font-bold';
};

const dutyCellClass = (val: string): string => {
  const v = (val || '').trim();
  if (!v) return 'bg-white dark:bg-slate-900 text-slate-400';
  if (v === 'A')
    return 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-900 dark:text-indigo-200 font-black';
  if (v === 'B')
    return 'bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 font-bold';
  if (v === 'C')
    return 'bg-teal-100 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 font-bold';
  if (v === 'G')
    return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 font-bold';
  if (v === 'OFF')
    return 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 font-black';
  return 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold';
};

/**
 * Group contiguous identical long special labels (e.g. "Sports" across days 10..25)
 * into merged colSpan runs for the official MSEDCL print sheet.
 */
interface PrintCellRun {
  startDay: number;
  span: number;
  value: string;
  isMergedSpecial: boolean;
}

function buildAttendancePrintRuns(
  dayMap: Record<string, string>,
  totalDays: number
): PrintCellRun[] {
  const runs: PrintCellRun[] = [];
  let d = 1;
  while (d <= totalDays) {
    const val = (dayMap[String(d)] || '').trim();
    const isLongSpecial =
      val.length >= 4 && !['OFF'].includes(val.toUpperCase());
    if (isLongSpecial) {
      let end = d;
      while (
        end + 1 <= totalDays &&
        (dayMap[String(end + 1)] || '').trim() === val
      ) {
        end++;
      }
      const span = end - d + 1;
      runs.push({
        startDay: d,
        span,
        value: val,
        isMergedSpecial: span >= 2
      });
      d = end + 1;
    } else {
      runs.push({
        startDay: d,
        span: 1,
        value: val,
        isMergedSpecial: false
      });
      d++;
    }
  }
  return runs;
}

function countNightShifts(row: AttendanceStaffRow, totalDays: number): number {
  let c = 0;
  for (let d = 1; d <= totalDays; d++) {
    if ((row.nightShifts?.[String(d)] || '').trim().toUpperCase() === 'A') {
      c++;
    }
  }
  return c;
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  sub,
  isAdmin,
  canDownloadPdf,
  onPdfLocked,
  onBack,
  onSaveMonth,
  onDeleteMonth,
  onNotify
}) => {
  const attendanceStore = sub.attendance || {};
  const savedMonths = useMemo(
    () => Object.keys(attendanceStore).sort().reverse(),
    [attendanceStore]
  );

  const initialYm = attendanceStore['2026-11']
    ? '2026-11'
    : savedMonths[0] || '2026-11';

  const [selectedYm, setSelectedYm] = useState<string>(initialYm);
  const [viewTab, setViewTab] = useState<'edit' | 'pdf'>('edit');
  const [attBrush, setAttBrush] = useState<string>('__CYCLE__');
  const [dutyBrush, setDutyBrush] = useState<string>('__CYCLE__');

  // Local draft for selected month so editing is instantaneous & batched cleanly on Save
  const sourceSheet: MonthlyAttendanceSheet = useMemo(() => {
    if (attendanceStore[selectedYm]) {
      return attendanceStore[selectedYm];
    }
    const prevKey = shiftYm(selectedYm, -1);
    const fallbackPrev =
      attendanceStore[prevKey] ||
      (savedMonths[0] ? attendanceStore[savedMonths[0]] : null);
    return createAttendanceMonthTemplate(selectedYm, fallbackPrev, {
      prefillPresent: false,
      carryForwardLeave: false
    });
  }, [attendanceStore, selectedYm, savedMonths]);

  const [draft, setDraft] = useState<MonthlyAttendanceSheet>(() => sourceSheet);
  const [dirty, setDirty] = useState<boolean>(false);

  // Sync draft when switching months or receiving cloud updates (when not dirty)
  const [draftYmKey, setDraftYmKey] = useState<string>(selectedYm);
  const sheetExistsInStore = Boolean(attendanceStore[selectedYm]);

  if (draftYmKey !== selectedYm) {
    setDraftYmKey(selectedYm);
    setDraft(sourceSheet);
    setDirty(false);
  }

  // Range-fill helper state
  const [showRangeTool, setShowRangeTool] = useState<boolean>(false);
  const [rangeStaffId, setRangeStaffId] = useState<string>('');
  const [rangeTarget, setRangeTarget] = useState<'attendance' | 'duty'>('attendance');
  const [rangeFrom, setRangeFrom] = useState<number>(1);
  const [rangeTo, setRangeTo] = useState<number>(10);
  const [rangeMark, setRangeMark] = useState<string>('Sports');

  // Copy-from-month helper state
  const [showCopyPanel, setShowCopyPanel] = useState<boolean>(false);
  const [copySourceYm, setCopySourceYm] = useState<string>(
    savedMonths[0] || '2026-11'
  );
  const [copyPrefillP, setCopyPrefillP] = useState<boolean>(true);
  const [copyCarryLeave, setCopyCarryLeave] = useState<boolean>(true);

  // Add/Edit staff inline state
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [confirmDeleteStaffId, setConfirmDeleteStaffId] = useState<string | null>(null);
  const [confirmDeleteMonth, setConfirmDeleteMonth] = useState<boolean>(false);

  const totalDays = getDaysInYm(selectedYm);
  const daysArray = useMemo(
    () => Array.from({ length: totalDays }, (_, i) => i + 1),
    [totalDays]
  );

  // Active sheet used for rendering & PDF (live draft so PDF Preview reflects unsaved edits too!)
  const activeSheet = dirty ? draft : sourceSheet;

  const updateDraft = (
    updater: (prev: MonthlyAttendanceSheet) => MonthlyAttendanceSheet
  ) => {
    if (!isAdmin) return;
    setDraft((prev) => updater(dirty ? prev : sourceSheet));
    setDirty(true);
  };

  const handleSave = () => {
    if (!isAdmin) return;
    onSaveMonth(selectedYm, activeSheet);
    setDirty(false);
  };

  const handleResetToSaved = () => {
    setDraft(sourceSheet);
    setDirty(false);
    onNotify('न सेव्ह केलेले बदल रद्द केले गेले.', 'warn');
  };

  const handleApplyCopyFromMonth = () => {
    if (!isAdmin) return;
    const prev =
      attendanceStore[copySourceYm] || createNov2026AttendanceSheet();
    const created = createAttendanceMonthTemplate(selectedYm, prev, {
      prefillPresent: copyPrefillP,
      carryForwardLeave: copyCarryLeave
    });
    setDraft(created);
    setDirty(true);
    setShowCopyPanel(false);
    onNotify(
      `${formatMarathiMonthLabel(copySourceYm)} वरून कर्मचारी यादी ${formatMarathiMonthLabel(selectedYm)} मध्ये कॉपी झाली! आता सेव्ह करा.`,
      'success'
    );
  };

  const handleAutoFillNightShifts = () => {
    if (!isAdmin) return;
    updateDraft((prev) => ({
      ...prev,
      staff: prev.staff.map((row) => {
        const nextNight: Record<string, string> = {};
        for (let d = 1; d <= totalDays; d++) {
          const dk = String(d);
          const dutyVal = (row.duty?.[dk] || '').trim().toUpperCase();
          const attVal = (row.attendance?.[dk] || '').trim().toUpperCase();
          // Only count Night Shift A if employee was actually Present (P) or blank attendance
          if (dutyVal === 'A' && (attVal === 'P' || attVal === '')) {
            nextNight[dk] = 'A';
          }
        }
        return { ...row, nightShifts: nextNight };
      })
    }));
    onNotify(
      'ड्युटी चार्टमधील A-Shift व हजर (P) दिवसांवरून नाईट शिफ्ट ऑटो-भरले गेले! बदली नाईट शिफ्टसाठी संबंधित सेलवर क्लिक करा.',
      'success'
    );
  };

  const handleAutoCountLeaves = () => {
    if (!isAdmin) return;
    updateDraft((prev) => ({
      ...prev,
      staff: prev.staff.map((row) => {
        let elCount = 0;
        for (let d = 1; d <= totalDays; d++) {
          const val = (row.attendance?.[String(d)] || '').trim().toUpperCase();
          if (val === 'EL') elCount++;
        }
        const thisM = elCount > 0 ? String(elCount) : '';
        const prevNum = Number(row.leaveBefore || 0);
        const totalNum =
          elCount + (Number.isFinite(prevNum) ? prevNum : 0);
        const leaveTotal =
          thisM || row.leaveBefore?.trim() ? String(totalNum) : '';
        return {
          ...row,
          leaveThisMonth: thisM,
          leaveTotal
        };
      })
    }));
    onNotify('सर्व कर्मचाऱ्यांची EL रजा मोजून एकूण रजा कॉलम अपडेट झाले!', 'success');
  };

  const handleCellClick = (
    staffId: string,
    day: number,
    section: 'attendance' | 'duty' | 'nightShifts'
  ) => {
    if (!isAdmin) return;
    const dk = String(day);
    updateDraft((prev) => ({
      ...prev,
      staff: prev.staff.map((row) => {
        if (row.id !== staffId) return row;
        const map = { ...(row[section] || {}) };
        const cur = (map[dk] || '').trim();
        let nextVal = '';

        if (section === 'nightShifts') {
          nextVal = cur.toUpperCase() === 'A' ? '' : 'A';
        } else if (section === 'attendance') {
          if (attBrush === '__CYCLE__') {
            const idx = attCycleOrder.indexOf(cur);
            nextVal = attCycleOrder[(idx + 1) % attCycleOrder.length];
          } else {
            nextVal = cur === attBrush ? '' : attBrush;
          }
        } else {
          if (dutyBrush === '__CYCLE__') {
            const idx = dutyCycleOrder.indexOf(cur);
            nextVal = dutyCycleOrder[(idx + 1) % dutyCycleOrder.length];
          } else {
            nextVal = cur === dutyBrush ? '' : dutyBrush;
          }
        }

        if (nextVal) map[dk] = nextVal;
        else delete map[dk];
        return { ...row, [section]: map };
      })
    }));
  };

  const handleApplyRangeFill = () => {
    if (!isAdmin) return;
    const targetId = rangeStaffId || activeSheet.staff[0]?.id;
    if (!targetId) return;
    const start = Math.max(1, Math.min(totalDays, Math.min(rangeFrom, rangeTo)));
    const end = Math.max(1, Math.min(totalDays, Math.max(rangeFrom, rangeTo)));
    const val = rangeMark.trim();

    updateDraft((prev) => ({
      ...prev,
      staff: prev.staff.map((row) => {
        if (row.id !== targetId) return row;
        const map = { ...(row[rangeTarget] || {}) };
        for (let d = start; d <= end; d++) {
          if (val) map[String(d)] = val;
          else delete map[String(d)];
        }
        return { ...row, [rangeTarget]: map };
      })
    }));
    onNotify(
      `दि. ${start} ते ${end} साठी "${val || 'रिकामे'}" लागू झाले!`,
      'success'
    );
  };

  const handleAddStaff = () => {
    if (!isAdmin) return;
    const newId = `st_${Date.now()}`;
    const newRow: AttendanceStaffRow = {
      id: newId,
      name: 'श्री. नवीन कर्मचारी',
      cpfNo: '',
      designation: 'यंत्रचालक',
      attendance: {},
      duty: {},
      nightShifts: {},
      leaveThisMonth: '',
      leaveBefore: '',
      leaveTotal: '',
      publicHolidays: '',
      remark: '',
      hideNightTotal: false
    };
    updateDraft((prev) => ({
      ...prev,
      staff: [...prev.staff, newRow]
    }));
    setEditingStaffId(newId);
  };

  const handleUpdateStaffField = <K extends keyof AttendanceStaffRow>(
    staffId: string,
    field: K,
    value: AttendanceStaffRow[K]
  ) => {
    updateDraft((prev) => ({
      ...prev,
      staff: prev.staff.map((row) => {
        if (row.id !== staffId) return row;
        const nextRow = { ...row, [field]: value };
        // Auto-sum leaveTotal when leaveThisMonth or leaveBefore changes numerically
        if (field === 'leaveThisMonth' || field === 'leaveBefore') {
          const a = String(nextRow.leaveThisMonth || '').trim();
          const b = String(nextRow.leaveBefore || '').trim();
          if (a === '' && b === '') {
            nextRow.leaveTotal = '';
          } else {
            const nA = Number(a || 0);
            const nB = Number(b || 0);
            if (!Number.isNaN(nA) && !Number.isNaN(nB)) {
              nextRow.leaveTotal = String(nA + nB);
            }
          }
        }
        return nextRow;
      })
    }));
  };

  const handleMoveStaff = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= activeSheet.staff.length) return;
    updateDraft((prev) => {
      const next = [...prev.staff];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...prev, staff: next };
    });
  };

  const handleDeleteStaff = (staffId: string) => {
    updateDraft((prev) => ({
      ...prev,
      staff: prev.staff.filter((r) => r.id !== staffId)
    }));
    setConfirmDeleteStaffId(null);
    onNotify('कर्मचारी यादीतून काढला गेला. सेव्ह करायला विसरू नका.', 'warn');
  };

  const triggerAttendancePrint = () => {
    if (!canDownloadPdf) {
      onPdfLocked();
      return;
    }
    const prevTab = viewTab;
    setViewTab('pdf');
    window.setTimeout(() => {
      document.body.classList.add('print-attendance');
      const cleanup = () => {
        document.body.classList.remove('print-attendance');
        window.removeEventListener('afterprint', cleanup);
        if (prevTab === 'edit') {
          // keep user on pdf preview so they can inspect what printed
        }
      };
      window.addEventListener('afterprint', cleanup);
      window.print();
      window.setTimeout(cleanup, 1200);
    }, 120);
  };

  // Shift timings rows for right-side SHIFT TIMING box in PDF
  const shiftTimingRows: { code: string; label: string; time: string }[] = [
    { code: 'A', label: 'A - SHIFT', time: activeSheet.shiftTimings.A },
    { code: 'B', label: 'B - SHIFT', time: activeSheet.shiftTimings.B },
    { code: 'C', label: 'C - SHIFT', time: activeSheet.shiftTimings.C },
    { code: 'G', label: 'G - SHIFT', time: activeSheet.shiftTimings.G }
  ];

  // For the Night Shifts table in PDF, ensure at least 4 rows so all 4 Shift Timing rows display cleanly
  const nightRowsForPrint = useMemo(() => {
    const base = [...activeSheet.staff];
    while (base.length < 4) {
      base.push({
        id: `pad_${base.length}`,
        name: '',
        cpfNo: '',
        designation: '',
        attendance: {},
        duty: {},
        nightShifts: {},
        leaveThisMonth: '',
        leaveBefore: '',
        leaveTotal: '',
        publicHolidays: '',
        remark: '',
        hideNightTotal: true
      });
    }
    return base;
  }, [activeSheet.staff]);

  return (
    <section id="view-attendance" className="space-y-4">
      {/* Top Action & Navigation Header */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold px-3 py-2 rounded-xl transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>डॅशबोर्ड</span>
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span>मासिक हजेरी, ड्युटी चार्ट व नाईट शिफ्ट पत्रक</span>
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {formatMarathiMonthLabel(selectedYm)} ({totalDays} दिवस) •{' '}
                {isAdmin
                  ? 'संपादन मोड सक्रिय — दर महिना सहज अपडेट करून अधिकृत A4 Landscape PDF डाउनलोड करा'
                  : 'सदस्य व्यू (Read-Only) — संपादनासाठी ॲडमिन / ऑपरेटर लॉगिन करा'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Tab Switcher: Edit vs Official PDF Preview */}
            <div className="inline-flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setViewTab('edit')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  viewTab === 'edit'
                    ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>संपादन (Edit)</span>
              </button>
              <button
                type="button"
                onClick={() => setViewTab('pdf')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  viewTab === 'pdf'
                    ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>PDF प्रिव्ह्यू</span>
              </button>
            </div>

            {isAdmin && dirty && (
              <>
                <button
                  type="button"
                  onClick={handleResetToSaved}
                  className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold px-3 py-2 rounded-xl"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>रद्द करा</span>
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl shadow-sm animate-pulse"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>बदल सेव्ह करा (Cloud Sync)</span>
                </button>
              </>
            )}

            {isAdmin && !dirty && !sheetExistsInStore && (
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl shadow-sm"
              >
                <Save className="w-3.5 h-3.5" />
                <span>हा महिना सेव्ह करा</span>
              </button>
            )}

            <button
              type="button"
              onClick={triggerAttendancePrint}
              className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-2 rounded-xl shadow-sm transition-colors ${
                canDownloadPdf
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700'
              }`}
            >
              {canDownloadPdf ? (
                <Printer className="w-3.5 h-3.5" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
              <span>PDF डाउनलोड / प्रिंट (A4)</span>
            </button>
          </div>
        </div>

        {/* Month Selector & Quick Monthly Workflow Tools */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setSelectedYm((m) => shiftYm(m, -1))}
                title="मागील महिना"
                className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5 px-2">
                <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <input
                  type="month"
                  value={selectedYm}
                  onChange={(e) => {
                    if (e.target.value) setSelectedYm(e.target.value);
                  }}
                  className="bg-transparent text-xs font-extrabold text-slate-900 dark:text-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setSelectedYm((m) => shiftYm(m, 1))}
                title="पुढील महिना"
                className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Saved Month Quick Jump Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {savedMonths.slice(0, 6).map((ym) => (
                <button
                  key={ym}
                  type="button"
                  onClick={() => setSelectedYm(ym)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                    ym === selectedYm
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                  }`}
                >
                  {formatMarathiMonthLabel(ym)}
                </button>
              ))}
            </div>
          </div>

          {/* Monthly Convenience Buttons (Admin / Operator only) */}
          {isAdmin && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowCopyPanel((v) => !v)}
                className="inline-flex items-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold px-2.5 py-1.5 rounded-lg"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>मागील महिन्यावरून कॉपी</span>
              </button>

              <button
                type="button"
                onClick={() => setShowRangeTool((v) => !v)}
                className="inline-flex items-center gap-1.5 bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-bold px-2.5 py-1.5 rounded-lg"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>रेंज भरा (Sports/EL)</span>
              </button>

              <button
                type="button"
                onClick={handleAutoFillNightShifts}
                className="inline-flex items-center gap-1.5 bg-violet-50 hover:bg-violet-100 dark:bg-violet-950/60 dark:hover:bg-violet-900/60 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800 text-[11px] font-bold px-2.5 py-1.5 rounded-lg"
              >
                <Moon className="w-3.5 h-3.5" />
                <span>ड्युटी → नाईट ऑटो</span>
              </button>

              <button
                type="button"
                onClick={handleAutoCountLeaves}
                className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold px-2.5 py-1.5 rounded-lg"
              >
                <Check className="w-3.5 h-3.5" />
                <span>EL रजा मोजा</span>
              </button>

              <button
                type="button"
                onClick={handleAddStaff}
                className="inline-flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[11px] font-bold px-2.5 py-1.5 rounded-lg"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>कर्मचारी जोडा</span>
              </button>
            </div>
          )}
        </div>

        {/* Inline Helper 1: Copy From Previous Month Panel */}
        {isAdmin && showCopyPanel && (
          <div className="bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 rounded-xl p-3 flex flex-wrap items-center gap-3 text-xs">
            <div className="font-extrabold text-indigo-900 dark:text-indigo-200">
              {formatMarathiMonthLabel(selectedYm)} साठी मागील महिन्यावरून सेटअप करा:
            </div>
            <select
              value={copySourceYm}
              onChange={(e) => setCopySourceYm(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 text-xs font-bold"
            >
              {savedMonths.map((ym) => (
                <option key={ym} value={ym}>
                  {formatMarathiMonthLabel(ym)} ({ym})
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={copyPrefillP}
                onChange={(e) => setCopyPrefillP(e.target.checked)}
                className="rounded"
              />
              <span>सर्व दिवस &apos;P&apos; (हजर) भरा</span>
            </label>
            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={copyCarryLeave}
                onChange={(e) => setCopyCarryLeave(e.target.checked)}
                className="rounded"
              />
              <span>एकूण नि. रजा पुढे न्या</span>
            </label>
            <div className="flex items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={() => setShowCopyPanel(false)}
                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-bold"
              >
                बंद
              </button>
              <button
                type="button"
                onClick={handleApplyCopyFromMonth}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
              >
                कॉपी लागू करा
              </button>
            </div>
          </div>
        )}

        {/* Inline Helper 2: Range Fill Tool (Sports, EL, Training, etc.) */}
        {isAdmin && showRangeTool && (
          <div className="bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 rounded-xl p-3 flex flex-wrap items-center gap-2.5 text-xs">
            <span className="font-extrabold text-sky-900 dark:text-sky-200">
              सलग दिवस भरा (Range Fill):
            </span>
            <select
              value={rangeStaffId || activeSheet.staff[0]?.id || ''}
              onChange={(e) => setRangeStaffId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-sky-300 dark:border-sky-700 bg-white dark:bg-slate-900 font-bold max-w-[210px]"
            >
              {activeSheet.staff.map((st, idx) => (
                <option key={st.id} value={st.id}>
                  {toMarathiNum(idx + 1)}. {st.name}
                </option>
              ))}
            </select>
            <select
              value={rangeTarget}
              onChange={(e) =>
                setRangeTarget(e.target.value as 'attendance' | 'duty')
              }
              className="px-2 py-1.5 rounded-lg border border-sky-300 dark:border-sky-700 bg-white dark:bg-slate-900 font-bold"
            >
              <option value="attendance">हजेरी पत्रक</option>
              <option value="duty">ड्युटी चार्ट</option>
            </select>
            <div className="inline-flex items-center gap-1">
              <span className="font-bold">दि.</span>
              <input
                type="number"
                min={1}
                max={totalDays}
                value={rangeFrom}
                onChange={(e) => setRangeFrom(Number(e.target.value) || 1)}
                className="w-14 px-2 py-1 rounded-lg border border-sky-300 dark:border-sky-700 bg-white dark:bg-slate-900 font-bold text-center"
              />
              <span className="font-bold">ते</span>
              <input
                type="number"
                min={1}
                max={totalDays}
                value={rangeTo}
                onChange={(e) => setRangeTo(Number(e.target.value) || totalDays)}
                className="w-14 px-2 py-1 rounded-lg border border-sky-300 dark:border-sky-700 bg-white dark:bg-slate-900 font-bold text-center"
              />
            </div>
            <input
              type="text"
              value={rangeMark}
              onChange={(e) => setRangeMark(e.target.value)}
              placeholder="उदा. Sports, EL, P, Training"
              className="w-36 px-2.5 py-1.5 rounded-lg border border-sky-300 dark:border-sky-700 bg-white dark:bg-slate-900 font-bold"
            />
            <div className="flex items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={() => setShowRangeTool(false)}
                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-bold"
              >
                बंद
              </button>
              <button
                type="button"
                onClick={handleApplyRangeFill}
                className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold"
              >
                लागू करा
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ==================== INTERACTIVE EDITOR VIEW ==================== */}
      {viewTab === 'edit' && (
        <div className="no-print space-y-5">
          {/* Editable Header Info (Collapsed compact bar) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                उपकेंद्र शीर्षक (PDF Header Title)
              </label>
              <input
                type="text"
                disabled={!isAdmin}
                value={activeSheet.headerTitle}
                onChange={(e) =>
                  updateDraft((p) => ({ ...p, headerTitle: e.target.value }))
                }
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white disabled:opacity-75"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                कंपनीचे नाव (Company Name)
              </label>
              <input
                type="text"
                disabled={!isAdmin}
                value={activeSheet.companyName}
                onChange={(e) =>
                  updateDraft((p) => ({ ...p, companyName: e.target.value }))
                }
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white disabled:opacity-75"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                अहवाल कालावधी (ऑटो-गणना)
              </label>
              <div className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-blue-50/70 dark:bg-blue-950/30 font-extrabold text-blue-800 dark:text-blue-300">
                {formatYmDateRange(selectedYm)} ({totalDays} दिवस)
              </div>
            </div>
          </div>

          {/* SECTION 1: ATTENDANCE GRID */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white">
                  १. मासिक हजेरी पत्रक (Attendance Sheet — 1 ते {totalDays})
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  खालील ब्रश निवडून कोणत्याही तारखेवर क्लिक करा — सलग &quot;Sports&quot; सारख्या नोंदी PDF मध्ये आपोआप मर्ज होतात.
                </p>
              </div>
              {isAdmin && (
                <div className="flex flex-wrap items-center gap-1">
                  <Paintbrush className="w-3.5 h-3.5 text-slate-400 mr-1" />
                  {ATT_BRUSHES.map((b) => (
                    <button
                      key={b.key || 'clear'}
                      type="button"
                      onClick={() => setAttBrush(b.key)}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold transition-all ${
                        attBrush === b.key
                          ? `${b.color} ring-2 ring-offset-1 ring-blue-500`
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                    <th className="border border-slate-200 dark:border-slate-700 px-2 py-2 w-8 text-center">
                      अ.क्र.
                    </th>
                    <th className="border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-left min-w-[200px] sticky left-0 z-10 bg-slate-100 dark:bg-slate-800">
                      कर्मचाऱ्यांचे नाव व हुद्दा
                    </th>
                    {daysArray.map((d) => (
                      <th
                        key={d}
                        className="border border-slate-200 dark:border-slate-700 px-1 py-2 text-center min-w-[30px] tabular-nums font-extrabold"
                      >
                        {d}
                      </th>
                    ))}
                    <th className="border border-slate-200 dark:border-slate-700 px-1.5 py-1 text-[10px] min-w-[54px]">
                      ह्या महि. नि.र.
                    </th>
                    <th className="border border-slate-200 dark:border-slate-700 px-1.5 py-1 text-[10px] min-w-[54px]">
                      आधीची नि.र.
                    </th>
                    <th className="border border-slate-200 dark:border-slate-700 px-1.5 py-1 text-[10px] min-w-[54px]">
                      एकूण नि.र.
                    </th>
                    <th className="border border-slate-200 dark:border-slate-700 px-1.5 py-1 text-[10px] min-w-[54px]">
                      सा.सुट्टी
                    </th>
                    <th className="border border-slate-200 dark:border-slate-700 px-1.5 py-1 text-[10px] min-w-[78px]">
                      शेरा
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {activeSheet.staff.map((row, idx) => {
                    const isEditingThis = editingStaffId === row.id;
                    return (
                      <tr
                        key={row.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                      >
                        <td className="border border-slate-200 dark:border-slate-700 px-1.5 py-1.5 text-center font-bold">
                          {toMarathiNum(idx + 1)}.
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 px-2 py-1.5 text-left sticky left-0 z-10 bg-white dark:bg-slate-900">
                          {isEditingThis && isAdmin ? (
                            <div className="space-y-1.5 min-w-[220px]">
                              <input
                                type="text"
                                value={row.name}
                                onChange={(e) =>
                                  handleUpdateStaffField(row.id, 'name', e.target.value)
                                }
                                placeholder="पूर्ण नाव"
                                className="w-full px-2 py-1 text-xs font-bold rounded border border-blue-400 bg-white dark:bg-slate-800"
                              />
                              <input
                                type="text"
                                value={row.cpfNo}
                                onChange={(e) =>
                                  handleUpdateStaffField(row.id, 'cpfNo', e.target.value)
                                }
                                placeholder="C.P.F. NO. (नसल्यास रिकामे)"
                                className="w-full px-2 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                              />
                              <input
                                type="text"
                                value={row.designation}
                                onChange={(e) =>
                                  handleUpdateStaffField(
                                    row.id,
                                    'designation',
                                    e.target.value
                                  )
                                }
                                placeholder="हुद्दा (उदा. यंत्रचालक)"
                                className="w-full px-2 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                              />
                              <label className="flex items-center gap-1.5 text-[10px] text-slate-600 dark:text-slate-300">
                                <input
                                  type="checkbox"
                                  checked={Boolean(row.hideNightTotal)}
                                  onChange={(e) =>
                                    handleUpdateStaffField(
                                      row.id,
                                      'hideNightTotal',
                                      e.target.checked
                                    )
                                  }
                                />
                                <span>नाईट एकूण लपवा (बाह्यस्त्रोत)</span>
                              </label>
                              <div className="flex items-center justify-between pt-0.5">
                                <div className="flex gap-1">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => handleMoveStaff(idx, -1)}
                                    className="px-1.5 py-0.5 text-[10px] rounded bg-slate-100 dark:bg-slate-700 disabled:opacity-40"
                                  >
                                    ↑
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === activeSheet.staff.length - 1}
                                    onClick={() => handleMoveStaff(idx, 1)}
                                    className="px-1.5 py-0.5 text-[10px] rounded bg-slate-100 dark:bg-slate-700 disabled:opacity-40"
                                  >
                                    ↓
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setEditingStaffId(null)}
                                  className="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold"
                                >
                                  पूर्ण
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-start justify-between gap-1.5">
                              <div className="min-w-0">
                                <div className="font-extrabold text-slate-900 dark:text-white leading-tight">
                                  {row.name}
                                </div>
                                {row.cpfNo && (
                                  <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                    ({row.cpfNo})
                                  </div>
                                )}
                                <div className="text-[10px] font-bold text-blue-700 dark:text-blue-400">
                                  {row.designation}
                                </div>
                              </div>
                              {isAdmin && (
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setEditingStaffId(row.id)}
                                    title="नाव/हुद्दा संपादन"
                                    className="p-1 rounded hover:bg-blue-50 dark:hover:bg-blue-950/60 text-blue-600 dark:text-blue-400"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </button>
                                  {confirmDeleteStaffId === row.id ? (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteStaff(row.id)}
                                      className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-bold"
                                    >
                                      काढा?
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteStaffId(row.id)}
                                      title="कर्मचारी काढा"
                                      className="p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/60 text-rose-500"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </td>

                        {daysArray.map((d) => {
                          const val = row.attendance?.[String(d)] || '';
                          return (
                            <td
                              key={d}
                              onClick={() => handleCellClick(row.id, d, 'attendance')}
                              title={`${row.name} • दि. ${d}: ${val || 'रिकामे'}`}
                              className={`border border-slate-200 dark:border-slate-700 px-0.5 py-1.5 text-center select-none text-[10px] ${attCellClass(
                                val
                              )} ${isAdmin ? 'cursor-pointer hover:ring-2 hover:ring-inset hover:ring-blue-500' : ''}`}
                            >
                              {val.length > 4 ? val.slice(0, 3) : val || '·'}
                            </td>
                          );
                        })}

                        {/* Leave summary editable cells */}
                        <td className="border border-slate-200 dark:border-slate-700 p-0">
                          <input
                            type="text"
                            disabled={!isAdmin}
                            value={row.leaveThisMonth}
                            onChange={(e) =>
                              handleUpdateStaffField(
                                row.id,
                                'leaveThisMonth',
                                e.target.value
                              )
                            }
                            className="w-full px-1 py-1.5 text-center text-[11px] font-bold bg-transparent focus:bg-blue-50 dark:focus:bg-blue-950/40 focus:outline-none"
                          />
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 p-0">
                          <input
                            type="text"
                            disabled={!isAdmin}
                            value={row.leaveBefore}
                            onChange={(e) =>
                              handleUpdateStaffField(
                                row.id,
                                'leaveBefore',
                                e.target.value
                              )
                            }
                            className="w-full px-1 py-1.5 text-center text-[11px] font-bold bg-transparent focus:bg-blue-50 dark:focus:bg-blue-950/40 focus:outline-none"
                          />
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 p-0">
                          <input
                            type="text"
                            disabled={!isAdmin}
                            value={row.leaveTotal}
                            onChange={(e) =>
                              handleUpdateStaffField(
                                row.id,
                                'leaveTotal',
                                e.target.value
                              )
                            }
                            className="w-full px-1 py-1.5 text-center text-[11px] font-extrabold text-blue-700 dark:text-blue-300 bg-transparent focus:bg-blue-50 dark:focus:bg-blue-950/40 focus:outline-none"
                          />
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 p-0">
                          <input
                            type="text"
                            disabled={!isAdmin}
                            value={row.publicHolidays}
                            onChange={(e) =>
                              handleUpdateStaffField(
                                row.id,
                                'publicHolidays',
                                e.target.value
                              )
                            }
                            className="w-full px-1 py-1.5 text-center text-[11px] font-bold bg-transparent focus:bg-blue-50 dark:focus:bg-blue-950/40 focus:outline-none"
                          />
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 p-0">
                          <input
                            type="text"
                            disabled={!isAdmin}
                            value={row.remark}
                            onChange={(e) =>
                              handleUpdateStaffField(
                                row.id,
                                'remark',
                                e.target.value
                              )
                            }
                            className="w-full px-1.5 py-1.5 text-left text-[11px] bg-transparent focus:bg-blue-50 dark:focus:bg-blue-950/40 focus:outline-none"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION 2: DUTY CHART GRID */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white">
                  २. ड्युटी चार्ट (DUTY CHART — A / B / C / G / OFF)
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  प्रत्येक दिवसाची शिफ्ट भरल्यावर वरील &quot;ड्युटी → नाईट ऑटो&quot; दाबून नाईट शिफ्ट तक्ता एका क्लिकमध्ये भरता येतो.
                </p>
              </div>
              {isAdmin && (
                <div className="flex flex-wrap items-center gap-1">
                  <Paintbrush className="w-3.5 h-3.5 text-slate-400 mr-1" />
                  {DUTY_BRUSHES.map((b) => (
                    <button
                      key={b.key || 'clear-d'}
                      type="button"
                      onClick={() => setDutyBrush(b.key)}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold transition-all ${
                        dutyBrush === b.key
                          ? `${b.color} ring-2 ring-offset-1 ring-blue-500`
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                    <th className="border border-slate-200 dark:border-slate-700 px-2 py-2 w-8 text-center">
                      अ.क्र.
                    </th>
                    <th className="border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-left min-w-[190px] sticky left-0 z-10 bg-slate-100 dark:bg-slate-800">
                      कर्मचाऱ्यांचे नाव
                    </th>
                    {daysArray.map((d) => (
                      <th
                        key={d}
                        className="border border-slate-200 dark:border-slate-700 px-1 py-2 text-center min-w-[30px] tabular-nums font-extrabold"
                      >
                        {d}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeSheet.staff.map((row, idx) => (
                    <tr key={row.id}>
                      <td className="border border-slate-200 dark:border-slate-700 px-1.5 py-1.5 text-center font-bold">
                        {toMarathiNum(idx + 1)}.
                      </td>
                      <td className="border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-left font-extrabold text-slate-900 dark:text-white sticky left-0 z-10 bg-white dark:bg-slate-900">
                        <div>{row.name}</div>
                        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          {row.designation}
                        </div>
                      </td>
                      {daysArray.map((d) => {
                        const val = row.duty?.[String(d)] || '';
                        return (
                          <td
                            key={d}
                            onClick={() => handleCellClick(row.id, d, 'duty')}
                            title={`${row.name} • दि. ${d}: ${val || 'रिकामे'}`}
                            className={`border border-slate-200 dark:border-slate-700 px-0.5 py-1.5 text-center select-none text-[11px] ${dutyCellClass(
                              val
                            )} ${isAdmin ? 'cursor-pointer hover:ring-2 hover:ring-inset hover:ring-blue-500' : ''}`}
                          >
                            {val || '·'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION 3: NIGHT SHIFTS + SHIFT TIMINGS */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white">
                  ३. नाईट शिफ्ट ड्युटी (NIGHT SHIFTS — क्लिक करून A जोडा/काढा)
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  कोणत्याही तारखेवर क्लिक करून प्रत्यक्ष केलेली A-शिफ्ट (बदलीसह) नोंदवा — एकूण संख्या आपोआप मोजली जाते.
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={handleAutoFillNightShifts}
                  className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg"
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>ड्युटी चार्टवरून ऑटो-भरा</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                    <th className="border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-left min-w-[200px] sticky left-0 z-10 bg-slate-100 dark:bg-slate-800">
                      नाईट शिफ्ट ड्युटी
                    </th>
                    {daysArray.map((d) => (
                      <th
                        key={d}
                        className="border border-slate-200 dark:border-slate-700 px-1 py-2 text-center min-w-[28px] tabular-nums font-extrabold"
                      >
                        {d}
                      </th>
                    ))}
                    <th className="border border-slate-200 dark:border-slate-700 px-2 py-2 text-center min-w-[52px] font-black bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200">
                      एकूण
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {activeSheet.staff.map((row, idx) => {
                    const total = countNightShifts(row, totalDays);
                    return (
                      <tr key={row.id}>
                        <td className="border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-left font-extrabold text-slate-900 dark:text-white sticky left-0 z-10 bg-white dark:bg-slate-900">
                          {toMarathiNum(idx + 1, true)}. {row.name}
                        </td>
                        {daysArray.map((d) => {
                          const isA =
                            (row.nightShifts?.[String(d)] || '')
                              .trim()
                              .toUpperCase() === 'A';
                          return (
                            <td
                              key={d}
                              onClick={() =>
                                handleCellClick(row.id, d, 'nightShifts')
                              }
                              className={`border border-slate-200 dark:border-slate-700 px-0.5 py-1.5 text-center select-none font-black ${
                                isA
                                  ? 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-900 dark:text-indigo-200'
                                  : 'bg-white dark:bg-slate-900 text-slate-300 dark:text-slate-700'
                              } ${isAdmin ? 'cursor-pointer hover:ring-2 hover:ring-inset hover:ring-indigo-500' : ''}`}
                            >
                              {isA ? 'A' : '·'}
                            </td>
                          );
                        })}
                        <td className="border border-slate-200 dark:border-slate-700 px-2 py-1.5 text-center font-black text-sm tabular-nums bg-indigo-50/60 dark:bg-indigo-950/30 text-indigo-900 dark:text-indigo-200">
                          {row.hideNightTotal ? (
                            <span
                              title="बाह्यस्त्रोत कर्मचाऱ्यासाठी PDF मध्ये रिकामे ठेवले आहे"
                              className="text-[10px] text-slate-400"
                            >
                              ({total})
                            </span>
                          ) : (
                            total
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Editable Declarations, Shift Timings & Official Footnote */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2">
              <div className="lg:col-span-8 space-y-2.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                    घोषणापत्र ओळ ०१ (Declaration 01)
                  </label>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={activeSheet.declaration1}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        declaration1: e.target.value
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                    घोषणापत्र ओळ ०२ (Declaration 02)
                  </label>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={activeSheet.declaration2}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        declaration2: e.target.value
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                    अधिकृत टीप (Footnote — उदा. क्रीडा स्पर्धा, प्रशिक्षण, बदली आदेश)
                  </label>
                  <textarea
                    rows={2}
                    disabled={!isAdmin}
                    value={activeSheet.note}
                    onChange={(e) =>
                      updateDraft((p) => ({ ...p, note: e.target.value }))
                    }
                    placeholder="टीप : आवश्यक असल्यास कार्यालयीन आदेश / विशेष नोंद येथे लिहा..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Shift Timings Box */}
              <div className="lg:col-span-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-3 space-y-2 text-xs">
                <div className="font-extrabold text-slate-800 dark:text-slate-100">
                  SHIFT TIMING (शिफ्ट वेळापत्रक)
                </div>
                {(['A', 'B', 'C', 'G'] as const).map((code) => (
                  <div key={code} className="flex items-center gap-2">
                    <span className="w-20 font-extrabold text-slate-700 dark:text-slate-200 shrink-0">
                      {code} - SHIFT
                    </span>
                    <input
                      type="text"
                      disabled={!isAdmin}
                      value={activeSheet.shiftTimings[code]}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          shiftTimings: {
                            ...p.shiftTimings,
                            [code]: e.target.value
                          }
                        }))
                      }
                      className="flex-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                ))}

                {isAdmin && sheetExistsInStore && selectedYm !== '2026-11' && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                    {!confirmDeleteMonth ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteMonth(true)}
                        className="text-[11px] font-bold text-rose-600 hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>हा महिना ({selectedYm}) डिलीट करा</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-rose-600">
                          नक्की डिलीट?
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteMonth(selectedYm);
                            setConfirmDeleteMonth(false);
                            setSelectedYm('2026-11');
                          }}
                          className="px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-bold"
                        >
                          होय
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteMonth(false)}
                          className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-[11px] font-bold"
                        >
                          नाही
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Sticky Save Bar when Dirty */}
          {isAdmin && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl px-4 py-3">
              <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                {dirty
                  ? 'तुम्ही बदल केले आहेत — क्लाउडवर सेव्ह करण्यासाठी उजवीकडील "बदल सेव्ह करा" दाबा.'
                  : 'सर्व नोंदी अद्ययावत आहेत. अधिकृत MSEDCL PDF साठी "PDF डाउनलोड / प्रिंट (A4)" दाबा.'}
              </div>
              <div className="flex items-center gap-2">
                {dirty && (
                  <button
                    type="button"
                    onClick={handleSave}
                    className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl shadow-sm"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>बदल सेव्ह करा</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewTab('pdf')}
                  className="inline-flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white text-xs font-bold px-3.5 py-2 rounded-xl"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>PDF प्रिव्ह्यू पहा</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== OFFICIAL A4 LANDSCAPE MSEDCL PRINT / PDF SHEET ==================== */}
      <div
        id="attendancePrintArea"
        className={`att-sheet-wrap shadow-sm ${
          viewTab === 'pdf' ? 'block' : 'hidden'
        }`}
      >
        <div className="min-w-[1040px] print:min-w-0">
          <table className="att-sheet">
            <colgroup>
              <col style={{ width: '2.4%' }} />
              <col style={{ width: '13.4%' }} />
              <col style={{ width: '6.0%' }} />
              {daysArray.map((d) => (
                <col
                  key={d}
                  style={{ width: `${(60.2 / totalDays).toFixed(3)}%` }}
                />
              ))}
              <col style={{ width: '3.6%' }} />
              <col style={{ width: '3.6%' }} />
              <col style={{ width: '3.6%' }} />
              <col style={{ width: '3.6%' }} />
              <col style={{ width: '3.6%' }} />
            </colgroup>

            <tbody>
              {/* Row 1: Substation Title */}
              <tr>
                <td
                  colSpan={3 + totalDays + 5}
                  className="att-title-main font-black text-base py-1"
                >
                  {activeSheet.headerTitle}
                </td>
              </tr>

              {/* Row 2: Company Name + Date Range */}
              <tr>
                <td
                  colSpan={3 + totalDays}
                  className="att-title-sub font-black text-xs py-1"
                >
                  {activeSheet.companyName}
                </td>
                <td colSpan={5} className="font-black text-[10px] py-1">
                  {formatYmDateRange(selectedYm)}
                </td>
              </tr>

              {/* Row 3-5: Legend Header + Leave Summary Headers */}
              <tr>
                <td rowSpan={3} className="font-extrabold">
                  अ.क्र.
                </td>
                <td rowSpan={3} className="font-extrabold">
                  कर्मचाऱ्यांचे नाव
                </td>
                <td colSpan={4} className="font-bold text-left px-1">
                  ह- हजर
                </td>
                <td
                  colSpan={Math.max(10, totalDays - 11)}
                  className="font-extrabold"
                >
                  सुचना - हजेरी पत्रकावर खुण करताना संक्षिप्त रूप वापरावे
                </td>
                <td colSpan={8} className="font-bold text-left px-1">
                  नि.र.- नियमित रजा
                </td>
                <td rowSpan={3} className="font-bold leading-tight text-[8.5px]">
                  या महिन्यात घेतलेली नि. रजा
                </td>
                <td rowSpan={3} className="font-bold leading-tight text-[8.5px]">
                  आधी घेतलेली नि. रजा
                </td>
                <td rowSpan={3} className="font-bold leading-tight text-[8.5px]">
                  एकूण घेतलेली नि. रजा
                </td>
                <td rowSpan={3} className="font-bold leading-tight text-[8.5px]">
                  एकूण घेतलेली सार्वजनिक सुट्टी
                </td>
                <td rowSpan={3} className="font-bold text-[9px]">
                  शेरा
                </td>
              </tr>

              <tr>
                <td colSpan={6} className="font-bold text-left px-1">
                  गै.ह. - गैर हजर
                </td>
                <td
                  colSpan={Math.max(8, totalDays - 13)}
                  className="font-bold"
                >
                  सा.सु.- सार्वजनिक सुट्टी
                </td>
                <td colSpan={8} className="font-bold text-left px-1">
                  आ.सु.- आठवड्याची सुट्टी
                </td>
              </tr>

              <tr>
                <td className="font-extrabold">हुद्दा</td>
                {daysArray.map((d) => (
                  <td key={d} className="font-extrabold tabular-nums">
                    {d}
                  </td>
                ))}
              </tr>

              {/* Section 1: Attendance Rows */}
              {activeSheet.staff.map((row, idx) => {
                const runs = buildAttendancePrintRuns(
                  row.attendance || {},
                  totalDays
                );
                return (
                  <tr key={`att_${row.id}`}>
                    <td className="font-bold align-top pt-1">
                      {toMarathiNum(idx + 1)}.
                    </td>
                    <td className="text-left font-extrabold px-1 py-1 leading-snug">
                      <div>{row.name}</div>
                      {row.cpfNo && (
                        <div className="text-[8.5px] font-bold">
                          ({row.cpfNo})
                        </div>
                      )}
                    </td>
                    <td className="font-bold leading-tight px-0.5">
                      {row.designation}
                    </td>

                    {runs.map((run) => {
                      const upper = run.value.toUpperCase();
                      return (
                        <td
                          key={`${row.id}_a_${run.startDay}`}
                          colSpan={run.span}
                          className={`font-extrabold ${
                            run.isMergedSpecial ? 'text-sm tracking-wide' : ''
                          }`}
                        >
                          {upper === 'OFF' ? (
                            <span className="att-off-vert">OFF</span>
                          ) : (
                            run.value
                          )}
                        </td>
                      );
                    })}

                    <td className="font-bold">{row.leaveThisMonth}</td>
                    <td className="font-bold">{row.leaveBefore}</td>
                    <td className="font-extrabold">{row.leaveTotal}</td>
                    <td className="font-bold">{row.publicHolidays}</td>
                    <td className="font-bold text-left px-0.5">{row.remark}</td>
                  </tr>
                );
              })}

              {/* Section 2: DUTY CHART Banner */}
              <tr>
                <td
                  colSpan={3 + totalDays + 5}
                  className="att-section-banner font-black text-base tracking-wider py-1.5"
                >
                  DUTY CHART
                </td>
              </tr>

              {/* Duty Chart Rows */}
              {activeSheet.staff.map((row, idx) => (
                <tr key={`duty_${row.id}`}>
                  <td className="font-bold align-top pt-1">
                    {toMarathiNum(idx + 1)}.
                  </td>
                  <td className="text-left font-extrabold px-1 py-1 leading-snug">
                    <div>{row.name}</div>
                    {row.cpfNo && (
                      <div className="text-[8.5px] font-bold">
                        ({row.cpfNo})
                      </div>
                    )}
                  </td>
                  <td className="font-bold leading-tight px-0.5">
                    {row.designation}
                  </td>
                  {daysArray.map((d) => {
                    const val = (row.duty?.[String(d)] || '').trim();
                    const upper = val.toUpperCase();
                    return (
                      <td
                        key={`${row.id}_d_${d}`}
                        className="font-extrabold"
                      >
                        {upper === 'OFF' ? (
                          <span className="att-off-vert">OFF</span>
                        ) : (
                          val
                        )}
                      </td>
                    );
                  })}
                  <td />
                  <td />
                  <td />
                  <td />
                  <td />
                </tr>
              ))}

              {/* Declarations 01 & 02 */}
              <tr>
                <td
                  colSpan={3 + totalDays}
                  className="text-left font-extrabold px-2 py-1"
                >
                  {activeSheet.declaration1}
                </td>
                <td />
                <td />
                <td />
                <td />
                <td />
              </tr>
              <tr>
                <td
                  colSpan={3 + totalDays}
                  className="text-left font-extrabold px-2 py-1"
                >
                  {activeSheet.declaration2}
                </td>
                <td />
                <td />
                <td />
                <td />
                <td />
              </tr>

              {/* Section 3: NIGHT SHIFTS Banner */}
              <tr>
                <td
                  colSpan={3 + totalDays + 5}
                  className="att-section-banner font-black text-base tracking-wider py-1.5"
                >
                  NIGHT SHIFTS
                </td>
              </tr>

              {/* Night Shifts Header Row */}
              <tr>
                <td colSpan={3} className="text-left font-black px-2 py-1">
                  नाईट शिफ्ट ड्युटी
                </td>
                {daysArray.map((d) => (
                  <td key={`nh_${d}`} className="font-bold text-[8.5px] opacity-0">
                    {d}
                  </td>
                ))}
                <td className="font-black" />
                <td colSpan={2} className="font-black text-left px-1 text-[9px]">
                  SHIFT TIMING
                </td>
                <td colSpan={2} className="font-black text-[9px]" />
              </tr>

              {/* Night Shifts Staff Rows + Shift Timing Table on Right */}
              {nightRowsForPrint.map((row, idx) => {
                const total = countNightShifts(row, totalDays);
                const timing = shiftTimingRows[idx];
                return (
                  <tr key={`ns_${row.id}`}>
                    <td
                      colSpan={3}
                      className="text-left font-extrabold px-1.5 py-1"
                    >
                      {row.name
                        ? `${toMarathiNum(idx + 1, true)}. ${row.name}`
                        : ''}
                    </td>
                    {daysArray.map((d) => {
                      const val = (row.nightShifts?.[String(d)] || '')
                        .trim()
                        .toUpperCase();
                      return (
                        <td
                          key={`${row.id}_n_${d}`}
                          className="font-extrabold"
                        >
                          {val === 'A' ? 'A' : ''}
                        </td>
                      );
                    })}
                    <td className="font-black text-[11px] tabular-nums">
                      {row.name && !row.hideNightTotal ? total : ''}
                    </td>
                    <td
                      colSpan={2}
                      className="text-left font-extrabold px-1 text-[9px]"
                    >
                      {timing ? timing.label : ''}
                    </td>
                    <td colSpan={2} className="font-extrabold text-[9px]">
                      {timing ? timing.time : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Official Footnote below table */}
          {activeSheet.note.trim() && (
            <div className="att-note-box mt-3 text-left text-[11px] font-extrabold leading-relaxed text-black px-1">
              {activeSheet.note}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
