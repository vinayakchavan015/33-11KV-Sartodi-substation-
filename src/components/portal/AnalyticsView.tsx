import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Plus,
  ExternalLink,
  X,
  BarChart3,
  Printer,
  CalendarRange,
  RefreshCw,
  Lock,
  Clock,
  Layers
} from 'lucide-react';
import {
  LoadRecord,
  LossHistoryRow,
  MonthlySummaryRow,
  SubstationRecord
} from '../../types/portal';
import { FEEDERS, getTodayStr, MONTHS } from '../../data/sartodiMasterData';
import {
  computeLossMonthSummary,
  computeMinMaxMonthStats,
  computeMonthlyInterruptions,
  dmyFull,
  formatDateTimeTag,
  pad2
} from '../../utils/portalStorage';
import {
  getSyncableMonths,
  LiveMonthRollup
} from '../../utils/automationEngine';
import { Time24Input } from './Time24Input';

interface AnalyticsViewProps {
  sub: SubstationRecord;
  isAdmin: boolean;
  canDownloadPdf: boolean;
  onPdfLocked: () => void;
  onBack: () => void;
  onSaveMonthEntry: (
    lossRow: LossHistoryRow,
    feederRows: MonthlySummaryRow[]
  ) => void;
  onSyncMonthlyAnalytics?: (months: LiveMonthRollup[]) => void;
}

const FY_MONTH_ORDER = [3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2]; // Apr..Dec, Jan..Mar

type VoltageFilterMode = 'both' | '33kv' | '11kv';

function triggerAnalyticsPrint() {
  document.body.classList.add('print-analytics');
  const done = () => {
    document.body.classList.remove('print-analytics');
    window.removeEventListener('afterprint', done);
  };
  window.addEventListener('afterprint', done);
  window.print();
}

interface KvMetaResult {
  max: number;
  maxDate: string;
  maxTime: string;
  min: number;
  minDate: string;
  minTime: string;
}

function parseLoadKvMinMaxWithMeta(
  loads: LoadRecord[],
  field: 'v33' | 'v11'
): KvMetaResult {
  let max = 0;
  let maxDate = '';
  let maxTime = '';
  let min = 0;
  let minDate = '';
  let minTime = '';
  loads.forEach((l) => {
    const raw = l[field];
    const nums = (String(raw || '').match(/\d+(?:\.\d+)?/g) || [])
      .map(Number)
      .filter((n) => !Number.isNaN(n) && n > 0);
    nums.forEach((n) => {
      if (max === 0 || n > max || (n === max && !maxTime && Boolean(l.time))) {
        max = n;
        maxDate = l.date || '';
        maxTime = l.time || '';
      }
      if (min === 0 || n < min || (n === min && !minTime && Boolean(l.time))) {
        min = n;
        minDate = l.date || '';
        minTime = l.time || '';
      }
    });
  });
  return { max, maxDate, maxTime, min, minDate, minTime };
}

const MM_KEY_BY_FEEDER = [
  'inc33',
  'tf1',
  'tf2',
  'hvtot',
  'saphala',
  'dfcc',
  'pargaon',
  'navghar'
] as const;

function buildLiveMonthFromDaily(
  sub: SubstationRecord,
  year: number,
  monthIdx: number
): {
  lossRow: LossHistoryRow | null;
  feederRows: MonthlySummaryRow[];
  hasAnyDaily: boolean;
} {
  const ym = `${year}-${pad2(monthIdx + 1)}`;
  const dlSummary = computeLossMonthSummary(sub, ym);
  const mmStats = computeMinMaxMonthStats(sub, ym);
  const intr = computeMonthlyInterruptions(sub, ym);

  const monthLoads = (sub.loads || []).filter((l) => (l.date || '').startsWith(ym));
  const v33FromLoads = parseLoadKvMinMaxWithMeta(monthLoads, 'v33');
  const v11FromLoads = parseLoadKvMinMaxWithMeta(monthLoads, 'v11');

  const hasMm = Object.values(mmStats).some((s) => s.mx !== null || s.mn !== null);
  const hasTrips = Object.values(intr).some((b) => b.any > 0);
  const hasLoss = dlSummary.full.length > 0 && (dlSummary.tot.inc > 0 || (dlSummary.ls.OG || 0) > 0);
  const hasAnyDaily = hasMm || hasTrips || hasLoss || monthLoads.length > 0;

  const lossRow: LossHistoryRow | null = hasLoss
    ? (() => {
        const inc = Math.round(dlSummary.tot.inc || 0);
        const out = Math.round(dlSummary.ls.OG || 0);
        const diff = inc - out;
        const pct = inc > 0 ? Number(((diff / inc) * 100).toFixed(3)) : 0;
        return {
          id: `live_sl_${year}_${monthIdx}`,
          year,
          monthIdx,
          month: MONTHS[monthIdx],
          incomerKwh: inc,
          outgoingKwh: out,
          diffKwh: diff,
          lossPct: pct
        };
      })()
    : null;

  if (!hasAnyDaily) {
    return { lossRow: null, feederRows: [], hasAnyDaily: false };
  }

  const intrKeyByFeeder: (string | null)[] = [
    'inc33',
    'tf1',
    'tf2',
    null,
    'saphala',
    'dfcc',
    'pargaon',
    'navghar'
  ];

  const volt33Max = mmStats.volt33?.mx ?? v33FromLoads.max;
  const volt33Min = mmStats.volt33?.mn ?? v33FromLoads.min;
  const volt33MaxDate = mmStats.volt33?.mx !== null ? mmStats.volt33.mxD : v33FromLoads.maxDate;
  const volt33MaxTime = mmStats.volt33?.mx !== null ? mmStats.volt33.mxT : v33FromLoads.maxTime;
  const volt33MinDate = mmStats.volt33?.mn !== null ? mmStats.volt33.mnD : v33FromLoads.minDate;
  const volt33MinTime = mmStats.volt33?.mn !== null ? mmStats.volt33.mnT : v33FromLoads.minTime;

  const volt11Max = mmStats.volt?.mx ?? v11FromLoads.max;
  const volt11Min = mmStats.volt?.mn ?? v11FromLoads.min;
  const volt11MaxDate = mmStats.volt?.mx !== null ? mmStats.volt.mxD : v11FromLoads.maxDate;
  const volt11MaxTime = mmStats.volt?.mx !== null ? mmStats.volt.mxT : v11FromLoads.maxTime;
  const volt11MinDate = mmStats.volt?.mn !== null ? mmStats.volt.mnD : v11FromLoads.minDate;
  const volt11MinTime = mmStats.volt?.mn !== null ? mmStats.volt.mnT : v11FromLoads.minTime;

  const feederRows: MonthlySummaryRow[] = FEEDERS.map((fName, fIdx) => {
    const mStat = mmStats[MM_KEY_BY_FEEDER[fIdx]];
    const iKey = intrKeyByFeeder[fIdx];
    const bucket = iKey ? intr[iKey] : null;
    const tp = bucket?.TP.n || 0;
    const ht = bucket?.HT.n || 0;
    const sd = bucket?.SD.n || 0;
    const bd = bucket?.BD.n || 0;
    const ls = bucket?.LS.n || 0;
    const totalTripping = tp + ht + sd + bd + ls;
    const durationMin = bucket
      ? bucket.TP.m + bucket.HT.m + bucket.SD.m + bucket.BD.m + bucket.LS.m + bucket.PL.m
      : 0;
    const maxLoad = mStat?.mx ?? 0;
    const minLoad = mStat?.mn ?? 0;
    const avgLoad =
      maxLoad > 0 || minLoad > 0
        ? Math.round(((maxLoad + minLoad) / 2) * 10) / 10
        : 0;

    return {
      id: `live_ms_${year}_${monthIdx}_${fIdx}`,
      year,
      monthIdx,
      month: MONTHS[monthIdx],
      feederIdx: fIdx,
      feeder: fName,
      tp,
      ht,
      sd,
      bd,
      ls,
      totalTripping,
      durationMin,
      maxLoad,
      minLoad,
      avgLoad,
      maxVolt: fIdx === 0 ? volt33Max : fIdx === 4 ? volt11Max : 0,
      minVolt: fIdx === 0 ? volt33Min : fIdx === 4 ? volt11Min : 0,
      drivePdfId: '',
      maxLoadDate: mStat?.mxD || '',
      maxLoadTime: mStat?.mxT || '',
      minLoadDate: mStat?.mnD || '',
      minLoadTime: mStat?.mnT || '',
      maxVoltDate: fIdx === 0 ? volt33MaxDate : fIdx === 4 ? volt11MaxDate : '',
      maxVoltTime: fIdx === 0 ? volt33MaxTime : fIdx === 4 ? volt11MaxTime : '',
      minVoltDate: fIdx === 0 ? volt33MinDate : fIdx === 4 ? volt11MinDate : '',
      minVoltTime: fIdx === 0 ? volt33MinTime : fIdx === 4 ? volt11MinTime : ''
    };
  });

  return { lossRow, feederRows, hasAnyDaily: true };
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  sub,
  isAdmin,
  canDownloadPdf,
  onPdfLocked,
  onBack,
  onSaveMonthEntry,
  onSyncMonthlyAnalytics
}) => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonthIdx = now.getMonth();
  const [confirmAutoSync, setConfirmAutoSync] = useState(false);

  const pendingSyncMonths = useMemo(
    () => getSyncableMonths(sub).filter((m) => m.needsSync),
    [sub]
  );

  // Discover all (year, monthIdx) pairs present in real-time daily registers (>= 2024)
  const dailyYmKeys = useMemo(() => {
    const keys = new Set<string>();
    const addDate = (d?: string) => {
      if (!d || d.length < 7) return;
      const y = Number(d.slice(0, 4));
      const m = Number(d.slice(5, 7)) - 1;
      if (y >= 2024 && m >= 0 && m <= 11) {
        keys.add(`${y}-${m}`);
      }
    };
    Object.keys(sub.dailyLosses || {}).forEach(addDate);
    Object.keys(sub.minmax || {}).forEach(addDate);
    (sub.trips || []).forEach((t) => addDate(t.date));
    (sub.loads || []).forEach((l) => addDate(l.date));
    return Array.from(keys);
  }, [sub.dailyLosses, sub.minmax, sub.trips, sub.loads]);

  // Merge saved historical monthly data with real-time daily register calculations (2024 onwards)
  const { mergedMonthlySummary, mergedLossHistory, liveMonthKeys } = useMemo(() => {
    const savedSummaryKeys = new Set(
      sub.monthlySummary.map((r) => `${r.year}-${r.monthIdx}`)
    );
    const savedLossKeys = new Set(
      sub.lossHistory.map((l) => `${l.year}-${l.monthIdx}`)
    );

    const extraSummary: MonthlySummaryRow[] = [];
    const extraLoss: LossHistoryRow[] = [];
    const liveKeys = new Set<string>();

    // Cache daily Min-Max & Load voltage metadata per ym so saved historical rows also display Date & Time whenever entered in Module 11 / Daily Loads
    const dailyMmCache = new Map<string, ReturnType<typeof computeMinMaxMonthStats>>();
    const dailyV33Cache = new Map<string, KvMetaResult>();
    const dailyV11Cache = new Map<string, KvMetaResult>();

    dailyYmKeys.forEach((key) => {
      const [yStr, mStr] = key.split('-');
      const yr = Number(yStr);
      const mIdx = Number(mStr);
      const ym = `${yr}-${pad2(mIdx + 1)}`;
      dailyMmCache.set(key, computeMinMaxMonthStats(sub, ym));
      const mLoads = (sub.loads || []).filter((l) => (l.date || '').startsWith(ym));
      if (mLoads.length > 0) {
        dailyV33Cache.set(key, parseLoadKvMinMaxWithMeta(mLoads, 'v33'));
        dailyV11Cache.set(key, parseLoadKvMinMaxWithMeta(mLoads, 'v11'));
      }

      const needSummary = !savedSummaryKeys.has(key);
      const needLoss = !savedLossKeys.has(key);
      if (!needSummary && !needLoss) return;

      const live = buildLiveMonthFromDaily(sub, yr, mIdx);
      if (needSummary && live.feederRows.length > 0) {
        extraSummary.push(...live.feederRows);
        liveKeys.add(key);
      }
      if (needLoss && live.lossRow) {
        extraLoss.push(live.lossRow);
        liveKeys.add(key);
      }
    });

    const enrichedSavedSummary = sub.monthlySummary.map((row) => {
      const key = `${row.year}-${row.monthIdx}`;
      const mmSt = dailyMmCache.get(key);
      const v33St = dailyV33Cache.get(key);
      const v11St = dailyV11Cache.get(key);
      if (!mmSt && !v33St && !v11St) return row;

      const mmKey = MM_KEY_BY_FEEDER[row.feederIdx];
      const fStat = mmKey && mmSt ? mmSt[mmKey] : undefined;
      const v33MmStat = mmSt?.volt33;
      const vStat = mmSt?.volt;

      return {
        ...row,
        maxLoadDate: row.maxLoadDate || fStat?.mxD || '',
        maxLoadTime: row.maxLoadTime || fStat?.mxT || '',
        minLoadDate: row.minLoadDate || fStat?.mnD || '',
        minLoadTime: row.minLoadTime || fStat?.mnT || '',
        maxVoltDate:
          row.maxVoltDate ||
          (row.feederIdx === 0
            ? v33MmStat?.mxD || v33St?.maxDate || ''
            : row.feederIdx === 4
            ? vStat?.mxD || v11St?.maxDate || ''
            : ''),
        maxVoltTime:
          row.maxVoltTime ||
          (row.feederIdx === 0
            ? v33MmStat?.mxT || v33St?.maxTime || ''
            : row.feederIdx === 4
            ? vStat?.mxT || v11St?.maxTime || ''
            : ''),
        minVoltDate:
          row.minVoltDate ||
          (row.feederIdx === 0
            ? v33MmStat?.mnD || v33St?.minDate || ''
            : row.feederIdx === 4
            ? vStat?.mnD || v11St?.minDate || ''
            : ''),
        minVoltTime:
          row.minVoltTime ||
          (row.feederIdx === 0
            ? v33MmStat?.mnT || v33St?.minTime || ''
            : row.feederIdx === 4
            ? vStat?.mnT || v11St?.minTime || ''
            : '')
      };
    });

    return {
      mergedMonthlySummary: [...enrichedSavedSummary, ...extraSummary],
      mergedLossHistory: [...sub.lossHistory, ...extraLoss],
      liveMonthKeys: liveKeys
    };
  }, [sub, dailyYmKeys]);

  const years = useMemo(() => {
    let maxY = Math.max(currentYear + 1, 2027);
    mergedMonthlySummary.forEach((r) => {
      if (r.year > maxY) maxY = r.year;
    });
    mergedLossHistory.forEach((r) => {
      if (r.year > maxY) maxY = r.year;
    });
    const list: number[] = [];
    for (let y = maxY; y >= 2024; y--) {
      list.push(y);
    }
    return list;
  }, [mergedMonthlySummary, mergedLossHistory, currentYear]);

  // Financial Years (April..March) from 2024 onwards (plus 2023-24 for Jan-Mar 2024)
  const fyStartYears = useMemo(() => {
    const currentFyStart = currentMonthIdx >= 3 ? currentYear : currentYear - 1;
    let maxFy = Math.max(currentFyStart + 1, 2026);
    mergedMonthlySummary.forEach((r) => {
      const fy = r.monthIdx >= 3 ? r.year : r.year - 1;
      if (fy > maxFy) maxFy = fy;
    });
    const list: number[] = [];
    for (let fy = maxFy; fy >= 2023; fy--) {
      list.push(fy);
    }
    return list;
  }, [mergedMonthlySummary, currentYear, currentMonthIdx]);

  const latestRef = useMemo(() => {
    const sorted = [...mergedMonthlySummary].sort(
      (a, b) => b.year - a.year || b.monthIdx - a.monthIdx
    );
    return sorted[0] || { year: Math.max(2026, currentYear), monthIdx: currentMonthIdx };
  }, [mergedMonthlySummary, currentYear, currentMonthIdx]);

  const [selectedYear, setSelectedYear] = useState<number>(latestRef.year);
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(latestRef.monthIdx);
  const [selectedFyStart, setSelectedFyStart] = useState<number>(() =>
    latestRef.monthIdx >= 3 ? latestRef.year : Math.max(2024, latestRef.year - 1)
  );
  const [selectedFeederIdx, setSelectedFeederIdx] = useState<number | 'all'>('all'); // 'all' = सर्व फिडर्स एकत्रित वार्षिक डेटा
  const [voltageFilter, setVoltageFilter] = useState<VoltageFilterMode>('both');
  const [showAddModal, setShowAddModal] = useState(false);

  // Modal state
  const [mYear, setMYear] = useState<number>(latestRef.year);
  const [mMonthIdx, setMMonthIdx] = useState<number>(latestRef.monthIdx);
  const [mInc, setMInc] = useState<string>('');
  const [mOut, setMOut] = useState<string>('');
  const [mDriveId, setMDriveId] = useState<string>('');
  const [mTp, setMTp] = useState<string>('0');
  const [mHt, setMHt] = useState<string>('0');
  const [mSd, setMSd] = useState<string>('0');
  const [mBd, setMBd] = useState<string>('0');
  const [mLs, setMLs] = useState<string>('0');
  const [mDur, setMDur] = useState<string>('0');
  const [mMaxL, setMMaxL] = useState<string>('0');
  const [mMinL, setMMinL] = useState<string>('0');
  const [mMaxLDate, setMMaxLDate] = useState<string>('');
  const [mMaxLTime, setMMaxLTime] = useState<string>('');
  const [mMinLDate, setMMinLDate] = useState<string>('');
  const [mMinLTime, setMMinLTime] = useState<string>('');
  const [mMaxV, setMMaxV] = useState<string>('33.8');
  const [mMinV, setMMinV] = useState<string>('31.0');
  const [mMaxV11, setMMaxV11] = useState<string>('11.7');
  const [mMinV11, setMMinV11] = useState<string>('10.4');
  const [autoFillNote, setAutoFillNote] = useState<string>('');

  const isAllFeeders = selectedFeederIdx === 'all';
  const activeFeederLabel = isAllFeeders
    ? 'सर्व फिडर्स — एकत्रित वार्षिक पूर्ण डेटा'
    : FEEDERS[selectedFeederIdx];

  // ==================== APRIL TO MARCH (FINANCIAL YEAR) COMPUTATION ====================
  const fyRows = useMemo(() => {
    const fIdxForSingle = typeof selectedFeederIdx === 'number' ? selectedFeederIdx : 0;
    return FY_MONTH_ORDER.map((mIdx) => {
      const yr = mIdx >= 3 ? selectedFyStart : selectedFyStart + 1;
      const monthAllFeeders = mergedMonthlySummary.filter(
        (r) => r.year === yr && r.monthIdx === mIdx
      );
      const feederRec = monthAllFeeders.find(
        (r) => r.feederIdx === fIdxForSingle
      );
      const inc33Rec = monthAllFeeders.find((r) => r.feederIdx === 0);
      const bus11Rec = monthAllFeeders.find(
        (r) => r.feederIdx === 4 && (r.maxVolt > 0 || r.minVolt > 0)
      );
      const lossRec = mergedLossHistory.find(
        (l) => l.year === yr && l.monthIdx === mIdx
      );

      const maxLoad = feederRec && feederRec.maxLoad > 0 ? feederRec.maxLoad : null;
      const minLoad =
        feederRec && (feederRec.minLoad > 0 || feederRec.maxLoad > 0)
          ? feederRec.minLoad
          : null;
      const avgLoad =
        feederRec && feederRec.avgLoad > 0 ? feederRec.avgLoad : null;

      const maxV33 = inc33Rec && inc33Rec.maxVolt > 0 ? inc33Rec.maxVolt : null;
      const minV33 = inc33Rec && inc33Rec.minVolt > 0 ? inc33Rec.minVolt : null;
      const maxV11 = bus11Rec && bus11Rec.maxVolt > 0 ? bus11Rec.maxVolt : null;
      const minV11 = bus11Rec && bus11Rec.minVolt > 0 ? bus11Rec.minVolt : null;

      const allFeedersTrips = monthAllFeeders.reduce(
        (s, r) => s + (Number(r.totalTripping) || 0),
        0
      );
      const allFeedersDur = monthAllFeeders.reduce(
        (s, r) => s + (Number(r.durationMin) || 0),
        0
      );

      const byIdx = new Map(monthAllFeeders.map((r) => [r.feederIdx, r]));

      return {
        key: `${yr}-${mIdx}`,
        year: yr,
        monthIdx: mIdx,
        monthName: MONTHS[mIdx],
        shortLabel: `${MONTHS[mIdx].slice(0, 3)} ${String(yr).slice(2)}`,
        hasData: Boolean(monthAllFeeders.length > 0 || lossRec),
        isLive: liveMonthKeys.has(`${yr}-${mIdx}`),
        maxLoad,
        maxLoadDate: feederRec?.maxLoadDate || '',
        maxLoadTime: feederRec?.maxLoadTime || '',
        minLoad,
        minLoadDate: feederRec?.minLoadDate || '',
        minLoadTime: feederRec?.minLoadTime || '',
        avgLoad,
        maxV33,
        maxV33Date: inc33Rec?.maxVoltDate || '',
        maxV33Time: inc33Rec?.maxVoltTime || '',
        minV33,
        minV33Date: inc33Rec?.minVoltDate || '',
        minV33Time: inc33Rec?.minVoltTime || '',
        maxV11,
        maxV11Date: bus11Rec?.maxVoltDate || '',
        maxV11Time: bus11Rec?.maxVoltTime || '',
        minV11,
        minV11Date: bus11Rec?.minVoltDate || '',
        minV11Time: bus11Rec?.minVoltTime || '',
        totalTripping: feederRec ? feederRec.totalTripping : null,
        durationMin: feederRec ? feederRec.durationMin : null,
        allFeedersTrips: monthAllFeeders.length > 0 ? allFeedersTrips : null,
        allFeedersDur: monthAllFeeders.length > 0 ? allFeedersDur : null,
        byIdx,
        lossPct: lossRec ? lossRec.lossPct : null
      };
    });
  }, [mergedMonthlySummary, mergedLossHistory, liveMonthKeys, selectedFyStart, selectedFeederIdx]);

  type PeakMeta = {
    val: number;
    label: string;
    key: string;
    date?: string;
    time?: string;
    feeder?: string;
  };

  const fyStats = useMemo(() => {
    const pickMax = (
      getter: (r: (typeof fyRows)[number]) => { val: number | null; date?: string; time?: string }
    ): PeakMeta | null => {
      let best: PeakMeta | null = null;
      fyRows.forEach((r) => {
        const cur = getter(r);
        if (cur.val !== null && (best === null || cur.val > best.val)) {
          best = {
            val: cur.val,
            label: `${r.monthName.slice(0, 3)} ${r.year}`,
            key: r.key,
            date: cur.date,
            time: cur.time
          };
        }
      });
      return best;
    };

    const pickMin = (
      getter: (r: (typeof fyRows)[number]) => { val: number | null; date?: string; time?: string },
      ignoreZero = false
    ): PeakMeta | null => {
      let best: PeakMeta | null = null;
      fyRows.forEach((r) => {
        const cur = getter(r);
        if (
          cur.val !== null &&
          (!ignoreZero || cur.val > 0) &&
          (best === null || cur.val < best.val)
        ) {
          best = {
            val: cur.val,
            label: `${r.monthName.slice(0, 3)} ${r.year}`,
            key: r.key,
            date: cur.date,
            time: cur.time
          };
        }
      });
      return best;
    };

    return {
      maxLoad: pickMax((r) => ({ val: r.maxLoad, date: r.maxLoadDate, time: r.maxLoadTime })),
      minLoad:
        pickMin((r) => ({ val: r.minLoad, date: r.minLoadDate, time: r.minLoadTime }), true) ||
        pickMin((r) => ({ val: r.minLoad, date: r.minLoadDate, time: r.minLoadTime }), false),
      maxV33: pickMax((r) => ({ val: r.maxV33, date: r.maxV33Date, time: r.maxV33Time })),
      minV33: pickMin((r) => ({ val: r.minV33, date: r.minV33Date, time: r.minV33Time }), true),
      maxV11: pickMax((r) => ({ val: r.maxV11, date: r.maxV11Date, time: r.maxV11Time })),
      minV11: pickMin((r) => ({ val: r.minV11, date: r.minV11Date, time: r.minV11Time }), true),
      totalTrips: fyRows.reduce((s, r) => s + (r.totalTripping || 0), 0),
      totalDuration: fyRows.reduce((s, r) => s + (r.durationMin || 0), 0),
      allFeedersTotalTrips: fyRows.reduce((s, r) => s + (r.allFeedersTrips || 0), 0),
      allFeedersTotalDuration: fyRows.reduce((s, r) => s + (r.allFeedersDur || 0), 0),
      monthsWithData: fyRows.filter((r) => r.hasData).length
    };
  }, [fyRows]);

  // Complete Annual All-Feeders Summary (all 8 feeders across April–March of selectedFyStart)
  const allFeedersFySummary = useMemo(() => {
    return FEEDERS.map((fName, fIdx) => {
      let maxLoad: PeakMeta | null = null;
      let minLoad: PeakMeta | null = null;
      let minLoadNonZero: PeakMeta | null = null;
      let avgSum = 0;
      let avgCnt = 0;
      let tp = 0;
      let ht = 0;
      let sd = 0;
      let bd = 0;
      let ls = 0;
      let totalTripping = 0;
      let durationMin = 0;
      let monthsCount = 0;

      for (const mRow of fyRows) {
        const rec = mRow.byIdx.get(fIdx);
        if (!rec) continue;
        monthsCount += 1;
        const mLabel = `${mRow.monthName.slice(0, 3)} ${mRow.year}`;

        if (rec.maxLoad > 0 && (!maxLoad || rec.maxLoad > maxLoad.val)) {
          maxLoad = {
            val: rec.maxLoad,
            label: mLabel,
            key: mRow.key,
            date: rec.maxLoadDate,
            time: rec.maxLoadTime,
            feeder: fName
          };
        }
        if (rec.minLoad > 0 && (!minLoadNonZero || rec.minLoad < minLoadNonZero.val)) {
          minLoadNonZero = {
            val: rec.minLoad,
            label: mLabel,
            key: mRow.key,
            date: rec.minLoadDate,
            time: rec.minLoadTime,
            feeder: fName
          };
        }
        if (
          (rec.minLoad > 0 || rec.maxLoad > 0) &&
          (!minLoad || rec.minLoad < minLoad.val)
        ) {
          minLoad = {
            val: rec.minLoad,
            label: mLabel,
            key: mRow.key,
            date: rec.minLoadDate,
            time: rec.minLoadTime,
            feeder: fName
          };
        }
        if (rec.avgLoad > 0) {
          avgSum += rec.avgLoad;
          avgCnt += 1;
        }
        tp += Number(rec.tp) || 0;
        ht += Number(rec.ht) || 0;
        sd += Number(rec.sd) || 0;
        bd += Number(rec.bd) || 0;
        ls += Number(rec.ls) || 0;
        totalTripping += Number(rec.totalTripping) || 0;
        durationMin += Number(rec.durationMin) || 0;
      }

      return {
        feederIdx: fIdx,
        feeder: fName,
        maxLoad: maxLoad as PeakMeta | null,
        minLoad: (minLoadNonZero || minLoad) as PeakMeta | null,
        avgLoad: avgCnt > 0 ? Math.round((avgSum / avgCnt) * 10) / 10 : null,
        tp,
        ht,
        sd,
        bd,
        ls,
        totalTripping,
        durationMin,
        monthsCount
      };
    });
  }, [fyRows]);

  const allFeedersOverall = useMemo(() => {
    let peakMax: PeakMeta | null = null;
    let lowestMin: PeakMeta | null = null;
    let tp = 0;
    let ht = 0;
    let sd = 0;
    let bd = 0;
    let ls = 0;
    let totalTripping = 0;
    let durationMin = 0;

    for (const f of allFeedersFySummary) {
      if (f.maxLoad && (!peakMax || f.maxLoad.val > peakMax.val)) {
        peakMax = f.maxLoad;
      }
      if (
        f.minLoad &&
        f.minLoad.val > 0 &&
        (!lowestMin || f.minLoad.val < lowestMin.val)
      ) {
        lowestMin = f.minLoad;
      }
      tp += f.tp;
      ht += f.ht;
      sd += f.sd;
      bd += f.bd;
      ls += f.ls;
      totalTripping += f.totalTripping;
      durationMin += f.durationMin;
    }

    return { peakMax, lowestMin, tp, ht, sd, bd, ls, totalTripping, durationMin };
  }, [allFeedersFySummary]);

  const fyLabel = `FY ${selectedFyStart}-${String(selectedFyStart + 1).slice(2)} (एप्रिल ${selectedFyStart} ते मार्च ${selectedFyStart + 1})`;

  // ==================== MONTHLY DETAIL COMPUTATION ====================
  const monthRows = useMemo(
    () =>
      mergedMonthlySummary
        .filter((r) => r.year === selectedYear && r.monthIdx === selectedMonthIdx)
        .sort((a, b) => a.feederIdx - b.feederIdx),
    [mergedMonthlySummary, selectedYear, selectedMonthIdx]
  );

  const monthLoss = useMemo(
    () =>
      mergedLossHistory.find(
        (l) => l.year === selectedYear && l.monthIdx === selectedMonthIdx
      ),
    [mergedLossHistory, selectedYear, selectedMonthIdx]
  );

  const isSelectedMonthLive = liveMonthKeys.has(`${selectedYear}-${selectedMonthIdx}`);

  const drivePdfId = monthRows.find((r) => r.drivePdfId)?.drivePdfId || '';

  const monthTotalTripping = monthRows.reduce(
    (acc, r) => acc + (Number(r.totalTripping) || 0),
    0
  );
  const monthTotalDuration = monthRows.reduce(
    (acc, r) => acc + (Number(r.durationMin) || 0),
    0
  );

  // Annual bar chart data (12 months for selectedYear)
  const yearLossBars = useMemo(() => {
    return MONTHS.map((m, idx) => {
      const rec = mergedLossHistory.find(
        (l) => l.year === selectedYear && l.monthIdx === idx
      );
      return {
        monthIdx: idx,
        short: m.slice(0, 3),
        incomer: rec?.incomerKwh ?? 0,
        outgoing: rec?.outgoingKwh ?? 0,
        lossPct: rec?.lossPct ?? null
      };
    });
  }, [mergedLossHistory, selectedYear]);

  const maxKwh = Math.max(
    1,
    ...yearLossBars.map((b) => Math.max(b.incomer, b.outgoing))
  );

  const sortedAllLoss = useMemo(
    () =>
      [...mergedLossHistory].sort(
        (a, b) => b.year - a.year || b.monthIdx - a.monthIdx
      ),
    [mergedLossHistory]
  );

  const fillModalFromDaily = (yr: number, mIdx: number) => {
    const live = buildLiveMonthFromDaily(sub, yr, mIdx);
    if (!live.hasAnyDaily) {
      setAutoFillNote(`${MONTHS[mIdx]} ${yr} साठी दैनिक रजिस्टरमध्ये अजून डेटा नाही.`);
      return;
    }
    if (live.lossRow) {
      setMInc(String(live.lossRow.incomerKwh));
      setMOut(String(live.lossRow.outgoingKwh));
    }
    const incRow = live.feederRows[0];
    const bus11Row = live.feederRows[4];
    if (incRow) {
      setMTp(String(incRow.tp));
      setMHt(String(incRow.ht));
      setMSd(String(incRow.sd));
      setMBd(String(incRow.bd));
      setMLs(String(incRow.ls));
      setMDur(String(incRow.durationMin));
      setMMaxL(String(incRow.maxLoad));
      setMMinL(String(incRow.minLoad));
      setMMaxLDate(incRow.maxLoadDate || '');
      setMMaxLTime(incRow.maxLoadTime || '');
      setMMinLDate(incRow.minLoadDate || '');
      setMMinLTime(incRow.minLoadTime || '');
      if (incRow.maxVolt > 0) setMMaxV(String(incRow.maxVolt));
      if (incRow.minVolt > 0) setMMinV(String(incRow.minVolt));
    }
    if (bus11Row) {
      if (bus11Row.maxVolt > 0) setMMaxV11(String(bus11Row.maxVolt));
      if (bus11Row.minVolt > 0) setMMinV11(String(bus11Row.minVolt));
    }
    setAutoFillNote(`${MONTHS[mIdx]} ${yr} चा रिअल-टाईम दैनिक डेटा (दिनांक व वेळेसह) यशस्वीरित्या भरला!`);
  };

  const openModalForCurrent = () => {
    setMYear(selectedYear);
    setMMonthIdx(selectedMonthIdx);
    setMInc(monthLoss ? String(monthLoss.incomerKwh) : '');
    setMOut(monthLoss ? String(monthLoss.outgoingKwh) : '');
    setMDriveId(drivePdfId);
    const mainRow = monthRows.find((r) => r.feederIdx === 0);
    const bus11Row = monthRows.find((r) => r.feederIdx === 4);
    setMTp(String(mainRow?.tp ?? 0));
    setMHt(String(mainRow?.ht ?? 0));
    setMSd(String(mainRow?.sd ?? 0));
    setMBd(String(mainRow?.bd ?? 0));
    setMLs(String(mainRow?.ls ?? 0));
    setMDur(String(mainRow?.durationMin ?? 0));
    setMMaxL(String(mainRow?.maxLoad ?? 0));
    setMMinL(String(mainRow?.minLoad ?? 0));
    setMMaxLDate(mainRow?.maxLoadDate || '');
    setMMaxLTime(mainRow?.maxLoadTime || '');
    setMMinLDate(mainRow?.minLoadDate || '');
    setMMinLTime(mainRow?.minLoadTime || '');
    setMMaxV(String(mainRow?.maxVolt || 33.8));
    setMMinV(String(mainRow?.minVolt || 31.0));
    setMMaxV11(String(bus11Row?.maxVolt || 11.7));
    setMMinV11(String(bus11Row?.minVolt || 10.4));
    setAutoFillNote('');
    setShowAddModal(true);
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    const inc = Number(mInc) || 0;
    const out = Number(mOut) || 0;
    const diff = inc - out;
    const pct = inc > 0 ? Number(((diff / inc) * 100).toFixed(3)) : 0;

    const lossRow: LossHistoryRow = {
      id: `sl_${mYear}_${mMonthIdx}`,
      year: mYear,
      monthIdx: mMonthIdx,
      month: MONTHS[mMonthIdx],
      incomerKwh: inc,
      outgoingKwh: out,
      diffKwh: diff,
      lossPct: pct
    };

    const tp = Number(mTp) || 0;
    const ht = Number(mHt) || 0;
    const sd = Number(mSd) || 0;
    const bd = Number(mBd) || 0;
    const ls = Number(mLs) || 0;
    const tot = tp + ht + sd + bd + ls;
    const maxL = Number(mMaxL) || 0;
    const minL = Number(mMinL) || 0;

    const existingForMonth = sub.monthlySummary.filter(
      (r) => r.year === mYear && r.monthIdx === mMonthIdx
    );
    const liveFallback = buildLiveMonthFromDaily(sub, mYear, mMonthIdx);
    const baseRows: MonthlySummaryRow[] =
      existingForMonth.length > 0
        ? existingForMonth
        : liveFallback.feederRows.length > 0
        ? liveFallback.feederRows.map((r) => ({
            ...r,
            id: `ms_${mYear}_${mMonthIdx}_${r.feederIdx}`
          }))
        : FEEDERS.map((fName, fIdx) => ({
            id: `ms_${mYear}_${mMonthIdx}_${fIdx}`,
            year: mYear,
            monthIdx: mMonthIdx,
            month: MONTHS[mMonthIdx],
            feederIdx: fIdx,
            feeder: fName,
            tp: 0,
            ht: 0,
            sd: 0,
            bd: 0,
            ls: 0,
            totalTripping: 0,
            durationMin: 0,
            maxLoad: 0,
            minLoad: 0,
            avgLoad: 0,
            maxVolt: 0,
            minVolt: 0,
            drivePdfId: ''
          }));

    const feederRows: MonthlySummaryRow[] = baseRows.map((r) => {
      if (r.feederIdx === 0) {
        return {
          ...r,
          tp,
          ht,
          sd,
          bd,
          ls,
          totalTripping: tot,
          durationMin: Number(mDur) || 0,
          maxLoad: maxL,
          minLoad: minL,
          avgLoad: Math.round(((maxL + minL) / 2) * 10) / 10,
          maxVolt: Number(mMaxV) || 0,
          minVolt: Number(mMinV) || 0,
          drivePdfId: mDriveId.trim(),
          maxLoadDate: mMaxLDate.trim(),
          maxLoadTime: mMaxLTime.trim(),
          minLoadDate: mMinLDate.trim(),
          minLoadTime: mMinLTime.trim()
        };
      }
      if (r.feederIdx === 4) {
        return {
          ...r,
          maxVolt: Number(mMaxV11) || 0,
          minVolt: Number(mMinV11) || 0
        };
      }
      return r;
    });

    onSaveMonthEntry(lossRow, feederRows);
    setSelectedYear(mYear);
    setSelectedMonthIdx(mMonthIdx);
    setSelectedFyStart(mMonthIdx >= 3 ? mYear : Math.max(2023, mYear - 1));
    setShowAddModal(false);
  };

  // Helper for FY Load Chart max scaling
  const fyChartMaxLoad = Math.max(
    10,
    ...fyRows.map((r) => r.maxLoad || 0)
  );

  return (
    <section id="view-analytics" className="space-y-5">
      {/* Header Bar (No Print) */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold px-3 py-1.5 rounded-lg"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>मुख्यपृष्ठ</span>
          </button>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
              <BarChart3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>मासिक इतिहास व अ‍ॅनालिटिक्स (2024 पासून पुढे)</span>
              {isSelectedMonthLive && (
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                  लाईव्ह दैनिक डेटा
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              जानेवारी २०२४ पासून पुढील ऐतिहासिक व रिअल-टाईम डेटा • एप्रिल ते मार्च वार्षिक Min-Max लोड, व्होल्टेज व लॉस इतिहास
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold px-3 py-1.5 rounded-lg"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                वर्ष {y}
              </option>
            ))}
          </select>

          <select
            value={selectedMonthIdx}
            onChange={(e) => setSelectedMonthIdx(Number(e.target.value))}
            className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold px-3 py-1.5 rounded-lg"
          >
            {MONTHS.map((m, idx) => (
              <option key={m} value={idx}>
                {m}
              </option>
            ))}
          </select>

          {drivePdfId &&
            (canDownloadPdf ? (
              <a
                href={`https://drive.google.com/file/d/${drivePdfId}/view`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>अधिकृत Drive PDF</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={onPdfLocked}
                className="inline-flex items-center gap-1.5 bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 text-xs font-bold px-3 py-1.5 rounded-lg whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Drive PDF (परवानगी आवश्यक)</span>
              </button>
            ))}

          {isAdmin && (
            <button
              type="button"
              onClick={openModalForCurrent}
              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>नवीन महिना जोडा / संपादन</span>
            </button>
          )}
        </div>
      </div>

      {/* Auto-Sync Daily Registers -> Monthly Analytics Banner */}
      {pendingSyncMonths.length > 0 && (
        <div className="no-print bg-indigo-50/85 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <RefreshCw className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <div className="font-extrabold text-indigo-950 dark:text-indigo-100">
                दैनिक नोंदींमधून मासिक ऑटो-अपडेट उपलब्ध ({pendingSyncMonths.length} महिने)
              </div>
              <div className="text-indigo-800/90 dark:text-indigo-300 mt-0.5">
                {pendingSyncMonths
                  .slice(0, 3)
                  .map(
                    (m) =>
                      `${m.label} (${m.lossRow ? `लॉस ${m.lossRow.lossPct.toFixed(2)}%` : `${m.fullLossDays} दिवस`} • ${m.totalTrippingSum} ट्रिप)`
                  )
                  .join(' | ')}
              </div>
            </div>
          </div>

          {isAdmin && onSyncMonthlyAnalytics && (
            <div className="flex items-center gap-2">
              {!confirmAutoSync ? (
                <button
                  type="button"
                  onClick={() => setConfirmAutoSync(true)}
                  className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl shadow-sm whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>दैनिक डेटा मासिक रिपोर्टमध्ये सेव्ह करा</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 rounded-xl px-2.5 py-1.5">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    {pendingSyncMonths.length} महिने अपडेट करायचे?
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmAutoSync(false)}
                    className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-bold"
                  >
                    रद्द
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSyncMonthlyAnalytics(pendingSyncMonths);
                      setConfirmAutoSync(false);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                  >
                    होय, सेव्ह करा
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================== FINANCIAL YEAR (APRIL TO MARCH) MIN-MAX LOAD & VOLTAGE ==================== */}
      <div
        id="fyAnalyticsPrintArea"
        className="bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900/70 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4"
      >
        {/* Print-Only Official MSEDCL FY Report Header */}
        <div className="print-only-block pb-2 mb-3 border-b-2 border-slate-900 text-center">
          <div className="text-[11px] font-extrabold uppercase">
            MAHARASHTRA STATE ELECTRICITY DISTRIBUTION CO. LTD. (MSEDCL)
          </div>
          <div className="text-base font-black">
            {sub.name} (CODE: {sub.code}) — {sub.division}
          </div>
          <div className="text-xs font-bold">
            वार्षिक (एप्रिल–मार्च) मिनिमम / मॅक्झिमम लोड व व्होल्टेज अहवाल • {fyLabel} • फिडर: {activeFeederLabel} • दिनांक: {dmyFull(getTodayStr())}
          </div>
        </div>

        {/* FY Section Controls (No Print) */}
        <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3.5">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <CalendarRange className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              एप्रिल ते मार्च पूर्ण वार्षिक Min / Max लोड व व्होल्टेज विश्लेषण
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              आर्थिक वर्ष, फिडर व व्होल्टेज स्तर (33 kV / 11 kV) निवडा — संपूर्ण १२ महिन्यांचे कमाल व किमान आकडे त्वरित पहा
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!canDownloadPdf) {
                onPdfLocked();
                return;
              }
              triggerAnalyticsPrint();
            }}
            className={`inline-flex items-center justify-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-lg shadow-sm whitespace-nowrap self-start lg:self-auto ${
              canDownloadPdf
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
            }`}
          >
            {canDownloadPdf ? (
              <>
                <Printer className="w-3.5 h-3.5" />
                <span>वार्षिक (एप्रिल–मार्च) PDF प्रिंट</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>वार्षिक PDF (ॲडमिन परवानगी आवश्यक)</span>
              </>
            )}
          </button>
        </div>

        {/* Filter Bar: Financial Year + Feeder + Selected Voltage */}
        <div className="no-print grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
          {/* Financial Year Selector */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              १. आर्थिक वर्ष निवडा (एप्रिल ते मार्च)
            </label>
            <select
              value={selectedFyStart}
              onChange={(e) => setSelectedFyStart(Number(e.target.value))}
              className="w-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-bold px-3 py-2 rounded-lg"
            >
              {fyStartYears.map((fy) => (
                <option key={fy} value={fy}>
                  FY {fy}-{String(fy + 1).slice(2)} (एप्रिल {fy} – मार्च {fy + 1})
                </option>
              ))}
            </select>
          </div>

          {/* Feeder Selector (All Feeders Combined + Individual Feeders) */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              २. फिडर / उपकरण निवडा (सर्व एकत्रित किंवा एक फिडर)
            </label>
            <select
              value={selectedFeederIdx}
              onChange={(e) =>
                setSelectedFeederIdx(
                  e.target.value === 'all' ? 'all' : Number(e.target.value)
                )
              }
              className="w-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-bold px-3 py-2 rounded-lg"
            >
              <option value="all">
                ★ सर्व फिडर्स — एकत्रित वार्षिक पूर्ण डेटा (All 8 Feeders)
              </option>
              {FEEDERS.map((f, idx) => (
                <option key={f} value={idx}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          {/* Selected Voltage Selector */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              ३. व्होल्टेज निवडा (Selected Volt Max / Min)
            </label>
            <div className="grid grid-cols-3 border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden bg-white dark:bg-slate-900">
              {(
                [
                  { id: 'both', label: 'दोन्ही kV' },
                  { id: '33kv', label: '33 kV' },
                  { id: '11kv', label: '11 kV' }
                ] as const
              ).map((opt, idx) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVoltageFilter(opt.id)}
                  className={`py-2 text-xs font-bold transition-colors ${
                    idx === 1 ? 'border-x border-slate-300 dark:border-slate-700' : ''
                  } ${
                    voltageFilter === opt.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4 Highlighted Annual Min/Max KPI Cards for Selected FY, Feeder (or All Feeders) & Voltage */}
        {(() => {
          const kpiMaxLoad = isAllFeeders ? allFeedersOverall.peakMax : fyStats.maxLoad;
          const kpiMinLoad = isAllFeeders ? allFeedersOverall.lowestMin : fyStats.minLoad;
          const maxLoadDt = kpiMaxLoad ? formatDateTimeTag(kpiMaxLoad.date, kpiMaxLoad.time) : '';
          const minLoadDt = kpiMinLoad ? formatDateTimeTag(kpiMinLoad.date, kpiMinLoad.time) : '';
          const maxV33Dt = fyStats.maxV33 ? formatDateTimeTag(fyStats.maxV33.date, fyStats.maxV33.time) : '';
          const minV33Dt = fyStats.minV33 ? formatDateTimeTag(fyStats.minV33.date, fyStats.minV33.time) : '';
          const maxV11Dt = fyStats.maxV11 ? formatDateTimeTag(fyStats.maxV11.date, fyStats.maxV11.time) : '';
          const minV11Dt = fyStats.minV11 ? formatDateTimeTag(fyStats.minV11.date, fyStats.minV11.time) : '';

          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* FY Max Load */}
              <div className="bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/80 rounded-xl p-3.5">
                <div className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                  वार्षिक कमाल लोड (Max Load) • {isAllFeeders ? 'सर्व फिडर्स' : FEEDERS[selectedFeederIdx]}
                </div>
                <div className="text-2xl font-black text-rose-700 dark:text-rose-400 mt-1 tabular-nums">
                  {kpiMaxLoad ? `${kpiMaxLoad.val} A` : '—'}
                </div>
                <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mt-0.5">
                  {kpiMaxLoad
                    ? `${isAllFeeders && kpiMaxLoad.feeder ? `${kpiMaxLoad.feeder} • ` : ''}महिना: ${kpiMaxLoad.label}`
                    : 'डेटा उपलब्ध नाही'}
                </div>
                {maxLoadDt && (
                  <div className="inline-flex items-center gap-1 text-[10.5px] font-bold text-rose-700 dark:text-rose-300 mt-1">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{maxLoadDt}</span>
                  </div>
                )}
              </div>

              {/* FY Min Load */}
              <div className="bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/80 rounded-xl p-3.5">
                <div className="text-[11px] font-bold text-sky-700 dark:text-sky-300">
                  वार्षिक किमान लोड (Min Load) • {isAllFeeders ? 'सर्व फिडर्स' : FEEDERS[selectedFeederIdx]}
                </div>
                <div className="text-2xl font-black text-sky-700 dark:text-sky-400 mt-1 tabular-nums">
                  {kpiMinLoad ? `${kpiMinLoad.val} A` : '—'}
                </div>
                <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mt-0.5">
                  {kpiMinLoad
                    ? `${isAllFeeders && kpiMinLoad.feeder ? `${kpiMinLoad.feeder} • ` : ''}महिना: ${kpiMinLoad.label}`
                    : 'डेटा उपलब्ध नाही'}
                </div>
                {minLoadDt && (
                  <div className="inline-flex items-center gap-1 text-[10.5px] font-bold text-sky-700 dark:text-sky-300 mt-1">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{minLoadDt}</span>
                  </div>
                )}
              </div>

              {/* Selected Voltage MAX */}
              <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/80 rounded-xl p-3.5">
                <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  सिलेक्ट केलेले कमाल व्होल्टेज (Max kV) —{' '}
                  {voltageFilter === '33kv'
                    ? '33 kV'
                    : voltageFilter === '11kv'
                    ? '11 kV'
                    : '33 kV & 11 kV'}
                </div>
                {voltageFilter === '33kv' && (
                  <>
                    <div className="text-2xl font-black text-amber-700 dark:text-amber-400 mt-1 tabular-nums">
                      {fyStats.maxV33 ? `${fyStats.maxV33.val} kV` : '—'}
                    </div>
                    <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mt-0.5">
                      {fyStats.maxV33 ? `महिना: ${fyStats.maxV33.label}` : 'डेटा उपलब्ध नाही'}
                    </div>
                    {maxV33Dt && (
                      <div className="inline-flex items-center gap-1 text-[10.5px] font-bold text-amber-800 dark:text-amber-300 mt-1">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{maxV33Dt}</span>
                      </div>
                    )}
                  </>
                )}
                {voltageFilter === '11kv' && (
                  <>
                    <div className="text-2xl font-black text-amber-700 dark:text-amber-400 mt-1 tabular-nums">
                      {fyStats.maxV11 ? `${fyStats.maxV11.val} kV` : '—'}
                    </div>
                    <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mt-0.5">
                      {fyStats.maxV11 ? `महिना: ${fyStats.maxV11.label}` : 'डेटा उपलब्ध नाही'}
                    </div>
                    {maxV11Dt && (
                      <div className="inline-flex items-center gap-1 text-[10.5px] font-bold text-amber-800 dark:text-amber-300 mt-1">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{maxV11Dt}</span>
                      </div>
                    )}
                  </>
                )}
                {voltageFilter === 'both' && (
                  <div className="mt-1 space-y-1.5 tabular-nums">
                    <div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-extrabold text-rose-700 dark:text-rose-400">
                          33 kV: {fyStats.maxV33 ? `${fyStats.maxV33.val} kV` : '—'}
                        </span>
                        <span className="text-[10.5px] font-semibold text-slate-600 dark:text-slate-400">
                          {fyStats.maxV33 ? fyStats.maxV33.label : ''}
                        </span>
                      </div>
                      {maxV33Dt && (
                        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          🕒 {maxV33Dt}
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-extrabold text-blue-700 dark:text-blue-400">
                          11 kV: {fyStats.maxV11 ? `${fyStats.maxV11.val} kV` : '—'}
                        </span>
                        <span className="text-[10.5px] font-semibold text-slate-600 dark:text-slate-400">
                          {fyStats.maxV11 ? fyStats.maxV11.label : ''}
                        </span>
                      </div>
                      {maxV11Dt && (
                        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          🕒 {maxV11Dt}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Selected Voltage MIN */}
              <div className="bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/80 rounded-xl p-3.5">
                <div className="text-[11px] font-bold text-indigo-800 dark:text-indigo-300">
                  सिलेक्ट केलेले किमान व्होल्टेज (Min kV) —{' '}
                  {voltageFilter === '33kv'
                    ? '33 kV'
                    : voltageFilter === '11kv'
                    ? '11 kV'
                    : '33 kV & 11 kV'}
                </div>
                {voltageFilter === '33kv' && (
                  <>
                    <div className="text-2xl font-black text-indigo-700 dark:text-indigo-400 mt-1 tabular-nums">
                      {fyStats.minV33 ? `${fyStats.minV33.val} kV` : '—'}
                    </div>
                    <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mt-0.5">
                      {fyStats.minV33 ? `महिना: ${fyStats.minV33.label}` : 'डेटा उपलब्ध नाही'}
                    </div>
                    {minV33Dt && (
                      <div className="inline-flex items-center gap-1 text-[10.5px] font-bold text-indigo-700 dark:text-indigo-300 mt-1">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{minV33Dt}</span>
                      </div>
                    )}
                  </>
                )}
                {voltageFilter === '11kv' && (
                  <>
                    <div className="text-2xl font-black text-indigo-700 dark:text-indigo-400 mt-1 tabular-nums">
                      {fyStats.minV11 ? `${fyStats.minV11.val} kV` : '—'}
                    </div>
                    <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mt-0.5">
                      {fyStats.minV11 ? `महिना: ${fyStats.minV11.label}` : 'डेटा उपलब्ध नाही'}
                    </div>
                    {minV11Dt && (
                      <div className="inline-flex items-center gap-1 text-[10.5px] font-bold text-indigo-700 dark:text-indigo-300 mt-1">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{minV11Dt}</span>
                      </div>
                    )}
                  </>
                )}
                {voltageFilter === 'both' && (
                  <div className="mt-1 space-y-1.5 tabular-nums">
                    <div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-extrabold text-rose-700 dark:text-rose-400">
                          33 kV: {fyStats.minV33 ? `${fyStats.minV33.val} kV` : '—'}
                        </span>
                        <span className="text-[10.5px] font-semibold text-slate-600 dark:text-slate-400">
                          {fyStats.minV33 ? fyStats.minV33.label : ''}
                        </span>
                      </div>
                      {minV33Dt && (
                        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          🕒 {minV33Dt}
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-extrabold text-blue-700 dark:text-blue-400">
                          11 kV: {fyStats.minV11 ? `${fyStats.minV11.val} kV` : '—'}
                        </span>
                        <span className="text-[10.5px] font-semibold text-slate-600 dark:text-slate-400">
                          {fyStats.minV11 ? fyStats.minV11.label : ''}
                        </span>
                      </div>
                      {minV11Dt && (
                        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          🕒 {minV11Dt}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {isAllFeeders ? (
          /* ==================== ALL FEEDERS COMBINED ANNUAL FULL VIEW ==================== */
          <div className="space-y-4">
            {/* Compact Combined Annual Summary Strip */}
            <div className="bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/80 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-extrabold text-indigo-900 dark:text-indigo-200">
                <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>
                  {fyLabel} • सर्व ८ फिडर्सचा एकत्रित वार्षिक पूर्ण डेटा ({fyStats.monthsWithData} महिने उपलब्ध)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                <span>
                  एकूण ट्रिपिंग: <strong className="text-rose-700 dark:text-rose-400">{allFeedersOverall.totalTripping}</strong>
                </span>
                <span>
                  एकूण कालावधी: <strong className="text-amber-700 dark:text-amber-400">{allFeedersOverall.durationMin.toLocaleString('en-IN')} मि.</strong>
                </span>
              </div>
            </div>

            {/* Table A: Complete Annual All-8-Feeders Consolidated Summary Table */}
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                  १) सर्व ८ फिडर्सचा वार्षिक एकत्रित सारांश तक्ता ({fyLabel})
                </h4>
                <span className="no-print text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  एखाद्या फिडरचा १२ महिन्यांचा ग्राफ पाहण्यासाठी ओळीवर क्लिक करा
                </span>
              </div>
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">
                  <tr>
                    <th className="px-3 py-2.5">फिडर / उपकरण</th>
                    <th className="px-2.5 py-2.5 text-right">वार्षिक Max Load (A) • महिना / दिनांक व वेळ</th>
                    <th className="px-2.5 py-2.5 text-right">वार्षिक Min Load (A) • महिना / दिनांक व वेळ</th>
                    <th className="px-2 py-2.5 text-right">Avg (A)</th>
                    <th className="px-1.5 py-2.5 text-center">T/P</th>
                    <th className="px-1.5 py-2.5 text-center">H/T</th>
                    <th className="px-1.5 py-2.5 text-center">S/D</th>
                    <th className="px-1.5 py-2.5 text-center">B/D</th>
                    <th className="px-1.5 py-2.5 text-center">L/S</th>
                    <th className="px-2 py-2.5 text-center">एकूण</th>
                    <th className="px-2.5 py-2.5 text-right">कालावधी (मि.)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
                  {allFeedersFySummary.map((row) => {
                    const maxDt = row.maxLoad ? formatDateTimeTag(row.maxLoad.date, row.maxLoad.time) : '';
                    const minDt = row.minLoad ? formatDateTimeTag(row.minLoad.date, row.minLoad.time) : '';
                    return (
                      <tr
                        key={row.feeder}
                        onClick={() => setSelectedFeederIdx(row.feederIdx)}
                        className="cursor-pointer hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 transition-colors"
                      >
                        <td className="px-3 py-2 font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
                          {row.feeder}
                        </td>
                        <td className="px-2.5 py-2 text-right">
                          {row.maxLoad ? (
                            <div>
                              <span className="font-black text-rose-700 dark:text-rose-400">
                                {row.maxLoad.val} A
                              </span>{' '}
                              <span className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                                ({row.maxLoad.label})
                              </span>
                              {maxDt && (
                                <div className="text-[10px] font-bold text-rose-600 dark:text-rose-300">
                                  🕒 {maxDt}
                                </div>
                              )}
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-2.5 py-2 text-right">
                          {row.minLoad ? (
                            <div>
                              <span className="font-black text-sky-700 dark:text-sky-400">
                                {row.minLoad.val} A
                              </span>{' '}
                              <span className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                                ({row.minLoad.label})
                              </span>
                              {minDt && (
                                <div className="text-[10px] font-bold text-sky-600 dark:text-sky-300">
                                  🕒 {minDt}
                                </div>
                              )}
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-2 py-2 text-right text-slate-600 dark:text-slate-400">
                          {row.avgLoad !== null ? `${row.avgLoad}` : '—'}
                        </td>
                        <td className="px-1.5 py-2 text-center">{row.tp}</td>
                        <td className="px-1.5 py-2 text-center">{row.ht}</td>
                        <td className="px-1.5 py-2 text-center">{row.sd}</td>
                        <td className="px-1.5 py-2 text-center">{row.bd}</td>
                        <td className="px-1.5 py-2 text-center">{row.ls}</td>
                        <td className="px-2 py-2 text-center font-extrabold text-rose-700 dark:text-rose-400">
                          {row.totalTripping}
                        </td>
                        <td className="px-2.5 py-2 text-right font-bold">
                          {row.durationMin.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-slate-100 dark:bg-slate-800 font-extrabold text-slate-900 dark:text-white">
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      एकूण सर्व फिडर्स (FY {selectedFyStart}-{String(selectedFyStart + 1).slice(2)})
                    </td>
                    <td className="px-2.5 py-2.5 text-right text-rose-700 dark:text-rose-400">
                      {allFeedersOverall.peakMax
                        ? `Peak: ${allFeedersOverall.peakMax.val} A (${allFeedersOverall.peakMax.label})`
                        : '—'}
                    </td>
                    <td className="px-2.5 py-2.5 text-right text-sky-700 dark:text-sky-400">
                      {allFeedersOverall.lowestMin
                        ? `Lowest: ${allFeedersOverall.lowestMin.val} A (${allFeedersOverall.lowestMin.label})`
                        : '—'}
                    </td>
                    <td className="px-2 py-2.5 text-right">—</td>
                    <td className="px-1.5 py-2.5 text-center">{allFeedersOverall.tp}</td>
                    <td className="px-1.5 py-2.5 text-center">{allFeedersOverall.ht}</td>
                    <td className="px-1.5 py-2.5 text-center">{allFeedersOverall.sd}</td>
                    <td className="px-1.5 py-2.5 text-center">{allFeedersOverall.bd}</td>
                    <td className="px-1.5 py-2.5 text-center">{allFeedersOverall.ls}</td>
                    <td className="px-2 py-2.5 text-center text-rose-700 dark:text-rose-400">
                      {allFeedersOverall.totalTripping}
                    </td>
                    <td className="px-2.5 py-2.5 text-right">
                      {allFeedersOverall.durationMin.toLocaleString('en-IN')}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Table B: Month-by-Month All-Feeders Consolidated Matrix (April–March) */}
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                  २) एप्रिल ते मार्च महिन्यानुसार सर्व फिडर्सचा एकत्रित लोड, व्होल्टेज, ट्रिपिंग व लॉस तक्ता
                </h4>
                <span className="no-print text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Max/Min (A) • दैनिक नोंदी असल्यास दिनांक व वेळ आपोआप दिसते
                </span>
              </div>
              <table className="w-full text-[11px] text-left">
                <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">
                  <tr>
                    <th className="px-2.5 py-2 whitespace-nowrap">महिना</th>
                    <th className="px-2 py-2 text-right whitespace-nowrap">33kV Inc<br />Max/Min</th>
                    <th className="px-2 py-2 text-right whitespace-nowrap">T/F-1<br />Max/Min</th>
                    <th className="px-2 py-2 text-right whitespace-nowrap">T/F-2<br />Max/Min</th>
                    <th className="px-2 py-2 text-right whitespace-nowrap">Saphala<br />Max/Min</th>
                    <th className="px-2 py-2 text-right whitespace-nowrap">DFCC<br />Max/Min</th>
                    <th className="px-2 py-2 text-right whitespace-nowrap">Pargaon<br />Max/Min</th>
                    <th className="px-2 py-2 text-right whitespace-nowrap">Navghar<br />Max/Min</th>
                    {(voltageFilter === 'both' || voltageFilter === '33kv') && (
                      <th className="px-2 py-2 text-right whitespace-nowrap">33kV<br />Max/Min</th>
                    )}
                    {(voltageFilter === 'both' || voltageFilter === '11kv') && (
                      <th className="px-2 py-2 text-right whitespace-nowrap">11kV<br />Max/Min</th>
                    )}
                    <th className="px-2 py-2 text-center whitespace-nowrap">एकूण<br />ट्रिपिंग</th>
                    <th className="px-2 py-2 text-right whitespace-nowrap">कालावधी<br />(मि.)</th>
                    <th className="px-2 py-2 text-right whitespace-nowrap">लॉस (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
                  {fyRows.map((r) => {
                    const isSelectedMonth =
                      r.year === selectedYear && r.monthIdx === selectedMonthIdx;
                    const renderFeederCell = (fIdx: number) => {
                      const rec = r.byIdx.get(fIdx);
                      if (!rec || (rec.maxLoad === 0 && rec.minLoad === 0)) return '—';
                      const dt = formatDateTimeTag(rec.maxLoadDate, rec.maxLoadTime);
                      return (
                        <div>
                          <div className="font-bold whitespace-nowrap">
                            {rec.maxLoad}/{rec.minLoad}
                          </div>
                          {dt && (
                            <div className="text-[9.5px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {dt}
                            </div>
                          )}
                        </div>
                      );
                    };

                    return (
                      <tr
                        key={r.key}
                        onClick={() => {
                          setSelectedYear(r.year);
                          setSelectedMonthIdx(r.monthIdx);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelectedMonth
                            ? 'bg-blue-50/70 dark:bg-blue-950/40'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="px-2.5 py-2 font-bold whitespace-nowrap text-slate-900 dark:text-white">
                          {r.shortLabel}
                        </td>
                        <td className="px-2 py-2 text-right">{renderFeederCell(0)}</td>
                        <td className="px-2 py-2 text-right">{renderFeederCell(1)}</td>
                        <td className="px-2 py-2 text-right">{renderFeederCell(2)}</td>
                        <td className="px-2 py-2 text-right">{renderFeederCell(4)}</td>
                        <td className="px-2 py-2 text-right">{renderFeederCell(5)}</td>
                        <td className="px-2 py-2 text-right">{renderFeederCell(6)}</td>
                        <td className="px-2 py-2 text-right">{renderFeederCell(7)}</td>
                        {(voltageFilter === 'both' || voltageFilter === '33kv') && (
                          <td className="px-2 py-2 text-right whitespace-nowrap">
                            {r.maxV33 !== null ? `${r.maxV33}/${r.minV33 ?? '—'}` : '—'}
                          </td>
                        )}
                        {(voltageFilter === 'both' || voltageFilter === '11kv') && (
                          <td className="px-2 py-2 text-right whitespace-nowrap">
                            {r.maxV11 !== null ? `${r.maxV11}/${r.minV11 ?? '—'}` : '—'}
                          </td>
                        )}
                        <td className="px-2 py-2 text-center font-extrabold text-rose-700 dark:text-rose-400">
                          {r.allFeedersTrips !== null ? r.allFeedersTrips : '—'}
                        </td>
                        <td className="px-2 py-2 text-right font-semibold">
                          {r.allFeedersDur !== null ? r.allFeedersDur : '—'}
                        </td>
                        <td className="px-2 py-2 text-right font-bold">
                          {r.lossPct !== null ? `${r.lossPct.toFixed(3)}%` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-slate-100 dark:bg-slate-800 font-extrabold text-slate-900 dark:text-white">
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      वार्षिक एकूण ({fyStats.monthsWithData} महिने)
                    </td>
                    <td colSpan={7} className="px-2 py-2.5 text-center text-[11px] text-slate-600 dark:text-slate-300">
                      सर्व फिडर्सचा वार्षिक Peak व Lowest सारांश वरील तक्ता १ मध्ये दर्शवला आहे
                    </td>
                    {(voltageFilter === 'both' || voltageFilter === '33kv') && (
                      <td className="px-2 py-2.5 text-right whitespace-nowrap">
                        {fyStats.maxV33 ? `${fyStats.maxV33.val}/${fyStats.minV33?.val ?? '—'}` : '—'}
                      </td>
                    )}
                    {(voltageFilter === 'both' || voltageFilter === '11kv') && (
                      <td className="px-2 py-2.5 text-right whitespace-nowrap">
                        {fyStats.maxV11 ? `${fyStats.maxV11.val}/${fyStats.minV11?.val ?? '—'}` : '—'}
                      </td>
                    )}
                    <td className="px-2 py-2.5 text-center text-rose-700 dark:text-rose-400">
                      {fyStats.allFeedersTotalTrips}
                    </td>
                    <td className="px-2 py-2.5 text-right">
                      {fyStats.allFeedersTotalDuration.toLocaleString('en-IN')}
                    </td>
                    <td className="px-2 py-2.5 text-right">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* ==================== SINGLE FEEDER 12-MONTH VIEW (WITH DATE & TIME) ==================== */
          <>
            {/* Visual April-March Load Min/Max Bar Comparison (No Print on narrow, visible on screen) */}
            <div className="no-print bg-slate-50/70 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
                <span className="font-extrabold text-slate-800 dark:text-slate-100">
                  {fyLabel} • {FEEDERS[selectedFeederIdx]} — मासिक Max / Min लोड ग्राफ (Amp)
                </span>
                <div className="flex items-center gap-3 text-[11px] font-bold text-slate-600 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-rose-500 inline-block" /> Max Load (A)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-sky-500 inline-block" /> Min Load (A)
                  </span>
                </div>
              </div>
              <div className="overflow-x-auto">
                <svg viewBox="0 0 960 190" className="w-full min-w-[660px] h-48">
                  {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                    const y = 152 - frac * 124;
                    return (
                      <g key={frac}>
                        <line
                          x1="48"
                          y1={y}
                          x2="940"
                          y2={y}
                          stroke="currentColor"
                          className="text-slate-200 dark:text-slate-800"
                          strokeDasharray="3 3"
                        />
                        <text
                          x="42"
                          y={y + 3}
                          textAnchor="end"
                          fontSize="9.5"
                          className="fill-slate-400"
                        >
                          {Math.round(fyChartMaxLoad * frac)}A
                        </text>
                      </g>
                    );
                  })}

                  {fyRows.map((r, i) => {
                    const gx = 62 + i * 73;
                    const hMax = r.maxLoad ? (r.maxLoad / fyChartMaxLoad) * 124 : 0;
                    const hMin = r.minLoad ? (r.minLoad / fyChartMaxLoad) * 124 : 0;
                    const isActiveMonth =
                      r.year === selectedYear && r.monthIdx === selectedMonthIdx;

                    return (
                      <g
                        key={r.key}
                        onClick={() => {
                          setSelectedYear(r.year);
                          setSelectedMonthIdx(r.monthIdx);
                        }}
                        className="cursor-pointer"
                      >
                        {isActiveMonth && (
                          <rect
                            x={gx - 5}
                            y="16"
                            width="56"
                            height="164"
                            rx="7"
                            className="fill-indigo-50 dark:fill-indigo-950/50 stroke-indigo-400"
                            strokeWidth="1.2"
                          />
                        )}
                        <rect
                          x={gx}
                          y={152 - hMax}
                          width="20"
                          height={Math.max(r.maxLoad !== null ? 2 : 0, hMax)}
                          rx="3"
                          fill="#f43f5e"
                        />
                        <rect
                          x={gx + 23}
                          y={152 - hMin}
                          width="20"
                          height={Math.max(r.minLoad !== null ? 2 : 0, hMin)}
                          rx="3"
                          fill="#0ea5e9"
                        />
                        {r.maxLoad !== null && (
                          <text
                            x={gx + 10}
                            y={Math.max(13, 152 - hMax - 4)}
                            textAnchor="middle"
                            fontSize="8.8"
                            fontWeight="800"
                            className="fill-rose-600 dark:fill-rose-400"
                          >
                            {r.maxLoad}
                          </text>
                        )}
                        <text
                          x={gx + 21}
                          y="170"
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight={isActiveMonth ? '800' : '600'}
                          className={
                            isActiveMonth
                              ? 'fill-indigo-700 dark:fill-indigo-300'
                              : 'fill-slate-600 dark:fill-slate-400'
                          }
                        >
                          {r.shortLabel}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Full April to March 12-Month Table (with Date & Time) */}
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">
                  <tr>
                    <th className="px-3 py-2.5">महिना (एप्रिल–मार्च)</th>
                    <th className="px-2.5 py-2.5 text-right">Max Load (A) • दिनांक व वेळ</th>
                    <th className="px-2.5 py-2.5 text-right">Min Load (A) • दिनांक व वेळ</th>
                    <th className="px-2.5 py-2.5 text-right">Avg (A)</th>
                    {(voltageFilter === 'both' || voltageFilter === '33kv') && (
                      <>
                        <th className="px-2.5 py-2.5 text-right">33 kV Max</th>
                        <th className="px-2.5 py-2.5 text-right">33 kV Min</th>
                      </>
                    )}
                    {(voltageFilter === 'both' || voltageFilter === '11kv') && (
                      <>
                        <th className="px-2.5 py-2.5 text-right">11 kV Max</th>
                        <th className="px-2.5 py-2.5 text-right">11 kV Min</th>
                      </>
                    )}
                    <th className="px-2.5 py-2.5 text-center">ट्रिपिंग</th>
                    <th className="px-2.5 py-2.5 text-right">कालावधी (मि.)</th>
                    <th className="px-2.5 py-2.5 text-right">लॉस (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
                  {fyRows.map((r) => {
                    const isMaxLoad = fyStats.maxLoad?.key === r.key;
                    const isMinLoad = fyStats.minLoad?.key === r.key;
                    const isMaxV33 = fyStats.maxV33?.key === r.key;
                    const isMinV33 = fyStats.minV33?.key === r.key;
                    const isMaxV11 = fyStats.maxV11?.key === r.key;
                    const isMinV11 = fyStats.minV11?.key === r.key;
                    const isSelectedMonth =
                      r.year === selectedYear && r.monthIdx === selectedMonthIdx;

                    const maxLDt = formatDateTimeTag(r.maxLoadDate, r.maxLoadTime);
                    const minLDt = formatDateTimeTag(r.minLoadDate, r.minLoadTime);
                    const maxV33Dt = formatDateTimeTag(r.maxV33Date, r.maxV33Time);
                    const minV33Dt = formatDateTimeTag(r.minV33Date, r.minV33Time);
                    const maxV11Dt = formatDateTimeTag(r.maxV11Date, r.maxV11Time);
                    const minV11Dt = formatDateTimeTag(r.minV11Date, r.minV11Time);

                    return (
                      <tr
                        key={r.key}
                        onClick={() => {
                          setSelectedYear(r.year);
                          setSelectedMonthIdx(r.monthIdx);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelectedMonth
                            ? 'bg-blue-50/70 dark:bg-blue-950/40'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="px-3 py-2 font-bold whitespace-nowrap text-slate-900 dark:text-white">
                          {r.monthName} {r.year}
                        </td>
                        <td
                          className={`px-2.5 py-2 text-right ${
                            isMaxLoad
                              ? 'bg-rose-100/80 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-black'
                              : 'font-semibold'
                          }`}
                        >
                          <div>{r.maxLoad !== null ? `${r.maxLoad} A` : '—'}</div>
                          {maxLDt && (
                            <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              🕒 {maxLDt}
                            </div>
                          )}
                        </td>
                        <td
                          className={`px-2.5 py-2 text-right ${
                            isMinLoad
                              ? 'bg-sky-100/80 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-black'
                              : ''
                          }`}
                        >
                          <div>{r.minLoad !== null ? `${r.minLoad} A` : '—'}</div>
                          {minLDt && (
                            <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              🕒 {minLDt}
                            </div>
                          )}
                        </td>
                        <td className="px-2.5 py-2 text-right text-slate-600 dark:text-slate-400">
                          {r.avgLoad !== null ? `${r.avgLoad} A` : '—'}
                        </td>
                        {(voltageFilter === 'both' || voltageFilter === '33kv') && (
                          <>
                            <td
                              className={`px-2.5 py-2 text-right ${
                                isMaxV33
                                  ? 'bg-amber-100/90 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-black'
                                  : 'font-semibold'
                              }`}
                            >
                              <div>{r.maxV33 !== null ? `${r.maxV33} kV` : '—'}</div>
                              {maxV33Dt && (
                                <div className="text-[9.5px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                  {maxV33Dt}
                                </div>
                              )}
                            </td>
                            <td
                              className={`px-2.5 py-2 text-right ${
                                isMinV33
                                  ? 'bg-indigo-100/90 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 font-black'
                                  : ''
                              }`}
                            >
                              <div>{r.minV33 !== null ? `${r.minV33} kV` : '—'}</div>
                              {minV33Dt && (
                                <div className="text-[9.5px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                  {minV33Dt}
                                </div>
                              )}
                            </td>
                          </>
                        )}
                        {(voltageFilter === 'both' || voltageFilter === '11kv') && (
                          <>
                            <td
                              className={`px-2.5 py-2 text-right ${
                                isMaxV11
                                  ? 'bg-amber-100/90 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-black'
                                  : 'font-semibold'
                              }`}
                            >
                              <div>{r.maxV11 !== null ? `${r.maxV11} kV` : '—'}</div>
                              {maxV11Dt && (
                                <div className="text-[9.5px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                  {maxV11Dt}
                                </div>
                              )}
                            </td>
                            <td
                              className={`px-2.5 py-2 text-right ${
                                isMinV11
                                  ? 'bg-indigo-100/90 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 font-black'
                                  : ''
                              }`}
                            >
                              <div>{r.minV11 !== null ? `${r.minV11} kV` : '—'}</div>
                              {minV11Dt && (
                                <div className="text-[9.5px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                  {minV11Dt}
                                </div>
                              )}
                            </td>
                          </>
                        )}
                        <td className="px-2.5 py-2 text-center font-bold">
                          {r.totalTripping !== null ? r.totalTripping : '—'}
                        </td>
                        <td className="px-2.5 py-2 text-right">
                          {r.durationMin !== null ? r.durationMin : '—'}
                        </td>
                        <td className="px-2.5 py-2 text-right font-bold">
                          {r.lossPct !== null ? `${r.lossPct.toFixed(3)}%` : '—'}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Full Financial Year Summary Row */}
                  <tr className="bg-slate-100 dark:bg-slate-800 font-extrabold text-slate-900 dark:text-white">
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      वार्षिक सारांश ({fyStats.monthsWithData} महिने)
                    </td>
                    <td className="px-2.5 py-2.5 text-right text-rose-700 dark:text-rose-400">
                      {fyStats.maxLoad ? `${fyStats.maxLoad.val} A (${fyStats.maxLoad.label})` : '—'}
                    </td>
                    <td className="px-2.5 py-2.5 text-right text-sky-700 dark:text-sky-400">
                      {fyStats.minLoad ? `${fyStats.minLoad.val} A (${fyStats.minLoad.label})` : '—'}
                    </td>
                    <td className="px-2.5 py-2.5 text-right">—</td>
                    {(voltageFilter === 'both' || voltageFilter === '33kv') && (
                      <>
                        <td className="px-2.5 py-2.5 text-right text-amber-800 dark:text-amber-300">
                          {fyStats.maxV33 ? `${fyStats.maxV33.val} kV` : '—'}
                        </td>
                        <td className="px-2.5 py-2.5 text-right text-indigo-700 dark:text-indigo-300">
                          {fyStats.minV33 ? `${fyStats.minV33.val} kV` : '—'}
                        </td>
                      </>
                    )}
                    {(voltageFilter === 'both' || voltageFilter === '11kv') && (
                      <>
                        <td className="px-2.5 py-2.5 text-right text-amber-800 dark:text-amber-300">
                          {fyStats.maxV11 ? `${fyStats.maxV11.val} kV` : '—'}
                        </td>
                        <td className="px-2.5 py-2.5 text-right text-indigo-700 dark:text-indigo-300">
                          {fyStats.minV11 ? `${fyStats.minV11.val} kV` : '—'}
                        </td>
                      </>
                    )}
                    <td className="px-2.5 py-2.5 text-center">{fyStats.totalTrips}</td>
                    <td className="px-2.5 py-2.5 text-right">
                      {fyStats.totalDuration.toLocaleString('en-IN')}
                    </td>
                    <td className="px-2.5 py-2.5 text-right">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Print-Only Signature Row */}
        <div className="print-only-flex justify-between pt-8 text-xs font-extrabold">
          <span>उपकेंद्र सहाय्यक / ऑपरेटर स्वाक्षरी</span>
          <span>कनिष्ठ अभियंता (JE) स्वाक्षरी</span>
          <span>उपकार्यकारी अभियंता (Dy.EE) स्वाक्षरी</span>
        </div>
      </div>

      {/* ==================== NON-FY SECTIONS (HIDDEN WHEN PRINTING FY REPORT) ==================== */}
      <div className="analytics-non-fy space-y-5">
        {/* Selected Month 4 KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              33kV इन्कमर ({MONTHS[selectedMonthIdx].slice(0, 3)} {selectedYear})
            </div>
            <div className="text-xl font-black text-blue-700 dark:text-blue-400 mt-1 tabular-nums">
              {monthLoss ? monthLoss.incomerKwh.toLocaleString('en-IN') : '—'} kWh
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              11kV आउटगोइंग एकूण
            </div>
            <div className="text-xl font-black text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
              {monthLoss ? monthLoss.outgoingKwh.toLocaleString('en-IN') : '—'} kWh
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              मासिक लॉस (%) व फरक
            </div>
            <div
              className={`text-xl font-black mt-1 tabular-nums ${
                monthLoss && monthLoss.lossPct > 1.5
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-indigo-700 dark:text-indigo-400'
              }`}
            >
              {monthLoss ? `${monthLoss.lossPct.toFixed(3)}%` : '—'}
              {monthLoss && (
                <span className="text-xs font-semibold text-slate-500 ml-1.5">
                  ({monthLoss.diffKwh.toLocaleString('en-IN')} kWh)
                </span>
              )}
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              एकूण ट्रिपिंग व खंडित मिनिटे
            </div>
            <div className="text-xl font-black text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
              {monthTotalTripping} वेळा
              <span className="text-xs font-semibold text-slate-500 ml-1.5">
                ({monthTotalDuration.toLocaleString('en-IN')} मि.)
              </span>
            </div>
          </div>
        </div>

        {/* Annual Interactive SVG Bar Chart */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
              वार्षिक एनर्जी व लॉस चार्ट — {selectedYear} (महिना निवडण्यासाठी बारवर क्लिक करा)
            </h3>
            <div className="flex items-center gap-3 text-[11px] font-bold text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-blue-600 inline-block" /> 33kV इन्कमर
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-emerald-500 inline-block" /> 11kV आउटगोइंग
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <svg viewBox="0 0 960 260" className="w-full min-w-[680px] h-64">
              {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                const y = 215 - frac * 175;
                return (
                  <g key={frac}>
                    <line
                      x1="56"
                      y1={y}
                      x2="940"
                      y2={y}
                      stroke="currentColor"
                      className="text-slate-200 dark:text-slate-800"
                      strokeDasharray="4 4"
                    />
                    <text
                      x="50"
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      className="fill-slate-400"
                    >
                      {Math.round((maxKwh * frac) / 100000)}L
                    </text>
                  </g>
                );
              })}

              {yearLossBars.map((b, i) => {
                const gx = 68 + i * 72;
                const hInc = (b.incomer / maxKwh) * 175;
                const hOut = (b.outgoing / maxKwh) * 175;
                const isSelected = b.monthIdx === selectedMonthIdx;

                return (
                  <g
                    key={b.short}
                    onClick={() => setSelectedMonthIdx(b.monthIdx)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <rect
                        x={gx - 6}
                        y="24"
                        width="56"
                        height="218"
                        rx="8"
                        className="fill-blue-50 dark:fill-blue-950/50 stroke-blue-400"
                        strokeWidth="1.5"
                      />
                    )}
                    <rect
                      x={gx}
                      y={215 - hInc}
                      width="19"
                      height={Math.max(2, hInc)}
                      rx="3"
                      fill="#2563eb"
                    />
                    <rect
                      x={gx + 22}
                      y={215 - hOut}
                      width="19"
                      height={Math.max(2, hOut)}
                      rx="3"
                      fill="#10b981"
                    />
                    {b.lossPct !== null && (
                      <text
                        x={gx + 20}
                        y={Math.max(18, 215 - Math.max(hInc, hOut) - 6)}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontWeight="700"
                        fill={b.lossPct > 1.5 ? '#dc2626' : '#4f46e5'}
                      >
                        {b.lossPct.toFixed(2)}%
                      </text>
                    )}
                    <text
                      x={gx + 20}
                      y="235"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isSelected ? '800' : '600'}
                      className={
                        isSelected
                          ? 'fill-blue-700 dark:fill-blue-300'
                          : 'fill-slate-600 dark:fill-slate-400'
                      }
                    >
                      {b.short}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Feeder Performance Table for Selected Month */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              फिडरनिहाय कामगिरी — {MONTHS[selectedMonthIdx]} {selectedYear}
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {monthRows.length} फिडर नोंदी
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">
                <tr>
                  <th className="px-3 py-2.5">फिडर / इनकमर</th>
                  <th className="px-2 py-2.5 text-center">T/P</th>
                  <th className="px-2 py-2.5 text-center">H/T</th>
                  <th className="px-2 py-2.5 text-center">S/D</th>
                  <th className="px-2 py-2.5 text-center">B/D</th>
                  <th className="px-2 py-2.5 text-center">L/S</th>
                  <th className="px-2 py-2.5 text-center">एकूण</th>
                  <th className="px-2 py-2.5 text-right">कालावधी (मि.)</th>
                  <th className="px-2 py-2.5 text-right">Max / Min Amp (दिनांक व वेळ)</th>
                  <th className="px-2 py-2.5 text-right">Max / Min kV (दिनांक व वेळ)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
                {monthRows.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-8 text-center text-slate-500">
                      या महिन्याचा फिडरनिहाय डेटा उपलब्ध नाही.
                    </td>
                  </tr>
                ) : (
                  monthRows.map((r) => {
                    const maxLDt = formatDateTimeTag(r.maxLoadDate, r.maxLoadTime);
                    const minLDt = formatDateTimeTag(r.minLoadDate, r.minLoadTime);
                    const maxVDt = formatDateTimeTag(r.maxVoltDate, r.maxVoltTime);
                    const minVDt = formatDateTimeTag(r.minVoltDate, r.minVoltTime);
                    return (
                      <tr
                        key={r.id}
                        onClick={() => setSelectedFeederIdx(r.feederIdx)}
                        className={`cursor-pointer ${
                          r.feederIdx === selectedFeederIdx
                            ? 'bg-indigo-50/60 dark:bg-indigo-950/40'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <td className="px-3 py-2 font-bold text-slate-900 dark:text-slate-100">
                          {r.feeder}
                        </td>
                        <td className="px-2 py-2 text-center">{r.tp}</td>
                        <td className="px-2 py-2 text-center">{r.ht}</td>
                        <td className="px-2 py-2 text-center">{r.sd}</td>
                        <td className="px-2 py-2 text-center">{r.bd}</td>
                        <td className="px-2 py-2 text-center">{r.ls}</td>
                        <td className="px-2 py-2 text-center font-extrabold text-rose-600 dark:text-rose-400">
                          {r.totalTripping}
                        </td>
                        <td className="px-2 py-2 text-right font-semibold">
                          {r.durationMin}
                        </td>
                        <td className="px-2 py-2 text-right">
                          <div className="font-bold">
                            {r.maxLoad} / {r.minLoad} A
                          </div>
                          {(maxLDt || minLDt) && (
                            <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {maxLDt ? `Max: ${maxLDt}` : ''}
                              {maxLDt && minLDt ? ' | ' : ''}
                              {minLDt ? `Min: ${minLDt}` : ''}
                            </div>
                          )}
                        </td>
                        <td className="px-2 py-2 text-right">
                          <div className="font-bold">
                            {r.maxVolt > 0 ? `${r.maxVolt} / ${r.minVolt} kV` : '—'}
                          </div>
                          {(maxVDt || minVDt) && (
                            <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {maxVDt ? `Max: ${maxVDt}` : ''}
                              {maxVDt && minVDt ? ' | ' : ''}
                              {minVDt ? `Min: ${minVDt}` : ''}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Full 33-Month Substation Loss History Table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              संपूर्ण मासिक उपकेंद्र लॉस इतिहास ({sortedAllLoss.length} महिने) — तपशिलासाठी ओळीवर क्लिक करा
            </h3>
          </div>
          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold sticky top-0">
                <tr>
                  <th className="px-3 py-2.5">महिना / वर्ष</th>
                  <th className="px-3 py-2.5 text-right">33kV इन्कमर (kWh)</th>
                  <th className="px-3 py-2.5 text-right">11kV आउटगोइंग (kWh)</th>
                  <th className="px-3 py-2.5 text-right">फरक (kWh)</th>
                  <th className="px-3 py-2.5 text-right">लॉस (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
                {sortedAllLoss.map((row) => {
                  const active =
                    row.year === selectedYear && row.monthIdx === selectedMonthIdx;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => {
                        setSelectedYear(row.year);
                        setSelectedMonthIdx(row.monthIdx);
                      }}
                      className={`cursor-pointer transition-colors ${
                        active
                          ? 'bg-blue-50 dark:bg-blue-950/50 font-bold'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <td className="px-3 py-2 font-bold text-slate-900 dark:text-slate-100">
                        {row.month} {row.year}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {row.incomerKwh.toLocaleString('en-IN')}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {row.outgoingKwh.toLocaleString('en-IN')}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {row.diffKwh.toLocaleString('en-IN')}
                      </td>
                      <td
                        className={`px-3 py-2 text-right font-extrabold ${
                          row.lossPct > 1.5
                            ? 'text-rose-600 dark:text-rose-400'
                            : row.lossPct < 0
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {row.lossPct.toFixed(3)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add / Edit Month Modal */}
      {showAddModal && isAdmin && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-lg w-full p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-4">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                मासिक लॉस व समरी जोडा / संपादन करा
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveModal} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">वर्ष (2024 पासून पुढे)</label>
                  <input
                    type="number"
                    min={2024}
                    max={2100}
                    required
                    value={mYear}
                    onChange={(e) => setMYear(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">महिना</label>
                  <select
                    value={mMonthIdx}
                    onChange={(e) => setMMonthIdx(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {MONTHS.map((m, i) => (
                      <option key={m} value={i}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-200">
                  {autoFillNote || 'दैनिक लॉस, Min-Max व ट्रिपिंग रजिस्टरमधून या महिन्याचा डेटा थेट भरा'}
                </span>
                <button
                  type="button"
                  onClick={() => fillModalFromDaily(mYear, mMonthIdx)}
                  className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-lg whitespace-nowrap"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>दैनिक डेटामधून ऑटो भरा</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">33kV इन्कमर (kWh)</label>
                  <input
                    type="number"
                    required
                    value={mInc}
                    onChange={(e) => setMInc(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">11kV आउटगोइंग (kWh)</label>
                  <input
                    type="number"
                    required
                    value={mOut}
                    onChange={(e) => setMOut(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2">
                <div>
                  <label className="block font-bold mb-1">T/P</label>
                  <input
                    type="number"
                    value={mTp}
                    onChange={(e) => setMTp(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">H/T</label>
                  <input
                    type="number"
                    value={mHt}
                    onChange={(e) => setMHt(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">S/D</label>
                  <input
                    type="number"
                    value={mSd}
                    onChange={(e) => setMSd(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">B/D</label>
                  <input
                    type="number"
                    value={mBd}
                    onChange={(e) => setMBd(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">L/S</label>
                  <input
                    type="number"
                    value={mLs}
                    onChange={(e) => setMLs(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold mb-1">कालावधी (मि.)</label>
                  <input
                    type="number"
                    value={mDur}
                    onChange={(e) => setMDur(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Max Load (A)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={mMaxL}
                    onChange={(e) => setMMaxL(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Min Load (A)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={mMinL}
                    onChange={(e) => setMMinL(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Max Load दिनांक व वेळ (24 तास)</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="date"
                      value={mMaxLDate}
                      onChange={(e) => setMMaxLDate(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                    <Time24Input
                      compact
                      showNowButton
                      value={mMaxLTime}
                      onChange={setMMaxLTime}
                      ariaLabel="Max Load वेळ"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-bold mb-1">Min Load दिनांक व वेळ (24 तास)</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="date"
                      value={mMinLDate}
                      onChange={(e) => setMMinLDate(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                    <Time24Input
                      compact
                      showNowButton
                      value={mMinLTime}
                      onChange={setMMinLTime}
                      ariaLabel="Min Load वेळ"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Max / Min kV (33 kV)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.1"
                      value={mMaxV}
                      onChange={(e) => setMMaxV(e.target.value)}
                      placeholder="Max"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                    <input
                      type="number"
                      step="0.1"
                      value={mMinV}
                      onChange={(e) => setMMinV(e.target.value)}
                      placeholder="Min"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-bold mb-1">Max / Min kV (11 kV)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.1"
                      value={mMaxV11}
                      onChange={(e) => setMMaxV11(e.target.value)}
                      placeholder="Max"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                    <input
                      type="number"
                      step="0.1"
                      value={mMinV11}
                      onChange={(e) => setMMinV11(e.target.value)}
                      placeholder="Min"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Google Drive PDF ID (ऐच्छिक)</label>
                <input
                  type="text"
                  value={mDriveId}
                  onChange={(e) => setMDriveId(e.target.value)}
                  placeholder="उदा. 1AHjMo..."
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 bg-slate-100 dark:bg-slate-800 font-bold py-2.5 rounded-xl"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl"
                >
                  जतन करा
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
