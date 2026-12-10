import {
  FaultRecord,
  PortalViewId,
  SubstationRecord,
  TripRecord
} from '../types/portal';
import { DL_METERS, getTodayStr } from '../data/sartodiMasterData';
import {
  calcDurationLabel,
  computeDailyLossDay,
  dmyFull,
  toNum
} from './portalStorage';
import {
  normalizeDigits,
  parseTripVoiceTranscript
} from './tripVoiceParser';

export const AGENT_TRIP_TYPES = [
  { code: 'TP', label: 'TP - Tripping (फॉल्ट ट्रिपिंग)' },
  { code: 'HT', label: 'HT - Hand Trip (हॅण्ड ट्रिप)' },
  { code: 'SD', label: 'SD - Shutdown / LC (शटडाउन)' },
  { code: 'BD', label: 'BD - Breakdown (ब्रेकडाउन)' },
  { code: 'LS', label: 'LS - Load Shedding (लोडशेडिंग)' },
  { code: 'PL', label: 'PL - Plan Load Shedding (नियोजित लोडशेडिंग)' }
] as const;

export const AGENT_TRIP_FEEDERS = [
  '33 KV INCOMMER',
  'POWER T/F NO.1',
  'POWER T/F NO. 2',
  '11 K.V. INCOMMER L.V. NO. 1',
  '11 K.V. INCOMMER L.V. NO. 2',
  '11 K.V. SAPHALA FEEDER (205)',
  '11 K.V. DFCC RAILWAY FEEDER (204)',
  '11 K.V. NAVGHAR FEEDER (203)',
  '11 K.V. PARGAON FEEDER (201)'
] as const;

export const AGENT_FAULT_EQUIPMENTS = [
  { equip: 'Power T/F No. 1', bay: '33/11 kV T/F Bay-1' },
  { equip: 'Power T/F No. 2', bay: '33/11 kV T/F Bay-2' },
  { equip: '11 kV VCB - 205 Saphala', bay: 'Bay 205 (11kV सफाळा)' },
  { equip: '11 kV VCB - 204 DFCC Railway', bay: 'Bay 204 (11kV DFCCIL)' },
  { equip: '11 kV VCB - 203 Navghar', bay: 'Bay 203 (11kV नवघर)' },
  { equip: '11 kV VCB - 201 Pargaon', bay: 'Bay 201 (11kV पारगाव)' },
  { equip: '11 kV VCB - Incomer LV-1', bay: '11kV Incomer LV-1' },
  { equip: '11 kV VCB - Incomer LV-2', bay: '11kV Incomer LV-2' },
  { equip: '33 kV HV Breaker T/F-1', bay: '33kV T/F-1 HV Bay' },
  { equip: '33 kV HV Breaker T/F-2', bay: '33kV T/F-2 HV Bay' },
  { equip: '33 kV Isolator / Lightning Arrester', bay: '33kV / 11kV Switchyard' },
  { equip: '33 kV CT', bay: '33kV Incomer / HV Bay' },
  { equip: '33 kV PT', bay: '33kV Bus PT Bay' },
  { equip: '11 kV CT / PT', bay: '11kV Switchyard' },
  { equip: 'Protection Relay', bay: 'Control & Relay Panel' },
  { equip: 'Energy Meter (SECURE)', bay: 'Metering Panel / Cubicle' },
  { equip: 'Battery Charger', bay: '30V DC Battery Room' },
  { equip: 'Substation T/F (LT Supply)', bay: '63 kVA DTC Auxiliary' }
] as const;

export const AGENT_FAULT_SYMPTOM_TYPES = [
  { id: 'oc_ef', label: 'O/C किंवा E/F फॉल्ट ट्रिप', relay: 'O/C - E/F', query: '11 kV फीडर O/C E/F ट्रिप' },
  { id: 'buchholz', label: 'Buchholz अलार्म / ट्रिप', relay: 'Buchholz', query: 'बुकोल्झ रिले ट्रिप झाले' },
  { id: 'oti_wti', label: 'OTI / WTI उच्च तापमान', relay: 'OTI / WTI', query: 'OTI WTI तापमान जास्त आहे' },
  { id: 'oltc_prv', label: 'OLTC / PRV / तेल गळती', relay: 'OLTC / PRV', query: 'OLTC आणि PRV फॉल्ट' },
  { id: 'diff_86', label: '87T Differential / 86 Master Trip', relay: '87T / 86 Master Trip', query: '87T differential master trip 86' },
  { id: 'vcb_close', label: 'VCB बंद-चालू / Spring Charge फॉल्ट', relay: 'VCB Mechanism', query: 'VCB close होत नाही spring charge' },
  { id: 'tcs_95', label: 'Trip Circuit Supervision (TCS 95)', relay: 'TCS (95)', query: 'trip circuit supervision fail' },
  { id: 'iso_la', label: 'आयसोलेटर स्पार्किंग / LA फॉल्ट', relay: 'Yard Isolator / LA', query: 'आयसोलेटर स्पार्किंग किंवा LA फॉल्ट' },
  { id: 'dc_bat', label: '30V DC बॅटरी / अर्थ फॉल्ट', relay: 'DC Earth / Low V', query: 'DC बॅटरी व्होल्टेज कमी अर्थ फॉल्ट' },
  { id: 'pt_ct', label: 'PT फ्यूज / CT ओपन सर्किट', relay: 'PT Fuse / CT', query: 'PT fuse blown CT open circuit' },
  { id: 'dfccil', label: 'DFCCIL UG केबल / मीटरिंग क्युबिकल', relay: 'Cable / Cubicle', query: 'DFCCIL एक्सप्रेस फीडर केबल मीटरिंग क्युबिकल' },
  { id: 'inc_33', label: '33 kV मेन इनकमर सप्लाय फेल', relay: '33 kV Incomer', query: '33 kV इनकमर ट्रिप सफाळे' }
] as const;

export type AuditStatus = 'ok' | 'warn' | 'critical';

export interface DailyAuditItem {
  id: string;
  module: string;
  status: AuditStatus;
  statusLabel: string;
  headline: string;
  details: string[];
  targetView: PortalViewId;
  actionLabel: string;
  diagnoseQuery?: string;
}

export interface DailyAuditReport {
  date: string;
  dateFormatted: string;
  okCount: number;
  warnCount: number;
  criticalCount: number;
  items: DailyAuditItem[];
}

export type AgentDraftAction =
  | {
      kind: 'trip';
      trip: Omit<TripRecord, 'id'>;
      diagnoseQuery: string;
    }
  | {
      kind: 'fault';
      fault: Omit<FaultRecord, 'id'>;
      diagnoseQuery: string;
    };

function daysBetween(dateStr: string, refDateStr: string): number {
  const a = new Date(`${dateStr}T00:00:00`).getTime();
  const b = new Date(`${refDateStr}T00:00:00`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.max(0, Math.round((b - a) / 86400000));
}

function nowHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function runDailyDataAudit(
  sub: SubstationRecord,
  auditDate: string = getTodayStr()
): DailyAuditReport {
  const items: DailyAuditItem[] = [];

  // 1. Daily Loss 10-Meter Audit
  const dlDay = computeDailyLossDay(sub, auditDate);
  const enteredFinalCount = dlDay.rows.filter((r) => r.F !== null).length;
  const missingMeters = dlDay.rows.filter((r) => r.F === null).map((r) => r.m.name);
  const negativeMeters = dlDay.rows.filter((r) => r.diff !== null && r.diff < 0);
  const mainLossRow = dlDay.ls.rows.find((r) => r.label === 'INC. VS O/G FDR');

  if (enteredFinalCount === 0) {
    items.push({
      id: 'audit_loss',
      module: 'दैनिक लॉस रीडिंग्स (10 मीटर्स)',
      status: 'warn',
      statusLabel: 'नोंद बाकी',
      headline: `${dmyFull(auditDate)} साठी दैनिक लॉस मीटर रीडिंग्स अजून भरलेले नाहीत.`,
      details: ['सर्व १० मीटर्सचे (33 kV Incomer, HV1/2, LV1/2, 4 फीडर्स व SST) फाइनल रीडिंग्ज नोंदवा.'],
      targetView: 'dlosses',
      actionLabel: 'दैनिक लॉस भरा'
    });
  } else if (negativeMeters.length > 0) {
    items.push({
      id: 'audit_loss',
      module: 'दैनिक लॉस रीडिंग्स (10 मीटर्स)',
      status: 'critical',
      statusLabel: 'रीडिंग त्रुटी आढळली',
      headline: `${negativeMeters.length} मीटरमध्ये Final रीडिंग Initial पेक्षा कमी (निगेटिव्ह फरक) आहे!`,
      details: negativeMeters.map(
        (r) => `${r.m.name}: Initial ${r.I.v ?? '-'} → Final ${r.F ?? '-'} (फरक ${r.diff?.toFixed(2)})`
      ),
      targetView: 'dlosses',
      actionLabel: 'रीडिंग तपासा',
      diagnoseQuery: 'सबस्टेशन लॉस जास्त किंवा निगेटिव्ह येत आहे'
    });
  } else if (missingMeters.length > 0) {
    items.push({
      id: 'audit_loss',
      module: 'दैनिक लॉस रीडिंग्स (10 मीटर्स)',
      status: 'warn',
      statusLabel: `${enteredFinalCount}/${DL_METERS.length} पूर्ण`,
      headline: `${missingMeters.length} मीटर्सचे रीडिंग अजून प्रलंबित आहे.`,
      details: [`बाकी मीटर्स: ${missingMeters.slice(0, 4).join(', ')}${missingMeters.length > 4 ? ' इ.' : ''}`],
      targetView: 'dlosses',
      actionLabel: 'अपूर्ण मीटर्स भरा'
    });
  } else if (mainLossRow && mainLossRow.pct !== null && (mainLossRow.pct < 0 || mainLossRow.pct > 2.2)) {
    items.push({
      id: 'audit_loss',
      module: 'दैनिक लॉस रीडिंग्स (10 मीटर्स)',
      status: mainLossRow.pct < 0 || mainLossRow.pct > 3.5 ? 'critical' : 'warn',
      statusLabel: `लॉस ${mainLossRow.pct.toFixed(2)}%`,
      headline:
        mainLossRow.pct < 0
          ? `निगेटिव्ह सबस्टेशन लॉस (${mainLossRow.pct.toFixed(2)}%) — PT फ्यूज, MF किंवा CT पोलॅरिटी तपासा!`
          : `उच्च सबस्टेशन लॉस (${mainLossRow.pct.toFixed(2)}%) — सामान्य मर्यादेपेक्षा (> 2.2%) जास्त.`,
      details: [
        `33 kV Incomer: ${Math.round(dlDay.c.inc || 0).toLocaleString('en-IN')} kWh | Outgoing + SST: ${Math.round(dlDay.ls.OG || 0).toLocaleString('en-IN')} kWh`
      ],
      targetView: 'dlosses',
      actionLabel: 'लॉस बॅलन्स पहा',
      diagnoseQuery: 'सबस्टेशन लॉस जास्त किंवा निगेटिव्ह येत आहे'
    });
  } else {
    items.push({
      id: 'audit_loss',
      module: 'दैनिक लॉस रीडिंग्स (10 मीटर्स)',
      status: 'ok',
      statusLabel: mainLossRow?.pct !== null && mainLossRow?.pct !== undefined ? `लॉस ${mainLossRow.pct.toFixed(2)}%` : 'पूर्ण',
      headline: `सर्व ${DL_METERS.length} मीटर्स पूर्ण व सामान्य मर्यादेत आहेत.`,
      details: [
        `Incomer: ${Math.round(dlDay.c.inc || 0).toLocaleString('en-IN')} kWh · Outgoing: ${Math.round(dlDay.ls.OG || 0).toLocaleString('en-IN')} kWh`
      ],
      targetView: 'dlosses',
      actionLabel: 'दैनिक लॉस पहा'
    });
  }

  // 2. Daily Min-Max Load & Voltage Audit
  const mmDay = sub.minmax?.[auditDate] || {};
  const mmFilledKeys = Object.keys(mmDay).filter((k) => {
    const e = mmDay[k];
    return Boolean(e && (e.mx || e.mn));
  });
  const mmAlerts: string[] = [];
  const v33Mn = toNum(mmDay.volt33?.mn);
  const v33Mx = toNum(mmDay.volt33?.mx);
  const v11Mn = toNum(mmDay.volt?.mn);
  const v11Mx = toNum(mmDay.volt?.mx);
  const tf1Mx = toNum(mmDay.tf1?.mx);
  const tf2Mx = toNum(mmDay.tf2?.mx);

  if (v33Mn !== null && v33Mn < 30.0) mmAlerts.push(`33 kV किमान व्होल्टेज खूप कमी: ${v33Mn} kV`);
  if (v33Mx !== null && v33Mx > 34.5) mmAlerts.push(`33 kV कमाल व्होल्टेज जास्त: ${v33Mx} kV`);
  if (v11Mn !== null && v11Mn < 10.2) mmAlerts.push(`11 kV किमान व्होल्टेज कमी: ${v11Mn} kV`);
  if (v11Mx !== null && v11Mx > 11.8) mmAlerts.push(`11 kV कमाल व्होल्टेज जास्त: ${v11Mx} kV`);
  if (tf1Mx !== null && tf1Mx > 80) mmAlerts.push(`Power T/F-1 HV लोड उच्च (${tf1Mx} A / Rated 87.5 A)`);
  if (tf2Mx !== null && tf2Mx > 80) mmAlerts.push(`Power T/F-2 HV लोड उच्च (${tf2Mx} A / Rated 87.5 A)`);

  if (mmFilledKeys.length === 0) {
    items.push({
      id: 'audit_mm',
      module: 'दैनिक Min-Max लोड व व्होल्टेज',
      status: 'warn',
      statusLabel: 'नोंद बाकी',
      headline: `${dmyFull(auditDate)} साठी Min-Max रीडिंग्स अजून भरलेले नाहीत.`,
      details: ['33 kV/11 kV व्होल्टेज, T/F-1, T/F-2 आणि सर्व 11 kV फीडर्सचे Min-Max भरा.'],
      targetView: 'mmreport',
      actionLabel: 'Min-Max भरा'
    });
  } else if (mmAlerts.length > 0) {
    items.push({
      id: 'audit_mm',
      module: 'दैनिक Min-Max लोड व व्होल्टेज',
      status: tf1Mx && tf1Mx > 85 || tf2Mx && tf2Mx > 85 ? 'critical' : 'warn',
      statusLabel: `${mmAlerts.length} सतर्कता`,
      headline: `Min-Max मध्ये व्होल्टेज किंवा ट्रान्सफॉर्मर लोड मर्यादेजवळ/बाहेर आढळला.`,
      details: mmAlerts,
      targetView: 'mmreport',
      actionLabel: 'Min-Max पहा',
      diagnoseQuery: tf1Mx && tf1Mx > 80 || tf2Mx && tf2Mx > 80 ? 'OTI WTI तापमान जास्त आहे' : '11 kV व्होल्टेज कमी जास्त कॅपॅसिटर बँक'
    });
  } else {
    items.push({
      id: 'audit_mm',
      module: 'दैनिक Min-Max लोड व व्होल्टेज',
      status: 'ok',
      statusLabel: `${mmFilledKeys.length} नोंदी पूर्ण`,
      headline: 'व्होल्टेज व ट्रान्सफॉर्मर लोड सामान्य मर्यादेत नोंदवले गेले आहेत.',
      details: [
        `33 kV: ${mmDay.volt33?.mn || '-'}–${mmDay.volt33?.mx || '-'} kV · 11 kV: ${mmDay.volt?.mn || '-'}–${mmDay.volt?.mx || '-'} kV`
      ],
      targetView: 'mmreport',
      actionLabel: 'Min-Max पहा'
    });
  }

  // 3. Tripping & Repeat-Fault Audit
  const dayTrips = sub.trips.filter((t) => t.date === auditDate);
  const incompleteTrips = dayTrips.filter((t) => !t.onTime || !t.relay || !t.relay.trim());
  const recent7dTrips = sub.trips.filter((t) => t.date && daysBetween(t.date, auditDate) <= 7);
  const feederCounts: Record<string, number> = {};
  recent7dTrips.forEach((t) => {
    feederCounts[t.feeder] = (feederCounts[t.feeder] || 0) + 1;
  });
  const repeatFeeders = Object.entries(feederCounts).filter(([, cnt]) => cnt >= 3);

  if (incompleteTrips.length > 0 || repeatFeeders.length > 0) {
    const det: string[] = [];
    if (incompleteTrips.length > 0) {
      det.push(
        `अपूर्ण ट्रिपिंग नोंदी (${incompleteTrips.length}): ${incompleteTrips
          .map((t) => `${t.feeder} (${t.offTime}) — ON वेळ किंवा रिले फ्लॅग बाकी`)
          .join(' | ')}`
      );
    }
    if (repeatFeeders.length > 0) {
      det.push(
        `गेल्या ७ दिवसांत वारंवार ट्रिप होणारे फीडर: ${repeatFeeders
          .map(([f, c]) => `${f} (${c} वेळा)`)
          .join(', ')}`
      );
    }
    items.push({
      id: 'audit_trips',
      module: 'ट्रिपिंग व इंटरप्शन रजिस्टर',
      status: repeatFeeders.length > 0 ? 'warn' : 'warn',
      statusLabel: `${dayTrips.length} आजच्या नोंदी`,
      headline:
        incompleteTrips.length > 0
          ? 'आजच्या ट्रिपिंग नोंदींमध्ये ON वेळ किंवा रिले तपशील अपूर्ण आहे.'
          : 'एकाच फीडरवर वारंवार ट्रिपिंग आढळले — सेक्शन पेट्रोलिंग आवश्यक.',
      details: det,
      targetView: 'tripping',
      actionLabel: 'ट्रिपिंग तपासा',
      diagnoseQuery: '11 kV फीडर O/C E/F ट्रिप'
    });
  } else {
    items.push({
      id: 'audit_trips',
      module: 'ट्रिपिंग व इंटरप्शन रजिस्टर',
      status: 'ok',
      statusLabel: `${dayTrips.length} नोंदी`,
      headline:
        dayTrips.length > 0
          ? `${dmyFull(auditDate)} च्या सर्व ${dayTrips.length} ट्रिपिंग नोंदी रिले व वेळेसह पूर्ण आहेत.`
          : `${dmyFull(auditDate)} ला कोणतीही ट्रिपिंग नोंद नाही.`,
      details:
        dayTrips.length > 0
          ? dayTrips.slice(0, 3).map((t) => `${t.feeder}: ${t.offTime}–${t.onTime} (${t.relay})`)
          : ['मागील ७ दिवसांत एकूण ' + recent7dTrips.length + ' ट्रिपिंग नोंदी.'],
      targetView: 'tripping',
      actionLabel: 'ट्रिपिंग पहा'
    });
  }

  // 4. Open Equipment Faults Audit
  const openFaults = sub.faults.filter(
    (f) => !/पूर्ण|resolved|closed|ok|दुरुस्त|बदलले/i.test(f.status || '')
  );
  if (openFaults.length > 0) {
    items.push({
      id: 'audit_faults',
      module: 'उपकरण बिघाड रजिस्टर',
      status: 'critical',
      statusLabel: `${openFaults.length} प्रलंबित`,
      headline: `${openFaults.length} उपकरण बिघाड अद्याप प्रलंबित / दुरुस्ती सुरू आहेत.`,
      details: openFaults.slice(0, 4).map((f) => {
        const age = f.date ? daysBetween(f.date, auditDate) : 0;
        return `${f.equip} (${f.bay}) — ${f.fault} [${f.status}${age > 0 ? `, ${age} दिवसांपासून` : ''}]`;
      }),
      targetView: 'faults',
      actionLabel: 'बिघाड रजिस्टर उघडा',
      diagnoseQuery: `${openFaults[0].equip} ${openFaults[0].fault}`
    });
  } else {
    items.push({
      id: 'audit_faults',
      module: 'उपकरण बिघाड रजिस्टर',
      status: 'ok',
      statusLabel: '० प्रलंबित',
      headline: 'सध्या कोणताही प्रलंबित उपकरण बिघाड नाही.',
      details: [`एकूण ऐतिहासिक बिघाड नोंदी: ${sub.faults.length}`],
      targetView: 'faults',
      actionLabel: 'बिघाड पहा'
    });
  }

  // 5. 30V DC Battery Bank Audit
  const latestBat = sub.battery[0];
  if (!latestBat) {
    items.push({
      id: 'audit_bat',
      module: '30V DC बॅटरी व चार्जर',
      status: 'warn',
      statusLabel: 'नोंद नाही',
      headline: 'बॅटरी तपासणीची कोणतीही नोंद आढळली नाही.',
      details: ['किमान आठवड्यातून एकदा DC व्होल्टेज व १५ सेल्सची Specific Gravity नोंदवा.'],
      targetView: 'batio',
      actionLabel: 'बॅटरी नोंदवा',
      diagnoseQuery: 'DC बॅटरी व्होल्टेज कमी अर्थ फॉल्ट'
    });
  } else {
    const batAge = latestBat.date ? daysBetween(latestBat.date, auditDate) : 0;
    const dcNum = toNum(latestBat.dcVolt);
    const weakCells = (latestBat.cells || []).filter((c) => {
      const sg = toNum(c.spGr);
      return sg !== null && sg > 0 && sg < 1185;
    });
    const batIssues: string[] = [];
    if (dcNum !== null && dcNum > 0 && (dcNum < 29.5 || dcNum > 34.5)) {
      batIssues.push(`DC व्होल्टेज मर्यादेबाहेर: ${latestBat.dcVolt} (सामान्य 31.5–33.5 V)`);
    }
    if (weakCells.length > 0) {
      batIssues.push(`${weakCells.length} सेल्सची Sp.Gr < 1185 (Boost चार्ज व डिस्टिल्ड वॉटर तपासा)`);
    }
    if (batAge > 10) {
      batIssues.push(`शेवटची तपासणी ${batAge} दिवसांपूर्वी (${dmyFull(latestBat.date)}) झाली आहे.`);
    }

    items.push({
      id: 'audit_bat',
      module: '30V DC बॅटरी व चार्जर',
      status: dcNum !== null && dcNum < 29.0 ? 'critical' : batIssues.length > 0 ? 'warn' : 'ok',
      statusLabel: latestBat.dcVolt || 'नोंद आहे',
      headline:
        batIssues.length > 0
          ? '30V DC बॅटरी बँकेवर लक्ष देणे आवश्यक आहे.'
          : `बॅटरी व्होल्टेज (${latestBat.dcVolt}) व सेल्स उत्तम स्थितीत आहेत.`,
      details:
        batIssues.length > 0
          ? batIssues
          : [`शेवटची तपासणी: ${dmyFull(latestBat.date)} · ${latestBat.charger}`],
      targetView: 'batio',
      actionLabel: 'बॅटरी पहा',
      diagnoseQuery: batIssues.length > 0 ? 'DC बॅटरी व्होल्टेज कमी अर्थ फॉल्ट' : undefined
    });
  }

  // 6. SLD Switch Configuration Safety Audit
  const activeByp = Object.entries(sub.switches)
    .filter(([k, v]) => k.startsWith('byp_') && v)
    .map(([k]) => k.replace('byp_', 'Bay ').replace('_', '↔'));
  const sldIssues: string[] = [];
  if (activeByp.length > 0) sldIssues.push(`बायपास स्विच सक्रिय: ${activeByp.join(', ')}`);
  if (!sub.switches.pt33GodClosed) sldIssues.push('33 kV PT GOD स्विच OPEN आहे (33 kV मीटरिंग तपासा).');
  if (!sub.switches.capLeftOn || !sub.switches.capRightOn) {
    sldIssues.push(
      `कॅपॅसिटर बँक स्थिती: Left ${sub.switches.capLeftOn ? 'ON' : 'OFF'}, Right ${sub.switches.capRightOn ? 'ON' : 'OFF'}`
    );
  }
  items.push({
    id: 'audit_sld',
    module: 'SLD स्विच स्थिती व सुरक्षा',
    status: activeByp.length > 0 || !sub.switches.pt33GodClosed ? 'warn' : 'ok',
    statusLabel: sldIssues.length > 0 ? `${sldIssues.length} निरीक्षण` : 'सामान्य',
    headline:
      sldIssues.length > 0
        ? 'SLD वर काही असमान्य स्विच स्थिती सक्रिय आहे.'
        : 'सर्व मुख्य SLD स्विच व कॅपॅसिटर बँक्स सामान्य स्थितीत आहेत.',
    details:
      sldIssues.length > 0
        ? sldIssues
        : ['33 kV PT GOD CLOSED · सर्व बायपास OPEN · दोन्ही कॅपॅसिटर बँक्स ON.'],
    targetView: 'sld',
    actionLabel: 'SLD उघडा'
  });

  // 7. Shift Handover Audit
  const dayHandovers = sub.handovers.filter((h) => h.date === auditDate);
  items.push({
    id: 'audit_handover',
    module: 'शिफ्ट हँडओव्हर रजिस्टर',
    status: dayHandovers.length > 0 ? 'ok' : 'warn',
    statusLabel: dayHandovers.length > 0 ? `${dayHandovers.length} शिफ्ट` : 'नोंद बाकी',
    headline:
      dayHandovers.length > 0
        ? `${dmyFull(auditDate)} साठी ${dayHandovers.length} शिफ्ट हँडओव्हर नोंदी उपलब्ध आहेत.`
        : `${dmyFull(auditDate)} साठी शिफ्ट हँडओव्हर नोंद अजून झालेली नाही.`,
    details:
      dayHandovers.length > 0
        ? dayHandovers.slice(0, 2).map((h) => `${h.shift}: ${h.relieved} → ${h.relieving} (परमिट: ${h.permits || 'नाही'})`)
        : ['प्रत्येक शिफ्टच्या शेवटी रनिंग स्थिती, बॅटरी व्होल्टेज व प्रलंबित LC नोंदवा.'],
    targetView: 'handover',
    actionLabel: 'हँडओव्हर पहा'
  });

  return {
    date: auditDate,
    dateFormatted: dmyFull(auditDate),
    okCount: items.filter((i) => i.status === 'ok').length,
    warnCount: items.filter((i) => i.status === 'warn').length,
    criticalCount: items.filter((i) => i.status === 'critical').length,
    items
  };
}

export function formatDailyAuditForShare(
  report: DailyAuditReport,
  sub: SubstationRecord
): string {
  const icon = (s: AuditStatus) => (s === 'ok' ? '✅' : s === 'critical' ? '🚨' : '⚠️');
  const lines = [
    `📋 *${sub.name} (${sub.code})*`,
    `*दैनिक डेटा ऑडिट अहवाल — ${report.dateFormatted}*`,
    `सामान्य: ${report.okCount} | लक्ष आवश्यक: ${report.warnCount} | गंभीर: ${report.criticalCount}`,
    ''
  ];
  report.items.forEach((it, idx) => {
    lines.push(`${idx + 1}. ${icon(it.status)} *${it.module}* (${it.statusLabel})`);
    lines.push(`   ${it.headline}`);
    if (it.details[0]) lines.push(`   • ${it.details[0]}`);
  });
  return lines.join('\n');
}

function detectFeeder(lower: string): string {
  if (/33\s*kv|33kv|मेन इनकमर|इनकमर\s*33|सफाळे\s*लाईन/.test(lower)) return '33 KV INCOMMER';
  if (/lv\s*-?\s*1|एलव्ही\s*1|incomer\s*1/.test(lower)) return '11 K.V. INCOMMER L.V. NO. 1';
  if (/lv\s*-?\s*2|एलव्ही\s*2|incomer\s*2/.test(lower)) return '11 K.V. INCOMMER L.V. NO. 2';
  if (/t\/?f\s*-?\s*1|ट्रान्सफॉर्मर\s*1|रोहित्र\s*1/.test(lower)) return 'POWER T/F NO.1';
  if (/t\/?f\s*-?\s*2|ट्रान्सफॉर्मर\s*2|रोहित्र\s*2/.test(lower)) return 'POWER T/F NO. 2';
  if (/dfcc|रेल्वे|railway|204|एक्स्प्रेस|एक्सप्रेस/.test(lower)) return '11 K.V. DFCC RAILWAY FEEDER (204)';
  if (/नवघर|navghar|203/.test(lower)) return '11 K.V. NAVGHAR FEEDER (203)';
  if (/पारगाव|pargaon|201/.test(lower)) return '11 K.V. PARGAON FEEDER (201)';
  if (/सफाळा|सफाळे|saphala|205/.test(lower)) return '11 K.V. SAPHALA FEEDER (205)';
  return '11 K.V. SAPHALA FEEDER (205)';
}

function detectTripType(lower: string): string {
  if (/हॅण्ड|hand\s*trip|\bht\b/.test(lower)) return AGENT_TRIP_TYPES[1].label;
  if (/शटडाऊन|शटडाउन|shutdown|shut\s*down|\bsd\b|\blc\b|परमिट/.test(lower)) return AGENT_TRIP_TYPES[2].label;
  if (/ब्रेकडाऊन|ब्रेकडाउन|breakdown|break\s*down|\bbd\b/.test(lower)) return AGENT_TRIP_TYPES[3].label;
  if (/नियोजित\s*लोड|\bpl\b/.test(lower)) return AGENT_TRIP_TYPES[5].label;
  if (/लोडशेडिंग|load\s*shedding|\bls\b/.test(lower)) return AGENT_TRIP_TYPES[4].label;
  return AGENT_TRIP_TYPES[0].label;
}

function detectEquipmentForFault(lower: string): { equip: string; bay: string } {
  if (/t\/?f\s*-?\s*1|ट्रान्सफॉर्मर\s*1|रोहित्र\s*1/.test(lower)) {
    return { equip: 'Power T/F No. 1', bay: '33/11 kV T/F Bay-1' };
  }
  if (/t\/?f\s*-?\s*2|ट्रान्सफॉर्मर\s*2|रोहित्र\s*2/.test(lower)) {
    return { equip: 'Power T/F No. 2', bay: '33/11 kV T/F Bay-2' };
  }
  if (/dfcc|रेल्वे|204|क्युबिकल|cubicle|केबल|cable/.test(lower)) {
    return { equip: '11 kV VCB - 204 DFCC Railway', bay: 'Bay 204 (11kV DFCCIL)' };
  }
  if (/सफाळा|saphala|205/.test(lower)) {
    return { equip: '11 kV VCB - 205 Saphala', bay: 'Bay 205 (11kV सफाळा)' };
  }
  if (/नवघर|navghar|203/.test(lower)) {
    return { equip: '11 kV VCB - 203 Navghar', bay: 'Bay 203 (11kV नवघर)' };
  }
  if (/पारगाव|pargaon|201/.test(lower)) {
    return { equip: '11 kV VCB - 201 Pargaon', bay: 'Bay 201 (11kV पारगाव)' };
  }
  if (/बॅटरी|battery|dc|डीसी|चार्जर|charger/.test(lower)) {
    return { equip: 'Battery Charger', bay: '30V DC Battery Room' };
  }
  if (/आयसोलेटर|isolator|\bla\b|अरेस्टर/.test(lower)) {
    return { equip: '33 kV Isolator / Lightning Arrester', bay: '33kV / 11kV Switchyard' };
  }
  if (/\bpt\b|पीटी/.test(lower)) {
    return { equip: '33 kV PT', bay: '33kV Bus PT Bay' };
  }
  if (/\bct\b|सीटी/.test(lower)) {
    return { equip: '11 kV CT / PT', bay: '11kV Switchyard' };
  }
  if (/मीटर|meter|secure/.test(lower)) {
    return { equip: 'Energy Meter (SECURE)', bay: 'Metering Panel' };
  }
  if (/63\s*kva|dtc|स्टेशन ट्रान्सफॉर्मर/.test(lower)) {
    return { equip: 'Substation T/F (LT Supply)', bay: '63 kVA DTC Auxiliary' };
  }
  return { equip: 'Protection Relay', bay: 'Control & Relay Panel' };
}

function extractTimes(normalized: string): { offTime: string; onTime: string } {
  const matches: string[] = Array.from(
    normalized.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/g) || []
  );
  const fmt = (raw: string) => {
    const [h, m] = raw.replace('.', ':').split(':');
    return `${String(Number(h)).padStart(2, '0')}:${m}`;
  };
  const [first, second] = matches;
  if (first && second) {
    return { offTime: fmt(first), onTime: fmt(second) };
  }
  if (first) {
    return { offTime: fmt(first), onTime: '' };
  }
  return { offTime: nowHHMM(), onTime: '' };
}

/**
 * Parses natural Marathi/English Admin command to generate a 1-click Auto-Log Draft
 * (either Tripping Record or Equipment Fault Record) whenever user explicitly asks to log/record
 * OR describes a live tripping event with time/feeder details.
 */
export function parseAgentCommandToDraft(
  rawInput: string
): AgentDraftAction | null {
  const normalized = normalizeDigits(rawInput.trim());
  const lower = normalized.toLowerCase();

  const wantsLog =
    /(नोंदवा|नोंद करा|सेव्ह करा|add|log|record|एंट्री|जतन करा|घाला)/.test(lower);
  const hasExplicitTime = /\b([01]?\d|2[0-3])[:.][0-5]\d\b/.test(normalized);
  const mentionsFaultEquip =
    /(बिघाड|equipment fault|खराब झाले|स्पार्किंग|गळती|बंद पडले|जळाले|fuse blown|spring|cubicle)/.test(
      lower
    );
  const mentionsTrip =
    /(ट्रिप|trip|ब्रेकडाऊन|breakdown|शटडाऊन|shutdown|लोडशेडिंग|o\/c|e\/f|ओव्हरकरंट|अर्थ फॉल्ट|\blc\b)/.test(
      lower
    );

  if (!wantsLog && !hasExplicitTime) return null;

  // Prefer Equipment Fault Draft when user explicitly asks to log an equipment fault/defect
  if (mentionsFaultEquip && (!mentionsTrip || /बिघाड/.test(lower))) {
    const eq = detectEquipmentForFault(lower);
    const cleanedDesc = rawInput
      .replace(/(बिघाड\s*)?(नोंदवा|नोंद करा|सेव्ह करा|जतन करा)/gi, '')
      .trim();
    return {
      kind: 'fault',
      fault: {
        date: getTodayStr(),
        equip: eq.equip,
        bay: eq.bay,
        fault: cleanedDesc || rawInput.trim(),
        action: 'प्राथमिक तपासणी व निदान सुरू',
        status: 'बिघाड (Open)',
        restored: '',
        oldSn: '',
        newSn: '',
        ref: '',
        remark: 'ॲडमिन स्मार्ट एजंटद्वारे नोंदवले'
      },
      diagnoseQuery: rawInput
    };
  }

  // Otherwise build a Tripping Draft
  if (mentionsTrip || hasExplicitTime) {
    const parsedVoice = parseTripVoiceTranscript(normalized);
    const { offTime, onTime } = extractTimes(normalized);
    const feeder = detectFeeder(lower);
    const type = detectTripType(lower);
    const duration = offTime && onTime ? calcDurationLabel(offTime, onTime) : 'चालू / प्रलंबित';
    return {
      kind: 'trip',
      trip: {
        date: getTodayStr(),
        type,
        feeder,
        offTime,
        onTime,
        duration,
        relay: parsedVoice.relay || 'तपासणी सुरू',
        faultCurrent: parsedVoice.faultCurrent || '',
        remark: parsedVoice.remark || rawInput.trim()
      },
      diagnoseQuery: rawInput
    };
  }

  return null;
}
