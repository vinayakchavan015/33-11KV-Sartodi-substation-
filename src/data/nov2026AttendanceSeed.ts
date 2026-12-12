import {
  AttendanceStaffRow,
  MonthlyAttendanceSheet
} from '../types/portal';

const buildDayMap = (values: string[]): Record<string, string> => {
  const out: Record<string, string> = {};
  values.forEach((v, idx) => {
    const clean = (v || '').trim();
    if (clean) out[String(idx + 1)] = clean;
  });
  return out;
};

const buildNightMap = (days: number[]): Record<string, string> => {
  const out: Record<string, string> = {};
  days.forEach((d) => {
    out[String(d)] = 'A';
  });
  return out;
};

export const DEFAULT_SHIFT_TIMINGS: MonthlyAttendanceSheet['shiftTimings'] = {
  A: '00:00 TO 08:00',
  B: '08:00 TO 16:00',
  C: '16:00 TO 24:00',
  G: '09:00 TO 17:00'
};

export const DEFAULT_DECLARATION_1 =
  '०१. अनुक्रमांक ०१ ते ०३ सर्व कर्मचारी कामावर असताना गणवेशाचा व नामपट्ट्याचा ( Id Card) वापर करतात.';

export const DEFAULT_DECLARATION_2 =
  '०२. खालील कर्मचारी कंपनीच्या कामासाठी स्वतःचे वाहन वापरतात तरी त्यांना वाहन भत्ता देण्यात यावा.';

export function getDaysInYm(ym: string): number {
  const [yStr, mStr] = ym.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m || m < 1 || m > 12) return 30;
  return new Date(y, m, 0).getDate();
}

export function formatYmDateRange(ym: string): string {
  const [yStr, mStr] = ym.split('-');
  const days = getDaysInYm(ym);
  const dd = String(days).padStart(2, '0');
  return `दिनांक : 01/${mStr}/${yStr} ते ${dd}/${mStr}/${yStr}`;
}

export function createNov2026AttendanceSheet(): MonthlyAttendanceSheet {
  const staff: AttendanceStaffRow[] = [
    {
      id: 'st_1',
      name: 'श्री. अमोल प्रफुल्ल राऊत',
      cpfNo: 'C.P.F. NO.02419858',
      designation: 'वरिष्ठ यंत्रचालक',
      attendance: buildDayMap([
        'OFF', 'P', 'P', 'P', 'P', 'P', 'P', 'OFF', 'P',
        'Sports', 'Sports', 'Sports', 'Sports', 'Sports', 'Sports', 'Sports', 'Sports',
        'Sports', 'Sports', 'Sports', 'Sports', 'Sports', 'Sports', 'Sports', 'Sports',
        'P', 'P', 'P', 'OFF', 'P'
      ]),
      duty: buildDayMap([
        'OFF', 'A', 'A', 'A', 'A', 'A', 'A', 'OFF', 'C', 'C',
        'G', 'G', 'G', 'C', 'OFF', 'B', 'B', 'B', 'B', 'B',
        'B', 'OFF', 'C', 'C', 'A', 'A', 'A', 'A', 'OFF', 'C'
      ]),
      nightShifts: buildNightMap([2, 3, 4, 5, 6, 7, 26, 27, 28]),
      leaveThisMonth: '',
      leaveBefore: '',
      leaveTotal: '',
      publicHolidays: '',
      remark: '',
      hideNightTotal: false
    },
    {
      id: 'st_2',
      name: 'श्री. विनायक शिवाजी चव्हाण',
      cpfNo: 'C.P.F. NO.02832054',
      designation: 'यंत्रचालक',
      attendance: buildDayMap([
        'P', 'P', 'OFF', 'P', 'P', 'P', 'P', 'P', 'P', 'OFF',
        'P', 'P', 'P', 'P', 'P', 'P', 'OFF', 'P', 'P', 'P',
        'P', 'P', 'P', 'OFF', 'P', 'P', 'P', 'P', 'P', 'P'
      ]),
      duty: buildDayMap([
        'C', 'C', 'OFF', 'G', 'G', 'G', 'B', 'B', 'B', 'OFF',
        'C', 'C', 'C', 'A', 'A', 'A', 'OFF', 'A', 'A', 'A',
        'A', 'A', 'A', 'OFF', 'G', 'G', 'G', 'B', 'B', 'B'
      ]),
      nightShifts: buildNightMap([14, 15, 16, 18, 19, 20, 21, 22, 23, 25, 29, 30]),
      leaveThisMonth: '',
      leaveBefore: '',
      leaveTotal: '',
      publicHolidays: '',
      remark: '',
      hideNightTotal: false
    },
    {
      id: 'st_3',
      name: 'श्री. रवींद्र शंकर पारधी.',
      cpfNo: 'C.P.F. NO. 02435292',
      designation: 'यंत्रचालक',
      attendance: buildDayMap([
        'P', 'P', 'P', 'P', 'P', 'P', 'OFF', 'P', 'P', 'P',
        'P', 'P', 'P', 'OFF', 'P', 'P', 'P', 'P', 'P', 'P',
        'OFF', 'EL', 'EL', 'EL', 'EL', 'EL', 'EL', 'EL', 'EL', 'EL'
      ]),
      duty: buildDayMap([
        'A', 'B', 'B', 'B', 'B', 'B', 'OFF', 'A', 'A', 'A',
        'A', 'A', 'A', 'OFF', 'C', 'C', 'A', 'C', 'C', 'C',
        'OFF', 'B', 'B', 'B', 'B', 'B', 'B', 'OFF', 'A', 'A'
      ]),
      nightShifts: buildNightMap([1, 8, 9, 10, 11, 12, 13, 17]),
      leaveThisMonth: '',
      leaveBefore: '',
      leaveTotal: '',
      publicHolidays: '',
      remark: '',
      hideNightTotal: false
    },
    {
      id: 'st_4',
      name: 'श्री. अजय विठ्ठल पाटील',
      cpfNo: '',
      designation: 'बाह्यस्त्रोत यंत्रचालक',
      attendance: buildDayMap([
        'P', 'OFF', 'P', 'P', 'P', 'P', 'P', 'P', 'OFF', 'P',
        'P', 'P', 'P', 'P', 'P', 'OFF', 'P', 'P', 'P', 'P',
        'P', 'P', 'OFF', 'P', 'P', 'P', 'P', 'P', 'P', 'OFF'
      ]),
      duty: buildDayMap([
        'B', 'OFF', 'C', 'C', 'C', 'C', 'C', 'C', 'OFF', 'B',
        'B', 'B', 'B', 'B', 'B', 'OFF', 'C', 'G', 'G', 'G',
        'C', 'C', 'OFF', 'A', 'C', 'C', 'C', 'C', 'C', 'OFF'
      ]),
      nightShifts: buildNightMap([24]),
      leaveThisMonth: '',
      leaveBefore: '',
      leaveTotal: '',
      publicHolidays: '',
      remark: '',
      hideNightTotal: true
    }
  ];

  return {
    ym: '2026-11',
    headerTitle: '33/11 के. व्ही. सरतोडी उपकेंद्र सफाळा',
    companyName: 'महाराष्ट्र राज्य विद्युत वितरण कंपनी लिमिटेड',
    staff,
    declaration1: DEFAULT_DECLARATION_1,
    declaration2: DEFAULT_DECLARATION_2,
    shiftTimings: { ...DEFAULT_SHIFT_TIMINGS },
    note: 'टीप : श्री. अमोल प्रफुल्ल राऊत (वरिष्ठ यंत्रचालक) हे दि. १० ते २५ नोव्हेंबर २०२६ या कालावधीत क्रिकेट शिबिर व आंतर परिमंडलीय क्रीडा स्पर्धेसाठी कार्यालयीन आदेश जा.क्र. मुअ/कपक/औसंवि/नाट्य व क्रिडा/२०२६-२७/०२२६१ दि. ०३/११/२०२६ नुसार क्रिकेट खेळण्यासाठी गेले होते.'
  };
}

export function createNov2026AttendanceSeed(): Record<string, MonthlyAttendanceSheet> {
  return {
    '2026-11': createNov2026AttendanceSheet()
  };
}

/**
 * Create a clean monthly attendance sheet for a new YYYY-MM month,
 * optionally copying staff roster, headers, declarations, shift timings,
 * and carrying forward leave totals from a previous month sheet.
 */
export function createAttendanceMonthTemplate(
  ym: string,
  prevSheet?: MonthlyAttendanceSheet | null,
  options?: { prefillPresent?: boolean; carryForwardLeave?: boolean }
): MonthlyAttendanceSheet {
  const days = getDaysInYm(ym);
  const baseStaff =
    prevSheet && prevSheet.staff.length > 0
      ? prevSheet.staff
      : createNov2026AttendanceSheet().staff;

  const staff: AttendanceStaffRow[] = baseStaff.map((row) => {
    const attendance: Record<string, string> = {};
    if (options?.prefillPresent) {
      for (let d = 1; d <= days; d++) {
        attendance[String(d)] = 'P';
      }
    }
    const prevTotal =
      options?.carryForwardLeave && row.leaveTotal?.trim()
        ? row.leaveTotal.trim()
        : '';
    return {
      id: row.id,
      name: row.name,
      cpfNo: row.cpfNo,
      designation: row.designation,
      attendance,
      duty: {},
      nightShifts: {},
      leaveThisMonth: '',
      leaveBefore: prevTotal,
      leaveTotal: prevTotal,
      publicHolidays: '',
      remark: '',
      hideNightTotal: Boolean(row.hideNightTotal)
    };
  });

  return {
    ym,
    headerTitle: prevSheet?.headerTitle || '33/11 के. व्ही. सरतोडी उपकेंद्र सफाळा',
    companyName:
      prevSheet?.companyName || 'महाराष्ट्र राज्य विद्युत वितरण कंपनी लिमिटेड',
    staff,
    declaration1: prevSheet?.declaration1 || DEFAULT_DECLARATION_1,
    declaration2: prevSheet?.declaration2 || DEFAULT_DECLARATION_2,
    shiftTimings: prevSheet?.shiftTimings
      ? { ...prevSheet.shiftTimings }
      : { ...DEFAULT_SHIFT_TIMINGS },
    note: ''
  };
}

export function mergeDefaultAttendance(
  subId: string,
  existing?: Record<string, MonthlyAttendanceSheet>
): Record<string, MonthlyAttendanceSheet> {
  const base = existing ? { ...existing } : {};
  if (subId === 'sub_284619' && !base['2026-11']) {
    base['2026-11'] = createNov2026AttendanceSheet();
  }
  return base;
}

export function needsNov2026AttendanceCloudSync(
  subId: string,
  remote?: Record<string, MonthlyAttendanceSheet>
): boolean {
  if (subId !== 'sub_284619') return false;
  return !remote || !remote['2026-11'];
}
