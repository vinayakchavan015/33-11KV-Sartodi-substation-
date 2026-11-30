import { jsPDF } from 'jspdf';
import autoTable, { CellDef, Styles } from 'jspdf-autotable';
import { LossHistoryRow, SubstationRecord } from '../types/portal';
import { DL_METERS, MONTHS } from '../data/sartodiMasterData';
import {
  computeDailyLossDay,
  computeLossMonthSummary,
  dmyFull,
  dmyShort,
  formatYmTitle,
  getMeterMf,
  pad2
} from './portalStorage';

export interface OfficialLossMeterEntry {
  id: string;
  label: string;
  initial: number | null;
  final: number | null;
  diff: number | null;
  mf: number;
  cons: number | null;
}

export interface OfficialLossSheetData {
  mode: 'daily' | 'monthly';
  stationTitle: string;
  subtitle: string;
  periodBanner?: string;
  initialHeader: string;
  finalHeader: string;
  fileStem: string;
  shareTitle: string;
  sharePeriodLabel: string;
  meters: Record<string, OfficialLossMeterEntry>;
  // 9 losses in exact order:
  // 0: T1 HV-LV, 1: T1 HV-OG, 2: T1 LV-OG,
  // 3: T2 HV-LV, 4: T2 HV-OG, 5: T2 LV-OG,
  // 6: INC-HV,   7: INC-OG,   8: INC-LV
  losses: {
    label: string;
    diff: number | null;
    pct: number | null;
  }[];
  summary: {
    HV: number | null;
    T1O: number | null;
    LV: number | null;
    T2O: number | null;
    OG: number | null;
    inc: number | null;
  };
}

const SHEET_METER_LABELS: Record<string, string> = {
  hv1: 'H.V. SIDE POWER T/F NO. 1',
  lv1: 'L.V. SIDE POWER T/F NO. 1',
  saphala: '11 K.V. SAPHALA FDR',
  dfcc: '11 K.V. DFCC RAILWAY FDR',
  hv2: 'H.V. SIDE POWER T/F NO. 2',
  lv2: 'L.V. SIDE POWER T/F NO. 2',
  pargaon: '11 K.V. PARGAON FDR',
  navghar: '11 K.V. NAVGHAR FDR',
  inc: 'INCOMMER METER',
  sst: 'SUBSTATION T/F'
};

function getStationBannerTitle(sub: SubstationRecord): string {
  return sub.id === 'sub_284619'
    ? '33/11 K.V. SARTODI SUBSTATION SAPHALA'
    : sub.name.toUpperCase();
}

export function fmtSheetNum(n: number | null | undefined, maxDecimals = 2): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '';
  if (Number.isInteger(n)) return String(n);
  return String(Number(n.toFixed(maxDecimals)));
}

export function fmtSheetPct(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '';
  return Number(n).toFixed(3).replace(/\.?0+$/, '');
}

export function buildDailyLossSheetData(
  sub: SubstationRecord,
  dateKey: string
): OfficialLossSheetData {
  const calc = computeDailyLossDay(sub, dateKey);
  const [y, m] = dateKey.split('-').map(Number);
  const monthName = MONTHS[(m || 1) - 1] || '';
  const shortD = dmyShort(dateKey);
  const fullD = dmyFull(dateKey);

  const meters: Record<string, OfficialLossMeterEntry> = {};
  calc.rows.forEach((r) => {
    meters[r.m.id] = {
      id: r.m.id,
      label: SHEET_METER_LABELS[r.m.id] || r.m.name,
      initial: r.I.v,
      final: r.F,
      diff: r.diff,
      mf: r.mf,
      cons: r.cons
    };
  });

  return {
    mode: 'daily',
    stationTitle: getStationBannerTitle(sub),
    subtitle: `DAILY SUBSTATION LOSS CALCULATION — ${fullD} (${monthName} ${y})`,
    initialHeader: `${shortD} @00:00HRS`,
    finalHeader: `${shortD} @24:00HRS`,
    fileStem: `Daily_Loss_Sartodi_${dateKey}`,
    shareTitle: `Daily Substation Loss Calculation - ${fullD}`,
    sharePeriodLabel: fullD,
    meters,
    losses: calc.ls.rows.map((r) => ({
      label: r.label,
      diff: r.diff,
      pct: r.pct
    })),
    summary: {
      HV: calc.ls.HV,
      T1O: calc.ls.T1O,
      LV: calc.ls.LV,
      T2O: calc.ls.T2O,
      OG: calc.ls.OG,
      inc: calc.c.inc ?? null
    }
  };
}

export function buildMonthlyLossSheetData(
  sub: SubstationRecord,
  ym: string,
  histLossRow?: LossHistoryRow
): OfficialLossSheetData {
  const lossMonth = computeLossMonthSummary(sub, ym);
  const lossN = lossMonth.full.length;
  const usingHistorical = lossN === 0 && Boolean(histLossRow);
  const titleMonth = formatYmTitle(ym);

  let initialHeader = '01 @00:00HRS';
  let finalHeader = 'END @24:00HRS';
  let periodBanner = '';

  if (lossN > 0 && lossMonth.first && lossMonth.last) {
    if (ym === '2026-10' && lossN === 1 && lossMonth.first.d === '2026-10-31') {
      initialHeader = '01/10/26 @00:00HRS';
      finalHeader = '31/10/26 @24:00HRS';
      periodBanner = '01/10/26 @00:00 HRS  TO  31/10/26 @24:00 HRS  (FULL OCTOBER 2026)';
    } else {
      initialHeader = `${dmyShort(lossMonth.first.d)} @00:00HRS`;
      finalHeader = `${dmyShort(lossMonth.last.d)} @24:00HRS`;
      periodBanner = `${dmyShort(lossMonth.first.d)} @00:00 HRS  TO  ${dmyShort(lossMonth.last.d)} @24:00 HRS  (${lossN} DAYS)`;
    }
  } else if (usingHistorical) {
    initialHeader = 'MONTHLY SUMMARY';
    finalHeader = 'HISTORICAL';
    periodBanner = `HISTORICAL MONTHLY SUMMARY — ${titleMonth}`;
  }

  const meters: Record<string, OfficialLossMeterEntry> = {};
  DL_METERS.forEach((m, i) => {
    const initV = lossN > 0 && lossMonth.first ? lossMonth.first.D.rows[i].I.v : null;
    const finV = lossN > 0 && lossMonth.last ? lossMonth.last.D.rows[i].F : null;
    const diffV = lossN > 0 ? Number(lossMonth.sumDiff[m.id].toFixed(2)) : null;
    const consV =
      lossN > 0
        ? lossMonth.tot[m.id]
        : usingHistorical && histLossRow && m.id === 'inc'
        ? histLossRow.incomerKwh
        : null;

    meters[m.id] = {
      id: m.id,
      label: SHEET_METER_LABELS[m.id] || m.name,
      initial: initV,
      final: finV,
      diff: diffV,
      mf: getMeterMf(sub, m.id),
      cons: consV
    };
  });

  const losses = lossMonth.ls.rows.map((r, idx) => {
    if (lossN > 0) {
      return { label: r.label, diff: r.diff, pct: r.pct };
    }
    if (usingHistorical && histLossRow && idx === 7) {
      return {
        label: r.label,
        diff: histLossRow.diffKwh,
        pct: histLossRow.lossPct
      };
    }
    return { label: r.label, diff: null, pct: null };
  });

  return {
    mode: 'monthly',
    stationTitle: getStationBannerTitle(sub),
    subtitle: `SUBSTATION LOSS CALCULATION MONTH OF ${titleMonth}`,
    periodBanner,
    initialHeader,
    finalHeader,
    fileStem: `Monthly_Loss_Sartodi_${ym}`,
    shareTitle: `Monthly Substation Loss Calculation - ${titleMonth}`,
    sharePeriodLabel: titleMonth,
    meters,
    losses,
    summary: {
      HV: lossN > 0 ? lossMonth.ls.HV : null,
      T1O: lossN > 0 ? lossMonth.ls.T1O : null,
      LV: lossN > 0 ? lossMonth.ls.LV : null,
      T2O: lossN > 0 ? lossMonth.ls.T2O : null,
      OG:
        lossN > 0
          ? lossMonth.ls.OG
          : usingHistorical && histLossRow
          ? histLossRow.outgoingKwh
          : null,
      inc:
        lossN > 0
          ? lossMonth.tot.inc
          : usingHistorical && histLossRow
          ? histLossRow.incomerKwh
          : null
    }
  };
}

export function buildLossShareText(data: OfficialLossSheetData): string {
  const inc = data.summary.inc;
  const og = data.summary.OG;
  const hv = data.summary.HV;
  const lv = data.summary.LV;
  const incOgLoss = data.losses[7];
  const label = data.mode === 'daily' ? 'दैनिक लॉस अहवाल' : 'मासिक लॉस अहवाल';

  const lines = [
    `⚡ *33/11 kV सरतोडी उपकेंद्र (कोड: 284619)*`,
    `📊 *${label} — ${data.sharePeriodLabel}*`,
    ``,
    `• *33 kV Incomer:* ${inc !== null ? `${inc.toLocaleString('en-IN')} kWh` : '—'}`,
    `• *Total H.V. (T/F 1+2):* ${hv !== null ? `${hv.toLocaleString('en-IN')} kWh` : '—'}`,
    `• *Total L.V. (T/F 1+2):* ${lv !== null ? `${lv.toLocaleString('en-IN')} kWh` : '—'}`,
    `• *Total All O/G (+Sub T/F):* ${og !== null ? `${og.toLocaleString('en-IN')} kWh` : '—'}`,
    `• *Substation Loss (INC vs O/G):* ${
      incOgLoss?.diff !== null && incOgLoss?.pct !== null
        ? `${incOgLoss.diff.toLocaleString('en-IN')} kWh (${incOgLoss.pct.toFixed(2)}%)`
        : '—'
    }`
  ];
  return lines.join('\n');
}

// RGB Palette matching official Sartodi Excel/PDF Substation Loss Sheet
const RGB = {
  bannerBg: [217, 226, 236] as [number, number, number],
  redText: [230, 0, 0] as [number, number, number],
  blueText: [60, 120, 216] as [number, number, number],
  cyan: [0, 255, 255] as [number, number, number],
  yellow: [255, 255, 0] as [number, number, number],
  green: [0, 255, 0] as [number, number, number],
  orange: [255, 153, 0] as [number, number, number],
  grey: [153, 153, 153] as [number, number, number],
  pink: [244, 204, 204] as [number, number, number],
  softGreen: [147, 196, 125] as [number, number, number],
  skyBlue: [111, 168, 220] as [number, number, number],
  magenta: [255, 0, 255] as [number, number, number],
  deepBlue: [61, 133, 198] as [number, number, number],
  black: [0, 0, 0] as [number, number, number]
};

function cell(
  content: string,
  fillColor: [number, number, number],
  extra?: Partial<Styles>
): CellDef {
  return {
    content,
    styles: {
      fillColor,
      textColor: RGB.black,
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
      ...extra
    }
  };
}

export function buildLossSheetPdf(data: OfficialLossSheetData): {
  doc: jsPDF;
  blob: Blob;
  filename: string;
} {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageW = doc.internal.pageSize.getWidth(); // 297mm
  const marginX = 8;
  const contentW = pageW - marginX * 2; // 281mm
  const m = data.meters;
  const L = data.losses;
  const S = data.summary;

  const meterRowCells = (
    id: string,
    rowBg: [number, number, number]
  ): CellDef[] => {
    const entry = m[id];
    const diffBg = id === 'sst' ? RGB.grey : RGB.orange;
    const mfBg = id === 'sst' ? RGB.grey : rowBg;
    const consBg = id === 'sst' ? RGB.grey : RGB.orange;
    return [
      cell(entry?.label || '', rowBg),
      cell(fmtSheetNum(entry?.initial, 2), rowBg),
      cell(fmtSheetNum(entry?.final, 2), rowBg),
      cell(fmtSheetNum(entry?.diff, 2), diffBg),
      cell(entry ? String(entry.mf) : '', mfBg),
      cell(fmtSheetNum(entry?.cons, 2), consBg)
    ];
  };

  const headRows: CellDef[][] = [
    [
      {
        content: data.stationTitle,
        colSpan: 10,
        styles: {
          fillColor: RGB.bannerBg,
          textColor: RGB.redText,
          fontSize: 18,
          fontStyle: 'bolditalic',
          halign: 'center',
          valign: 'middle',
          cellPadding: { top: 3.2, bottom: 2.8, left: 2, right: 2 }
        }
      }
    ],
    [
      {
        content: data.subtitle,
        colSpan: 10,
        styles: {
          fillColor: RGB.bannerBg,
          textColor: RGB.blueText,
          fontSize: 12.5,
          fontStyle: 'bold',
          halign: 'center',
          valign: 'middle',
          cellPadding: { top: 2.2, bottom: 2.2, left: 2, right: 2 }
        }
      }
    ],
    [
      cell('LOSS', RGB.cyan),
      cell('LOSS IN %', RGB.cyan),
      cell('FEEDER NAME', RGB.cyan),
      cell('INITIAL\nREADING', RGB.cyan),
      cell('FINAL\nREADING', RGB.cyan),
      cell('DIFFERENCE', RGB.cyan),
      cell('M.F.', RGB.cyan),
      cell('CONSUMPTION', RGB.cyan),
      {
        content: 'SUMMARY',
        colSpan: 2,
        styles: {
          fillColor: RGB.cyan,
          textColor: RGB.black,
          fontStyle: 'bold',
          halign: 'center',
          valign: 'middle'
        }
      }
    ],
    [
      cell('', RGB.cyan),
      cell('', RGB.cyan),
      cell('', RGB.cyan),
      cell(data.initialHeader, RGB.cyan, { fontSize: 7.5 }),
      cell(data.finalHeader, RGB.cyan, { fontSize: 7.5 }),
      cell('', RGB.cyan),
      cell('', RGB.cyan),
      cell('', RGB.cyan),
      cell('SUM', RGB.cyan),
      cell('CALCULATION', RGB.cyan)
    ]
  ];

  const bodyRows: CellDef[][] = [
    // T/F 1 Block (Yellow)
    [
      cell('H.V. VS L.V. SIDE', RGB.yellow),
      cell(fmtSheetPct(L[0]?.pct), RGB.yellow),
      ...meterRowCells('hv1', RGB.yellow),
      cell('TOTAL OF H.V.', RGB.pink),
      cell(fmtSheetNum(L[0]?.diff, 2), RGB.yellow)
    ],
    [
      cell('H.V. VS O/G FDR', RGB.yellow),
      cell(fmtSheetPct(L[1]?.pct), RGB.yellow),
      ...meterRowCells('lv1', RGB.yellow),
      cell(fmtSheetNum(S.HV, 2), RGB.pink),
      cell(fmtSheetNum(L[1]?.diff, 2), RGB.yellow)
    ],
    [
      cell('L.V. VS O/G FDR', RGB.yellow),
      cell(fmtSheetPct(L[2]?.pct), RGB.yellow),
      ...meterRowCells('saphala', RGB.yellow),
      cell('TOTAL OF T/F 1\nO/G FDR', RGB.softGreen, { fontSize: 7.5 }),
      cell(fmtSheetNum(L[2]?.diff, 2), RGB.yellow)
    ],
    [
      cell('', RGB.yellow),
      cell('', RGB.yellow),
      ...meterRowCells('dfcc', RGB.yellow),
      cell(fmtSheetNum(S.T1O, 2), RGB.softGreen),
      cell('', RGB.yellow)
    ],

    // T/F 2 Block (Green)
    [
      cell('H.V. VS L.V. SIDE', RGB.green),
      cell(fmtSheetPct(L[3]?.pct), RGB.green),
      ...meterRowCells('hv2', RGB.green),
      cell('TOTAL OF L.V.', RGB.skyBlue),
      cell(fmtSheetNum(L[3]?.diff, 2), RGB.green)
    ],
    [
      cell('H.V. VS O/G FDR', RGB.green),
      cell(fmtSheetPct(L[4]?.pct), RGB.green),
      ...meterRowCells('lv2', RGB.green),
      cell(fmtSheetNum(S.LV, 2), RGB.skyBlue),
      cell(fmtSheetNum(L[4]?.diff, 2), RGB.green)
    ],
    [
      cell('L.V. VS O/G FDR', RGB.green),
      cell(fmtSheetPct(L[5]?.pct), RGB.green),
      ...meterRowCells('pargaon', RGB.green),
      cell('TOTAL OF T/F 2\nO/G FDR', RGB.magenta, { fontSize: 7.5 }),
      cell(fmtSheetNum(L[5]?.diff, 2), RGB.green)
    ],
    [
      cell('', RGB.green),
      cell('', RGB.green),
      ...meterRowCells('navghar', RGB.green),
      cell(fmtSheetNum(S.T2O, 2), RGB.magenta),
      cell('', RGB.green)
    ],

    // Incomer Block (Orange)
    [
      cell('INC. VS H.V. SIDE', RGB.orange),
      cell(fmtSheetPct(L[6]?.pct), RGB.orange),
      ...meterRowCells('inc', RGB.orange),
      cell('TOTAL OF ALL O/G', RGB.deepBlue, { fontSize: 7.5 }),
      cell(fmtSheetNum(L[6]?.diff, 2), RGB.orange)
    ],
    [
      cell('INC. VS O/G FDR', RGB.orange),
      cell(fmtSheetPct(L[7]?.pct), RGB.orange),
      cell('', RGB.orange),
      cell('', RGB.orange),
      cell('', RGB.orange),
      cell('0', RGB.orange),
      cell('', RGB.orange),
      cell('', RGB.orange),
      cell(fmtSheetNum(S.OG, 2), RGB.deepBlue),
      cell(fmtSheetNum(L[7]?.diff, 2), RGB.orange)
    ],
    [
      cell('INC. VS L.V. FDR', RGB.orange),
      cell(fmtSheetPct(L[8]?.pct), RGB.orange),
      cell('', RGB.orange),
      cell('', RGB.orange),
      cell('', RGB.orange),
      cell('0', RGB.orange),
      cell('', RGB.orange),
      cell('', RGB.orange),
      cell('', RGB.orange),
      cell(fmtSheetNum(L[8]?.diff, 2), RGB.orange)
    ],

    // Substation T/F Block (Grey)
    [
      cell('SUBSTATION T/F', RGB.grey),
      cell('', RGB.grey),
      ...meterRowCells('sst', RGB.grey),
      cell('', RGB.grey),
      cell('', RGB.grey)
    ]
  ];

  // Column widths summing strictly to 281mm
  const colWidths = [29, 25, 48, 25, 25, 22, 16, 29, 34, 28];

  autoTable(doc, {
    startY: 16,
    margin: { left: marginX, right: marginX },
    tableWidth: contentW,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      fontStyle: 'bold',
      textColor: RGB.black,
      lineColor: RGB.black,
      lineWidth: 0.35,
      halign: 'center',
      valign: 'middle',
      cellPadding: { top: 2.7, bottom: 2.7, left: 1.5, right: 1.5 },
      minCellHeight: 9.5
    },
    columnStyles: Object.fromEntries(
      colWidths.map((w, idx) => [idx, { cellWidth: w }])
    ),
    head: headRows,
    body: bodyRows
  });

  // Clean timestamp footer below the table
  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY ?? 185;
  const now = new Date();
  const stamp = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()} ${pad2(now.getHours())}:${pad2(now.getMinutes())} HRS`;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(60, 70, 85);
  const leftNote = data.periodBanner
    ? `Period: ${data.periodBanner}`
    : `33/11 kV Sartodi Substation (Code: 284619) • Report Date: ${data.sharePeriodLabel}`;
  doc.text(leftNote, marginX, Math.min(finalY + 7, 202));
  doc.text(`Printed: ${stamp}`, pageW - marginX, Math.min(finalY + 7, 202), {
    align: 'right'
  });

  const filename = `${data.fileStem}.pdf`;
  const blob = doc.output('blob');
  return { doc, blob, filename };
}

export function downloadLossSheetPdf(data: OfficialLossSheetData): string {
  const { doc, filename } = buildLossSheetPdf(data);
  doc.save(filename);
  return filename;
}

export async function shareLossSheetPdf(
  data: OfficialLossSheetData
): Promise<{ status: 'shared' | 'downloaded-copied' | 'cancelled'; filename: string }> {
  const { doc, blob, filename } = buildLossSheetPdf(data);
  const shareText = buildLossShareText(data);
  const pdfFile = new File([blob], filename, { type: 'application/pdf' });

  const nav = navigator as Navigator & {
    canShare?: (d?: ShareData) => boolean;
    share?: (d?: ShareData) => Promise<void>;
  };

  if (typeof nav.share === 'function' && typeof nav.canShare === 'function') {
    try {
      if (nav.canShare({ files: [pdfFile] })) {
        await nav.share({
          files: [pdfFile],
          title: data.shareTitle,
          text: shareText
        });
        return { status: 'shared', filename };
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return { status: 'cancelled', filename };
      }
      // Fall through to download + clipboard copy if share is restricted inside iframe
    }
  }

  // Safe fallback (Desktop / iframe): Download PDF + copy WhatsApp summary text
  doc.save(filename);
  try {
    await navigator.clipboard.writeText(shareText);
  } catch {
    // Ignore clipboard error if blocked
  }
  return { status: 'downloaded-copied', filename };
}
