import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudUpload,
  Database,
  Download,
  ExternalLink,
  Lock,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Share2,
  Trash2,
  X
} from 'lucide-react';
import { FaultRecord, MinMaxItemEntry, SubstationRecord } from '../../types/portal';
import { DL_METERS, getTodayStr, MM_ITEMS } from '../../data/sartodiMasterData';
import { OCT_2026_INTR_BREAKDOWN } from '../../data/oct2026DataSeed';
import {
  computeDailyLossDay,
  computeLossMonthSummary,
  computeMinMaxMonthStats,
  computeMonthlyInterruptions,
  dmyFull,
  dmyShort,
  fmtNum,
  formatYmTitle,
  pad2,
  ymd
} from '../../utils/portalStorage';
import {
  buildMonthlyLossSheetData,
  downloadLossSheetPdf,
  shareLossSheetPdf
} from '../../utils/lossSheetPdf';
import { OfficialLossSheetTable } from './OfficialLossSheetTable';
import { Time24Input } from './Time24Input';

// Exclude 33 K.V. INCOMMER (A) from Daily Min-Max Entry, Daily Min-Max PDF, and Monthly Min-Max Report
// (Only 33 K.V. INCOMMER VOLTAGE (kV) is recorded in Sartodi Min-Max sheets)
const MINMAX_REPORT_ITEMS = MM_ITEMS.filter((it) => it.id !== 'inc33');

export type MmReportSheetId =
  | 'daily'
  | 'minmax'
  | 'msedcl'
  | 'intr'
  | 'lossm'
  | 'lossd'
  | 'faults';

export const ALL_MM_SHEETS: MmReportSheetId[] = [
  'daily',
  'minmax',
  'msedcl',
  'intr',
  'lossm',
  'lossd',
  'faults'
];

const SHEET_OPTIONS: { id: MmReportSheetId; label: string }[] = [
  { id: 'daily', label: 'रोजचे Min-Max तक्ता' },
  { id: 'minmax', label: 'Min-Max Report' },
  { id: 'msedcl', label: 'Monthly Interruption Report (MSEDCL)' },
  { id: 'intr', label: 'Interruption Report (T/P H/T S/D B/D L/S)' },
  { id: 'lossm', label: 'Substation Loss Calculation (मासिक)' },
  { id: 'lossd', label: 'रोजचा Loss तक्ता' },
  { id: 'faults', label: 'यंत्रसामग्री बिघाड नोंद' }
];

const FAULT_EQUIP_OPTIONS = [
  'Power T/F No. 1',
  'Power T/F No. 2',
  '33 kV CT',
  '33 kV PT',
  '33 kV HV Breaker T/F-1',
  '33 kV HV Breaker T/F-2',
  '33 kV Isolator / Lightning Arrester',
  '11 kV VCB - Incomer LV-1',
  '11 kV VCB - Incomer LV-2',
  '11 kV VCB - 205 Saphala',
  '11 kV VCB - 204 DFCC Railway',
  '11 kV VCB - 203 Navghar',
  '11 kV VCB - 201 Pargaon',
  '11 kV CT / PT',
  'Protection Relay',
  'Energy Meter (SECURE)',
  '110V DC Battery Bank',
  'Battery Charger',
  'Control / Relay Panel',
  'Substation T/F (LT Supply)',
  'इतर'
];

const FAULT_STATUS_OPTIONS = [
  'बिघाड (Open)',
  'दुरुस्ती सुरू',
  'दुरुस्त झाले',
  'बदलले (Replaced)'
];

function isFaultOpenStatus(status: string): boolean {
  return (
    status === 'बिघाड (Open)' ||
    status === 'दुरुस्ती सुरू' ||
    status === 'प्रलंबित'
  );
}

function triggerMmPrint() {
  document.body.classList.add('print-mm');
  const done = () => {
    document.body.classList.remove('print-mm');
    window.removeEventListener('afterprint', done);
  };
  window.addEventListener('afterprint', done);
  window.print();
}

// ==================== MODULE 11: MIN-MAX & OFFICIAL 7-SHEET PDF ====================
interface MinMaxReportViewProps {
  sub: SubstationRecord;
  isAdmin: boolean;
  canDownloadPdf: boolean;
  onPdfLocked: () => void;
  initialTab?: 'entry' | 'pdf';
  initialYm?: string;
  initialSheets?: MmReportSheetId[];
  onBack: () => void;
  onUpdateMinMax: (
    date: string,
    itemId: string,
    field: 'mx' | 'mxT' | 'mn' | 'mnT',
    value: string
  ) => void;
  onSaveMinMaxDay: (
    date: string,
    dayRec: Record<string, MinMaxItemEntry>
  ) => void;
  onClearMinMaxDay: (date: string) => void;
  cloudSynced?: boolean;
  onSyncMinMaxToCloud?: () => void;
}

export const MinMaxReportView: React.FC<MinMaxReportViewProps> = ({
  sub,
  isAdmin,
  canDownloadPdf,
  onPdfLocked,
  initialTab = 'entry',
  initialYm,
  initialSheets,
  onBack,
  onUpdateMinMax,
  onSaveMinMaxDay,
  onClearMinMaxDay,
  cloudSynced = false,
  onSyncMinMaxToCloud
}) => {
  const [tab, setTab] = useState<'entry' | 'pdf'>(initialTab);
  const [curDate, setCurDate] = useState(getTodayStr());
  const [ym, setYm] = useState(initialYm || getTodayStr().slice(0, 7));
  const [sheets, setSheets] = useState<MmReportSheetId[]>(
    initialSheets && initialSheets.length > 0 ? initialSheets : ALL_MM_SHEETS
  );
  const [confirmClearDay, setConfirmClearDay] = useState(false);

  // Admin quick Date/Time editor in Tab 2 (works for both live & historical months)
  const [showQuickDtEditor, setShowQuickDtEditor] = useState(false);
  const [editItemId, setEditItemId] = useState<string>(MINMAX_REPORT_ITEMS[0].id);
  const [editMaxVal, setEditMaxVal] = useState<string>('');
  const [editMaxDate, setEditMaxDate] = useState<string>('');
  const [editMaxTime, setEditMaxTime] = useState<string>('');
  const [editMinVal, setEditMinVal] = useState<string>('');
  const [editMinDate, setEditMinDate] = useState<string>('');
  const [editMinTime, setEditMinTime] = useState<string>('');
  const [quickSaveMsg, setQuickSaveMsg] = useState<string>('');
  const [lossShareNote, setLossShareNote] = useState<string>('');
  const [lossSharingBusy, setLossSharingBusy] = useState<boolean>(false);

  const getNowHm = () => {
    const d = new Date();
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  };

  const toggleSheet = (id: MmReportSheetId) => {
    setSheets((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const shiftDate = (days: number) => {
    const d = new Date(`${curDate}T00:00:00`);
    d.setDate(d.getDate() + days);
    setCurDate(ymd(d));
    setConfirmClearDay(false);
  };

  const shiftMonth = (delta: number) => {
    const [y0, m0] = ym.split('-').map(Number);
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
    setYm(`${y}-${pad2(m)}`);
    setShowQuickDtEditor(false);
    setQuickSaveMsg('');
  };

  const cloneMinMaxDay = (
    src?: Record<string, MinMaxItemEntry>
  ): Record<string, MinMaxItemEntry> => {
    const out: Record<string, MinMaxItemEntry> = {};
    if (!src) return out;
    Object.entries(src).forEach(([k, v]) => {
      if (v && typeof v === 'object') out[k] = { ...v };
    });
    return out;
  };

  // Local draft state for Tab 1 — saves only when Save button is clicked
  const [draftDayRec, setDraftDayRec] = useState<Record<string, MinMaxItemEntry>>(() =>
    cloneMinMaxDay(sub.minmax?.[getTodayStr()])
  );
  const [isDayDirty, setIsDayDirty] = useState(false);

  useEffect(() => {
    setDraftDayRec(cloneMinMaxDay(sub.minmax?.[curDate]));
    setIsDayDirty(false);
  }, [curDate, sub.minmax]);

  const updateDraftMinMax = (
    itemId: string,
    field: 'mx' | 'mxT' | 'mn' | 'mnT',
    value: string
  ) => {
    setDraftDayRec((prev) => {
      const next = { ...prev };
      const itemObj: MinMaxItemEntry = { ...(next[itemId] || {}) };
      if (value.trim() === '') {
        delete itemObj[field];
      } else {
        itemObj[field] = value;
      }
      if (Object.keys(itemObj).length === 0) {
        delete next[itemId];
      } else {
        next[itemId] = itemObj;
      }
      return next;
    });
    setIsDayDirty(true);
  };

  const handleSaveMinMaxDraft = () => {
    if (!isAdmin) return;
    const cleaned: Record<string, MinMaxItemEntry> = {};
    Object.entries(draftDayRec).forEach(([itemId, entry]) => {
      const cleanEntry: MinMaxItemEntry = {};
      (['mx', 'mxT', 'mn', 'mnT'] as const).forEach((f) => {
        const val = entry[f]?.trim();
        if (val) cleanEntry[f] = val;
      });
      if (Object.keys(cleanEntry).length > 0) {
        cleaned[itemId] = cleanEntry;
      }
    });
    onSaveMinMaxDay(curDate, cleaned);
    setIsDayDirty(false);
  };

  const handleDiscardMinMaxDraft = () => {
    setDraftDayRec(cloneMinMaxDay(sub.minmax?.[curDate]));
    setIsDayDirty(false);
  };

  const dayRec = draftDayRec;
  const rawMmStats = computeMinMaxMonthStats(sub, ym);
  const rawIntr = computeMonthlyInterruptions(sub, ym);
  const lossMonth = computeLossMonthSummary(sub, ym);
  const titleMonth = formatYmTitle(ym);

  const [yNum, mNum] = ym.split('-').map(Number);
  const mIdx = mNum - 1;
  const daysInMonth = new Date(yNum, mNum, 0).getDate();

  // Historical monthly fallback (Jan 2024+ from sub.monthlySummary & sub.lossHistory)
  const histMsRows = (sub.monthlySummary || []).filter(
    (r) => r.year === yNum && r.monthIdx === mIdx
  );
  const histLossRow = (sub.lossHistory || []).find(
    (l) => l.year === yNum && l.monthIdx === mIdx
  );
  const histDrivePdfId = histMsRows.find((r) => r.drivePdfId)?.drivePdfId || '';
  const histByIdx = new Map(histMsRows.map((r) => [r.feederIdx, r]));

  const hasDailyMm = Object.values(rawMmStats).some((s) => s.mx !== null || s.mn !== null);
  const hasDailyTrips = Object.values(rawIntr).some((b) => b.any > 0);
  const lossN = lossMonth.full.length;

  const usingHistoricalMm = !hasDailyMm && histMsRows.length > 0;
  const usingHistoricalIntr = !hasDailyTrips && histMsRows.length > 0;
  const usingHistoricalLoss = lossN === 0 && Boolean(histLossRow);
  const usingAnyHistorical = usingHistoricalMm || usingHistoricalIntr || usingHistoricalLoss;

  // Merge daily Min-Max with historical monthlySummary fallback
  const mmKeyToFeederIdx: Record<string, number> = {
    inc33: 0,
    tf1: 1,
    tf2: 2,
    hvtot: 3,
    saphala: 4,
    dfcc: 5,
    pargaon: 6,
    navghar: 7
  };
  const mmStats: Record<
    string,
    { mx: number | null; mxD: string; mxT: string; mn: number | null; mnD: string; mnT: string }
  > = { ...rawMmStats };

  if (histMsRows.length > 0) {
    Object.entries(mmKeyToFeederIdx).forEach(([key, fIdx]) => {
      const cur = mmStats[key];
      const hRow = histByIdx.get(fIdx);
      if (hRow && (!cur || (cur.mx === null && cur.mn === null))) {
        mmStats[key] = {
          mx: hRow.maxLoad > 0 ? hRow.maxLoad : null,
          mxD: hRow.maxLoadDate || '',
          mxT: hRow.maxLoadTime || '',
          mn: hRow.minLoad > 0 ? hRow.minLoad : null,
          mnD: hRow.minLoadDate || '',
          mnT: hRow.minLoadTime || ''
        };
      } else if (hRow && cur) {
        mmStats[key] = {
          ...cur,
          mxD: cur.mxD || hRow.maxLoadDate || '',
          mxT: cur.mxT || hRow.maxLoadTime || '',
          mnD: cur.mnD || hRow.minLoadDate || '',
          mnT: cur.mnT || hRow.minLoadTime || ''
        };
      }
    });
    // 33 kV Incomer Voltage from feederIdx 0 (33 KV INCOMMER holds 33 kV voltage)
    const curVolt33 = mmStats.volt33;
    const v33Row = histByIdx.get(0);
    if (v33Row && (!curVolt33 || (curVolt33.mx === null && curVolt33.mn === null))) {
      mmStats.volt33 = {
        mx: v33Row.maxVolt > 0 ? v33Row.maxVolt : null,
        mxD: v33Row.maxVoltDate || '',
        mxT: v33Row.maxVoltTime || '',
        mn: v33Row.minVolt > 0 ? v33Row.minVolt : null,
        mnD: v33Row.minVoltDate || '',
        mnT: v33Row.minVoltTime || ''
      };
    } else if (v33Row && curVolt33) {
      mmStats.volt33 = {
        ...curVolt33,
        mxD: curVolt33.mxD || v33Row.maxVoltDate || '',
        mxT: curVolt33.mxT || v33Row.maxVoltTime || '',
        mnD: curVolt33.mnD || v33Row.minVoltDate || '',
        mnT: curVolt33.mnT || v33Row.minVoltTime || ''
      };
    }
    // 11 kV Voltage from feederIdx 4 (11 kV Saphala Feeder holds 11 kV bus voltage)
    const curVolt = mmStats.volt;
    const v11Row = histByIdx.get(4);
    if (v11Row && (!curVolt || (curVolt.mx === null && curVolt.mn === null))) {
      mmStats.volt = {
        mx: v11Row.maxVolt > 0 ? v11Row.maxVolt : null,
        mxD: v11Row.maxVoltDate || '',
        mxT: v11Row.maxVoltTime || '',
        mn: v11Row.minVolt > 0 ? v11Row.minVolt : null,
        mnD: v11Row.minVoltDate || '',
        mnT: v11Row.minVoltTime || ''
      };
    } else if (v11Row && curVolt) {
      mmStats.volt = {
        ...curVolt,
        mxD: curVolt.mxD || v11Row.maxVoltDate || '',
        mxT: curVolt.mxT || v11Row.maxVoltTime || '',
        mnD: curVolt.mnD || v11Row.minVoltDate || '',
        mnT: curVolt.mnT || v11Row.minVoltTime || ''
      };
    }
  }

  const loadQuickEditorItem = (itemId: string) => {
    setEditItemId(itemId);
    const st = mmStats[itemId];
    const defaultDate = `${ym}-01`;
    setEditMaxVal(st?.mx !== null && st?.mx !== undefined ? String(st.mx) : '');
    setEditMaxDate(st?.mxD || defaultDate);
    setEditMaxTime(st?.mxT || '');
    setEditMinVal(st?.mn !== null && st?.mn !== undefined ? String(st.mn) : '');
    setEditMinDate(st?.mnD || defaultDate);
    setEditMinTime(st?.mnT || '');
    setQuickSaveMsg('');
  };

  const handleQuickSaveDateTime = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    const fallbackDate = `${ym}-01`;
    const mxDate = editMaxDate && editMaxDate.startsWith(ym) ? editMaxDate : fallbackDate;
    const mnDate = editMinDate && editMinDate.startsWith(ym) ? editMinDate : fallbackDate;

    if (editMaxVal.trim() !== '' || editMaxTime.trim() !== '') {
      if (editMaxVal.trim() !== '') {
        onUpdateMinMax(mxDate, editItemId, 'mx', editMaxVal.trim());
      }
      onUpdateMinMax(mxDate, editItemId, 'mxT', editMaxTime.trim());
    }
    if (editMinVal.trim() !== '' || editMinTime.trim() !== '') {
      if (editMinVal.trim() !== '') {
        onUpdateMinMax(mnDate, editItemId, 'mn', editMinVal.trim());
      }
      onUpdateMinMax(mnDate, editItemId, 'mnT', editMinTime.trim());
    }
    const itemName = MINMAX_REPORT_ITEMS.find((x) => x.id === editItemId)?.name || editItemId;
    setQuickSaveMsg(`✅ ${itemName} साठी दिनांक व वेळ जतन झाली! खालील PDF प्रिव्ह्यूमध्ये त्वरित अपडेट झाले आहे.`);
  };

  const filledTimesTodayCount = MINMAX_REPORT_ITEMS.reduce((acc, it) => {
    const r = dayRec[it.id];
    return acc + (r?.mxT || r?.mnT ? 1 : 0);
  }, 0);

  // Merge daily Interruptions with historical monthlySummary fallback
  const intr = { ...rawIntr };
  const histIntrTotals: Record<string, { n: number; m: number }> = {};
  if (usingHistoricalIntr) {
    Object.entries(mmKeyToFeederIdx).forEach(([key, fIdx]) => {
      if (ym === '2026-10' && sub.id === 'sub_284619' && OCT_2026_INTR_BREAKDOWN[key]) {
        const b = OCT_2026_INTR_BREAKDOWN[key];
        intr[key] = {
          TP: b.TP,
          HT: b.HT,
          SD: b.SD,
          BD: b.BD,
          LS: b.LS,
          PL: b.PL,
          any: b.any
        };
        histIntrTotals[key] = { n: b.any, m: b.totalMin };
        return;
      }
      const hRow = histByIdx.get(fIdx);
      if (!hRow) return;
      const totN =
        hRow.totalTripping ||
        (hRow.tp || 0) + (hRow.ht || 0) + (hRow.sd || 0) + (hRow.bd || 0) + (hRow.ls || 0);
      intr[key] = {
        TP: { n: hRow.tp || 0, m: 0 },
        HT: { n: hRow.ht || 0, m: 0 },
        SD: { n: hRow.sd || 0, m: 0 },
        BD: { n: hRow.bd || 0, m: 0 },
        LS: { n: hRow.ls || 0, m: 0 },
        PL: { n: 0, m: 0 },
        any: totN
      };
      histIntrTotals[key] = { n: totN, m: hRow.durationMin || 0 };
    });
  }

  // Sheet 3 (MSEDCL Official Monthly Interruption Report) order & rules
  const msedclAlways = new Set(['inc33', 'saphala', 'dfcc', 'pargaon', 'navghar']);
  const msedclOrder: [string, string][] = [
    ['inc33', '33 KV INCOMMER'],
    ['volt33', '33 K.V. INCOMMER VOLTAGE'],
    ['tf1', 'POWER T/F NO.1'],
    ['tf2', 'POWER T/F NO. 2'],
    ['hvtot', 'TOTAL H. V. LOAD'],
    ['lv1', 'INCOMMER L.V. NO.1'],
    ['lv2', 'INCOMMER L.V. NO. 2'],
    ['saphala', '11 K.V. SAPHALA FEEDER'],
    ['dfcc', '11 K.V.DFCC RAILWAY FEEDER'],
    ['pargaon', '11 K.V. PARGAON FEEDER'],
    ['navghar', '11 K.V. NAVGHAR FEEDER'],
    ['volt', '11 K.V. VOLTAGE'],
    ['sstot', 'TOTAL SUBSTATION LOAD']
  ];
  const msedclTypes: ('BD' | 'SD' | 'TP' | 'HT' | 'LS' | 'PL')[] = [
    'BD',
    'SD',
    'TP',
    'HT',
    'LS',
    'PL'
  ];

  // Sheet 4 (Colored Interruption Report) helper
  const calcIntrTotal = (k: string): [number, number] => {
    if (usingHistoricalIntr && histIntrTotals[k]) {
      return [histIntrTotals[k].n, histIntrTotals[k].m];
    }
    const d = intr[k];
    if (!d) return [0, 0];
    let n = 0;
    let m = 0;
    (['TP', 'HT', 'SD', 'BD', 'LS', 'PL'] as const).forEach((t) => {
      n += d[t].n;
      m += d[t].m;
    });
    return [n, m];
  };

  // Sheet 5 (Substation Loss Monthly) unified official sheet data
  const monthlyLossSheetData = buildMonthlyLossSheetData(sub, ym, histLossRow);

  const handleDownloadMonthlyLossPdf = () => {
    if (!canDownloadPdf) {
      onPdfLocked();
      return;
    }
    const filename = downloadLossSheetPdf(monthlyLossSheetData);
    setLossShareNote(`✅ ${filename} डाउनलोड झाले!`);
  };

  const handleShareMonthlyLossPdf = async () => {
    if (!canDownloadPdf) {
      onPdfLocked();
      return;
    }
    setLossSharingBusy(true);
    try {
      const res = await shareLossSheetPdf(monthlyLossSheetData);
      if (res.status === 'shared') {
        setLossShareNote(`✅ ${res.filename} शेअर झाले!`);
      } else if (res.status === 'downloaded-copied') {
        setLossShareNote(`✅ ${res.filename} डाउनलोड झाले व WhatsApp सारांश कॉपी झाला!`);
      }
    } finally {
      setLossSharingBusy(false);
    }
  };

  // Sheet 6 (Daily Loss Register) short labels
  const shortMeterName = (name: string) =>
    name
      .replace('POWER ', '')
      .replace('11 K.V. ', '')
      .replace(' (33 kV)', '');

  // Sheet 7 (Faults Report) filtered list matching index_1.html
  const reportFaults = (sub.faults || [])
    .filter(
      (f) =>
        (f.date || '').startsWith(ym) ||
        (f.restored || '').startsWith(ym) ||
        (isFaultOpenStatus(f.status) && (f.date || '') < `${ym}-32`)
    )
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  const orderedSelectedSheets = ALL_MM_SHEETS.filter((id) =>
    sheets.includes(id)
  );

  const stationFullTitle =
    sub.id === 'sub_284619'
      ? '33/11 K.V. SARTODI SUBSTATION SAPHALA'
      : sub.name.toUpperCase();
  const stationMsedclTitle =
    sub.id === 'sub_284619'
      ? '33/11 K.V. SARTODI SUBSTATION'
      : sub.name.toUpperCase();

  return (
    <section id="view-mmreport" className="space-y-4">
      {/* Header Bar (No Print) */}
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
              दैनिक Min-Max नोंद व मासिक रिपोर्ट PDF
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              रोजचे MAX/MIN व वेळ टाका — महिन्याच्या शेवटी Min-Max, Interruption, Loss व बिघाड सर्व अधिकृत PDF आपोआप तयार होतील.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('entry')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              tab === 'entry'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            📝 रोजची नोंद
          </button>
          <button
            type="button"
            onClick={() => setTab('pdf')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              tab === 'pdf'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            🖨️ मासिक रिपोर्ट व PDF
          </button>
        </div>
      </div>

      {/* ==================== TAB 1: DAILY MIN-MAX ENTRY ==================== */}
      {tab === 'entry' ? (
        <div id="mmDayWrap" className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2.5 shadow-sm">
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
                    {dmyFull(curDate)} ची Min-Max नोंद काढायची?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearMinMaxDay(curDate);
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

          {/* Data Storage & Cloud Save Assurance Banner + Quick Day Jump Bar */}
          <div className="bg-emerald-50/75 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/80 rounded-2xl p-3 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-start gap-2 text-emerald-950 dark:text-emerald-200">
                <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-extrabold">
                    डेटा सुरक्षितता: घड्याळाद्वारे वेळ निवड व सेव्ह बटण दाबल्यावर Firebase क्लाउड सिंक
                  </div>
                  <div className="text-[11px] text-emerald-800 dark:text-emerald-300">
                    नोंदी भरून खालील <strong>मिन-मॅक्स सेव्ह करा</strong> बटण दाबल्यावर डेटा <strong>Firebase Cloud ({`substations/${sub.id}/records/minmax`})</strong> व या डिव्हाइसवर सुरक्षित सेव्ह होतो.
                  </div>
                </div>
              </div>

              {isAdmin && onSyncMinMaxToCloud && (
                <button
                  type="button"
                  onClick={onSyncMinMaxToCloud}
                  className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-3 py-1.5 rounded-lg shadow-sm whitespace-nowrap"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span>{cloudSynced ? 'क्लाउडवर सेव्ह / सिंक करा' : 'क्लाउड सिंक (लॉगिन आवश्यक)'}</span>
                </button>
              )}
            </div>

            {(() => {
              const curYm = curDate.slice(0, 7);
              const [cy, cm] = curYm.split('-').map(Number);
              const totalDays = new Date(cy, cm, 0).getDate();
              const savedCount = Array.from({ length: totalDays }, (_, idx) => {
                const k = `${curYm}-${pad2(idx + 1)}`;
                const rec = sub.minmax?.[k];
                return rec && Object.keys(rec).length > 0 ? 1 : 0;
              }).reduce<number>((a, b) => a + b, 0);

              return (
                <div className="pt-2 border-t border-emerald-200/80 dark:border-emerald-800/60">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    <span>
                      📅 {formatYmTitle(curYm)} मधील नोंदी: <strong className="text-emerald-700 dark:text-emerald-300">{savedCount}/{totalDays} दिवस सेव्ह</strong> (तारखेवर क्लिक करून त्वरित पहा/संपादित करा)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {Array.from({ length: totalDays }, (_, idx) => {
                      const dNum = idx + 1;
                      const dKey = `${curYm}-${pad2(dNum)}`;
                      const rec = sub.minmax?.[dKey];
                      const hasData = Boolean(rec && Object.keys(rec).length > 0);
                      const isSel = dKey === curDate;
                      return (
                        <button
                          key={dKey}
                          type="button"
                          onClick={() => {
                            setCurDate(dKey);
                            setConfirmClearDay(false);
                          }}
                          className={`min-w-[28px] px-1.5 py-1 rounded-md text-[11px] font-extrabold tabular-nums transition-colors ${
                            isSel
                              ? 'bg-blue-600 text-white ring-2 ring-blue-400'
                              : hasData
                              ? 'bg-emerald-600/15 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-400/60 hover:bg-emerald-600/25'
                              : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {pad2(dNum)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            {/* Selected Date, Time Info & Explicit Save Strip */}
            <div className="px-4 py-2.5 bg-blue-50/80 dark:bg-blue-950/40 border-b border-blue-200 dark:border-blue-900/70 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 font-extrabold text-blue-900 dark:text-blue-200">
                  <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>नोंदीचा दिनांक: {dmyFull(curDate)}</span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>
                    घड्याळ वेळ नोंद: {filledTimesTodayCount}/{MINMAX_REPORT_ITEMS.length} (२४ तास घड्याळ — 00 ते 24 HRS)
                  </span>
                </div>
              </div>

              {isAdmin && (
                <div className="flex flex-wrap items-center gap-2">
                  {isDayDirty && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 px-2 py-1 rounded-lg">
                      ● न सेव्ह केलेले बदल
                    </span>
                  )}
                  {isDayDirty && (
                    <button
                      type="button"
                      onClick={handleDiscardMinMaxDraft}
                      className="inline-flex items-center gap-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold px-2.5 py-1.5 rounded-lg"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> रद्द करा
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveMinMaxDraft}
                    className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-4 py-1.5 rounded-lg shadow-sm transition-colors ${
                      isDayDirty
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-300 dark:ring-emerald-800'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    <Save className="w-3.5 h-3.5" /> मिन-मॅक्स सेव्ह करा
                  </button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
                  <tr>
                    <th className="px-3 py-2.5">दिनांक</th>
                    <th className="px-3 py-2.5">फिडर / आयटम</th>
                    <th className="px-3 py-2.5">MAX</th>
                    <th className="px-3 py-2.5">MAX वेळ (घड्याळ)</th>
                    <th className="px-3 py-2.5">MIN</th>
                    <th className="px-3 py-2.5">MIN वेळ (घड्याळ)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {MINMAX_REPORT_ITEMS.map((it) => {
                    const entry = dayRec[it.id] || {};
                    const sectionHead = 'head' in it ? it.head : undefined;
                    return (
                      <React.Fragment key={it.id}>
                        {sectionHead && (
                          <tr className="bg-slate-100/90 dark:bg-slate-800/80">
                            <td
                              colSpan={6}
                              className="px-3 py-2 font-extrabold text-slate-800 dark:text-slate-100 tracking-wide"
                            >
                              {sectionHead}
                            </td>
                          </tr>
                        )}
                        <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="px-3 py-2 whitespace-nowrap font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                            {dmyFull(curDate)}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <span className="font-extrabold text-slate-900 dark:text-white">
                              {it.name}
                            </span>{' '}
                            <span className="text-[11px] text-slate-500">
                              ({it.unit})
                            </span>
                          </td>
                          <td className="mm-cell border-l border-slate-200 dark:border-slate-800">
                            <input
                              type="text"
                              inputMode="decimal"
                              disabled={!isAdmin}
                              placeholder="—"
                              value={entry.mx ?? ''}
                              onChange={(e) =>
                                updateDraftMinMax(it.id, 'mx', e.target.value)
                              }
                              className="mm-in text-slate-900 dark:text-white"
                            />
                          </td>
                          <td className="px-2 py-1.5 border-l border-slate-200 dark:border-slate-800 whitespace-nowrap">
                            {isAdmin ? (
                              <Time24Input
                                compact
                                hourOnly
                                useClockPicker
                                showNowButton
                                accent="slate"
                                value={entry.mxT ?? ''}
                                onChange={(val) =>
                                  updateDraftMinMax(it.id, 'mxT', val)
                                }
                                ariaLabel={`${it.name} Max वेळ`}
                              />
                            ) : (
                              <span className="inline-flex items-center gap-1 font-bold tabular-nums text-slate-800 dark:text-slate-200">
                                {entry.mxT ? (
                                  <>
                                    <Clock className="w-3 h-3 text-blue-500" />
                                    {entry.mxT}
                                  </>
                                ) : (
                                  '—'
                                )}
                              </span>
                            )}
                          </td>
                          <td className="mm-cell border-l border-slate-200 dark:border-slate-800">
                            <input
                              type="text"
                              inputMode="decimal"
                              disabled={!isAdmin}
                              placeholder="—"
                              value={entry.mn ?? ''}
                              onChange={(e) =>
                                updateDraftMinMax(it.id, 'mn', e.target.value)
                              }
                              className="mm-in text-slate-900 dark:text-white"
                            />
                          </td>
                          <td className="px-2 py-1.5 border-l border-slate-200 dark:border-slate-800 whitespace-nowrap">
                            {isAdmin ? (
                              <Time24Input
                                compact
                                hourOnly
                                useClockPicker
                                showNowButton
                                accent="slate"
                                value={entry.mnT ?? ''}
                                onChange={(val) =>
                                  updateDraftMinMax(it.id, 'mnT', val)
                                }
                                ariaLabel={`${it.name} Min वेळ`}
                              />
                            ) : (
                              <span className="inline-flex items-center gap-1 font-bold tabular-nums text-slate-800 dark:text-slate-200">
                                {entry.mnT ? (
                                  <>
                                    <Clock className="w-3 h-3 text-blue-500" />
                                    {entry.mnT}
                                  </>
                                ) : (
                                  '—'
                                )}
                              </span>
                            )}
                          </td>
                        </tr>
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {isAdmin && (
              <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  {isDayDirty
                    ? '⚠️ नोंदींमध्ये बदल केले आहेत — सेव्ह बटण दाबल्याशिवाय डेटा जतन होणार नाही.'
                    : '✓ सर्व नोंदी अद्ययावत आहेत. वेळ निवडण्यासाठी घड्याळाच्या चिन्हावर क्लिक करा.'}
                </span>
                <div className="flex items-center gap-2">
                  {isDayDirty && (
                    <button
                      type="button"
                      onClick={handleDiscardMinMaxDraft}
                      className="inline-flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200 font-bold px-3 py-2 rounded-xl"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> बदल रद्द करा
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveMinMaxDraft}
                    className={`inline-flex items-center gap-1.5 font-extrabold px-5 py-2 rounded-xl shadow-sm transition-colors ${
                      isDayDirty
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-300 dark:ring-emerald-800'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    <Save className="w-4 h-4" /> {dmyFull(curDate)} मिन-मॅक्स सेव्ह करा
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ==================== TAB 2: OFFICIAL 7-SHEET MSEDCL PDF PACK ==================== */
        <div id="mmRepWrap" className="space-y-4">
          <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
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
                  value={ym}
                  onChange={(e) => {
                    if (e.target.value) {
                      setYm(e.target.value);
                      setShowQuickDtEditor(false);
                      setQuickSaveMsg('');
                    }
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
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!showQuickDtEditor) {
                        loadQuickEditorItem(editItemId);
                      }
                      setShowQuickDtEditor((v) => !v);
                    }}
                    className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3.5 py-2 rounded-lg"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>{showQuickDtEditor ? 'दिनांक व वेळ संपादन बंद' : 'PDF दिनांक व वेळ भरा'}</span>
                  </button>
                )}

                {histDrivePdfId &&
                  (canDownloadPdf ? (
                    <a
                      href={`https://drive.google.com/file/d/${histDrivePdfId}/view`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-lg"
                    >
                      <ExternalLink className="w-4 h-4" /> मूळ अधिकृत Drive PDF ({titleMonth})
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={onPdfLocked}
                      className="inline-flex items-center gap-1.5 bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 text-xs font-bold px-3.5 py-2 rounded-lg"
                    >
                      <Lock className="w-4 h-4" /> मूळ Drive PDF (परवानगी आवश्यक)
                    </button>
                  ))}

                <button
                  type="button"
                  onClick={() => {
                    if (!canDownloadPdf) {
                      onPdfLocked();
                      return;
                    }
                    triggerMmPrint();
                  }}
                  disabled={canDownloadPdf && orderedSelectedSheets.length === 0}
                  className={`inline-flex items-center gap-1.5 disabled:opacity-50 text-xs font-bold px-4 py-2 rounded-lg ${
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

            {/* Admin Quick Monthly Min-Max Date & Time Editor (No Print) */}
            {isAdmin && showQuickDtEditor && (
              <form
                onSubmit={handleQuickSaveDateTime}
                className="bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-xl p-3.5 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-extrabold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span>
                      {titleMonth} — Min-Max अहवालासाठी दिनांक व वेळ थेट जोडा / अपडेट करा
                    </span>
                  </div>
                  <select
                    value={editItemId}
                    onChange={(e) => loadQuickEditorItem(e.target.value)}
                    className="border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg px-3 py-1.5 text-xs font-bold"
                  >
                    {MINMAX_REPORT_ITEMS.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.name} ({it.unit})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 rounded-lg p-2.5 space-y-2">
                    <div className="font-extrabold text-rose-700 dark:text-rose-400">
                      MAXIMUM (कमाल) — दिनांक, वेळ व व्हॅल्यू
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">
                          MAX दिनांक
                        </label>
                        <input
                          type="date"
                          value={editMaxDate}
                          min={`${ym}-01`}
                          max={`${ym}-${pad2(daysInMonth)}`}
                          onChange={(e) => setEditMaxDate(e.target.value)}
                          className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">
                          MAX वेळ (तास - HH)
                        </label>
                        <Time24Input
                          compact
                          hourOnly
                          showNowButton
                          accent="slate"
                          value={editMaxTime}
                          onChange={setEditMaxTime}
                          ariaLabel="MAX वेळ"
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">
                          MAX व्हॅल्यू
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={editMaxVal}
                          onChange={(e) => setEditMaxVal(e.target.value)}
                          placeholder="उदा. 240"
                          className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-900/60 rounded-lg p-2.5 space-y-2">
                    <div className="font-extrabold text-sky-700 dark:text-sky-400">
                      MINIMUM (किमान) — दिनांक, वेळ व व्हॅल्यू
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">
                          MIN दिनांक
                        </label>
                        <input
                          type="date"
                          value={editMinDate}
                          min={`${ym}-01`}
                          max={`${ym}-${pad2(daysInMonth)}`}
                          onChange={(e) => setEditMinDate(e.target.value)}
                          className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">
                          MIN वेळ (तास - HH)
                        </label>
                        <Time24Input
                          compact
                          hourOnly
                          showNowButton
                          accent="slate"
                          value={editMinTime}
                          onChange={setEditMinTime}
                          ariaLabel="MIN वेळ"
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">
                          MIN व्हॅल्यू
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={editMinVal}
                          onChange={(e) => setEditMinVal(e.target.value)}
                          placeholder="उदा. 75"
                          className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    {quickSaveMsg || 'येथे जतन केलेली दिनांक व वेळ Sheet 1, Sheet 2, Sheet 3 PDF व मॉड्यूल २ मध्ये आपोआप दिसेल.'}
                  </span>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>दिनांक व वेळ जतन करा</span>
                  </button>
                </div>
              </form>
            )}

            {usingAnyHistorical && (
              <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl px-3.5 py-2.5 text-xs text-blue-900 dark:text-blue-200 font-semibold">
                ℹ️ <strong>मागील ऐतिहासिक डेटा ({titleMonth}) लोड झाला आहे:</strong> Min-Max, Interruption व Substation Loss अहवाल ऐतिहासिक मासिक सारांशावरून भरले आहेत.
                {isAdmin ? ' कोणत्याही ऐतिहासिक महिन्याची अचूक दिनांक व वेळ जोडण्यासाठी वरील "PDF दिनांक व वेळ भरा" बटण वापरा.' : ''}
                {histDrivePdfId ? ' संपूर्ण मूळ महिन्याचा अहवाल पाहण्यासाठी वरील "मूळ अधिकृत Drive PDF" बटण देखील उपलब्ध आहे.' : ''}
              </div>
            )}

            <div className="flex flex-wrap gap-3 text-xs font-bold">
              {SHEET_OPTIONS.map((opt) => (
                <label
                  key={opt.id}
                  className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-200"
                >
                  <input
                    type="checkbox"
                    checked={sheets.includes(opt.id)}
                    onChange={() => toggleSheet(opt.id)}
                    className="rounded border-slate-400"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Print मध्ये &quot;Save as PDF&quot; निवडा. Layout: A4 Landscape. नवीन महिन्यांसाठी दैनिक नोंदीवरून (दिनांक व वेळेसह) व मागील महिन्यांसाठी (२०२४+) ऐतिहासिक मासिक सारांशावरून PDF आपोआप तयार होते.
            </p>
          </div>

          <div id="mmPrintArea">
            {orderedSelectedSheets.length === 0 && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center text-xs font-bold text-slate-500">
                एकही रिपोर्ट निवडलेला नाही.
              </div>
            )}

            {/* 1. DAILY MIN-MAX REGISTER (12 Items, Full Month 1..daysInMonth — 33 kV Incomer Amp removed) */}
            {orderedSelectedSheets.includes('daily') && (
              <div className="mm-page" data-p="daily">
                <table className="mm sm">
                  <thead>
                    <tr>
                      <th
                        colSpan={MINMAX_REPORT_ITEMS.length * 2 + 1}
                        className="c-cy t-mid"
                      >
                        {stationFullTitle} — DAILY MIN-MAX REGISTER, {titleMonth}
                      </th>
                    </tr>
                    <tr>
                      <th className="c-cy" rowSpan={2}>
                        DATE
                      </th>
                      {MINMAX_REPORT_ITEMS.map((it) => (
                        <th key={it.id} className="c-cy" colSpan={2}>
                          {it.name}
                          <br />({it.unit})
                        </th>
                      ))}
                    </tr>
                    <tr>
                      {MINMAX_REPORT_ITEMS.map((it) => (
                        <React.Fragment key={it.id}>
                          <th className="c-cy">MAX (वेळ)</th>
                          <th className="c-cy">MIN (वेळ)</th>
                        </React.Fragment>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: daysInMonth }, (_, idx) => {
                      const d = idx + 1;
                      const key = `${yNum}-${pad2(mNum)}-${pad2(d)}`;
                      const rec = sub.minmax?.[key] || {};
                      const fmtCell = (v?: string, t?: string) => {
                        if (!v && !t) return '';
                        if (v && t) return `${v} (${t})`;
                        if (v) return v;
                        return `(${t})`;
                      };
                      return (
                        <tr key={key}>
                          <td className="c-ye">
                            {pad2(d)}/{pad2(mNum)}/{yNum}
                          </td>
                          {MINMAX_REPORT_ITEMS.map((it) => {
                            const r = rec[it.id] || {};
                            return (
                              <React.Fragment key={it.id}>
                                <td>{fmtCell(r.mx, r.mxT)}</td>
                                <td>{fmtCell(r.mn, r.mnT)}</td>
                              </React.Fragment>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* 2. MINIMUM-MAXIMUM REPORT (7 Columns, Exact Colors & Section Sub-Headers — 33 kV Incomer Amp removed) */}
            {orderedSelectedSheets.includes('minmax') && (
              <div className="mm-page" data-p="minmax">
                <table className="mm">
                  <thead>
                    <tr>
                      <th colSpan={7} className="c-cy t-big">
                        {stationFullTitle}
                      </th>
                    </tr>
                    <tr>
                      <th colSpan={7} className="c-cy t-big">
                        MINIMUM-MAXIMUM REPORT MONTH OF {titleMonth}
                      </th>
                    </tr>
                    <tr>
                      <th className="c-cy">FEEDER NAME</th>
                      <th className="c-cy">DATE</th>
                      <th className="c-cy">TIME</th>
                      <th className="c-cy">MAXIMUM</th>
                      <th className="c-cy">DATE</th>
                      <th className="c-cy">TIME</th>
                      <th className="c-cy">MINIMUM</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MINMAX_REPORT_ITEMS.map((it) => {
                      const s = mmStats[it.id];
                      const sectionHead = 'head' in it ? it.head : undefined;
                      return (
                        <React.Fragment key={it.id}>
                          {sectionHead && (
                            <tr className={it.cls}>
                              <td className={it.cls}>{sectionHead}</td>
                              <td className={it.cls} />
                              <td className={it.cls} />
                              <td className={it.cls} />
                              <td className={it.cls} />
                              <td className={it.cls} />
                              <td className={it.cls} />
                            </tr>
                          )}
                          <tr className={it.cls}>
                            <td className={it.cls}>{it.name}</td>
                            <td className={it.cls}>
                              {s?.mxD ? dmyFull(s.mxD) : '—'}
                            </td>
                            <td className={it.cls}>
                              {s?.mxT ? s.mxT : '—'}
                            </td>
                            <td className={it.cls}>{s?.mx ?? '—'}</td>
                            <td className={it.cls}>
                              {s?.mnD ? dmyFull(s.mnD) : '—'}
                            </td>
                            <td className={it.cls}>
                              {s?.mnT ? s.mnT : '—'}
                            </td>
                            <td className={it.cls}>{s?.mn ?? '—'}</td>
                          </tr>
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
                <div className="flex flex-wrap items-center justify-between text-[11px] font-bold mt-2">
                  <span>अहवाल महिना: {titleMonth}</span>
                  <span>प्रिंट दिनांक व वेळ: {dmyFull(getTodayStr())} • {getNowHm()} HRS</span>
                </div>
              </div>
            )}

            {/* 3. MONTHLY INTERRUPTION REPORT (MSEDCL Official 16-Column Sheet) */}
            {orderedSelectedSheets.includes('msedcl') && (
              <div className="mm-page" data-p="msedcl">
                <table className="mm">
                  <thead>
                    <tr>
                      <th colSpan={16} className="c-wh t-red t-mid">
                        MAHARASHTRA STATE ELECTRICITY DISTRIBUTION CO. LTD.,
                      </th>
                    </tr>
                    <tr>
                      <th colSpan={16} className="c-wh">
                        Monthly Interruption Report Month of {titleMonth}
                      </th>
                    </tr>
                    <tr>
                      <th colSpan={16} className="c-wh t-mid">
                        SUBSTATION NAME : {stationMsedclTitle}
                      </th>
                    </tr>
                    <tr>
                      <th rowSpan={2} className="c-wh">
                        SR.
                        <br />
                        NO.
                      </th>
                      <th rowSpan={2} className="c-wh">
                        NAME OF FEEDERS
                        <br />
                        (Incommer &amp; Outgoing)
                      </th>
                      <th colSpan={2} className="c-wh">
                        BREAKDOWN
                      </th>
                      <th colSpan={2} className="c-wh">
                        SHUTDOWN
                      </th>
                      <th colSpan={2} className="c-wh">
                        TRIPP
                      </th>
                      <th colSpan={2} className="c-wh">
                        HANDTRIP
                      </th>
                      <th colSpan={2} className="c-wh">
                        EMERGENCY LOAD SHEDDING
                      </th>
                      <th colSpan={2} className="c-wh">
                        PLAN LOAD SHADING
                      </th>
                      <th colSpan={2} className="c-wh">
                        LOAD (AMP)
                      </th>
                    </tr>
                    <tr>
                      {msedclTypes.map((t) => (
                        <React.Fragment key={t}>
                          <th className="c-wh">Nos.</th>
                          <th className="c-wh">
                            DURATION
                            <br />
                            (In Minutes)
                          </th>
                        </React.Fragment>
                      ))}
                      <th className="c-wh">MAX</th>
                      <th className="c-wh">MIN</th>
                    </tr>
                  </thead>
                  <tbody>
                    {msedclOrder.map(([id, nm], i) => {
                      const d = intr[id];
                      const show = Boolean(
                        d && (msedclAlways.has(id) || d.any > 0)
                      );
                      const s = mmStats[id];
                      return (
                        <tr key={id}>
                          <td>{i + 1}</td>
                          <td>{nm}</td>
                          {msedclTypes.map((t) =>
                            show && d ? (
                              <React.Fragment key={t}>
                                <td>{d[t].n}</td>
                                <td>{usingHistoricalIntr ? '-' : d[t].m}</td>
                              </React.Fragment>
                            ) : (
                              <React.Fragment key={t}>
                                <td>-</td>
                                <td>-</td>
                              </React.Fragment>
                            )
                          )}
                          <td>
                            <div>{s?.mx ?? '-'}</div>
                            {(s?.mxD || s?.mxT) && (
                              <div className="text-[9px] font-bold">
                                {s?.mxD ? dmyShort(s.mxD) : ''}
                                {s?.mxD && s?.mxT ? ' ' : ''}
                                {s?.mxT || ''}
                              </div>
                            )}
                          </td>
                          <td>
                            <div>{s?.mn ?? '-'}</div>
                            {(s?.mnD || s?.mnT) && (
                              <div className="text-[9px] font-bold">
                                {s?.mnD ? dmyShort(s.mnD) : ''}
                                {s?.mnD && s?.mnT ? ' ' : ''}
                                {s?.mnT || ''}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {usingHistoricalIntr && (
                  <p className="text-[11px] font-bold mt-2">
                    टीप: ऐतिहासिक मासिक सारांशात प्रकारनिहाय संख्या (Nos.) व एकूण खंडित कालावधी उपलब्ध आहे (एकूण मिनिटे खालील Interruption Report तक्त्यात दर्शवली आहेत).
                  </p>
                )}
              </div>
            )}

            {/* 4. INTERRUPTION REPORT (Colored 13-Column T/P H/T S/D B/D L/S TOTAL) */}
            {orderedSelectedSheets.includes('intr') && (
              <div className="mm-page" data-p="intr">
                <table className="mm">
                  <thead>
                    <tr>
                      <th rowSpan={4} className="c-gy">
                        NAME OF FEEDER
                      </th>
                      <th
                        colSpan={12}
                        className="c-gy t-red t-mid italic"
                      >
                        {stationFullTitle}
                      </th>
                    </tr>
                    <tr>
                      <th colSpan={12} className="c-gy t-blue t-mid">
                        INTERRUPTION REPORT MONTH OF {titleMonth}
                      </th>
                    </tr>
                    <tr>
                      <th colSpan={2} className="c-cy">
                        T/P
                      </th>
                      <th colSpan={2} className="c-cy">
                        H/T
                      </th>
                      <th colSpan={2} className="c-cy">
                        S/D
                      </th>
                      <th colSpan={2} className="c-cy">
                        B/D
                      </th>
                      <th colSpan={2} className="c-cy">
                        L/S
                      </th>
                      <th colSpan={2} className="c-cy">
                        TOTAL
                      </th>
                    </tr>
                    <tr>
                      {Array.from({ length: 6 }, (_, idx) => (
                        <React.Fragment key={idx}>
                          <th className="c-cy">NOS.</th>
                          <th className="c-cy">MINUTE</th>
                        </React.Fragment>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(
                      [
                        { kind: 'feeder', k: 'inc33', nm: '33 K.V. INCOMMER', cls: 'c-or' },
                        { kind: 'lv', k: 'lv1', nm: 'L.V. 01', cls: 'c-ye' },
                        { kind: 'feeder', k: 'saphala', nm: '11 K.V. SAPHALA FDR', cls: 'c-ye' },
                        { kind: 'feeder', k: 'dfcc', nm: '11 K.V. DFCC RAILWAY FDR', cls: 'c-ye' },
                        { kind: 'lv', k: 'lv2', nm: 'L.V. 02', cls: 'c-gr' },
                        { kind: 'feeder', k: 'pargaon', nm: '11 K.V. PARGAON FDR', cls: 'c-gr' },
                        { kind: 'feeder', k: 'navghar', nm: '11 K.V. NAVGHAR FDR', cls: 'c-gr' }
                      ] as const
                    ).map((row) => {
                      const T = calcIntrTotal(row.k);
                      if (row.kind === 'lv') {
                        return (
                          <tr key={row.k}>
                            <td className={row.cls}>{row.nm}</td>
                            {Array.from({ length: 10 }, (_, idx) => (
                              <td key={idx} className={row.cls} />
                            ))}
                            <td className="c-or">{T[0]}</td>
                            <td className="c-or">{T[1]}</td>
                          </tr>
                        );
                      }
                      const d = intr[row.k];
                      const lsSum = {
                        n: (d?.LS.n || 0) + (d?.PL.n || 0),
                        m: (d?.LS.m || 0) + (d?.PL.m || 0)
                      };
                      const buckets = [d.TP, d.HT, d.SD, d.BD, lsSum];
                      return (
                        <tr key={row.k}>
                          <td className={row.cls}>{row.nm}</td>
                          {buckets.map((b, idx) => (
                            <React.Fragment key={idx}>
                              <td className={row.cls}>{b.n}</td>
                              <td className={row.cls}>
                                {usingHistoricalIntr ? '-' : b.m}
                              </td>
                            </React.Fragment>
                          ))}
                          <td className="c-or">{T[0]}</td>
                          <td className="c-or">{T[1]}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* 5. SUBSTATION LOSS CALCULATION (मासिक — Official Colored 10-Column Sheet) */}
            {orderedSelectedSheets.includes('lossm') && (
              <div className="mm-page" data-p="lossm">
                <div className="no-print flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-200">
                  <span className="text-xs font-extrabold text-slate-800">
                    Substation Loss Calculation — {titleMonth}
                    {lossShareNote ? ` • ${lossShareNote}` : ''}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadMonthlyLossPdf}
                      className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg ${
                        canDownloadPdf
                          ? 'bg-blue-600 hover:bg-blue-700 !text-white'
                          : 'bg-amber-100 !text-amber-800 border border-amber-300'
                      }`}
                    >
                      {canDownloadPdf ? (
                        <>
                          <Download className="w-3.5 h-3.5 !text-white" /> Monthly Loss PDF
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" /> Monthly Loss PDF
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={lossSharingBusy}
                      onClick={handleShareMonthlyLossPdf}
                      className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg disabled:opacity-60 ${
                        canDownloadPdf
                          ? 'bg-emerald-600 hover:bg-emerald-700 !text-white'
                          : 'bg-amber-100 !text-amber-800 border border-amber-300'
                      }`}
                    >
                      {canDownloadPdf ? (
                        <>
                          <Share2 className="w-3.5 h-3.5 !text-white" /> PDF शेअर करा
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" /> शेअर करा
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <OfficialLossSheetTable data={monthlyLossSheetData} />
              </div>
            )}

            {/* 6. DAILY LOSS REGISTER (23 Columns, Full Month 1..daysInMonth) */}
            {orderedSelectedSheets.includes('lossd') && (
              <div className="mm-page" data-p="lossd">
                <table className="mm sm">
                  <thead>
                    <tr>
                      <th colSpan={DL_METERS.length + 13} className="c-cy t-mid">
                        {stationFullTitle} — DAILY LOSS REGISTER (kWh),{' '}
                        {titleMonth}
                      </th>
                    </tr>
                    <tr>
                      <th className="c-cy">DATE</th>
                      {DL_METERS.map((m) => (
                        <th key={m.id} className="c-cy">
                          {shortMeterName(m.name)}
                        </th>
                      ))}
                      <th className="c-cy">TOTAL H.V.</th>
                      <th className="c-cy">TOTAL L.V.</th>
                      <th className="c-cy">TOTAL O/G</th>
                      <th className="c-cy">
                        HV-LV
                        <br />
                        T/F1 %
                      </th>
                      <th className="c-cy">
                        HV-O/G
                        <br />
                        T/F1 %
                      </th>
                      <th className="c-cy">
                        LV-O/G
                        <br />
                        T/F1 %
                      </th>
                      <th className="c-cy">
                        HV-LV
                        <br />
                        T/F2 %
                      </th>
                      <th className="c-cy">
                        HV-O/G
                        <br />
                        T/F2 %
                      </th>
                      <th className="c-cy">
                        LV-O/G
                        <br />
                        T/F2 %
                      </th>
                      <th className="c-cy">INC-HV %</th>
                      <th className="c-cy">INC-O/G %</th>
                      <th className="c-cy">INC-LV %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: daysInMonth }, (_, idx) => {
                      const d = idx + 1;
                      const key = `${yNum}-${pad2(mNum)}-${pad2(d)}`;
                      const dLabel = `${pad2(d)}/${pad2(mNum)}`;
                      if (!sub.dailyLosses?.[key]) {
                        return (
                          <tr key={key}>
                            <td className="c-ye">{dLabel}</td>
                            {Array.from(
                              { length: DL_METERS.length + 12 },
                              (_, cIdx) => (
                                <td key={cIdx} />
                              )
                            )}
                          </tr>
                        );
                      }
                      const D = computeDailyLossDay(sub, key);
                      return (
                        <tr key={key}>
                          <td className="c-ye">{dLabel}</td>
                          {DL_METERS.map((m) => (
                            <td key={m.id}>{fmtNum(D.c[m.id])}</td>
                          ))}
                          <td>{fmtNum(D.ls.HV)}</td>
                          <td>{fmtNum(D.ls.LV)}</td>
                          <td>{fmtNum(D.ls.OG)}</td>
                          {D.ls.rows.map((r) => (
                            <td key={r.label}>
                              {r.pct === null ? '' : fmtNum(r.pct, 2)}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* 7. EQUIPMENT FAULTS REPORT (9 Columns + Footer Note) */}
            {orderedSelectedSheets.includes('faults') && (
              <div className="mm-page" data-p="faults">
                <table className="mm">
                  <thead>
                    <tr>
                      <th colSpan={9} className="c-cy t-mid">
                        {stationFullTitle} — यंत्रसामग्री बिघाड / दुरुस्ती नोंद,{' '}
                        {titleMonth}
                      </th>
                    </tr>
                    <tr>
                      <th className="c-cy">अ.क्र.</th>
                      <th className="c-cy">बिघाड दिनांक</th>
                      <th className="c-cy">यंत्रसामग्री</th>
                      <th className="c-cy">बिघाड</th>
                      <th className="c-cy">कार्यवाही</th>
                      <th className="c-cy">जुना → नवीन S/N</th>
                      <th className="c-cy">पत्र क्र.</th>
                      <th className="c-cy">स्थिती</th>
                      <th className="c-cy">दुरुस्ती दिनांक</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportFaults.map((f, idx) => (
                      <tr key={f.id}>
                        <td>{idx + 1}</td>
                        <td>{f.date ? dmyFull(f.date) : ''}</td>
                        <td className="l">
                          {f.equip}
                          {f.bay ? ` — ${f.bay}` : ''}
                        </td>
                        <td className="l">{f.fault}</td>
                        <td className="l">{f.action}</td>
                        <td>
                          {f.oldSn}
                          {f.newSn ? ` → ${f.newSn}` : ''}
                        </td>
                        <td>{f.ref}</td>
                        <td>{f.status}</td>
                        <td>{f.restored ? dmyFull(f.restored) : ''}</td>
                      </tr>
                    ))}
                    {reportFaults.length === 0 && (
                      <tr>
                        <td colSpan={9}>या महिन्यात नोंद नाही</td>
                      </tr>
                    )}
                  </tbody>
                </table>
                <div className="mt-2.5 text-[11px] font-bold">
                  टीप: या महिन्यात नोंदलेले, या महिन्यात दुरुस्त झालेले व अजून चालू असलेले बिघाड दाखवले आहेत.
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

// ==================== MODULE 12: EQUIPMENT FAULT / REPAIR REGISTER ====================
interface FaultsViewProps {
  sub: SubstationRecord;
  isAdmin: boolean;
  onBack: () => void;
  onAdd: (rec: FaultRecord) => void;
  onUpdate: (id: string, patch: Partial<FaultRecord>) => void;
  onDelete: (id: string) => void;
  onJumpToFaultsPdf: () => void;
}

export const FaultsView: React.FC<FaultsViewProps> = ({
  sub,
  isAdmin,
  onBack,
  onAdd,
  onUpdate,
  onDelete,
  onJumpToFaultsPdf
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState(getTodayStr());
  const [equip, setEquip] = useState(FAULT_EQUIP_OPTIONS[0]);
  const [bay, setBay] = useState('');
  const [fault, setFault] = useState('');
  const [action, setAction] = useState('');
  const [status, setStatus] = useState('बिघाड (Open)');
  const [restored, setRestored] = useState('');
  const [oldSn, setOldSn] = useState('');
  const [newSn, setNewSn] = useState('');
  const [ref, setRef] = useState('');
  const [remark, setRemark] = useState('');
  const [confirmDelId, setConfirmDelId] = useState<string | null>(null);

  const openCount = (sub.faults || []).filter((f) =>
    isFaultOpenStatus(f.status)
  ).length;
  const closedCount = (sub.faults || []).length - openCount;

  const resetForm = () => {
    setEditingId(null);
    setDate(getTodayStr());
    setEquip(FAULT_EQUIP_OPTIONS[0]);
    setBay('');
    setFault('');
    setAction('');
    setStatus('बिघाड (Open)');
    setRestored('');
    setOldSn('');
    setNewSn('');
    setRef('');
    setRemark('');
  };

  const startEdit = (f: FaultRecord) => {
    setEditingId(f.id);
    setDate(f.date || getTodayStr());
    setEquip(
      FAULT_EQUIP_OPTIONS.includes(f.equip) ? f.equip : FAULT_EQUIP_OPTIONS[0]
    );
    setBay(f.bay || '');
    setFault(f.fault || '');
    setAction(f.action || '');
    setStatus(
      FAULT_STATUS_OPTIONS.includes(f.status)
        ? f.status
        : isFaultOpenStatus(f.status)
        ? 'बिघाड (Open)'
        : 'दुरुस्त झाले'
    );
    setRestored(f.restored || '');
    setOldSn(f.oldSn || '');
    setNewSn(f.newSn || '');
    setRef(f.ref || '');
    setRemark(f.remark || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isResolved =
      status === 'दुरुस्त झाले' || status === 'बदलले (Replaced)';
    const finalRestored = isResolved ? restored || getTodayStr() : '';

    if (editingId) {
      onUpdate(editingId, {
        date,
        equip,
        bay: bay.trim(),
        fault: fault.trim(),
        action: action.trim(),
        status,
        restored: finalRestored,
        oldSn: oldSn.trim(),
        newSn: newSn.trim(),
        ref: ref.trim(),
        remark: remark.trim()
      });
      resetForm();
      return;
    }

    onAdd({
      id: `fm_${Date.now()}`,
      date,
      equip,
      bay: bay.trim(),
      fault: fault.trim(),
      action: action.trim(),
      status,
      restored: finalRestored,
      oldSn: oldSn.trim(),
      newSn: newSn.trim(),
      ref: ref.trim(),
      remark: remark.trim()
    });
    resetForm();
  };

  const inputCls =
    'w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs';

  return (
    <section id="view-faults" className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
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
              यंत्रसामग्री बिघाड / दुरुस्ती रजिस्टर
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              खराब झालेली यंत्रसामग्री, कार्यवाही व दुरुस्तीची स्थिती कायमची साठवली जाते.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onJumpToFaultsPdf}
          className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-lg"
        >
          <Printer className="w-3.5 h-3.5" /> मासिक PDF (बिघाड नोंद)
        </button>
      </div>

      {/* 3 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5">
          <div className="text-xs font-bold text-slate-500">एकूण नोंदी</div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
            {sub.faults.length}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5">
          <div className="text-xs font-bold text-slate-500">
            अजून चालू बिघाड
          </div>
          <div className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
            {openCount}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5">
          <div className="text-xs font-bold text-slate-500">
            दुरुस्त / बदलले
          </div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            {closedCount}
          </div>
        </div>
      </div>

      {/* Add / Edit Fault Form (Admin / Operator Only) */}
      {isAdmin && (
        <form
          onSubmit={handleSubmit}
          className={`bg-white dark:bg-slate-900 border rounded-2xl p-4 space-y-3 text-xs shadow-sm ${
            editingId
              ? 'border-amber-400 dark:border-amber-600 ring-2 ring-amber-200/60 dark:ring-amber-900/50'
              : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              {editingId ? (
                <>
                  <Pencil className="w-3.5 h-3.5 text-amber-600" />
                  <span className="text-amber-700 dark:text-amber-300">
                    बिघाड नोंद संपादन सुरू (Edit Mode) — बदल करून सेव्ह बटण दाबा
                  </span>
                </>
              ) : (
                <span>नवीन उपकरण बिघाड / दुरुस्ती नोंद</span>
              )}
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-bold px-2.5 py-1 rounded-lg"
              >
                <X className="w-3.5 h-3.5" /> संपादन रद्द करा
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block font-bold mb-1">बिघाडाची तारीख</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">यंत्रसामग्री</label>
              <select
                value={equip}
                onChange={(e) => setEquip(e.target.value)}
                className={inputCls}
              >
                {FAULT_EQUIP_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">इतर / बे तपशील</label>
              <input
                type="text"
                placeholder="उदा. 205 बे, R-फेज"
                value={bay}
                onChange={(e) => setBay(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">बिघाड / तक्रार</label>
              <input
                type="text"
                required
                placeholder="काय बिघडले..."
                value={fault}
                onChange={(e) => setFault(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">केलेली कार्यवाही</label>
              <input
                type="text"
                placeholder="कळवले / दुरुस्ती..."
                value={action}
                onChange={(e) => setAction(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">स्थिती</label>
              <select
                value={status}
                onChange={(e) => {
                  const nextStatus = e.target.value;
                  setStatus(nextStatus);
                  if (
                    (nextStatus === 'दुरुस्त झाले' ||
                      nextStatus === 'बदलले (Replaced)') &&
                    !restored
                  ) {
                    setRestored(getTodayStr());
                  } else if (
                    nextStatus === 'बिघाड (Open)' ||
                    nextStatus === 'दुरुस्ती सुरू'
                  ) {
                    setRestored('');
                  }
                }}
                className={inputCls}
              >
                {FAULT_STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">दुरुस्ती दिनांक (ऐच्छिक)</label>
              <input
                type="date"
                value={restored}
                onChange={(e) => setRestored(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">जुना सिरीयल नं.</label>
              <input
                type="text"
                value={oldSn}
                onChange={(e) => setOldSn(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">नवीन सिरीयल नं.</label>
              <input
                type="text"
                value={newSn}
                onChange={(e) => setNewSn(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">पत्र / संदर्भ क्र.</label>
              <input
                type="text"
                value={ref}
                onChange={(e) => setRef(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">शेरा</label>
              <input
                type="text"
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                className={inputCls}
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className={`flex-1 inline-flex items-center justify-center gap-1.5 text-white font-bold py-2 px-3 rounded-lg ${
                  editingId
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {editingId ? (
                  <>
                    <Save className="w-3.5 h-3.5" /> बदल सेव्ह करा
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" /> बिघाड नोंद सेव्ह करा
                  </>
                )}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-100 font-bold py-2 px-3 rounded-lg"
                >
                  रद्द
                </button>
              )}
            </div>
          </div>
        </form>
      )}

      {/* 11-Column Faults Table matching index_1.html */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
              <tr>
                <th className="px-3 py-2.5 whitespace-nowrap">बिघाड दिनांक</th>
                <th className="px-3 py-2.5 whitespace-nowrap">यंत्रसामग्री</th>
                <th className="px-3 py-2.5">बिघाड</th>
                <th className="px-3 py-2.5">कार्यवाही</th>
                <th className="px-3 py-2.5 whitespace-nowrap">जुना → नवीन S/N</th>
                <th className="px-3 py-2.5 whitespace-nowrap">पत्र क्र.</th>
                <th className="px-3 py-2.5 whitespace-nowrap">स्थिती</th>
                <th className="px-3 py-2.5 whitespace-nowrap">दुरुस्ती दिनांक</th>
                <th className="px-3 py-2.5 whitespace-nowrap">दिवस</th>
                <th className="px-3 py-2.5">शेरा</th>
                {isAdmin && (
                  <th className="px-3 py-2.5 text-right whitespace-nowrap">
                    कृती
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
              {sub.faults.map((f) => {
                const startMs = f.date ? new Date(f.date).getTime() : NaN;
                const endMs = f.restored
                  ? new Date(f.restored).getTime()
                  : Date.now();
                const days = !Number.isNaN(startMs)
                  ? Math.max(0, Math.round((endMs - startMs) / 86400000))
                  : '';
                const open = isFaultOpenStatus(f.status);

                return (
                  <tr
                    key={f.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-3 py-2 font-bold whitespace-nowrap">
                      {f.date ? dmyFull(f.date) : ''}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {f.equip}
                      </div>
                      {f.bay && (
                        <div className="text-[11px] text-slate-500">{f.bay}</div>
                      )}
                    </td>
                    <td className="px-3 py-2 min-w-[160px] whitespace-normal">
                      {f.fault}
                    </td>
                    <td className="px-3 py-2 min-w-[140px] whitespace-normal">
                      {f.action || '-'}
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px] whitespace-nowrap">
                      {f.oldSn || '-'}
                      {f.newSn && (
                        <span>
                          {' '}
                          → <strong>{f.newSn}</strong>
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {f.ref || '-'}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          open
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        }`}
                      >
                        {f.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {f.restored ? dmyFull(f.restored) : '-'}
                    </td>
                    <td className="px-3 py-2 font-bold whitespace-nowrap">
                      {days}
                    </td>
                    <td className="px-3 py-2 whitespace-normal">
                      {f.remark || '-'}
                    </td>
                    {isAdmin && (
                      <td className="px-3 py-2 text-right whitespace-nowrap">
                        {confirmDelId === f.id ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(f.id);
                                if (editingId === f.id) resetForm();
                                setConfirmDelId(null);
                              }}
                              className="bg-rose-600 text-white text-[11px] font-bold px-2 py-0.5 rounded"
                            >
                              काढा
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelId(null)}
                              className="bg-slate-200 dark:bg-slate-700 text-[11px] font-bold px-2 py-0.5 rounded"
                            >
                              रद्द
                            </button>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEdit(f)}
                              className={`p-1 rounded transition-colors ${
                                editingId === f.id
                                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                                  : 'text-blue-600 hover:text-blue-800'
                              }`}
                              title="बिघाड नोंद संपादित करा"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelId(f.id)}
                              className="text-rose-600 hover:text-rose-800 p-1"
                              title="बिघाड नोंद काढा"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
              {sub.faults.length === 0 && (
                <tr>
                  <td
                    colSpan={isAdmin ? 11 : 10}
                    className="p-6 text-center text-slate-500"
                  >
                    नोंद नाही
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
