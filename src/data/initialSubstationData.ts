import {
  SubstationInfo,
  TransformerDetails,
  CTDetails,
  PTDetails,
  VCBDetails,
  BatteryDetails,
  PanelDetails,
  MeterDetails,
  TrippingLog,
  HandTripLog,
  ShutdownLog,
  BreakdownLog,
  LoadSheddingLog,
  InwardOutwardLog,
  VoltageLoadRegister,
  DailyLossesRegister,
  BatteryInspectionLog,
  SLDNodeState
} from '../types/substation';

export const INITIAL_SUBSTATION: SubstationInfo = {
  id: 'sub_sartodi_284619',
  code: '284619',
  name: '33/11 K.V. सरतोडी उपकेंद्र',
  division: 'पालघर विभाग (Palghar Division)',
  circle: 'पालघर मंडळ (Palghar Circle)',
  zone: 'कोकण प्रादेशिक विभाग (Konkan Zone)',
  subDivision: 'सफाळा उपविभाग (Saphale Sub-Division)',
  commissioningDate: '15-08-2016',
  sanctionedCapacityMVA: 10,
  inchargeEngineer: 'श्री. विनायक चव्हाण (कनिष्ठ अभियंता)',
  contactNumber: '02525-248900 / 7875900000',
  latitude: 19.5781,
  longitude: 72.8124
};

export const INITIAL_TRANSFORMERS: TransformerDetails[] = [
  {
    id: 'ptr-1',
    name: 'Power Transformer No. 1 (PTR-1)',
    capacityMVA: 5,
    voltageRatio: '33/11 KV',
    make: 'Crompton Greaves Consumer Electricals',
    serialNumber: 'CG-PTR-2016-8841',
    yearOfMfg: 2016,
    vectorGroup: 'Dyn11',
    hvCurrentRating: 87.48,
    lvCurrentRating: 262.43,
    impedancePercent: 7.15,
    oilCapacityLiters: 3450,
    oilBDVkV: 68.5,
    currentTap: 7,
    coolingType: 'ONAN',
    silicaGelCondition: 'Good (Blue)',
    windingTempC: 48,
    oilTempC: 42,
    status: 'ACTIVE'
  },
  {
    id: 'ptr-2',
    name: 'Power Transformer No. 2 (PTR-2)',
    capacityMVA: 5,
    voltageRatio: '33/11 KV',
    make: 'BHEL Ltd.',
    serialNumber: 'BHEL-TR-2018-9102',
    yearOfMfg: 2018,
    vectorGroup: 'Dyn11',
    hvCurrentRating: 87.48,
    lvCurrentRating: 262.43,
    impedancePercent: 7.20,
    oilCapacityLiters: 3500,
    oilBDVkV: 66.0,
    currentTap: 7,
    coolingType: 'ONAN',
    silicaGelCondition: 'Good (Blue)',
    windingTempC: 51,
    oilTempC: 44,
    status: 'ACTIVE'
  }
];

export const INITIAL_CTS: CTDetails[] = [
  {
    id: 'ct-main-33',
    location: '33 KV Main Line Incomer (Palghar Source)',
    voltageGradeKV: 33,
    make: 'Mehru Electrical & Mechanical Corp',
    serialNumber: 'ME-33CT-2016-101',
    ratio: '200-100/1-1 A',
    currentTapSetting: '200/1 A',
    accuracyClassCore1: '0.2S (Metering)',
    accuracyClassCore2: '5P20 (Protection)',
    burdenVA: 30,
    lastTestingDate: '2026-04-12',
    healthinessStatus: 'Healthy'
  },
  {
    id: 'ct-hv1',
    location: '33 KV PTR-1 HV Side',
    voltageGradeKV: 33,
    make: 'Mehru Electrical & Mechanical Corp',
    serialNumber: 'ME-33CT-2016-102',
    ratio: '100-50/1-1 A',
    currentTapSetting: '100/1 A',
    accuracyClassCore1: '0.2S',
    accuracyClassCore2: '5P20',
    burdenVA: 30,
    lastTestingDate: '2026-04-12',
    healthinessStatus: 'Healthy'
  },
  {
    id: 'ct-hv2',
    location: '33 KV PTR-2 HV Side',
    voltageGradeKV: 33,
    make: 'Mehru Electrical & Mechanical Corp',
    serialNumber: 'ME-33CT-2018-145',
    ratio: '100-50/1-1 A',
    currentTapSetting: '100/1 A',
    accuracyClassCore1: '0.2S',
    accuracyClassCore2: '5P20',
    burdenVA: 30,
    lastTestingDate: '2026-04-12',
    healthinessStatus: 'Healthy'
  },
  {
    id: 'ct-lv1',
    location: '11 KV Incomer No. 1 (LV-1)',
    voltageGradeKV: 11,
    make: 'Pragati Electricals',
    serialNumber: 'PE-11CT-2016-301',
    ratio: '400-200/5-5 A',
    currentTapSetting: '400/5 A',
    accuracyClassCore1: '0.2S',
    accuracyClassCore2: '5P10',
    burdenVA: 15,
    lastTestingDate: '2026-05-18',
    healthinessStatus: 'Healthy'
  },
  {
    id: 'ct-lv2',
    location: '11 KV Incomer No. 2 (LV-2)',
    voltageGradeKV: 11,
    make: 'Pragati Electricals',
    serialNumber: 'PE-11CT-2018-309',
    ratio: '400-200/5-5 A',
    currentTapSetting: '400/5 A',
    accuracyClassCore1: '0.2S',
    accuracyClassCore2: '5P10',
    burdenVA: 15,
    lastTestingDate: '2026-05-18',
    healthinessStatus: 'Healthy'
  },
  {
    id: 'ct-f205',
    location: '11 KV सफाळा फिडर (Bay 205)',
    voltageGradeKV: 11,
    make: 'Pragati Electricals',
    serialNumber: 'PE-11CT-2016-311',
    ratio: '200-100/5-5 A',
    currentTapSetting: '200/5 A',
    accuracyClassCore1: '0.2S',
    accuracyClassCore2: '5P10',
    burdenVA: 15,
    lastTestingDate: '2026-05-18',
    healthinessStatus: 'Healthy'
  },
  {
    id: 'ct-f204',
    location: '11 KV DFCCIL RAILWAY EXPRESS FEEDER (Bay 204)',
    voltageGradeKV: 11,
    make: 'Pragati Electricals',
    serialNumber: 'PE-11CT-2020-551',
    ratio: '200-100/5-5 A',
    currentTapSetting: '200/5 A',
    accuracyClassCore1: '0.2S (High Accuracy Dedicated)',
    accuracyClassCore2: '5P10',
    burdenVA: 15,
    lastTestingDate: '2026-06-02',
    healthinessStatus: 'Healthy'
  },
  {
    id: 'ct-f206',
    location: '11 KV SPARE Bay (Bay 206)',
    voltageGradeKV: 11,
    make: 'Pragati Electricals',
    serialNumber: 'PE-11CT-2016-320',
    ratio: '200-100/5-5 A',
    currentTapSetting: '100/5 A',
    accuracyClassCore1: '0.2S',
    accuracyClassCore2: '5P10',
    burdenVA: 15,
    lastTestingDate: '2026-05-18',
    healthinessStatus: 'Healthy'
  },
  {
    id: 'ct-f201',
    location: '11 KV पारगाव फिडर (Bay 201)',
    voltageGradeKV: 11,
    make: 'Pragati Electricals',
    serialNumber: 'PE-11CT-2016-315',
    ratio: '200-100/5-5 A',
    currentTapSetting: '200/5 A',
    accuracyClassCore1: '0.2S',
    accuracyClassCore2: '5P10',
    burdenVA: 15,
    lastTestingDate: '2026-05-18',
    healthinessStatus: 'Healthy'
  },
  {
    id: 'ct-f203',
    location: '11 KV नवघर फिडर (Bay 203)',
    voltageGradeKV: 11,
    make: 'Pragati Electricals',
    serialNumber: 'PE-11CT-2016-317',
    ratio: '200-100/5-5 A',
    currentTapSetting: '200/5 A',
    accuracyClassCore1: '0.2S',
    accuracyClassCore2: '5P10',
    burdenVA: 15,
    lastTestingDate: '2026-05-18',
    healthinessStatus: 'Healthy'
  },
  {
    id: 'ct-f202',
    location: '11 KV SPARE Bay (Bay 202)',
    voltageGradeKV: 11,
    make: 'Pragati Electricals',
    serialNumber: 'PE-11CT-2016-325',
    ratio: '200-100/5-5 A',
    currentTapSetting: '100/5 A',
    accuracyClassCore1: '0.2S',
    accuracyClassCore2: '5P10',
    burdenVA: 15,
    lastTestingDate: '2026-05-18',
    healthinessStatus: 'Healthy'
  }
];

export const INITIAL_PTS: PTDetails[] = [
  {
    id: 'pt-main-33',
    location: '33 KV Main Line Incomer PT (Palghar Source)',
    voltageGradeKV: 33,
    make: 'Mehru Electrical & Mechanical Corp',
    serialNumber: 'ME-33PT-2016-09',
    ratio: '33000/√3 / 110/√3 V',
    accuracyClass: '0.2S (Revenue Grade)',
    burdenVA: 50,
    type: 'Single Phase 3-Units',
    fuseRatingAmps: 2,
    lastTestingDate: '2026-04-12',
    healthinessStatus: 'Healthy'
  },
  {
    id: 'pt-common-33',
    location: '33 KV Bus Common P.T. (For PTR-1 & PTR-2 H.V.)',
    voltageGradeKV: 33,
    make: 'Mehru Electrical & Mechanical Corp',
    serialNumber: 'ME-33PT-2016-10',
    ratio: '33000/√3 / 110/√3 V',
    accuracyClass: '0.2 / 3P',
    burdenVA: 50,
    type: 'Single Phase 3-Units',
    fuseRatingAmps: 2,
    lastTestingDate: '2026-04-12',
    healthinessStatus: 'Healthy'
  },
  {
    id: 'pt-common-11',
    location: '11 KV Bus Common P.T. (For All 11 KV Feeders)',
    voltageGradeKV: 11,
    make: 'Pragati Electricals',
    serialNumber: 'PE-11PT-2016-44',
    ratio: '11000/√3 / 110/√3 V',
    accuracyClass: '0.2 / 3P',
    burdenVA: 50,
    type: 'Three Phase Unit',
    fuseRatingAmps: 2,
    lastTestingDate: '2026-05-18',
    healthinessStatus: 'Healthy'
  }
];

export const INITIAL_VCBS: VCBDetails[] = [
  {
    id: 'vcb-ptr1-hv',
    bayName: '33 KV PTR-1 HV VCB',
    bayNumber: 'HV-1',
    voltageGradeKV: 33,
    make: 'ABB India Ltd. (VD4)',
    serialNumber: 'ABB-33VCB-2016-1002',
    ratedCurrentAmps: 1250,
    breakingCapacityKA: 25,
    operatingMechanism: 'Motor Operated Spring Charged',
    vacuumBottleMake: 'ABB Calor Emag',
    controlVoltageVDC: 110,
    operationCounter: 342,
    status: 'CLOSED',
    lastOverhaulDate: '2025-10-15'
  },
  {
    id: 'vcb-ptr2-hv',
    bayName: '33 KV PTR-2 HV VCB',
    bayNumber: 'HV-2',
    voltageGradeKV: 33,
    make: 'ABB India Ltd. (VD4)',
    serialNumber: 'ABB-33VCB-2018-1288',
    ratedCurrentAmps: 1250,
    breakingCapacityKA: 25,
    operatingMechanism: 'Motor Operated Spring Charged',
    vacuumBottleMake: 'ABB Calor Emag',
    controlVoltageVDC: 110,
    operationCounter: 198,
    status: 'CLOSED',
    lastOverhaulDate: '2025-11-20'
  },
  {
    id: 'vcb-lv1',
    bayName: '11 KV Incomer No. 1 VCB',
    bayNumber: 'LV-1',
    voltageGradeKV: 11,
    make: 'Schneider Electric (Evolis)',
    serialNumber: 'SE-11VCB-2016-401',
    ratedCurrentAmps: 1250,
    breakingCapacityKA: 25,
    operatingMechanism: 'Motor Operated Spring Charged',
    vacuumBottleMake: 'Schneider',
    controlVoltageVDC: 110,
    operationCounter: 489,
    status: 'CLOSED',
    lastOverhaulDate: '2025-12-05'
  },
  {
    id: 'vcb-lv2',
    bayName: '11 KV Incomer No. 2 VCB',
    bayNumber: 'LV-2',
    voltageGradeKV: 11,
    make: 'Schneider Electric (Evolis)',
    serialNumber: 'SE-11VCB-2018-499',
    ratedCurrentAmps: 1250,
    breakingCapacityKA: 25,
    operatingMechanism: 'Motor Operated Spring Charged',
    vacuumBottleMake: 'Schneider',
    controlVoltageVDC: 110,
    operationCounter: 312,
    status: 'CLOSED',
    lastOverhaulDate: '2025-12-10'
  },
  {
    id: 'vcb-f205',
    bayName: '11 KV सफाळा फिडर VCB',
    bayNumber: '205',
    voltageGradeKV: 11,
    make: 'Schneider Electric (Evolis)',
    serialNumber: 'SE-11VCB-2016-412',
    ratedCurrentAmps: 630,
    breakingCapacityKA: 13.1,
    operatingMechanism: 'Motor Operated Spring Charged',
    vacuumBottleMake: 'Schneider',
    controlVoltageVDC: 110,
    operationCounter: 672,
    status: 'CLOSED',
    lastOverhaulDate: '2025-12-15'
  },
  {
    id: 'vcb-f204',
    bayName: '11 KV DFCCIL RAILWAY EXPRESS VCB',
    bayNumber: '204',
    voltageGradeKV: 11,
    make: 'ABB India Ltd. (VD4-Dedicated)',
    serialNumber: 'ABB-11VCB-2020-771',
    ratedCurrentAmps: 800,
    breakingCapacityKA: 25,
    operatingMechanism: 'Motor Operated Spring Charged',
    vacuumBottleMake: 'ABB Calor Emag',
    controlVoltageVDC: 110,
    operationCounter: 145,
    status: 'CLOSED',
    lastOverhaulDate: '2026-02-14'
  },
  {
    id: 'vcb-f206',
    bayName: '11 KV SPARE Bay (206) VCB',
    bayNumber: '206',
    voltageGradeKV: 11,
    make: 'Schneider Electric (Evolis)',
    serialNumber: 'SE-11VCB-2016-418',
    ratedCurrentAmps: 630,
    breakingCapacityKA: 13.1,
    operatingMechanism: 'Manual Spring',
    vacuumBottleMake: 'Schneider',
    controlVoltageVDC: 110,
    operationCounter: 42,
    status: 'OPEN',
    lastOverhaulDate: '2025-08-10'
  },
  {
    id: 'vcb-f201',
    bayName: '11 KV पारगाव फिडर VCB',
    bayNumber: '201',
    voltageGradeKV: 11,
    make: 'Schneider Electric (Evolis)',
    serialNumber: 'SE-11VCB-2016-405',
    ratedCurrentAmps: 630,
    breakingCapacityKA: 13.1,
    operatingMechanism: 'Motor Operated Spring Charged',
    vacuumBottleMake: 'Schneider',
    controlVoltageVDC: 110,
    operationCounter: 812,
    status: 'CLOSED',
    lastOverhaulDate: '2025-11-05'
  },
  {
    id: 'vcb-f203',
    bayName: '11 KV नवघर फिडर VCB',
    bayNumber: '203',
    voltageGradeKV: 11,
    make: 'Schneider Electric (Evolis)',
    serialNumber: 'SE-11VCB-2016-408',
    ratedCurrentAmps: 630,
    breakingCapacityKA: 13.1,
    operatingMechanism: 'Motor Operated Spring Charged',
    vacuumBottleMake: 'Schneider',
    controlVoltageVDC: 110,
    operationCounter: 934,
    status: 'CLOSED',
    lastOverhaulDate: '2025-11-12'
  },
  {
    id: 'vcb-f202',
    bayName: '11 KV SPARE Bay (202) VCB',
    bayNumber: '202',
    voltageGradeKV: 11,
    make: 'Schneider Electric (Evolis)',
    serialNumber: 'SE-11VCB-2016-419',
    ratedCurrentAmps: 630,
    breakingCapacityKA: 13.1,
    operatingMechanism: 'Manual Spring',
    vacuumBottleMake: 'Schneider',
    controlVoltageVDC: 110,
    operationCounter: 38,
    status: 'OPEN',
    lastOverhaulDate: '2025-08-10'
  }
];

export const INITIAL_BATTERY: BatteryDetails = {
  id: 'bat-sartodi-110v',
  bankName: '110V DC Substation Battery Bank & Charger',
  totalCells: 55,
  cellType: 'Lead Acid Tubular',
  capacityAh: 100,
  batteryMake: 'Exide Industries Ltd. (Tup-Tough)',
  commissioningDate: '2016-08-10',
  chargerMake: 'Statcon Energia Ltd.',
  floatVoltageSetting: 122.5,
  boostVoltageSetting: 130.0,
  pilotCellNumber: 15,
  pilotCellVoltage: 2.19,
  pilotCellSpecificGravity: 1.205,
  chargerMode: 'Float',
  dcEarthLeakageStatus: 'Healthy (No Leakage)'
};

export const INITIAL_PANELS: PanelDetails[] = [
  {
    id: 'panel-cr-33',
    panelName: '33 KV Main Control & Relay Panel',
    make: 'Alstom Grid / Schneider Electric',
    numericalRelayModel: 'Schneider MiCOM P127 & P141',
    protectionFunctions: ['50/51 Non-directional Overcurrent', '50N/51N Earth Fault', '86 Master Trip', '59 Over Voltage'],
    annunciatorWindowsCount: 16,
    auxiliarySupplyVDC: 110,
    masterTripRelayStatus: 'Reset / Healthy',
    dcFailAlarmStatus: 'Healthy'
  },
  {
    id: 'panel-cr-ptr',
    panelName: 'Power Transformer Differential & Backup Protection Panel',
    make: 'ABB India Ltd.',
    numericalRelayModel: 'ABB RET615 (Transformer Protection)',
    protectionFunctions: ['87T Differential', '50/51 HV/LV Backup O/C', '64REF Restricted Earth Fault', '49 Thermal Overload', 'Buchholz Alarm/Trip'],
    annunciatorWindowsCount: 24,
    auxiliarySupplyVDC: 110,
    masterTripRelayStatus: 'Reset / Healthy',
    dcFailAlarmStatus: 'Healthy'
  },
  {
    id: 'panel-cr-feeders',
    panelName: '11 KV Feeders Control & Relay Panel Board',
    make: 'Schneider Electric India',
    numericalRelayModel: 'Schneider MiCOM P111 / ABB REF601',
    protectionFunctions: ['50/51 Overcurrent IDMT/Inst.', '50N/51N Earth Fault', '86 Lockout Relay', 'Auto-Reclose (DFCCIL Express disabled)'],
    annunciatorWindowsCount: 32,
    auxiliarySupplyVDC: 110,
    masterTripRelayStatus: 'Reset / Healthy',
    dcFailAlarmStatus: 'Healthy'
  }
];

export const INITIAL_METERS: MeterDetails[] = [
  {
    id: 'meter-main-33',
    meterLocation: '33 KV Main Line Incomer (पालघर लाईन)',
    meterMake: 'Secure Meters Ltd. (Apex 100)',
    meterSerialNo: 'SEC-33KV-908124',
    meterType: 'Tri-Vector ABT TOD',
    accuracyClass: '0.2S',
    ctRatio: '200/1 A',
    ptRatio: '33000/110 V',
    multiplyingFactorMF: 60.0,
    dlmsCompliant: true,
    modemImei: '864902047812903',
    lastReadingKWH: 894520.4,
    lastReadingKVAH: 912400.1,
    lastReadingDate: '2026-11-11'
  },
  {
    id: 'meter-f205',
    meterLocation: '11 KV सफाळा फिडर (Bay 205)',
    meterMake: 'L&T Meters (ER300P)',
    meterSerialNo: 'LT-11KV-338901',
    meterType: 'HT Static TOD',
    accuracyClass: '0.2S',
    ctRatio: '200/5 A',
    ptRatio: '11000/110 V',
    multiplyingFactorMF: 40.0,
    dlmsCompliant: true,
    modemImei: '864902047812944',
    lastReadingKWH: 342110.0,
    lastReadingKVAH: 349000.5,
    lastReadingDate: '2026-11-11'
  },
  {
    id: 'meter-f204',
    meterLocation: '11 KV DFCCIL RAILWAY EXPRESS (Bay 204)',
    meterMake: 'Secure Meters (Premier 300)',
    meterSerialNo: 'SEC-11KV-445129',
    meterType: 'Tri-Vector ABT TOD',
    accuracyClass: '0.2S',
    ctRatio: '200/5 A',
    ptRatio: '11000/110 V',
    multiplyingFactorMF: 40.0,
    dlmsCompliant: true,
    modemImei: '864902047812988',
    lastReadingKWH: 218900.2,
    lastReadingKVAH: 221500.0,
    lastReadingDate: '2026-11-11'
  },
  {
    id: 'meter-f201',
    meterLocation: '11 KV पारगाव फिडर (Bay 201)',
    meterMake: 'L&T Meters (ER300P)',
    meterSerialNo: 'LT-11KV-338902',
    meterType: 'HT Static TOD',
    accuracyClass: '0.2S',
    ctRatio: '200/5 A',
    ptRatio: '11000/110 V',
    multiplyingFactorMF: 40.0,
    dlmsCompliant: true,
    modemImei: '864902047812965',
    lastReadingKWH: 298400.1,
    lastReadingKVAH: 304500.8,
    lastReadingDate: '2026-11-11'
  },
  {
    id: 'meter-f203',
    meterLocation: '11 KV नवघर फिडर (Bay 203)',
    meterMake: 'L&T Meters (ER300P)',
    meterSerialNo: 'LT-11KV-338905',
    meterType: 'HT Static TOD',
    accuracyClass: '0.2S',
    ctRatio: '200/5 A',
    ptRatio: '11000/110 V',
    multiplyingFactorMF: 40.0,
    dlmsCompliant: true,
    modemImei: '864902047812970',
    lastReadingKWH: 312000.5,
    lastReadingKVAH: 318900.0,
    lastReadingDate: '2026-11-11'
  }
];

export const INITIAL_TRIPPINGS: TrippingLog[] = [
  {
    id: 'trip-1',
    dateTime: '2026-11-11 09:40',
    feederName: '11 KV सफाळा फिडर',
    bayNumber: '205',
    relayIndications: '50 Instantaneous Overcurrent (R-Phase)',
    faultCurrentR: 640,
    faultCurrentY: 110,
    faultCurrentB: 115,
    trippedTime: '09:40',
    restoredTime: '09:58',
    durationMinutes: 18,
    causeOfTrip: 'सफाळा फाट्याजवळ झाडाची मोठी फांदी तारांवर पडल्यामुळे ट्रिपिंग झाले',
    substationAttendant: 'श्री. गणेश म्हात्रे',
    lineStaffInformed: 'श्री. पाटील (लाइन इन्स्पेक्टर)',
    actionTaken: 'फांदी छाटून लाईन पेट्रोलिंग करून चार्ज केली.'
  },
  {
    id: 'trip-2',
    dateTime: '2026-11-10 16:15',
    feederName: '11 KV पारगाव फिडर',
    bayNumber: '201',
    relayIndications: '51N Earth Fault (IDMT)',
    faultCurrentR: 85,
    faultCurrentY: 90,
    faultCurrentB: 320,
    trippedTime: '16:15',
    restoredTime: '16:32',
    durationMinutes: 17,
    causeOfTrip: 'पारगाव गावाजवळील डीपीवर पक्षी बसल्याने अर्थ फॉल्ट',
    substationAttendant: 'श्री. विनायक चव्हाण',
    lineStaffInformed: 'श्री. घरत (वायरमन)',
    actionTaken: 'फॉल्टी सेक्शन आयसोलेट करून लाईन चालू केली.'
  },
  {
    id: 'trip-3',
    dateTime: '2026-11-08 04:30',
    feederName: '11 KV नवघर फिडर',
    bayNumber: '203',
    relayIndications: '50/51 Overcurrent & Earth Fault',
    faultCurrentR: 720,
    faultCurrentY: 690,
    faultCurrentB: 120,
    trippedTime: '04:30',
    restoredTime: '05:15',
    durationMinutes: 45,
    causeOfTrip: 'धुक्यामुळे पिन इन्सुलेटर फ्लॅशओव्हर होऊन पंचर झाला',
    substationAttendant: 'श्री. रमेश भोईर',
    lineStaffInformed: 'श्री. तरे (वायरमन)',
    actionTaken: 'पंचर इन्सुलेटर बदलून लाईन रिस्टोअर केली.'
  }
];

export const INITIAL_HAND_TRIPS: HandTripLog[] = [
  {
    id: 'ht-1',
    dateTime: '2026-11-09 11:10',
    feederName: '11 KV सफाळा फिडर',
    bayNumber: '205',
    reason: 'आऊटगोईंग केबल टर्मिनल बॉक्सजवळ ऑईल सीपेज व स्पार्किंग दिसल्याने तातडीने हॅन्ड ट्रिप केले',
    authorizedBy: 'श्री. विनायक चव्हाण (कनिष्ठ अभियंता)',
    handTrippedTime: '11:10',
    restoredTime: '11:35',
    durationMinutes: 25,
    operatorName: 'श्री. गणेश म्हात्रे'
  }
];

export const INITIAL_SHUTDOWNS: ShutdownLog[] = [
  {
    id: 'ptw-1',
    ptwNumber: 'PTW/SRT/2026/11/02',
    date: '2026-11-07',
    feederOrEquipment: '11 KV DFCCIL RAILWAY EXPRESS FEEDER (204)',
    issuedToName: 'श्री. के. एस. शर्मा (रेल्वे डीएफसीसीआयएल अभियंता)',
    designation: 'DFCCIL Site Engineer',
    workDescription: 'रेल्वे ट्रॅक्शन यार्ड गॅन्ट्री जंपर दुरुस्ती व रूटीन इन्स्पेक्शन',
    permitIssueTime: '10:00',
    earthSwitchClosed: true,
    dangerBoardPlaced: true,
    permitReturnedTime: '12:30',
    totalDurationHours: 2.5,
    issuedByEngineer: 'श्री. विनायक चव्हाण (कनिष्ठ अभियंता, सरतोडी)',
    status: 'CANCELLED_RESTORED'
  },
  {
    id: 'ptw-2',
    ptwNumber: 'PTW/SRT/2026/11/05',
    date: '2026-11-10',
    feederOrEquipment: '11 KV नवघर फिडर (203)',
    issuedToName: 'श्री. विजय पाटील',
    designation: 'लाईन इन्स्पेक्टर, सफाळा',
    workDescription: 'नवीन कृषी डीपी जोडणी व जुना एल्युमिनियम कंडक्टर बदलणे',
    permitIssueTime: '13:00',
    earthSwitchClosed: true,
    dangerBoardPlaced: true,
    permitReturnedTime: '16:00',
    totalDurationHours: 3.0,
    issuedByEngineer: 'श्री. विनायक चव्हाण',
    status: 'CANCELLED_RESTORED'
  }
];

export const INITIAL_BREAKDOWNS: BreakdownLog[] = [
  {
    id: 'bd-1',
    date: '2026-11-06',
    feederName: '11 KV पारगाव फिडर',
    locationDetails: 'पारगाव खाडी जवळ, पोल क्र. 78 ते 79',
    breakdownType: 'Conductor Snapped',
    breakdownTime: '14:20',
    restorationTime: '17:40',
    totalOutageMinutes: 200,
    materialsUsed: '25 मीटर Weasel कंडक्टर, 2 PG क्लॅम्प, 1 डिस्क इन्सुलेटर',
    restorationIncharge: 'श्री. एस. के. पाटील (लाईन स्टाफ)',
    reportedToDivision: true
  }
];

export const INITIAL_LOAD_SHEDDINGS: LoadSheddingLog[] = [
  {
    id: 'ls-1',
    date: '2026-11-10',
    groupOrFeeder: '11 KV पारगाव फिडर (ग्रुप सी रोटेशनल)',
    instructionFrom: 'ALDC Vashi',
    startTime: '06:00',
    endTime: '08:00',
    durationMinutes: 120,
    loadRelievedMW: 1.8,
    remarks: 'राज्य ग्रिड फ्रिक्वेन्सी 49.82 Hz झाल्यामुळे तातडीने लोड कट'
  }
];

export const INITIAL_INWARD_OUTWARD: InwardOutwardLog[] = [
  {
    id: 'io-1',
    entryType: 'INWARD',
    referenceNumber: 'EE/PLG/TECH/2026/8941',
    date: '2026-11-02',
    fromOrToParty: 'कार्यकारी अभियंता (प्र.), महावितरण पालघर विभाग',
    subject: '33/11 KV सरतोडी उपकेंद्रातील पॉवर ट्रान्सफॉर्मर ऑइल BDV व DGA चाचणी अहवाल सादर करणेबाबत',
    fileCategory: 'पत्रव्यवहार',
    actionTakenOrRemarks: 'ऑइल सॅम्पल वाशी टेस्टिंग लॅबकडे पाठविले. BDV 68.5 kV आढळले.',
    receivedOrHandedBy: 'श्री. विनायक चव्हाण'
  },
  {
    id: 'io-2',
    entryType: 'OUTWARD',
    referenceNumber: 'JE/SRT/MONTHLY/2026/11',
    date: '2026-11-05',
    fromOrToParty: 'उपकार्यकारी अभियंता, उपविभाग सफाळा',
    subject: 'माहे ऑक्टोबर 2026 चे मासिक ऊर्जा लेखापरीक्षण (Energy Audit) व लॉसेस स्टेटमेंट सादर करणे',
    fileCategory: 'पत्रव्यवहार',
    actionTakenOrRemarks: 'पत्र व लॉसेस तक्ता स्वाक्षरीसह पाठविला.',
    receivedOrHandedBy: 'श्री. विनायक चव्हाण'
  },
  {
    id: 'io-3',
    entryType: 'INWARD',
    referenceNumber: 'DC/STORE/PLG/2026/410',
    date: '2026-11-08',
    fromOrToParty: 'मध्यवर्ती स्टोअर, महावितरण पालघर',
    subject: '110V डीसी बॅटरीसाठी 5 लिटर डिस्टिल्ड वॉटर व 2 बॉटल सिलिका जेल प्राप्त',
    fileCategory: 'मटेरियल/स्टोअर',
    actionTakenOrRemarks: 'बॅटरी सेल्समध्ये टॉप अप केले आणि ट्रान्सफॉर्मर 1 चा सिलिका जेल बदलला.',
    receivedOrHandedBy: 'श्री. गणेश म्हात्रे'
  }
];

export const INITIAL_VOLTAGE_LOAD: VoltageLoadRegister[] = [
  {
    id: 'vl-1',
    date: '2026-11-11',
    shift: 'Shift 2 (08:00 - 16:00)',
    voltage33KVMin: 32.4,
    voltage33KVMax: 33.6,
    voltage11KVMin: 10.8,
    voltage11KVMax: 11.2,
    ptr1MaxLoadAmps: 145,
    ptr2MaxLoadAmps: 130,
    substationPeakMW: 5.2,
    substationMinMW: 2.8,
    averagePowerFactor: 0.98,
    operatorName: 'श्री. विनायक चव्हाण'
  },
  {
    id: 'vl-2',
    date: '2026-11-10',
    shift: 'Shift 3 (16:00 - 24:00)',
    voltage33KVMin: 31.8,
    voltage33KVMax: 33.2,
    voltage11KVMin: 10.6,
    voltage11KVMax: 11.1,
    ptr1MaxLoadAmps: 160,
    ptr2MaxLoadAmps: 150,
    substationPeakMW: 5.8,
    substationMinMW: 3.1,
    averagePowerFactor: 0.97,
    operatorName: 'श्री. रमेश भोईर'
  }
];

export const INITIAL_DAILY_LOSSES: DailyLossesRegister[] = [
  {
    id: 'dl-1',
    date: '2026-11-10',
    incomerStartReading: 893120,
    incomerEndReading: 894520,
    incomerMF: 60,
    totalIncomerUnitsKWH: 84000,
    feeder205UnitsKWH: 28500, // Saphale
    feeder204UnitsKWH: 22100, // DFCCIL Railway Express
    feeder203UnitsKWH: 16400, // Navghar
    feeder201UnitsKWH: 15400, // Pargaon
    auxiliaryUnitsKWH: 120, // Substation lighting & battery charger
    totalOutgoingUnitsKWH: 82520,
    substationLossUnitsKWH: 1480,
    substationLossPercentage: 1.76,
    remarks: 'लॉसेस आदर्श मर्यादेत (<2.0%) आहेत.'
  },
  {
    id: 'dl-2',
    date: '2026-11-09',
    incomerStartReading: 891740,
    incomerEndReading: 893120,
    incomerMF: 60,
    totalIncomerUnitsKWH: 82800,
    feeder205UnitsKWH: 27900,
    feeder204UnitsKWH: 21800,
    feeder203UnitsKWH: 16200,
    feeder201UnitsKWH: 15300,
    auxiliaryUnitsKWH: 115,
    totalOutgoingUnitsKWH: 81315,
    substationLossUnitsKWH: 1485,
    substationLossPercentage: 1.79,
    remarks: 'सामान्य कामकाज, मीटर अचूक नोंदणी.'
  },
  {
    id: 'dl-3',
    date: '2026-11-08',
    incomerStartReading: 890350,
    incomerEndReading: 891740,
    incomerMF: 60,
    totalIncomerUnitsKWH: 83400,
    feeder205UnitsKWH: 28100,
    feeder204UnitsKWH: 22000,
    feeder203UnitsKWH: 16300,
    feeder201UnitsKWH: 15450,
    auxiliaryUnitsKWH: 118,
    totalOutgoingUnitsKWH: 81968,
    substationLossUnitsKWH: 1432,
    substationLossPercentage: 1.72,
    remarks: 'नियमित कामकाज.'
  }
];

export const INITIAL_BATTERY_INSPECTION: BatteryInspectionLog[] = [
  {
    id: 'bi-1',
    date: '2026-11-11',
    time: '08:30',
    pilotCellNo: 15,
    pilotCellVoltage: 2.19,
    specificGravity: 1.205,
    chargerFloatVoltage: 122.4,
    floatCurrentAmps: 2.6,
    boostCurrentAmps: 0.0,
    roomTemperatureC: 28,
    distilledWaterToppedUp: false,
    earthLeakageHealthy: true,
    inspectedBy: 'श्री. गणेश म्हात्रे'
  },
  {
    id: 'bi-2',
    date: '2026-11-10',
    time: '08:30',
    pilotCellNo: 15,
    pilotCellVoltage: 2.18,
    specificGravity: 1.204,
    chargerFloatVoltage: 122.2,
    floatCurrentAmps: 2.8,
    boostCurrentAmps: 0.0,
    roomTemperatureC: 29,
    distilledWaterToppedUp: true,
    earthLeakageHealthy: true,
    inspectedBy: 'श्री. विनायक चव्हाण'
  }
];

export const INITIAL_SLD_STATE: SLDNodeState = {
  palgharIncomerLive: true,
  lineVoltage33KV: 33.2,
  lineCurrent33KV: 82.5,
  vcbPtr1HV: 'CLOSED',
  vcbPtr2HV: 'CLOSED',
  vcbLV1: 'CLOSED',
  vcbLV2: 'CLOSED',
  vcbFeeder205: 'CLOSED',
  vcbFeeder204: 'CLOSED',
  vcbFeeder206: 'OPEN', // Spare
  vcbFeeder201: 'CLOSED',
  vcbFeeder203: 'CLOSED',
  vcbFeeder202: 'OPEN', // Spare
  busCouplerStatus: 'OPEN',
  loadFeeder205Amps: 112,
  loadFeeder204Amps: 88,
  loadFeeder201Amps: 94,
  loadFeeder203Amps: 118
};
