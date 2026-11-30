export type BreakerStatus = 'CLOSED' | 'OPEN' | 'TRIPPED';

export interface SubstationInfo {
  id: string;
  code: string; // उदा. 284619
  name: string; // 33/11 K.V. सरतोडी उपकेंद्र
  division: string; // पालघर (Palghar)
  circle: string; // पालघर मंडळ
  zone: string; // कोकण प्रादेशिक विभाग
  subDivision: string; // सफाळा उपविभाग
  commissioningDate: string;
  sanctionedCapacityMVA: number; // 10 MVA (2 x 5 MVA)
  latitude?: number;
  longitude?: number;
  inchargeEngineer: string;
  contactNumber: string;
}

// 1. Transformer Details
export interface TransformerDetails {
  id: string;
  name: string; // उदा. Power Transformer No. 1
  capacityMVA: number; // 5 MVA
  voltageRatio: string; // 33/11 KV
  make: string; // उदा. BHEL / Crompton Greaves / Voltamp
  serialNumber: string;
  yearOfMfg: number;
  vectorGroup: string; // Dyn11
  hvCurrentRating: number; // ~87.5 A
  lvCurrentRating: number; // ~262.4 A
  impedancePercent: number; // 7.15%
  oilCapacityLiters: number; // 3200 Litres
  oilBDVkV: number; // 65 kV
  currentTap: number; // 1 ते 17
  coolingType: string; // ONAN
  silicaGelCondition: 'Good (Blue)' | 'Moist (Pink)' | 'Needs Replacement';
  windingTempC: number;
  oilTempC: number;
  status: 'ACTIVE' | 'STANDBY' | 'MAINTENANCE';
}

// 2. C.T. Details (Current Transformer)
export interface CTDetails {
  id: string;
  location: string; // उदा. 33 KV Main Line, PTR-1 HV, PTR-2 HV, LV-1, LV-2, 11 KV सफाळा फिडर
  voltageGradeKV: number; // 33 or 11
  make: string;
  serialNumber: string;
  ratio: string; // उदा. 400-200/1-1A किंवा 100-50/5A
  currentTapSetting: string;
  accuracyClassCore1: string; // 0.2S (Metering)
  accuracyClassCore2: string; // 5P10 / 5P20 (Protection)
  burdenVA: number; // 15 VA / 30 VA
  lastTestingDate: string;
  healthinessStatus: 'Healthy' | 'Needs Testing' | 'Defective';
}

// 3. P.T. Details (Potential Transformer)
export interface PTDetails {
  id: string;
  location: string; // उदा. 33 KV Main Line PT, 33 KV Common Bus PT, 11 KV Common Bus PT
  voltageGradeKV: number;
  make: string;
  serialNumber: string;
  ratio: string; // 33000/√3 / 110/√3 V किंवा 11000/√3 / 110/√3 V
  accuracyClass: string; // 0.2 / 3P
  burdenVA: number; // 50 VA
  type: 'Single Phase 3-Units' | 'Three Phase Unit';
  fuseRatingAmps: number;
  lastTestingDate: string;
  healthinessStatus: 'Healthy' | 'Defective';
}

// 4. VCB Breaker Details
export interface VCBDetails {
  id: string;
  bayName: string; // उदा. PTR-1 HV VCB, LV-1 Incomer VCB, 11KV सफाळा फिडर (205)
  bayNumber?: string; // 201, 203, 204, 205, 202, 206, HV-1, HV-2, LV-1, LV-2
  voltageGradeKV: number; // 33 or 11
  make: string; // ABB / Schneider / Siemens / BHEL
  serialNumber: string;
  ratedCurrentAmps: number; // 1250 A / 630 A
  breakingCapacityKA: number; // 25 kA / 13.1 kA
  operatingMechanism: 'Motor Operated Spring Charged' | 'Manual Spring';
  vacuumBottleMake: string;
  controlVoltageVDC: number; // 110 V DC
  operationCounter: number;
  status: BreakerStatus;
  lastOverhaulDate: string;
}

// 5. Battery Details (110V DC System)
export interface BatteryDetails {
  id: string;
  bankName: string; // उदा. 110V DC Substation Battery Bank
  totalCells: number; // 55 Cells
  cellType: 'Lead Acid Tubular' | 'VRLA Maintenance Free';
  capacityAh: number; // 100 Ah / 200 Ah
  batteryMake: string;
  commissioningDate: string;
  chargerMake: string;
  floatVoltageSetting: number; // 121 - 124 V
  boostVoltageSetting: number; // 128 - 132 V
  pilotCellNumber: number; // उदा. Cell 12
  pilotCellVoltage: number; // 2.18 V
  pilotCellSpecificGravity: number; // 1.205
  chargerMode: 'Float' | 'Boost' | 'Equalize';
  dcEarthLeakageStatus: 'Healthy (No Leakage)' | 'Positive Earth Fault' | 'Negative Earth Fault';
}

// 6. Panel Details (Control & Relay Panel)
export interface PanelDetails {
  id: string;
  panelName: string; // उदा. 33 KV C&R Panel, 11 KV Saphale Feeder C&R Panel
  make: string;
  numericalRelayModel: string; // उदा. ABB REF615, Schneider MiCOM P122
  protectionFunctions: string[]; // 50/51 O/C, 50N/51N E/F, 86 Master Trip, 59 O/V
  annunciatorWindowsCount: number;
  auxiliarySupplyVDC: number; // 110 V DC
  masterTripRelayStatus: 'Reset / Healthy' | 'Trip Hand Operated';
  dcFailAlarmStatus: 'Healthy' | 'Active';
}

// 7. Meter Details (Energy Meters / TOD / ABT)
export interface MeterDetails {
  id: string;
  meterLocation: string; // उदा. 33 KV Incomer Main Meter, Feeder 205 Meter
  meterMake: string; // Secure / L&T / Genus
  meterSerialNo: string;
  meterType: 'Tri-Vector ABT TOD' | 'HT Static TOD';
  accuracyClass: string; // 0.2S / 0.5S
  ctRatio: string;
  ptRatio: string;
  multiplyingFactorMF: number; // उदा. 40.0
  dlmsCompliant: boolean;
  modemImei: string;
  lastReadingKWH: number;
  lastReadingKVAH: number;
  lastReadingDate: string;
}

// DAILY LOGS
// A. Tripping Register
export interface TrippingLog {
  id: string;
  dateTime: string; // 2026-11-11 14:25
  feederName: string;
  bayNumber: string;
  relayIndications: string; // उदा. O/C (Instantaneous), E/F, 86 Master Trip
  faultCurrentR: number; // Amps
  faultCurrentY: number; // Amps
  faultCurrentB: number; // Amps
  trippedTime: string; // 14:25
  restoredTime: string; // 14:48
  durationMinutes: number; // 23 mins
  causeOfTrip: string; // झाडाची फांदी पडली / कंडक्टर जंपर स्पार्क / इन्सुलेटर पंचर / ओव्हरलोड
  substationAttendant: string;
  lineStaffInformed: string;
  actionTaken: string;
}

// B. Hand Trip Log
export interface HandTripLog {
  id: string;
  dateTime: string;
  feederName: string;
  bayNumber: string;
  reason: string; // बस बारवर स्पार्किंग, पूर/पाऊस धोका, वरिष्ठ अभियंत्यांचे आदेश
  authorizedBy: string;
  handTrippedTime: string;
  restoredTime: string;
  durationMinutes: number;
  operatorName: string;
}

// C. Shutdown Register (PTW - Permit To Work)
export interface ShutdownLog {
  id: string;
  ptwNumber: string; // उदा. PTW/2026/11/04
  date: string;
  feederOrEquipment: string;
  issuedToName: string; // वायरमन / लाईन इन्स्पेक्टर / कंत्राटदार
  designation: string;
  workDescription: string; // पावसाळापूर्व देखभाल, पोल रोवणे, झाडांच्या फांद्या छाटणे
  permitIssueTime: string;
  earthSwitchClosed: boolean;
  dangerBoardPlaced: boolean;
  permitReturnedTime: string;
  totalDurationHours: number;
  issuedByEngineer: string;
  status: 'ISSUED' | 'CANCELLED_RESTORED';
}

// D. Breakdown Register
export interface BreakdownLog {
  id: string;
  date: string;
  feederName: string;
  locationDetails: string; // उदा. पोल क्र. 45 जवळ, सफाळा नाका
  breakdownType: 'Conductor Snapped' | 'Insulator Puncture' | 'Transformer Burnt' | 'Cable Burst' | 'Jumper Cut';
  breakdownTime: string;
  restorationTime: string;
  totalOutageMinutes: number;
  materialsUsed: string; // उदा. 2 डिस्क इन्सुलेटर, 1 PG क्लॅम्प
  restorationIncharge: string;
  reportedToDivision: boolean;
}

// E. Load Shedding Register
export interface LoadSheddingLog {
  id: string;
  date: string;
  groupOrFeeder: string; // ग्रुप बी / 11 KV पारगाव / 11 KV नवघर
  instructionFrom: 'SLDC Kalwa' | 'ALDC Vashi' | 'Division Office Palghar';
  startTime: string;
  endTime: string;
  durationMinutes: number;
  loadRelievedMW: number; // उदा. 1.8 MW
  remarks: string;
}

// REGISTERS
// 1. Inward / Outward Register (आवक-जावक रजिस्टर)
export interface InwardOutwardLog {
  id: string;
  entryType: 'INWARD' | 'OUTWARD';
  referenceNumber: string; // पत्र क्र. किंवा चलन क्र.
  date: string;
  fromOrToParty: string; // उदा. कार्यकारी अभियंता पालघर / ऑइल टेस्टिंग लॅब / कंत्राटदार
  subject: string; // उदा. मासिक ऊर्जा ताळेबंद, ट्रान्सफॉर्मर ऑइल BDV टेस्ट रिपोर्ट, साहित्य पावती
  fileCategory: 'पत्रव्यवहार' | 'मटेरियल/स्टोअर' | 'ऑडिट/इन्स्पेक्शन' | 'बिल/कंत्राट';
  actionTakenOrRemarks: string;
  receivedOrHandedBy: string;
}

// 2. Voltage & Load Min/Max Register
export interface VoltageLoadRegister {
  id: string;
  date: string;
  shift: 'Shift 1 (00:00 - 08:00)' | 'Shift 2 (08:00 - 16:00)' | 'Shift 3 (16:00 - 24:00)';
  voltage33KVMin: number; // 31.8 KV
  voltage33KVMax: number; // 34.2 KV
  voltage11KVMin: number; // 10.5 KV
  voltage11KVMax: number; // 11.4 KV
  ptr1MaxLoadAmps: number;
  ptr2MaxLoadAmps: number;
  substationPeakMW: number;
  substationMinMW: number;
  averagePowerFactor: number; // 0.98
  operatorName: string;
}

// 3. Daily Substation Energy Losses Register (दैनिक लॉसेस रजिस्टर)
export interface DailyLossesRegister {
  id: string;
  date: string;
  // 33 KV Incomer
  incomerStartReading: number;
  incomerEndReading: number;
  incomerMF: number;
  totalIncomerUnitsKWH: number;
  
  // 11 KV Feeders Output Units
  feeder205UnitsKWH: number; // Saphale
  feeder204UnitsKWH: number; // DFCCIL Railway
  feeder203UnitsKWH: number; // Navghar
  feeder201UnitsKWH: number; // Pargaon
  auxiliaryUnitsKWH: number; // Station Service Transformer
  
  totalOutgoingUnitsKWH: number;
  substationLossUnitsKWH: number; // Incomer - (Outgoing + Aux)
  substationLossPercentage: number; // (Loss / Incomer) * 100
  remarks: string;
}

// 4. Battery Daily Inspection Register
export interface BatteryInspectionLog {
  id: string;
  date: string;
  time: string;
  pilotCellNo: number;
  pilotCellVoltage: number; // 2.18 V
  specificGravity: number; // 1.205
  chargerFloatVoltage: number; // 122.5 V
  floatCurrentAmps: number; // 2.8 A
  boostCurrentAmps: number; // 0.0 A
  roomTemperatureC: number;
  distilledWaterToppedUp: boolean;
  earthLeakageHealthy: boolean;
  inspectedBy: string;
}

// Electrical Node for Single Line Diagram (SLD)
export interface SLDNodeState {
  // Incomer
  palgharIncomerLive: boolean;
  lineVoltage33KV: number;
  lineCurrent33KV: number;
  
  // Breakers
  vcbPtr1HV: BreakerStatus;
  vcbPtr2HV: BreakerStatus;
  vcbLV1: BreakerStatus;
  vcbLV2: BreakerStatus;
  vcbFeeder205: BreakerStatus; // Saphale
  vcbFeeder204: BreakerStatus; // DFCCIL Railway
  vcbFeeder206: BreakerStatus; // Spare
  vcbFeeder201: BreakerStatus; // Pargaon
  vcbFeeder203: BreakerStatus; // Navghar
  vcbFeeder202: BreakerStatus; // Spare
  
  // Bus Coupler / Interconnector
  busCouplerStatus: BreakerStatus;

  // Real-time currents / loads
  loadFeeder205Amps: number;
  loadFeeder204Amps: number;
  loadFeeder201Amps: number;
  loadFeeder203Amps: number;
}
