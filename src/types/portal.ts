export type PortalViewId =
  | 'home'
  | 'sld'
  | 'analytics'
  | 'equipment'
  | 'tripping'
  | 'energy'
  | 'handover'
  | 'batio'
  | 'pdf'
  | 'dlosses'
  | 'mmreport'
  | 'faults'
  | 'attendance';

export type NameplateCategory = 'transformers' | 'cts' | 'pts' | 'vcbs' | 'aux';

export interface SwitchState {
  goCouplerClosed: boolean;
  pt33GodClosed: boolean;
  capLeftOn: boolean;
  capRightOn: boolean;
  byp_205_206: boolean;
  byp_204_205: boolean;
  byp_202_203: boolean;
  byp_201_202: boolean;
}

export interface MonthlySummaryRow {
  id: string;
  year: number;
  monthIdx: number;
  month: string;
  feederIdx: number;
  feeder: string;
  tp: number;
  ht: number;
  sd: number;
  bd: number;
  ls: number;
  totalTripping: number;
  durationMin: number;
  maxLoad: number;
  minLoad: number;
  avgLoad: number;
  maxVolt: number;
  minVolt: number;
  drivePdfId: string;
  maxLoadDate?: string;
  maxLoadTime?: string;
  minLoadDate?: string;
  minLoadTime?: string;
  maxVoltDate?: string;
  maxVoltTime?: string;
  minVoltDate?: string;
  minVoltTime?: string;
}

export interface LossHistoryRow {
  id: string;
  year: number;
  monthIdx: number;
  month: string;
  incomerKwh: number;
  outgoingKwh: number;
  diffKwh: number;
  lossPct: number;
}

export interface TransformerNameplate {
  id: string;
  bay: string;
  name: string;
  make: string;
  serialNo: string;
  year: string;
  capacity: string;
  voltageRatio: string;
  ratedCurrent: string;
  impedance: string;
  vectorGroup: string;
  cooling: string;
  tapChanger: string;
  oilQty: string;
  coreWeight: string;
  totalWeight: string;
  status: string;
  notes?: string;
}

export interface PhaseInfo {
  make?: string;
  serialNo?: string;
  year?: string;
  metCore?: string;
  protCore?: string;
  metWinding?: string;
  protWinding?: string;
}

export interface CTNameplate {
  id: string;
  bay: string;
  name: string;
  availableRatios: string;
  connectedRatio: string;
  mf: string;
  insulationType: string;
  stc: string;
  status: string;
  notes?: string;
  phases: {
    R: PhaseInfo;
    Y: PhaseInfo;
    B: PhaseInfo;
  };
}

export interface PTNameplate {
  id: string;
  bay: string;
  name: string;
  voltageRatio: string;
  voltageFactor: string;
  insulationType: string;
  status: string;
  notes?: string;
  phases: {
    R: PhaseInfo;
    Y: PhaseInfo;
    B: PhaseInfo;
  };
}

export interface VCBNameplate {
  id: string;
  bay: string;
  name: string;
  make: string;
  serialNo: string;
  year: string;
  ratedKv: string;
  ratedAmp: string;
  breakingKa: string;
  closingCoil: string;
  tripCoil: string;
  motorVolt: string;
  status: string;
}

export interface AuxNameplate {
  id: string;
  bay: string;
  name: string;
  make: string;
  serialNo: string;
  year: string;
  spec: string;
  status: string;
  notes?: string;
}

export interface NameplateStore {
  transformers: TransformerNameplate[];
  cts: CTNameplate[];
  pts: PTNameplate[];
  vcbs: VCBNameplate[];
  aux: AuxNameplate[];
}

export interface TripRecord {
  id: string;
  date: string;
  type: string;
  feeder: string;
  offTime: string;
  onTime: string;
  duration: string;
  relay: string;
  faultCurrent?: string;
  remark: string;
}

export interface EnergyRecord {
  id: string;
  date: string;
  meter: string;
  cat: string;
  open: number;
  close: number;
  mf: number;
  units: number;
}

export interface LoadRecord {
  id: string;
  date: string;
  time: string;
  v33: string;
  v11: string;
  tfLoad: string;
  f1: string;
  f2: string;
  recordType?: 'both' | 'voltage' | 'load';
  v33Min?: string;
  v33Max?: string;
  v11Min?: string;
  v11Max?: string;
  inc33Amp?: string;
  tf1Amp?: string;
  tf2Amp?: string;
  saphalaAmp?: string;
  dfccAmp?: string;
  navgharAmp?: string;
  pargaonAmp?: string;
  remark?: string;
}

export interface BatteryCellReading {
  batteryNo: number;
  cellNo: number;
  localCellNo: number;
  volt: string;
  spGr: string;
}

export interface BatteryRecord {
  id: string;
  date: string;
  time?: string;
  dcVolt: string;
  charger: string;
  cellVolt: string;
  remark: string;
  cells?: BatteryCellReading[];
  batteryVoltages?: string[];
  batteryTotals?: string[];
}

export interface IORecord {
  id: string;
  date: string;
  type: string;
  ref: string;
  party: string;
  subject: string;
}

export interface HandoverRecord {
  id: string;
  date: string;
  shift: string;
  relieved: string;
  relieving: string;
  running: string;
  permits: string;
  bat: string;
  notes: string;
}

export interface DailyLossDayRecord {
  f: Record<string, string>;
  i: Record<string, string>;
}

export interface MinMaxItemEntry {
  mx?: string;
  mxT?: string;
  mn?: string;
  mnT?: string;
}

export interface FaultRecord {
  id: string;
  date: string;
  equip: string;
  bay: string;
  fault: string;
  action: string;
  status: string;
  restored: string;
  oldSn: string;
  newSn: string;
  ref: string;
  remark: string;
}

export interface SubstationContactProfile {
  aeName: string;
  aePhone: string;
  controlRoomPhone: string;
}

export interface AttendanceStaffRow {
  id: string;
  name: string;
  cpfNo: string;
  designation: string;
  attendance: Record<string, string>;
  duty: Record<string, string>;
  nightShifts: Record<string, string>;
  leaveThisMonth: string;
  leaveBefore: string;
  leaveTotal: string;
  publicHolidays: string;
  remark: string;
  hideNightTotal?: boolean;
}

export interface MonthlyAttendanceSheet {
  ym: string;
  headerTitle: string;
  companyName: string;
  staff: AttendanceStaffRow[];
  declaration1: string;
  declaration2: string;
  shiftTimings: {
    A: string;
    B: string;
    C: string;
    G: string;
  };
  note: string;
}

export interface SubstationRecord {
  id: string;
  name: string;
  code: string;
  division: string;
  contactProfile?: SubstationContactProfile;
  switches: SwitchState;
  monthlySummary: MonthlySummaryRow[];
  lossHistory: LossHistoryRow[];
  nameplates: NameplateStore;
  trips: TripRecord[];
  energy: EnergyRecord[];
  loads: LoadRecord[];
  battery: BatteryRecord[];
  io: IORecord[];
  handovers: HandoverRecord[];
  dailyLosses: Record<string, DailyLossDayRecord>;
  lossMf: Record<string, number>;
  minmax: Record<string, Record<string, MinMaxItemEntry>>;
  faults: FaultRecord[];
  attendance: Record<string, MonthlyAttendanceSheet>;
}

export interface PortalStore {
  activeId: string;
  substations: Record<string, SubstationRecord>;
}
