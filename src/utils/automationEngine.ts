import {
  LoadRecord,
  LossHistoryRow,
  MonthlySummaryRow,
  PortalViewId,
  SubstationRecord
} from '../types/portal';
import { DL_METERS, FEEDERS, getTodayStr, MONTHS } from '../data/sartodiMasterData';
import {
  calcMinutesDiff,
  computeDailyLossDay,
  computeLossMonthSummary,
  computeMinMaxMonthStats,
  computeMonthlyInterruptions,
  DEFAULT_SARTODI_CONTACT_PROFILE,
  dmyFull,
  fmtNum,
  pad2,
  toNum,
  ymd
} from './portalStorage';

// ==================== SHARED LIVE MONTHLY ROLLUP ENGINE ====================

interface KvMetaResult {
  max: number;
  maxDate: string;
  maxTime: string;
  min: number;
  minDate: string;
  minTime: string;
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

const INTR_KEY_BY_FEEDER: (string | null)[] = [
  'inc33',
  'tf1',
  'tf2',
  null,
  'saphala',
  'dfcc',
  'pargaon',
  'navghar'
];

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

export interface LiveMonthRollup {
  year: number;
  monthIdx: number;
  ym: string;
  label: string;
  lossRow: LossHistoryRow | null;
  feederRows: MonthlySummaryRow[];
  hasAnyDaily: boolean;
  fullLossDays: number;
  minMaxDays: number;
  tripsCount: number;
  totalTrippingSum: number;
  totalDurationMin: number;
  hasSavedLoss: boolean;
  hasSavedSummary: boolean;
  needsSync: boolean;
}

export function computeLiveMonthRollup(
  sub: SubstationRecord,
  year: number,
  monthIdx: number
): LiveMonthRollup {
  const ym = `${year}-${pad2(monthIdx + 1)}`;
  const label = `${MONTHS[monthIdx]} ${year}`;
  const dlSummary = computeLossMonthSummary(sub, ym);
  const mmStats = computeMinMaxMonthStats(sub, ym);
  const intr = computeMonthlyInterruptions(sub, ym);

  const monthLoads = (sub.loads || []).filter((l) => (l.date || '').startsWith(ym));
  const v33FromLoads = parseLoadKvMinMaxWithMeta(monthLoads, 'v33');
  const v11FromLoads = parseLoadKvMinMaxWithMeta(monthLoads, 'v11');

  const minMaxDays = Object.keys(sub.minmax || {}).filter((d) => d.startsWith(ym)).length;
  const tripsCount = (sub.trips || []).filter((t) => (t.date || '').startsWith(ym)).length;
  const fullLossDays = dlSummary.full.length;

  const hasMm = Object.values(mmStats).some((s) => s.mx !== null || s.mn !== null);
  const hasTrips = Object.values(intr).some((b) => b.any > 0);
  const hasLoss = fullLossDays > 0 && (dlSummary.tot.inc > 0 || (dlSummary.ls.OG || 0) > 0);
  const hasAnyDaily = hasMm || hasTrips || hasLoss || monthLoads.length > 0;

  const existingSavedLoss = (sub.lossHistory || []).find(
    (l) => l.year === year && l.monthIdx === monthIdx
  );
  const existingSavedRows = (sub.monthlySummary || []).filter(
    (r) => r.year === year && r.monthIdx === monthIdx
  );
  const existingDrivePdfId =
    existingSavedRows.find((r) => r.drivePdfId)?.drivePdfId || '';

  const lossRow: LossHistoryRow | null = hasLoss
    ? (() => {
        const inc = Math.round(dlSummary.tot.inc || 0);
        const out = Math.round(dlSummary.ls.OG || 0);
        const diff = inc - out;
        const pct = inc > 0 ? Number(((diff / inc) * 100).toFixed(3)) : 0;
        return {
          id: existingSavedLoss?.id || `sl_${year}_${monthIdx}`,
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
    return {
      year,
      monthIdx,
      ym,
      label,
      lossRow: null,
      feederRows: [],
      hasAnyDaily: false,
      fullLossDays: 0,
      minMaxDays: 0,
      tripsCount: 0,
      totalTrippingSum: 0,
      totalDurationMin: 0,
      hasSavedLoss: Boolean(existingSavedLoss),
      hasSavedSummary: existingSavedRows.length > 0,
      needsSync: false
    };
  }

  const volt33Max = mmStats.volt33?.mx ?? v33FromLoads.max;
  const volt33Min = mmStats.volt33?.mn ?? v33FromLoads.min;
  const volt33MaxDate =
    mmStats.volt33?.mx !== null ? mmStats.volt33.mxD : v33FromLoads.maxDate;
  const volt33MaxTime =
    mmStats.volt33?.mx !== null ? mmStats.volt33.mxT : v33FromLoads.maxTime;
  const volt33MinDate =
    mmStats.volt33?.mn !== null ? mmStats.volt33.mnD : v33FromLoads.minDate;
  const volt33MinTime =
    mmStats.volt33?.mn !== null ? mmStats.volt33.mnT : v33FromLoads.minTime;

  const volt11Max = mmStats.volt?.mx ?? v11FromLoads.max;
  const volt11Min = mmStats.volt?.mn ?? v11FromLoads.min;
  const volt11MaxDate =
    mmStats.volt?.mx !== null ? mmStats.volt.mxD : v11FromLoads.maxDate;
  const volt11MaxTime =
    mmStats.volt?.mx !== null ? mmStats.volt.mxT : v11FromLoads.maxTime;
  const volt11MinDate =
    mmStats.volt?.mn !== null ? mmStats.volt.mnD : v11FromLoads.minDate;
  const volt11MinTime =
    mmStats.volt?.mn !== null ? mmStats.volt.mnT : v11FromLoads.minTime;

  const feederRows: MonthlySummaryRow[] = FEEDERS.map((fName, fIdx) => {
    const prevSaved = existingSavedRows.find((r) => r.feederIdx === fIdx);
    const mStat = mmStats[MM_KEY_BY_FEEDER[fIdx]];
    const iKey = INTR_KEY_BY_FEEDER[fIdx];
    const bucket = iKey ? intr[iKey] : null;
    const tp = bucket?.TP.n || 0;
    const ht = bucket?.HT.n || 0;
    const sd = bucket?.SD.n || 0;
    const bd = bucket?.BD.n || 0;
    const ls = bucket?.LS.n || 0;
    const totalTripping = tp + ht + sd + bd + ls;
    const durationMin = bucket
      ? bucket.TP.m +
        bucket.HT.m +
        bucket.SD.m +
        bucket.BD.m +
        bucket.LS.m +
        bucket.PL.m
      : 0;

    // Preserve historical trips if daily tripping register doesn't have entries for an archived month
    const useDailyTrips = hasTrips || !prevSaved;
    const finalTp = useDailyTrips ? tp : prevSaved.tp;
    const finalHt = useDailyTrips ? ht : prevSaved.ht;
    const finalSd = useDailyTrips ? sd : prevSaved.sd;
    const finalBd = useDailyTrips ? bd : prevSaved.bd;
    const finalLs = useDailyTrips ? ls : prevSaved.ls;
    const finalTotalTripping = useDailyTrips ? totalTripping : prevSaved.totalTripping;
    const finalDuration = useDailyTrips ? durationMin : prevSaved.durationMin;

    const maxLoad = mStat?.mx ?? prevSaved?.maxLoad ?? 0;
    const minLoad = mStat?.mn ?? prevSaved?.minLoad ?? 0;
    const avgLoad =
      maxLoad > 0 || minLoad > 0
        ? Math.round(((maxLoad + minLoad) / 2) * 10) / 10
        : prevSaved?.avgLoad ?? 0;

    const finalMaxVolt =
      fIdx === 0
        ? volt33Max || prevSaved?.maxVolt || 0
        : fIdx === 4
        ? volt11Max || prevSaved?.maxVolt || 0
        : prevSaved?.maxVolt || 0;
    const finalMinVolt =
      fIdx === 0
        ? volt33Min || prevSaved?.minVolt || 0
        : fIdx === 4
        ? volt11Min || prevSaved?.minVolt || 0
        : prevSaved?.minVolt || 0;

    return {
      id: prevSaved?.id || `ms_${year}_${monthIdx}_${fIdx}`,
      year,
      monthIdx,
      month: MONTHS[monthIdx],
      feederIdx: fIdx,
      feeder: fName,
      tp: finalTp,
      ht: finalHt,
      sd: finalSd,
      bd: finalBd,
      ls: finalLs,
      totalTripping: finalTotalTripping,
      durationMin: finalDuration,
      maxLoad,
      minLoad,
      avgLoad,
      maxVolt: finalMaxVolt,
      minVolt: finalMinVolt,
      drivePdfId: fIdx === 0 ? prevSaved?.drivePdfId || existingDrivePdfId : prevSaved?.drivePdfId || '',
      maxLoadDate: mStat?.mxD || prevSaved?.maxLoadDate || '',
      maxLoadTime: mStat?.mxT || prevSaved?.maxLoadTime || '',
      minLoadDate: mStat?.mnD || prevSaved?.minLoadDate || '',
      minLoadTime: mStat?.mnT || prevSaved?.minLoadTime || '',
      maxVoltDate:
        fIdx === 0
          ? volt33MaxDate || prevSaved?.maxVoltDate || ''
          : fIdx === 4
          ? volt11MaxDate || prevSaved?.maxVoltDate || ''
          : '',
      maxVoltTime:
        fIdx === 0
          ? volt33MaxTime || prevSaved?.maxVoltTime || ''
          : fIdx === 4
          ? volt11MaxTime || prevSaved?.maxVoltTime || ''
          : '',
      minVoltDate:
        fIdx === 0
          ? volt33MinDate || prevSaved?.minVoltDate || ''
          : fIdx === 4
          ? volt11MinDate || prevSaved?.minVoltDate || ''
          : '',
      minVoltTime:
        fIdx === 0
          ? volt33MinTime || prevSaved?.minVoltTime || ''
          : fIdx === 4
          ? volt11MinTime || prevSaved?.minVoltTime || ''
          : ''
    };
  });

  const totalTrippingSum = feederRows.reduce((s, r) => s + (Number(r.totalTripping) || 0), 0);
  const totalDurationMin = feederRows.reduce((s, r) => s + (Number(r.durationMin) || 0), 0);

  // Determine whether saved monthly analytics differ from computed live daily rollup
  const lossDiffers = Boolean(
    lossRow &&
      (!existingSavedLoss ||
        existingSavedLoss.incomerKwh !== lossRow.incomerKwh ||
        existingSavedLoss.outgoingKwh !== lossRow.outgoingKwh ||
        existingSavedLoss.lossPct !== lossRow.lossPct)
  );

  const summaryDiffers =
    existingSavedRows.length === 0 ||
    feederRows.some((fr) => {
      const saved = existingSavedRows.find((s) => s.feederIdx === fr.feederIdx);
      if (!saved) return true;
      return (
        saved.totalTripping !== fr.totalTripping ||
        saved.durationMin !== fr.durationMin ||
        saved.maxLoad !== fr.maxLoad ||
        saved.minLoad !== fr.minLoad ||
        saved.maxVolt !== fr.maxVolt ||
        saved.minVolt !== fr.minVolt
      );
    });

  return {
    year,
    monthIdx,
    ym,
    label,
    lossRow,
    feederRows,
    hasAnyDaily: true,
    fullLossDays,
    minMaxDays,
    tripsCount,
    totalTrippingSum,
    totalDurationMin,
    hasSavedLoss: Boolean(existingSavedLoss),
    hasSavedSummary: existingSavedRows.length > 0,
    needsSync: lossDiffers || summaryDiffers
  };
}

export function getSyncableMonths(sub: SubstationRecord): LiveMonthRollup[] {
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

  const results: LiveMonthRollup[] = [];
  keys.forEach((k) => {
    const [yStr, mStr] = k.split('-');
    const rollup = computeLiveMonthRollup(sub, Number(yStr), Number(mStr));
    if (rollup.hasAnyDaily) {
      results.push(rollup);
    }
  });

  return results.sort((a, b) => b.year - a.year || b.monthIdx - a.monthIdx);
}

/**
 * Merges saved monthly history with live daily calculations so HomeDashboard KPIs
 * automatically show the latest active month even before manual monthly save.
 */
export function buildMergedSubstationKpis(sub: SubstationRecord): {
  latestLoss: LossHistoryRow | null;
  latestLossIsLive: boolean;
  latestTripLabel: string;
  latestTripIsLive: boolean;
  totalTripping: number;
  totalDuration: number;
  totalLossMonths: number;
} {
  const syncable = getSyncableMonths(sub);
  const savedLossKeys = new Set(
    (sub.lossHistory || []).map((l) => `${l.year}-${l.monthIdx}`)
  );
  const liveLossMap = new Map<string, LossHistoryRow>();
  syncable.forEach((m) => {
    if (m.lossRow) liveLossMap.set(`${m.year}-${m.monthIdx}`, m.lossRow);
  });

  const combinedLoss: { row: LossHistoryRow; isLive: boolean }[] = [];
  (sub.lossHistory || []).forEach((l) => {
    const key = `${l.year}-${l.monthIdx}`;
    const liveOverride = liveLossMap.get(key);
    if (liveOverride && (liveOverride.incomerKwh !== l.incomerKwh || liveOverride.outgoingKwh !== l.outgoingKwh)) {
      combinedLoss.push({ row: liveOverride, isLive: true });
    } else {
      combinedLoss.push({ row: l, isLive: false });
    }
  });
  liveLossMap.forEach((row, key) => {
    if (!savedLossKeys.has(key)) {
      combinedLoss.push({ row, isLive: true });
    }
  });
  combinedLoss.sort((a, b) => b.row.year - a.row.year || b.row.monthIdx - a.row.monthIdx);

  // Latest tripping month (saved + live)
  const savedMsMap = new Map<string, { year: number; monthIdx: number; month: string; trips: number; dur: number; isLive: boolean }>();
  (sub.monthlySummary || []).forEach((r) => {
    const key = `${r.year}-${r.monthIdx}`;
    const cur = savedMsMap.get(key) || {
      year: r.year,
      monthIdx: r.monthIdx,
      month: r.month,
      trips: 0,
      dur: 0,
      isLive: false
    };
    cur.trips += Number(r.totalTripping) || 0;
    cur.dur += Number(r.durationMin) || 0;
    savedMsMap.set(key, cur);
  });
  syncable.forEach((m) => {
    const key = `${m.year}-${m.monthIdx}`;
    if (!savedMsMap.has(key) || m.tripsCount > 0) {
      savedMsMap.set(key, {
        year: m.year,
        monthIdx: m.monthIdx,
        month: MONTHS[m.monthIdx],
        trips: m.totalTrippingSum,
        dur: m.totalDurationMin,
        isLive: !savedMsMap.has(key) || m.needsSync
      });
    }
  });
  const sortedTrips = Array.from(savedMsMap.values()).sort(
    (a, b) => b.year - a.year || b.monthIdx - a.monthIdx
  );
  const topTrip = sortedTrips[0];

  return {
    latestLoss: combinedLoss[0]?.row || null,
    latestLossIsLive: Boolean(combinedLoss[0]?.isLive),
    latestTripLabel: topTrip ? `${topTrip.month.slice(0, 3)} ${topTrip.year}` : '-',
    latestTripIsLive: Boolean(topTrip?.isLive),
    totalTripping: topTrip?.trips || 0,
    totalDuration: topTrip?.dur || 0,
    totalLossMonths: combinedLoss.length
  };
}

// ==================== SMART DASHBOARD ALERTS ENGINE ====================

export type SmartAlertSeverity = 'critical' | 'warn' | 'info';

export interface SmartDashboardAlert {
  id: string;
  severity: SmartAlertSeverity;
  title: string;
  detail: string;
  badge?: string;
  targetView: PortalViewId;
  actionLabel: string;
}

function getYesterdayStr(baseDateStr: string): string {
  const d = new Date(`${baseDateStr}T00:00:00`);
  d.setDate(d.getDate() - 1);
  return ymd(d);
}

function parseLeadingFloat(str?: string): number | null {
  if (!str) return null;
  const m = String(str).match(/\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
}

export function computeSmartAlerts(sub: SubstationRecord): SmartDashboardAlert[] {
  const alerts: SmartDashboardAlert[] = [];
  const now = new Date();
  const todayStr = getTodayStr();
  const yesterdayStr = getYesterdayStr(todayStr);

  // 1. Check 24:00 Daily Loss reading missing / incomplete (yesterday, or today if hour >= 23)
  const checkLossDate = now.getHours() >= 23 ? todayStr : yesterdayStr;
  const checkLossRec = sub.dailyLosses?.[checkLossDate];
  const filledLossMeters = DL_METERS.filter(
    (m) => toNum(checkLossRec?.f?.[m.id]) !== null
  ).length;
  if (filledLossMeters < DL_METERS.length) {
    alerts.push({
      id: `missing_loss_${checkLossDate}`,
      severity: 'warn',
      title: `२४:०० दैनिक लॉस रीडिंग बाकी (${dmyFull(checkLossDate)})`,
      detail:
        filledLossMeters === 0
          ? `${dmyFull(checkLossDate)} चे सर्व १० मीटर्सचे २४:०० Final रीडिंग अद्याप नोंदवलेले नाही.`
          : `${dmyFull(checkLossDate)} चे ${filledLossMeters}/${DL_METERS.length} मीटर्स भरले आहेत; उरलेले ${DL_METERS.length - filledLossMeters} मीटर्स बाकी आहेत.`,
      badge: `${filledLossMeters}/10 मीटर्स`,
      targetView: 'dlosses',
      actionLabel: 'लॉस रीडिंग भरा'
    });
  }

  // 2. Check latest recorded Daily Loss day for High Loss % (> 1.5% or < -1.5%) or Negative Meter Diff
  const sortedLossDates = Object.keys(sub.dailyLosses || {}).sort();
  const latestLossDate = sortedLossDates[sortedLossDates.length - 1];
  if (latestLossDate) {
    const dayCalc = computeDailyLossDay(sub, latestLossDate);
    const incVsOg = dayCalc.ls.rows[7]; // INC. VS O/G FDR
    if (incVsOg?.pct !== null && incVsOg.pct !== undefined) {
      if (incVsOg.pct > 1.5) {
        alerts.push({
          id: `high_loss_${latestLossDate}`,
          severity: incVsOg.pct > 2.5 ? 'critical' : 'warn',
          title: `जास्त एनर्जी लॉस अलर्ट: ${incVsOg.pct.toFixed(2)}% (${dmyFull(latestLossDate)})`,
          detail: `33kV इन्कमर विरुद्ध 11kV आउटगोइंग फरक ${fmtNum(incVsOg.diff, 0)} kWh आहे (मर्यादा 1.5% पेक्षा जास्त). कृपया मीटर रीडिंग व M.F. तपासा.`,
          badge: `${incVsOg.pct.toFixed(2)}% लॉस`,
          targetView: 'dlosses',
          actionLabel: 'दैनिक लॉस तपासा'
        });
      } else if (incVsOg.pct < -1.5) {
        alerts.push({
          id: `neg_loss_${latestLossDate}`,
          severity: 'warn',
          title: `ऋण (Negative) लॉस विसंगती: ${incVsOg.pct.toFixed(2)}% (${dmyFull(latestLossDate)})`,
          detail: `आउटगोइंग युनिट्स इन्कमरपेक्षा जास्त दिसत आहेत (${fmtNum(incVsOg.diff, 0)} kWh). कृपया रीडिंग तपासा.`,
          badge: `${incVsOg.pct.toFixed(2)}%`,
          targetView: 'dlosses',
          actionLabel: 'रीडिंग तपासा'
        });
      }
    }

    const negMeters = dayCalc.rows.filter((r) => r.diff !== null && r.diff < 0);
    if (negMeters.length > 0) {
      alerts.push({
        id: `neg_meter_${latestLossDate}`,
        severity: 'critical',
        title: `मीटर रीडिंग विसंगती (${dmyFull(latestLossDate)})`,
        detail: `${negMeters.map((r) => r.m.name).slice(0, 2).join(', ')} चे Final रीडिंग Initial पेक्षा कमी आहे.`,
        badge: `${negMeters.length} मीटर`,
        targetView: 'dlosses',
        actionLabel: 'दुरुस्त करा'
      });
    }
  }

  // 3. Check Battery Bank DC Voltage & Charger health (30V bank or 110V bank auto-detected)
  const latestBattery = [...(sub.battery || [])].sort((a, b) =>
    `${b.date || ''} ${b.time || ''}`.localeCompare(`${a.date || ''} ${a.time || ''}`)
  )[0];
  if (latestBattery) {
    const dcV = parseLeadingFloat(latestBattery.dcVolt);
    const is110VSystem = dcV !== null && dcV > 60;
    const lowBankThreshold = is110VSystem ? 104 : 29.0;
    const highBankThreshold = is110VSystem ? 132 : 36.5;

    const lowSingleBats = (latestBattery.batteryVoltages || [])
      .map((v, idx) => ({ idx: idx + 1, v: toNum(v) }))
      .filter((x) => x.v !== null && x.v > 0 && x.v < 5.8);

    const lowSpGrCells = (latestBattery.cells || []).filter((c) => {
      const sg = toNum(c.spGr);
      return sg !== null && sg > 0 && sg < 1180;
    });

    const chargerAlert = /fault|off|trip|fail|बंद|बिघाड/i.test(latestBattery.charger || '');

    if ((dcV !== null && dcV < lowBankThreshold) || chargerAlert || lowSingleBats.length > 0) {
      alerts.push({
        id: `battery_low_${latestBattery.id}`,
        severity: 'critical',
        title: `बॅटरी बँक / DC सप्लाय अलर्ट (${dmyFull(latestBattery.date)})`,
        detail: [
          dcV !== null && dcV < lowBankThreshold
            ? `DC व्होल्टेज कमी: ${latestBattery.dcVolt} (किमान ${lowBankThreshold}V आवश्यक)`
            : '',
          lowSingleBats.length > 0
            ? `बॅटरी क्र. ${lowSingleBats.map((b) => b.idx).join(', ')} चे व्होल्टेज 5.8V पेक्षा कमी`
            : '',
          chargerAlert ? `चार्जर स्थिती: ${latestBattery.charger}` : ''
        ]
          .filter(Boolean)
          .join(' • '),
        badge: latestBattery.dcVolt || 'DC अलर्ट',
        targetView: 'batio',
        actionLabel: 'बॅटरी रजिस्टर'
      });
    } else if (
      (dcV !== null && dcV > highBankThreshold) ||
      lowSpGrCells.length > 0
    ) {
      alerts.push({
        id: `battery_warn_${latestBattery.id}`,
        severity: 'warn',
        title: `बॅटरी बँक तपासणी आवश्यक (${dmyFull(latestBattery.date)})`,
        detail: [
          dcV !== null && dcV > highBankThreshold
            ? `ओव्हर-व्होल्टेज: ${latestBattery.dcVolt}`
            : '',
          lowSpGrCells.length > 0
            ? `${lowSpGrCells.length} सेल्सची Sp.Gr. 1180 पेक्षा कमी आहे.`
            : ''
        ]
          .filter(Boolean)
          .join(' • '),
        badge: latestBattery.dcVolt || 'तपासणी',
        targetView: 'batio',
        actionLabel: 'बॅटरी पहा'
      });
    }
  }

  // 4. Open / Pending Equipment Faults
  const openFaults = (sub.faults || []).filter(
    (f) => f.status === 'बिघाड (Open)' || f.status === 'दुरुस्ती सुरू' || f.status === 'प्रलंबित'
  );
  if (openFaults.length > 0) {
    const criticalOpen = openFaults.filter((f) => f.status === 'बिघाड (Open)').length;
    alerts.push({
      id: 'open_equipment_faults',
      severity: criticalOpen > 0 ? 'critical' : 'warn',
      title: `${openFaults.length} उपकरण बिघाड / दुरुस्ती प्रलंबित`,
      detail: openFaults
        .slice(0, 2)
        .map((f) => `${f.equip} (${f.bay}) — ${f.status}`)
        .join(' | '),
      badge: `${openFaults.length} प्रलंबित`,
      targetView: 'faults',
      actionLabel: 'बिघाड रजिस्टर'
    });
  }

  // 5. Unclosed trips OR high tripping day (>= 3 trips on one feeder recently)
  const unclosedTrips = (sub.trips || []).filter((t) => t.offTime && !t.onTime);
  if (unclosedTrips.length > 0) {
    alerts.push({
      id: 'unclosed_trips',
      severity: 'critical',
      title: `${unclosedTrips.length} फिडर सध्या बंद / चार्ज वेळ बाकी`,
      detail: unclosedTrips
        .slice(0, 2)
        .map((t) => `${t.feeder} (${dmyFull(t.date)} • बंद ${t.offTime})`)
        .join(' | '),
      badge: 'ऑन-टाईम बाकी',
      targetView: 'tripping',
      actionLabel: 'ट्रिपिंग अपडेट करा'
    });
  }

  const recentTrips = (sub.trips || []).filter(
    (t) => t.date === todayStr || t.date === yesterdayStr
  );
  const tripsByFeeder = new Map<string, number>();
  recentTrips.forEach((t) => {
    tripsByFeeder.set(t.feeder, (tripsByFeeder.get(t.feeder) || 0) + 1);
  });
  const frequentFeeder = Array.from(tripsByFeeder.entries()).find(([, cnt]) => cnt >= 3);
  if (frequentFeeder) {
    alerts.push({
      id: `freq_trip_${frequentFeeder[0]}`,
      severity: 'warn',
      title: `वारंवार ट्रिपिंग अलर्ट: ${frequentFeeder[0]}`,
      detail: `मागील ४८ तासांत ${frequentFeeder[0]} वर ${frequentFeeder[1]} वेळा ट्रिपिंग / खंडितता नोंदवली गेली आहे.`,
      badge: `${frequentFeeder[1]} वेळा`,
      targetView: 'tripping',
      actionLabel: 'ट्रिपिंग पहा'
    });
  }

  // 6. Missing yesterday Min-Max reading
  const checkMmDate = yesterdayStr;
  const mmRec = sub.minmax?.[checkMmDate];
  const mmCount = mmRec ? Object.keys(mmRec).length : 0;
  if (mmCount === 0) {
    alerts.push({
      id: `missing_mm_${checkMmDate}`,
      severity: 'info',
      title: `दैनिक Min-Max नोंद बाकी (${dmyFull(checkMmDate)})`,
      detail: `${dmyFull(checkMmDate)} चे लोड व व्होल्टेज Min-Max रीडिंग अद्याप भरलेले नाही.`,
      badge: 'Min-Max बाकी',
      targetView: 'mmreport',
      actionLabel: 'Min-Max भरा'
    });
  }

  // 7. Active Permit / LC in latest Shift Handover
  const latestHandover = [...(sub.handovers || [])].sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  )[0];
  if (
    latestHandover?.permits &&
    latestHandover.permits.trim() !== '' &&
    !/नाही|none|nil|no\s*lc|no\s*permit/i.test(latestHandover.permits)
  ) {
    alerts.push({
      id: `active_lc_${latestHandover.id}`,
      severity: 'warn',
      title: `सक्रिय सुरक्षा परवाना / LC (${dmyFull(latestHandover.date)})`,
      detail: `${latestHandover.shift}: ${latestHandover.permits}`,
      badge: 'सक्रिय LC',
      targetView: 'handover',
      actionLabel: 'शिफ्ट रजिस्टर'
    });
  }

  // 8. Monthly Analytics Auto-Sync Available
  const pendingSyncMonths = getSyncableMonths(sub).filter((m) => m.needsSync);
  if (pendingSyncMonths.length > 0) {
    alerts.push({
      id: 'analytics_sync_pending',
      severity: 'info',
      title: `मासिक रिपोर्ट ऑटो-अपडेट तयार (${pendingSyncMonths.length} महिने)`,
      detail: `${pendingSyncMonths
        .slice(0, 2)
        .map((m) => m.label)
        .join(', ')} चा नवीन दैनिक डेटा मासिक अ‍ॅनालिटिक्समध्ये सेव्ह करण्यासाठी तयार आहे.`,
      badge: 'ऑटो-अपडेट',
      targetView: 'analytics',
      actionLabel: 'अ‍ॅनालिटिक्स पहा'
    });
  }

  const order: Record<SmartAlertSeverity, number> = {
    critical: 0,
    warn: 1,
    info: 2
  };
  return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
}

// ==================== DAILY WHATSAPP SUMMARY GENERATOR ====================

export function getRecommendedReportDate(sub: SubstationRecord): string {
  const today = getTodayStr();
  const hasToday =
    Boolean(sub.dailyLosses?.[today]) ||
    Boolean(sub.minmax?.[today]) ||
    (sub.trips || []).some((t) => t.date === today);
  if (hasToday) return today;

  const allDates = [
    ...Object.keys(sub.dailyLosses || {}),
    ...Object.keys(sub.minmax || {}),
    ...(sub.trips || []).map((t) => t.date).filter(Boolean)
  ].sort();

  return allDates[allDates.length - 1] || today;
}

export function buildDailyWhatsAppReport(
  sub: SubstationRecord,
  date: string
): string {
  const now = new Date();
  const genTime24 = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  const lines: string[] = [];

  lines.push(`⚡ *महावितरण (MSEDCL) — दैनिक उपकेंद्र अहवाल*`);
  lines.push(`🏢 *${sub.name} (कोड: ${sub.code})*`);
  lines.push(`📅 दिनांक: *${dmyFull(date)}* | तयार वेळ: ${genTime24} (24-Hr)`);
  lines.push(`━━━━━━━━━━━━━━━━━━━━`);

  // 1. Daily Loss & Energy Summary
  const dayCalc = computeDailyLossDay(sub, date);
  const incKwh = dayCalc.c.inc;
  const ogKwh = dayCalc.ls.OG;
  const incVsOg = dayCalc.ls.rows[7];
  const tf1Loss = dayCalc.ls.rows[1]; // HV vs OG T/F-1
  const tf2Loss = dayCalc.ls.rows[4]; // HV vs OG T/F-2

  lines.push(`📊 *१) दैनिक एनर्जी व लॉस सारांश:*`);
  if (incKwh !== null || ogKwh !== null) {
    lines.push(`• 33kV इन्कमर युनिट्स: ${incKwh !== null ? `${fmtNum(incKwh, 0)} kWh` : 'नोंद नाही'}`);
    lines.push(`• 11kV आउटगोइंग एकूण: ${ogKwh !== null ? `${fmtNum(ogKwh, 0)} kWh` : 'नोंद नाही'}`);
    if (incVsOg?.diff !== null && incVsOg?.pct !== null) {
      lines.push(
        `• उपकेंद्र लॉस (INC vs O/G): *${fmtNum(incVsOg.diff, 0)} kWh (${incVsOg.pct.toFixed(2)}%)*`
      );
    }
    if (tf1Loss?.pct !== null || tf2Loss?.pct !== null) {
      lines.push(
        `• T/F-1 लॉस: ${tf1Loss?.pct !== null ? `${tf1Loss.pct.toFixed(2)}%` : '-'} | T/F-2 लॉस: ${tf2Loss?.pct !== null ? `${tf2Loss.pct.toFixed(2)}%` : '-'}`
      );
    }
  } else {
    lines.push(`• ${dmyFull(date)} चे २४:०० लॉस रीडिंग अद्याप प्रविष्ट नाही.`);
  }

  // 2. Daily Tripping / Shutdown Summary
  const dayTrips = (sub.trips || []).filter((t) => t.date === date);
  lines.push('');
  lines.push(`🚨 *२) दैनिक ट्रिपिंग व शटडाऊन (${dayTrips.length} नोंदी):*`);
  if (dayTrips.length === 0) {
    lines.push(`• आज कोणतीही ट्रिपिंग किंवा शटडाऊन नोंद नाही (अखंडित वीज पुरवठा). ✅`);
  } else {
    const totalMins = dayTrips.reduce(
      (sum, t) => sum + calcMinutesDiff(t.offTime, t.onTime),
      0
    );
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    const durLabel = hrs > 0 ? `${hrs} तास ${mins} मि.` : `${mins} मिनिटे`;
    lines.push(`• एकूण खंडित कालावधी: *${durLabel}*`);
    dayTrips.slice(0, 10).forEach((t, idx) => {
      const fcPart = t.faultCurrent ? ` | फॉल्ट: ${t.faultCurrent}` : '';
      const relayPart = t.relay ? ` | रिले: ${t.relay}` : '';
      const timeRange = `${t.offTime || '--:--'}–${t.onTime || 'सुरू'}`;
      lines.push(
        `  ${idx + 1}. [${t.type}] ${t.feeder} (${timeRange}, ${t.duration})${relayPart}${fcPart}${t.remark ? ` — ${t.remark}` : ''}`
      );
    });
    if (dayTrips.length > 10) {
      lines.push(`  ... आणि इतर ${dayTrips.length - 10} नोंदी.`);
    }
  }

  // 3. Daily Min-Max Load & Voltage
  const mm = sub.minmax?.[date];
  lines.push('');
  lines.push(`📈 *३) दैनिक Min-Max लोड व व्होल्टेज:*`);
  if (mm && Object.keys(mm).length > 0) {
    const fmtItem = (id: string, label: string, unit: string) => {
      const e = mm[id];
      if (!e || (!e.mx && !e.mn)) return null;
      const mxTxt = e.mx ? `Max ${e.mx}${unit}${e.mxT ? ` (${e.mxT})` : ''}` : '';
      const mnTxt = e.mn ? `Min ${e.mn}${unit}${e.mnT ? ` (${e.mnT})` : ''}` : '';
      return `• ${label}: ${[mxTxt, mnTxt].filter(Boolean).join(' | ')}`;
    };
    const mmLines = [
      fmtItem('inc33', '33kV इन्कमर लोड', 'A'),
      fmtItem('volt33', '33kV व्होल्टेज', 'kV'),
      fmtItem('volt', '11kV व्होल्टेज', 'kV'),
      fmtItem('hvtot', 'एकूण H.V. लोड', 'A'),
      fmtItem('sstot', 'एकूण S/S लोड', 'A')
    ].filter(Boolean) as string[];

    if (mmLines.length > 0) {
      lines.push(...mmLines);
    } else {
      lines.push(`• Min-Max मोजमाप आंशिक नोंदवलेले आहे.`);
    }
  } else {
    lines.push(`• ${dmyFull(date)} चे Min-Max रीडिंग अद्याप नोंदवलेले नाही.`);
  }

  // 4. Battery, Faults & Active Permits
  const latestBattery = [...(sub.battery || [])].sort((a, b) =>
    `${b.date || ''} ${b.time || ''}`.localeCompare(`${a.date || ''} ${a.time || ''}`)
  )[0];
  const openFaults = (sub.faults || []).filter(
    (f) => f.status === 'बिघाड (Open)' || f.status === 'दुरुस्ती सुरू' || f.status === 'प्रलंबित'
  );
  const latestHandover = [...(sub.handovers || [])].sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  )[0];

  lines.push('');
  lines.push(`🔋 *४) बॅटरी, बिघाड व परवाना स्थिती:*`);
  if (latestBattery) {
    lines.push(
      `• DC बॅटरी बँक: ${latestBattery.dcVolt} (${latestBattery.charger}) [${dmyFull(latestBattery.date)}]`
    );
  }
  lines.push(
    openFaults.length > 0
      ? `• प्रलंबित उपकरण बिघाड: *${openFaults.length}* (${openFaults
          .slice(0, 2)
          .map((f) => f.equip)
          .join(', ')})`
      : `• प्रलंबित उपकरण बिघाड: ० (सर्व उपकरणे सुस्थितीत) ✅`
  );
  if (latestHandover?.permits) {
    lines.push(`• सुरक्षा परवाना (LC/PTW): ${latestHandover.permits}`);
  }

  // 5. Contact Footer
  const contact = sub.contactProfile || DEFAULT_SARTODI_CONTACT_PROFILE;
  lines.push(`━━━━━━━━━━━━━━━━━━━━`);
  lines.push(`📞 नियंत्रण कक्ष (24×7): ${contact.controlRoomPhone}`);
  lines.push(`👷 सहाय्यक अभियंता: ${contact.aeName} (${contact.aePhone})`);

  return lines.join('\n');
}
