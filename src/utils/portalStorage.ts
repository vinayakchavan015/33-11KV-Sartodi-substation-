import { PortalStore, SubstationContactProfile, SubstationRecord } from '../types/portal';
import {
  createDefaultSartodi,
  decodeLossHistory,
  decodeMonthlySummary,
  DL_METERS,
  MM_ITEMS,
  MONTHS
} from '../data/sartodiMasterData';
import { mergeDefaultAttendance } from '../data/nov2026AttendanceSeed';
import { mergeDefaultMinMax } from '../data/nov2026MinMaxSeed';
import {
  mergeDefaultDailyLosses,
  mergeOct2026LossHistory
} from '../data/oct2026DataSeed';
import { upgradeSartodiNameplates } from '../data/sartodiRealNameplates';

export const PORTAL_STORAGE_KEY = 'msedcl_sartodi_284619_v5_roles';
export const ADMIN_PIN_KEY = 'msedcl_sartodi_admin_pin';
export const THEME_KEY = 'msedcl_theme';

export const DEFAULT_SARTODI_CONTACT_PROFILE: SubstationContactProfile = {
  aeName: 'प्रवीणकुमार बजरंग वाघ',
  aePhone: '9029154283',
  controlRoomPhone: '9028154294'
};

export function ensureSubSchema(sub: Partial<SubstationRecord>): SubstationRecord {
  const def = createDefaultSartodi();
  const subId = sub.id || def.id;
  const fallbackContact =
    subId === 'sub_284619' || sub.code === '284619'
      ? DEFAULT_SARTODI_CONTACT_PROFILE
      : undefined;
  return {
    id: subId,
    name: sub.name || def.name,
    code: sub.code || def.code,
    division: sub.division || def.division,
    contactProfile: sub.contactProfile
      ? {
          aeName: sub.contactProfile.aeName || fallbackContact?.aeName || '',
          aePhone: sub.contactProfile.aePhone || fallbackContact?.aePhone || '',
          controlRoomPhone:
            sub.contactProfile.controlRoomPhone || fallbackContact?.controlRoomPhone || ''
        }
      : fallbackContact,
    switches: sub.switches ? { ...def.switches, ...sub.switches } : def.switches,
    monthlySummary: sub.monthlySummary && sub.monthlySummary.length > 0 ? sub.monthlySummary : decodeMonthlySummary(),
    lossHistory: mergeOct2026LossHistory(
      subId,
      sub.lossHistory && sub.lossHistory.length > 0 ? sub.lossHistory : decodeLossHistory()
    ),
    nameplates: upgradeSartodiNameplates(subId, sub.nameplates),
    trips: Array.isArray(sub.trips) ? sub.trips : [],
    energy: Array.isArray(sub.energy) ? sub.energy : [],
    loads: Array.isArray(sub.loads) ? sub.loads : [],
    battery: Array.isArray(sub.battery) ? sub.battery : [],
    io: Array.isArray(sub.io) ? sub.io : [],
    handovers: Array.isArray(sub.handovers) ? sub.handovers : [],
    dailyLosses: mergeDefaultDailyLosses(subId, sub.dailyLosses),
    lossMf: sub.lossMf || {},
    minmax: mergeDefaultMinMax(subId, sub.minmax),
    faults: Array.isArray(sub.faults) ? sub.faults : [],
    attendance: mergeDefaultAttendance(subId, sub.attendance)
  };
}

export function loadPortalStore(): PortalStore {
  try {
    const raw = localStorage.getItem(PORTAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PortalStore;
      if (parsed && parsed.substations && Object.keys(parsed.substations).length > 0) {
        const normalized: Record<string, SubstationRecord> = {};
        Object.keys(parsed.substations).forEach((k) => {
          normalized[k] = ensureSubSchema(parsed.substations[k]);
        });
        const activeId = normalized[parsed.activeId] ? parsed.activeId : Object.keys(normalized)[0];
        return { activeId, substations: normalized };
      }
    }
  } catch (e) {
    console.warn('Storage load fallback:', e);
  }
  return {
    activeId: 'sub_284619',
    substations: { sub_284619: createDefaultSartodi() }
  };
}

export function savePortalStore(store: PortalStore): void {
  try {
    localStorage.setItem(PORTAL_STORAGE_KEY, JSON.stringify(store));
  } catch (e) {
    console.warn('Storage save error:', e);
  }
}

export function getAdminPin(): string {
  return localStorage.getItem(ADMIN_PIN_KEY) || '284619';
}

export function setAdminPin(pin: string): void {
  localStorage.setItem(ADMIN_PIN_KEY, pin);
}

// Date & Time helpers
export const pad2 = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
export const dmyShort = (s: string) => {
  const p = s.split('-');
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0].slice(2)}` : s;
};
export const dmyFull = (s: string) => {
  const p = s.split('-');
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : s;
};
export const toNum = (v: unknown): number | null => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
};
export const fmtNum = (n: number | null | undefined, digits = 0): string => {
  if (n === null || n === undefined) return '';
  return Number(n).toLocaleString('en-IN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  });
};

export function calcDurationLabel(offT: string, onT: string): string {
  if (!offT || !onT) return '0 मिनिटे';
  const [h1, m1] = offT.split(':').map(Number);
  const [h2, m2] = onT.split(':').map(Number);
  let diff = h2 * 60 + m2 - (h1 * 60 + m1);
  if (diff < 0) diff += 1440;
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  return hrs > 0 ? `${hrs} तास ${mins} मि.` : `${mins} मिनिटे`;
}

export function calcMinutesDiff(offT: string, onT: string): number {
  if (!offT || !onT) return 0;
  const [h1, m1] = offT.split(':').map(Number);
  const [h2, m2] = onT.split(':').map(Number);
  let diff = h2 * 60 + m2 - (h1 * 60 + m1);
  if (diff < 0) diff += 1440;
  return diff;
}

// ==================== MODULE 10 CALCULATIONS ====================
export function getMeterMf(sub: SubstationRecord, meterId: string): number {
  const custom = sub.lossMf?.[meterId];
  if (custom !== undefined && custom !== null) return Number(custom);
  return DL_METERS.find((m) => m.id === meterId)?.mf ?? 1;
}

export function getPrevFinal(sub: SubstationRecord, date: string, meterId: string): number | null {
  const db = sub.dailyLosses || {};
  const keys = Object.keys(db).sort();
  let lo = 0;
  let hi = keys.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (keys[mid] < date) lo = mid + 1;
    else hi = mid;
  }
  for (let k = lo - 1; k >= 0; k--) {
    const v = toNum(db[keys[k]]?.f?.[meterId]);
    if (v !== null) return v;
  }
  return null;
}

export function getInitialReading(
  sub: SubstationRecord,
  date: string,
  meterId: string
): { v: number | null; src: 'manual' | 'auto' } {
  const rec = sub.dailyLosses?.[date];
  const manual = toNum(rec?.i?.[meterId]);
  if (manual !== null) return { v: manual, src: 'manual' };
  return { v: getPrevFinal(sub, date, meterId), src: 'auto' };
}

export interface LossCalcRow {
  label: string;
  diff: number | null;
  pct: number | null;
}

export interface LossCalcSet {
  T1O: number | null;
  T2O: number | null;
  HV: number | null;
  LV: number | null;
  OG: number | null;
  rows: LossCalcRow[];
}

export function computeLossSet(c: Record<string, number | null>): LossCalcSet {
  const g = (id: string) => c[id] ?? null;
  const need = (ids: string[]) => ids.every((x) => g(x) !== null);
  const T1O = need(['saphala', 'dfcc', 'sst']) ? g('saphala')! + g('dfcc')! + g('sst')! : null;
  const T2O = need(['pargaon', 'navghar']) ? g('pargaon')! + g('navghar')! : null;
  const HV = need(['hv1', 'hv2']) ? g('hv1')! + g('hv2')! : null;
  const LV = need(['lv1', 'lv2']) ? g('lv1')! + g('lv2')! : null;
  const OG = T1O !== null && T2O !== null ? T1O + T2O : null;

  const makeRow = (label: string, a: number | null, b: number | null): LossCalcRow => ({
    label,
    diff: a === null || b === null ? null : a - b,
    pct: a === null || b === null || a === 0 ? null : ((a - b) / a) * 100
  });

  return {
    T1O,
    T2O,
    HV,
    LV,
    OG,
    rows: [
      makeRow('H.V. VS L.V. SIDE (T/F 1)', g('hv1'), g('lv1')),
      makeRow('H.V. VS O/G FDR (T/F 1)', g('hv1'), T1O),
      makeRow('L.V. VS O/G FDR (T/F 1)', g('lv1'), T1O),
      makeRow('H.V. VS L.V. SIDE (T/F 2)', g('hv2'), g('lv2')),
      makeRow('H.V. VS O/G FDR (T/F 2)', g('hv2'), T2O),
      makeRow('L.V. VS O/G FDR (T/F 2)', g('lv2'), T2O),
      makeRow('INC. VS H.V. SIDE', g('inc'), HV),
      makeRow('INC. VS O/G FDR', g('inc'), OG),
      makeRow('INC. VS L.V. SIDE', g('inc'), LV)
    ]
  };
}

export function computeDailyLossDay(sub: SubstationRecord, date: string) {
  const rec = sub.dailyLosses?.[date] || { f: {}, i: {} };
  const rows = DL_METERS.map((m) => {
    const I = getInitialReading(sub, date, m.id);
    const F = toNum(rec.f?.[m.id]);
    const diff = F !== null && I.v !== null ? F - I.v : null;
    const mf = getMeterMf(sub, m.id);
    return { m, I, F, diff, mf, cons: diff === null ? null : diff * mf };
  });
  const c: Record<string, number | null> = {};
  rows.forEach((r) => {
    c[r.m.id] = r.cons;
  });
  return { rows, c, ls: computeLossSet(c) };
}

export function computeLossMonthSummary(sub: SubstationRecord, ym: string) {
  const db = sub.dailyLosses || {};
  const ids = DL_METERS.map((m) => m.id);
  const days = Object.keys(db).filter((d) => d.startsWith(ym)).sort();
  const full: { d: string; D: ReturnType<typeof computeDailyLossDay> }[] = [];
  days.forEach((d) => {
    const D = computeDailyLossDay(sub, d);
    if (ids.every((i) => D.c[i] !== null)) full.push({ d, D });
  });
  const tot: Record<string, number> = {};
  const sumDiff: Record<string, number> = {};
  ids.forEach((i) => {
    tot[i] = 0;
    sumDiff[i] = 0;
  });
  full.forEach((x) => {
    x.D.rows.forEach((r) => {
      tot[r.m.id] += r.cons || 0;
      sumDiff[r.m.id] += r.diff || 0;
    });
  });
  return {
    full,
    tot,
    sumDiff,
    first: full[0],
    last: full[full.length - 1],
    ls: computeLossSet(tot)
  };
}

// ==================== MODULE 11 CALCULATIONS ====================
export function formatYmTitle(ym: string): string {
  const [y, m] = ym.split('-');
  return `${MONTHS[Number(m) - 1] || ''} ${y}`;
}

export interface MinMaxMonthlyStat {
  mx: number | null;
  mxD: string;
  mxT: string;
  mn: number | null;
  mnD: string;
  mnT: string;
}

export function formatDateTimeTag(date?: string, time?: string): string {
  const d = date ? dmyFull(date) : '';
  const t = (time || '').trim();
  if (d && t) return `${d} • ${t}`;
  if (d) return d;
  if (t) return `वेळ ${t}`;
  return '';
}

export function computeMinMaxMonthStats(sub: SubstationRecord, ym: string): Record<string, MinMaxMonthlyStat> {
  const st: Record<string, MinMaxMonthlyStat> = {};
  MM_ITEMS.forEach((it) => {
    st[it.id] = { mx: null, mxD: '', mxT: '', mn: null, mnD: '', mnT: '' };
  });
  const mm = sub.minmax || {};
  Object.keys(mm)
    .filter((d) => d.startsWith(ym))
    .sort()
    .forEach((d) => {
      const rec = mm[d];
      MM_ITEMS.forEach((it) => {
        const r = rec[it.id];
        if (!r) return;
        const a = toNum(r.mx);
        const b = toNum(r.mn);
        const s = st[it.id];
        if (
          a !== null &&
          (s.mx === null || a > s.mx || (a === s.mx && !s.mxT && Boolean(r.mxT)))
        ) {
          s.mx = a;
          s.mxD = d;
          s.mxT = r.mxT || '';
        }
        if (
          b !== null &&
          (s.mn === null || b < s.mn || (b === s.mn && !s.mnT && Boolean(r.mnT)))
        ) {
          s.mn = b;
          s.mnD = d;
          s.mnT = r.mnT || '';
        }
      });
    });
  return st;
}

function mapFeederToTripKey(f: string): string | null {
  const s = String(f).toUpperCase();
  if (/L\.?V\.?\s*NO\.?\s*1|LV\s*-?1/.test(s)) return 'lv1';
  if (/L\.?V\.?\s*NO\.?\s*2|LV\s*-?2/.test(s)) return 'lv2';
  if (/INCOMMER|INCOMER/.test(s) && /33/.test(s)) return 'inc33';
  if (/T\/F\s*NO\.?\s*1/.test(s)) return 'tf1';
  if (/T\/F\s*NO\.?\s*2/.test(s)) return 'tf2';
  if (/SAPHALA|SAFALA/.test(s)) return 'saphala';
  if (/DFCC/.test(s)) return 'dfcc';
  if (/PARGAON/.test(s)) return 'pargaon';
  if (/NAVGHAR/.test(s)) return 'navghar';
  return null;
}

export type IntrCode = 'TP' | 'HT' | 'SD' | 'BD' | 'LS' | 'PL';
export interface IntrBucket {
  any: number;
  TP: { n: number; m: number };
  HT: { n: number; m: number };
  SD: { n: number; m: number };
  BD: { n: number; m: number };
  LS: { n: number; m: number };
  PL: { n: number; m: number };
}

export function computeMonthlyInterruptions(sub: SubstationRecord, ym: string): Record<string, IntrBucket> {
  const out: Record<string, IntrBucket> = {};
  ['inc33', 'tf1', 'tf2', 'lv1', 'lv2', 'saphala', 'dfcc', 'pargaon', 'navghar'].forEach((k) => {
    out[k] = {
      any: 0,
      TP: { n: 0, m: 0 },
      HT: { n: 0, m: 0 },
      SD: { n: 0, m: 0 },
      BD: { n: 0, m: 0 },
      LS: { n: 0, m: 0 },
      PL: { n: 0, m: 0 }
    };
  });
  (sub.trips || [])
    .filter((t) => (t.date || '').startsWith(ym))
    .forEach((t) => {
      const k = mapFeederToTripKey(t.feeder);
      const code = String(t.type || '').slice(0, 2).toUpperCase() as IntrCode;
      if (!k || !out[k]?.[code]) return;
      out[k].any += 1;
      out[k][code].n += 1;
      out[k][code].m += calcMinutesDiff(t.offTime, t.onTime);
    });
  return out;
}
