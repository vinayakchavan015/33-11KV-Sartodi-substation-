import { SubstationRecord } from '../types/portal';
import { DL_METERS } from '../data/sartodiMasterData';
import {
  computeDailyLossDay,
  dmyFull,
  getMeterMf,
  toNum
} from './portalStorage';

export type LossDiagStatus = 'ok' | 'warn' | 'critical' | 'missing';

export interface LossStageCheck {
  id: string;
  label: string;
  inputKwh: number | null;
  outputKwh: number | null;
  diffKwh: number | null;
  lossPct: number | null;
  normalRange: string;
  status: LossDiagStatus;
  explanation: string;
}

export interface MeterAnomalyItem {
  meterId: string;
  meterName: string;
  severity: 'critical' | 'warn';
  initialVal: number | null;
  finalVal: number | null;
  diff: number | null;
  mf: number;
  defaultMf: number;
  consKwh: number | null;
  baselineKwh: number | null;
  headline: string;
  fixHint: string;
}

export interface DailyLossDiagnosisReport {
  date: string;
  dateFormatted: string;
  hasData: boolean;
  completedMeters: number;
  totalMeters: number;
  incomerKwh: number | null;
  outgoingKwh: number | null;
  diffKwh: number | null;
  overallLossPct: number | null;
  overallStatus: LossDiagStatus;
  overallVerdict: string;
  busCouplerDetected: boolean;
  stages: LossStageCheck[];
  meterAnomalies: MeterAnomalyItem[];
  rootCauses: string[];
  actionChecklist: string[];
}

export interface DailyLossDaySummary {
  date: string;
  dateFormatted: string;
  overallLossPct: number | null;
  diffKwh: number | null;
  status: LossDiagStatus;
  verdictShort: string;
  issueCount: number;
}

function daysBetween(olderDate: string, newerDate: string): number {
  const a = new Date(`${olderDate}T00:00:00`).getTime();
  const b = new Date(`${newerDate}T00:00:00`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86400000);
}

function findPrevReadingDate(
  sub: SubstationRecord,
  date: string,
  meterId: string
): string | null {
  const db = sub.dailyLosses || {};
  const keys = Object.keys(db).filter((d) => d < date).sort();
  for (let i = keys.length - 1; i >= 0; i--) {
    const v = toNum(db[keys[i]]?.f?.[meterId]);
    if (v !== null) return keys[i];
  }
  return null;
}

function computeMeterBaselineKwh(
  sub: SubstationRecord,
  targetDate: string,
  meterId: string
): number | null {
  const db = sub.dailyLosses || {};
  const otherDates = Object.keys(db)
    .filter((d) => d !== targetDate)
    .sort()
    .slice(-14);

  const samples: number[] = [];
  for (const d of otherDates) {
    const dayCalc = computeDailyLossDay(sub, d);
    const val = dayCalc.c[meterId];
    if (val !== null && val > 0) {
      samples.push(val);
    }
  }
  if (samples.length < 2) return null;
  samples.sort((a, b) => a - b);
  const mid = Math.floor(samples.length / 2);
  return samples.length % 2 === 0
    ? (samples[mid - 1] + samples[mid]) / 2
    : samples[mid];
}

function fmtKwh(n: number | null): string {
  if (n === null || Number.isNaN(n)) return '—';
  return `${Math.round(n).toLocaleString('en-IN')} kWh`;
}

function evaluateStage(
  id: string,
  label: string,
  inputKwh: number | null,
  outputKwh: number | null,
  minOk: number,
  maxOk: number,
  normalRange: string,
  okText: string,
  highText: string,
  negText: string
): LossStageCheck {
  if (inputKwh === null || outputKwh === null || inputKwh === 0) {
    return {
      id,
      label,
      inputKwh,
      outputKwh,
      diffKwh: null,
      lossPct: null,
      normalRange,
      status: 'missing',
      explanation: 'या टप्प्यातील एक किंवा अधिक मीटर रीडिंग्स अद्याप अपूर्ण आहेत.'
    };
  }
  const diffKwh = inputKwh - outputKwh;
  const lossPct = (diffKwh / inputKwh) * 100;

  if (lossPct < minOk) {
    const isCritical = lossPct < minOk - 1.2;
    return {
      id,
      label,
      inputKwh,
      outputKwh,
      diffKwh,
      lossPct,
      normalRange,
      status: isCritical ? 'critical' : 'warn',
      explanation: negText
    };
  }
  if (lossPct > maxOk) {
    const isCritical = lossPct > maxOk + 1.5;
    return {
      id,
      label,
      inputKwh,
      outputKwh,
      diffKwh,
      lossPct,
      normalRange,
      status: isCritical ? 'critical' : 'warn',
      explanation: highText
    };
  }
  return {
    id,
    label,
    inputKwh,
    outputKwh,
    diffKwh,
    lossPct,
    normalRange,
    status: 'ok',
    explanation: okText
  };
}

export function diagnoseDailyLossDate(
  sub: SubstationRecord,
  date: string
): DailyLossDiagnosisReport {
  const D = computeDailyLossDay(sub, date);
  const completedMeters = D.rows.filter((r) => r.F !== null).length;
  const hasData = completedMeters > 0;

  const inc = D.c.inc ?? null;
  const hv1 = D.c.hv1 ?? null;
  const lv1 = D.c.lv1 ?? null;
  const hv2 = D.c.hv2 ?? null;
  const lv2 = D.c.lv2 ?? null;
  const HV = D.ls.HV;
  const LV = D.ls.LV;
  const T1O = D.ls.T1O;
  const T2O = D.ls.T2O;
  const OG = D.ls.OG;

  // 7 Stage-by-Stage Electrical Balance Checks
  const stageIncHv = evaluateStage(
    'inc_vs_hv',
    'टप्पा १ · 33 kV Incomer vs (HV-1 + HV-2)',
    inc,
    HV,
    -0.5,
    1.0,
    '-0.5% ते +1.0%',
    '33 kV इनकमर व दोन्ही ट्रान्सफॉर्मर HV मीटर्समध्ये उत्तम मेळ आहे.',
    '33 kV इनकमर युनिट्स (HV-1 + HV-2) पेक्षा जास्त आहेत — HV-1/HV-2 चा PT फ्यूज, रीडिंग चूक किंवा MF (900/600) तपासा.',
    'HV-1 + HV-2 युनिट्स 33 kV इनकमरपेक्षा जास्त येत आहेत (निगेटिव्ह फरक) — 33 kV Incomer मीटरचा PT फ्यूज, 33 kV PT GOD किंवा इनकमर रीडिंग/MF (600) तपासा.'
  );

  const stageTf1 = evaluateStage(
    'tf1_hv_lv',
    'टप्पा २अ · Power T/F-1 (HV-1 vs LV-1)',
    hv1,
    lv1,
    0.0,
    1.8,
    '+0.3% ते +1.5%',
    'Power T/F-1 चा HV-to-LV ट्रान्सफॉर्मर लॉस सामान्य मर्यादेत आहे.',
    'T/F-1 मधील HV-1 vs LV-1 फरक जास्त आहे — LV-1 मीटर रीडिंग/PT फ्यूज/MF (80) किंवा HV-1 टायपिंग चूक तपासा.',
    'T/F-1 मध्ये LV-1 युनिट्स HV-1 पेक्षा जास्त येत आहेत (अशक्य/निगेटिव्ह) — HV-1 मीटर (MF 900) किंवा LV-1 मीटर (MF 80) मध्ये रीडिंग किंवा PT/CT त्रुटी आहे.'
  );

  const stageTf2 = evaluateStage(
    'tf2_hv_lv',
    'टप्पा २ब · Power T/F-2 (HV-2 vs LV-2)',
    hv2,
    lv2,
    0.0,
    1.8,
    '+0.3% ते +1.5%',
    'Power T/F-2 चा HV-to-LV ट्रान्सफॉर्मर लॉस सामान्य मर्यादेत आहे.',
    'T/F-2 मधील HV-2 vs LV-2 फरक जास्त आहे — LV-2 मीटर रीडिंग/PT फ्यूज/MF (60) किंवा HV-2 रीडिंग तपासा.',
    'T/F-2 मध्ये LV-2 युनिट्स HV-2 पेक्षा जास्त येत आहेत (निगेटिव्ह) — HV-2 मीटर (MF 600) किंवा LV-2 मीटर (MF 60) मध्ये रीडिंग किंवा PT/CT त्रुटी आहे.'
  );

  const stageBus1 = evaluateStage(
    'bus1_lv_og',
    'टप्पा ३अ · 11 kV Bus-1 (LV-1 vs सफाळा + DFCC + SST)',
    lv1,
    T1O,
    -0.5,
    1.2,
    '-0.5% ते +1.2%',
    '11 kV Bus-1 (T/F-1 बाजू) मध्ये LV-1 आणि आउटगोइंग फीडर्सचा मेळ योग्य आहे.',
    'LV-1 युनिट्स सफाळा + DFCC + SST पेक्षा जास्त आहेत — 11 kV Bus Coupler/बायपास चालू होता का किंवा सफाळा/DFCC/SST रीडिंग कमी नोंदले गेले का तपासा.',
    'सफाळा + DFCC + SST ची बेरीज LV-1 पेक्षा जास्त आहे — 11 kV Bus Coupler/बायपासद्वारे T/F-2 वरून लोड घेतलेला असू शकतो किंवा LV-1/फीडर रीडिंग चूक आहे.'
  );

  const stageBus2 = evaluateStage(
    'bus2_lv_og',
    'टप्पा ३ब · 11 kV Bus-2 (LV-2 vs पारगाव + नवघर)',
    lv2,
    T2O,
    -0.5,
    1.2,
    '-0.5% ते +1.2%',
    '11 kV Bus-2 (T/F-2 बाजू) मध्ये LV-2 आणि आउटगोइंग फीडर्सचा मेळ योग्य आहे.',
    'LV-2 युनिट्स पारगाव + नवघर पेक्षा जास्त आहेत — 11 kV Bus Coupler/बायपास लोड ट्रान्सफर किंवा पारगाव/नवघर मीटर रीडिंग तपासा.',
    'पारगाव + नवघर ची बेरीज LV-2 पेक्षा जास्त आहे — 11 kV Bus Coupler/बायपासद्वारे T/F-1 वरून लोड घेतलेला असू शकतो किंवा LV-2/फीडर रीडिंग चूक आहे.'
  );

  const stageTotalLvOg = evaluateStage(
    'total_lv_og',
    'टप्पा ३क · एकूण 11 kV बस (LV-1+LV-2 vs सर्व आउटगोइंग+SST)',
    LV,
    OG,
    -0.5,
    1.2,
    '-0.5% ते +1.2%',
    'एकूण 11 kV LV इनपुट आणि सर्व आउटगोइंग फीडर्समध्ये उत्तम समतोल आहे.',
    'एकूण LV युनिट्स सर्व आउटगोइंग फीडर्सपेक्षा जास्त आहेत — एखाद्या आउटगोइंग फीडरचे (205/204/203/201/SST) रीडिंग सुटलेले, मीटर बंद किंवा PT फ्यूज उडलेला असू शकतो.',
    'सर्व आउटगोइंग फीडर्सची बेरीज एकूण LV पेक्षा जास्त आहे — एखाद्या फीडरमध्ये डेसिमल/टायपिंग चूक किंवा LV-1/LV-2 चा PT फ्यूज तपासा.'
  );

  const stageOverall = evaluateStage(
    'inc_vs_og',
    'अंतिम निकाल · 33 kV Incomer vs एकूण आउटगोइंग + SST',
    inc,
    OG,
    0.0,
    2.0,
    '+0.4% ते +1.8%',
    'एकूण दैनिक सबस्टेशन लॉस सामान्य आणि तांत्रिकदृष्ट्या अचूक मर्यादेत आहे.',
    'एकूण दैनिक सबस्टेशन लॉस 2.0% पेक्षा जास्त आला आहे — खालील टप्प्यांवरून अचूक दोषयुक्त मीटर शोधा.',
    'एकूण दैनिक सबस्टेशन लॉस निगेटिव्ह (-%) आला आहे — हे तांत्रिकदृष्ट्या शक्य नसून मीटर रीडिंग, MF, PT फ्यूज किंवा CT त्रुटीमुळे आले आहे.'
  );

  // Detect 11 kV Bus Coupler / Bypass Cross-Feed Signature!
  const busCouplerDetected = Boolean(
    stageBus1.diffKwh !== null &&
      stageBus2.diffKwh !== null &&
      Math.abs(stageBus1.lossPct ?? 0) > 2.0 &&
      Math.abs(stageBus2.lossPct ?? 0) > 2.0 &&
      (stageBus1.diffKwh > 0) !== (stageBus2.diffKwh > 0) &&
      stageTotalLvOg.status === 'ok'
  );

  const stages = [
    stageOverall,
    stageIncHv,
    stageTf1,
    stageTf2,
    stageTotalLvOg,
    stageBus1,
    stageBus2
  ];

  // Per-Meter Anomaly Detection (10 Meters)
  const meterAnomalies: MeterAnomalyItem[] = [];
  const defaultMfMap = new Map<string, number>(DL_METERS.map((m) => [m.id, m.mf]));

  for (const row of D.rows) {
    const defaultMf = defaultMfMap.get(row.m.id) ?? row.mf;
    const baseline = computeMeterBaselineKwh(sub, date, row.m.id);

    // 1. Missing Final reading (only flag if at least 1 other meter is filled)
    if (hasData && row.F === null) {
      meterAnomalies.push({
        meterId: row.m.id,
        meterName: row.m.name,
        severity: 'warn',
        initialVal: row.I.v,
        finalVal: null,
        diff: null,
        mf: row.mf,
        defaultMf,
        consKwh: null,
        baselineKwh: baseline,
        headline: 'या मीटरचे Final रीडिंग अजून भरलेले नाही.',
        fixHint: 'दैनिक लॉस रजिस्टरमध्ये या मीटरचे अचूक Final रीडिंग नोंदवा.'
      });
      continue;
    }

    // 2. Negative difference (Final < Initial)
    if (row.diff !== null && row.diff < 0) {
      meterAnomalies.push({
        meterId: row.m.id,
        meterName: row.m.name,
        severity: 'critical',
        initialVal: row.I.v,
        finalVal: row.F,
        diff: row.diff,
        mf: row.mf,
        defaultMf,
        consKwh: row.cons,
        baselineKwh: baseline,
        headline: `Final रीडिंग (${row.F}) हे Initial (${row.I.v}) पेक्षा कमी आहे (फरक ${row.diff.toFixed(2)})!`,
        fixHint: 'दशांश चिन्ह (decimal) किंवा अंकातील टायपिंग चूक तपासा; मीटर बदलले/रिसेट झाले असल्यास Initial मॅन्युअली दुरुस्त करा.'
      });
      continue;
    }

    // 3. Multi-day auto carryover gap check
    if (row.I.src === 'auto' && row.F !== null) {
      const prevDate = findPrevReadingDate(sub, date, row.m.id);
      if (prevDate) {
        const gapDays = daysBetween(prevDate, date);
        if (gapDays > 1) {
          meterAnomalies.push({
            meterId: row.m.id,
            meterName: row.m.name,
            severity: 'warn',
            initialVal: row.I.v,
            finalVal: row.F,
            diff: row.diff,
            mf: row.mf,
            defaultMf,
            consKwh: row.cons,
            baselineKwh: baseline,
            headline: `मागील रीडिंग ${gapDays} दिवसांपूर्वीचे (${dmyFull(prevDate)}) आहे — ${gapDays} दिवसांचे एकत्रित युनिट्स येत आहेत!`,
            fixHint: `जर इतर मीटर्सचे रीडिंग कालचे असेल आणि या मीटरचे ${gapDays} दिवसांपूर्वीचे असेल, तर त्यामुळेच मोठा लॉस फरक येतो. मधल्या दिवसाचे रीडिंग भरा किंवा Initial तपासा.`
          });
        }
      }
    }

    // 4. Custom MF mismatch warning
    if (row.mf !== defaultMf) {
      meterAnomalies.push({
        meterId: row.m.id,
        meterName: row.m.name,
        severity: 'warn',
        initialVal: row.I.v,
        finalVal: row.F,
        diff: row.diff,
        mf: row.mf,
        defaultMf,
        consKwh: row.cons,
        baselineKwh: baseline,
        headline: `कस्टम M.F. सक्रिय आहे: सध्याचा MF = ${row.mf} (सरतोडी डिफॉल्ट = ${defaultMf}).`,
        fixHint: 'CT रेशो प्रत्यक्ष बदलला नसल्यास MF पुन्हा अधिकृत मूल्यावर सेट करा.'
      });
    }

    // 5. Historical baseline anomaly (huge spike / sudden PT-phase drop / zero stuck)
    if (row.cons !== null && baseline !== null && baseline >= 400) {
      const ratio = row.cons / baseline;
      if (row.cons === 0) {
        meterAnomalies.push({
          meterId: row.m.id,
          meterName: row.m.name,
          severity: 'critical',
          initialVal: row.I.v,
          finalVal: row.F,
          diff: 0,
          mf: row.mf,
          defaultMf,
          consKwh: 0,
          baselineKwh: baseline,
          headline: `युनिट्स शून्य (0 kWh) आहेत, तर या मीटरची सरासरी रोजची नोंद ${fmtKwh(baseline)} असते!`,
          fixHint: 'फीडर दिवसभर बंद नव्हता तर मीटर हँग/बंद पडले आहे किंवा कालचेच रीडिंग पुन्हा लिहिले गेले आहे — मीटर डिस्प्ले तपासा.'
        });
      } else if (ratio >= 1.85) {
        meterAnomalies.push({
          meterId: row.m.id,
          meterName: row.m.name,
          severity: ratio >= 2.8 ? 'critical' : 'warn',
          initialVal: row.I.v,
          finalVal: row.F,
          diff: row.diff,
          mf: row.mf,
          defaultMf,
          consKwh: row.cons,
          baselineKwh: baseline,
          headline: `अचानक मोठी वाढ: ${fmtKwh(row.cons)} (नेहमीची सरासरी ${fmtKwh(baseline)}, ${ratio.toFixed(1)}× पट)!`,
          fixHint: 'रीडिंगमध्ये अतिरिक्त अंक/डेसिमल चूक, २ दिवसांचे एकत्रित रीडिंग किंवा शेजारच्या फीडरचा लोड बायपासवर आला आहे का ते तपासा.'
        });
      } else if (ratio <= 0.45) {
        meterAnomalies.push({
          meterId: row.m.id,
          meterName: row.m.name,
          severity: ratio <= 0.25 ? 'critical' : 'warn',
          initialVal: row.I.v,
          finalVal: row.F,
          diff: row.diff,
          mf: row.mf,
          defaultMf,
          consKwh: row.cons,
          baselineKwh: baseline,
          headline: `अचानक मोठी घट: ${fmtKwh(row.cons)} (नेहमीची सरासरी ${fmtKwh(baseline)}, फक्त ${Math.round(ratio * 100)}%)!`,
          fixHint: 'दीर्घ शटडाऊन/ब्रेकडाऊन नसल्यास या मीटरचा 1 किंवा 2 फेज PT फ्यूज उडालेला असू शकतो किंवा CT कनेक्शन सैल झाले असावे.'
        });
      }
    }
  }

  // Synthesize Root Causes & Overall Verdict
  const rootCauses: string[] = [];
  const actionChecklist: string[] = [];

  if (!hasData) {
    return {
      date,
      dateFormatted: dmyFull(date),
      hasData: false,
      completedMeters: 0,
      totalMeters: DL_METERS.length,
      incomerKwh: null,
      outgoingKwh: null,
      diffKwh: null,
      overallLossPct: null,
      overallStatus: 'missing',
      overallVerdict: `${dmyFull(date)} साठी दैनिक लॉस रीडिंग्स अजून भरलेले नाहीत.`,
      busCouplerDetected: false,
      stages,
      meterAnomalies: [],
      rootCauses: ['या तारखेला कोणत्याही मीटरचे Final रीडिंग नोंदवलेले नाही.'],
      actionChecklist: [
        'वरच्या यादीतून ज्या तारखेला लॉस फरक आला आहे ती तारीख निवडा किंवा दैनिक लॉस कॅल्क्युलेटरमध्ये आजचे रीडिंग्स भरा.'
      ]
    };
  }

  if (busCouplerDetected) {
    rootCauses.push(
      `11 kV Bus Coupler / बायपास लोड शेअरिंग आढळले: Bus-1 फरक ${stageBus1.lossPct?.toFixed(2)}% आणि Bus-2 फरक ${stageBus2.lossPct?.toFixed(2)}% परस्परविरोधी आहेत, पण एकूण (LV-1+LV-2 vs सर्व आउटगोइंग) ${stageTotalLvOg.lossPct?.toFixed(2)}% सामान्य आहे — म्हणजे मीटर सदोष नसून दोन्ही ट्रान्सफॉर्मर दरम्यान लोड ट्रान्सफर झाला आहे.`
    );
  }

  if (stageIncHv.status === 'critical' || stageIncHv.status === 'warn') {
    rootCauses.push(
      `३३ kV बाजूत तफावत (${stageIncHv.lossPct?.toFixed(2)}% · ${fmtKwh(stageIncHv.diffKwh)}): ${stageIncHv.explanation}`
    );
    actionChecklist.push(
      '33 kV Incomer (M32450021966, MF 600), T/F-1 HV (X1095238, MF 900) व T/F-2 HV (X1095384, MF 600) यांचे रीडिंग, 33 kV PT GOD आणि तिन्ही फेजचे व्होल्टेज (VR, VY, VB ≈ 63.5V) तपासा.'
    );
  }

  if (stageTf1.status === 'critical' || stageTf1.status === 'warn') {
    rootCauses.push(
      `Power T/F-1 टप्प्यात तफावत (${stageTf1.lossPct?.toFixed(2)}% · ${fmtKwh(stageTf1.diffKwh)}): ${stageTf1.explanation}`
    );
    actionChecklist.push(
      'T/F-1 चे HV-1 (MF 900) आणि LV-1 (XD596070, MF 80) या दोन्ही मीटर्सवर रिअल-टाइम kW लोड व फेज व्होल्टेज तुलना करा.'
    );
  }

  if (stageTf2.status === 'critical' || stageTf2.status === 'warn') {
    rootCauses.push(
      `Power T/F-2 टप्प्यात तफावत (${stageTf2.lossPct?.toFixed(2)}% · ${fmtKwh(stageTf2.diffKwh)}): ${stageTf2.explanation}`
    );
    actionChecklist.push(
      'T/F-2 चे HV-2 (MF 600) आणि LV-2 (X0400243, MF 60) या दोन्ही मीटर्सवर रिअल-टाइम kW लोड व PT/CT कनेक्शन तपासा.'
    );
  }

  if (stageTotalLvOg.status === 'critical' || stageTotalLvOg.status === 'warn') {
    rootCauses.push(
      `11 kV आउटगोइंग बस टप्प्यात तफावत (${stageTotalLvOg.lossPct?.toFixed(2)}% · ${fmtKwh(stageTotalLvOg.diffKwh)}): ${stageTotalLvOg.explanation}`
    );
    actionChecklist.push(
      'चारही 11 kV फीडर मीटर्स (सफाळा, DFCCIL, पारगाव, नवघर — MF 40) आणि 63 kVA SST (MF 10) चे रीडिंग, डेसिमल व मीटर डिस्प्लेवरील फेज करंट/PF तपासा.'
    );
  }

  meterAnomalies.forEach((a) => {
    rootCauses.push(`${a.meterName}: ${a.headline}`);
  });

  if (actionChecklist.length === 0 && (stageOverall.status === 'warn' || stageOverall.status === 'critical')) {
    actionChecklist.push(
      'सर्व १० मीटर्सचे रीडिंग एकाच वेळी (सकाळी ०८:०० वाजता) घेतले गेले आहेत का याची खात्री करा — वेळेतील फरकामुळेही १–२% चढउतार येतो.'
    );
    actionChecklist.push(
      'प्रत्येक SECURE मीटरवर Scroll करून तिन्ही फेजचे V (≈63.5V), I (+ve) व PF तपासा; एखादा फेज शून्य/निगेटिव्ह असल्यास टेस्टिंग विभागाला कळवा.'
    );
  }

  if (rootCauses.length === 0) {
    rootCauses.push(
      'सर्व ३ टप्पे (33 kV Incomer→HV, Power T/F-1/2 HV→LV, आणि 11 kV LV→Outgoing) व सर्व १० मीटर्स सामान्य मर्यादेत आहेत.'
    );
    actionChecklist.push(
      'या दिवसाचा दैनिक लॉस अचूक आहे — नियमित सकाळचे रीडिंग व मासिक बॅलन्स सिंक सुरू ठेवा.'
    );
  }

  // Determine overall status & sharp verdict
  const hasCritical =
    stageOverall.status === 'critical' ||
    meterAnomalies.some((a) => a.severity === 'critical') ||
    stages.some((s) => s.status === 'critical' && !(busCouplerDetected && (s.id === 'bus1_lv_og' || s.id === 'bus2_lv_og')));

  const hasWarn =
    stageOverall.status === 'warn' ||
    meterAnomalies.length > 0 ||
    stages.some((s) => s.status === 'warn' && !(busCouplerDetected && (s.id === 'bus1_lv_og' || s.id === 'bus2_lv_og')));

  const overallStatus: LossDiagStatus = hasCritical
    ? 'critical'
    : hasWarn
    ? 'warn'
    : completedMeters < DL_METERS.length
    ? 'warn'
    : 'ok';

  let overallVerdict = 'सर्व टप्पे व १० मीटर्स सामान्य मर्यादेत आहेत.';
  if (meterAnomalies.some((a) => a.diff !== null && a.diff < 0)) {
    const negM = meterAnomalies.find((a) => a.diff !== null && a.diff < 0)!;
    overallVerdict = `मुख्य कारण: ${negM.meterName} मध्ये Final रीडिंग Initial पेक्षा कमी (टायपिंग/डेसिमल चूक) आहे!`;
  } else if (stageIncHv.status === 'critical' || stageIncHv.status === 'warn') {
    overallVerdict = `मुख्य दोष क्षेत्र: टप्पा १ — 33 kV Incomer व T/F HV मीटर्समध्ये ${stageIncHv.lossPct?.toFixed(2)}% तफावत आहे.`;
  } else if (stageTf1.status === 'critical' || stageTf1.status === 'warn') {
    overallVerdict = `मुख्य दोष क्षेत्र: Power T/F-1 (HV-1 vs LV-1) मध्ये ${stageTf1.lossPct?.toFixed(2)}% तफावत आहे.`;
  } else if (stageTf2.status === 'critical' || stageTf2.status === 'warn') {
    overallVerdict = `मुख्य दोष क्षेत्र: Power T/F-2 (HV-2 vs LV-2) मध्ये ${stageTf2.lossPct?.toFixed(2)}% तफावत आहे.`;
  } else if (stageTotalLvOg.status === 'critical' || stageTotalLvOg.status === 'warn') {
    overallVerdict = `मुख्य दोष क्षेत्र: 11 kV आउटगोइंग फीडर मीटर्स (Total LV vs Outgoing मध्ये ${stageTotalLvOg.lossPct?.toFixed(2)}% तफावत).`;
  } else if (busCouplerDetected) {
    overallVerdict = '11 kV Bus Coupler / बायपासमुळे Bus-1 व Bus-2 मध्ये लोड ट्रान्सफर दिसतोय (एकूण लॉस सामान्य).';
  } else if (meterAnomalies.length > 0) {
    overallVerdict = `${meterAnomalies[0].meterName} मध्ये असामान्य रीडिंग/अपूर्ण नोंद आढळली.`;
  }

  return {
    date,
    dateFormatted: dmyFull(date),
    hasData,
    completedMeters,
    totalMeters: DL_METERS.length,
    incomerKwh: inc,
    outgoingKwh: OG,
    diffKwh: stageOverall.diffKwh,
    overallLossPct: stageOverall.lossPct,
    overallStatus,
    overallVerdict,
    busCouplerDetected,
    stages,
    meterAnomalies,
    rootCauses,
    actionChecklist
  };
}

export function scanDailyLossHistory(sub: SubstationRecord): DailyLossDaySummary[] {
  const dates = Object.keys(sub.dailyLosses || {}).sort().reverse();
  return dates.map((date) => {
    const rep = diagnoseDailyLossDate(sub, date);
    const issueCount =
      rep.meterAnomalies.length +
      rep.stages.filter(
        (s) =>
          (s.status === 'critical' || s.status === 'warn') &&
          !(rep.busCouplerDetected && (s.id === 'bus1_lv_og' || s.id === 'bus2_lv_og'))
      ).length;
    return {
      date,
      dateFormatted: rep.dateFormatted,
      overallLossPct: rep.overallLossPct,
      diffKwh: rep.diffKwh,
      status: rep.overallStatus,
      verdictShort: rep.overallVerdict,
      issueCount
    };
  });
}

export function formatLossDiagnosisForShare(
  rep: DailyLossDiagnosisReport,
  sub: SubstationRecord
): string {
  const lines: string[] = [
    `⚡ *${sub.name} (${sub.code})*`,
    `*दैनिक लॉस फरक निदान अहवाल — ${rep.dateFormatted}*`,
    `*एकूण लॉस:* ${rep.overallLossPct !== null ? `${rep.overallLossPct.toFixed(2)}%` : 'अपूर्ण'} (${fmtKwh(rep.diffKwh)})`,
    `*निष्कर्ष:* ${rep.overallVerdict}`,
    '',
    `*टप्प्यानुसार बॅलन्स:*`
  ];
  rep.stages.slice(1, 5).forEach((s) => {
    const pct = s.lossPct !== null ? `${s.lossPct.toFixed(2)}%` : 'अपूर्ण';
    const mark = s.status === 'ok' ? '✅' : s.status === 'critical' ? '🚨' : '⚠️';
    lines.push(`${mark} ${s.label}: ${pct}`);
  });
  if (rep.rootCauses.length > 0) {
    lines.push('', '*संभाव्य कारणे:*');
    rep.rootCauses.slice(0, 4).forEach((c, i) => lines.push(`${i + 1}. ${c}`));
  }
  if (rep.actionChecklist.length > 0) {
    lines.push('', '*तपासणी उपाय:*');
    rep.actionChecklist.slice(0, 4).forEach((a, i) => lines.push(`☐ ${i + 1}. ${a}`));
  }
  return lines.join('\n');
}
