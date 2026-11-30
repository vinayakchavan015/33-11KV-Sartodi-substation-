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

import {
  INITIAL_SUBSTATION,
  INITIAL_TRANSFORMERS,
  INITIAL_CTS,
  INITIAL_PTS,
  INITIAL_VCBS,
  INITIAL_BATTERY,
  INITIAL_PANELS,
  INITIAL_METERS,
  INITIAL_TRIPPINGS,
  INITIAL_HAND_TRIPS,
  INITIAL_SHUTDOWNS,
  INITIAL_BREAKDOWNS,
  INITIAL_LOAD_SHEDDINGS,
  INITIAL_INWARD_OUTWARD,
  INITIAL_VOLTAGE_LOAD,
  INITIAL_DAILY_LOSSES,
  INITIAL_BATTERY_INSPECTION,
  INITIAL_SLD_STATE
} from '../data/initialSubstationData';

const STORAGE_KEYS = {
  SUBSTATION: 'msedcl_substation_info_v1',
  TRANSFORMERS: 'msedcl_transformers_v1',
  CTS: 'msedcl_cts_v1',
  PTS: 'msedcl_pts_v1',
  VCBS: 'msedcl_vcbs_v1',
  BATTERY: 'msedcl_battery_v1',
  PANELS: 'msedcl_panels_v1',
  METERS: 'msedcl_meters_v1',
  TRIPPINGS: 'msedcl_trippings_v1',
  HAND_TRIPS: 'msedcl_hand_trips_v1',
  SHUTDOWNS: 'msedcl_shutdowns_v1',
  BREAKDOWNS: 'msedcl_breakdowns_v1',
  LOAD_SHEDDINGS: 'msedcl_load_sheddings_v1',
  INWARD_OUTWARD: 'msedcl_inward_outward_v1',
  VOLTAGE_LOAD: 'msedcl_voltage_load_v1',
  DAILY_LOSSES: 'msedcl_daily_losses_v1',
  BATTERY_INSPECTION: 'msedcl_battery_inspection_v1',
  SLD_STATE: 'msedcl_sld_state_v1'
};

function getStoredItem<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(key);
    if (item) {
      return JSON.parse(item) as T;
    }
  } catch (e) {
    console.error(`Error loading ${key} from storage:`, e);
  }
  return defaultValue;
}

function setStoredItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Error saving ${key} to storage:`, e);
  }
}

export const SubstationStorage = {
  loadSubstation: () => getStoredItem<SubstationInfo>(STORAGE_KEYS.SUBSTATION, INITIAL_SUBSTATION),
  saveSubstation: (data: SubstationInfo) => setStoredItem(STORAGE_KEYS.SUBSTATION, data),

  loadTransformers: () => getStoredItem<TransformerDetails[]>(STORAGE_KEYS.TRANSFORMERS, INITIAL_TRANSFORMERS),
  saveTransformers: (data: TransformerDetails[]) => setStoredItem(STORAGE_KEYS.TRANSFORMERS, data),

  loadCTs: () => getStoredItem<CTDetails[]>(STORAGE_KEYS.CTS, INITIAL_CTS),
  saveCTs: (data: CTDetails[]) => setStoredItem(STORAGE_KEYS.CTS, data),

  loadPTs: () => getStoredItem<PTDetails[]>(STORAGE_KEYS.PTS, INITIAL_PTS),
  savePTs: (data: PTDetails[]) => setStoredItem(STORAGE_KEYS.PTS, data),

  loadVCBs: () => getStoredItem<VCBDetails[]>(STORAGE_KEYS.VCBS, INITIAL_VCBS),
  saveVCBs: (data: VCBDetails[]) => setStoredItem(STORAGE_KEYS.VCBS, data),

  loadBattery: () => getStoredItem<BatteryDetails>(STORAGE_KEYS.BATTERY, INITIAL_BATTERY),
  saveBattery: (data: BatteryDetails) => setStoredItem(STORAGE_KEYS.BATTERY, data),

  loadPanels: () => getStoredItem<PanelDetails[]>(STORAGE_KEYS.PANELS, INITIAL_PANELS),
  savePanels: (data: PanelDetails[]) => setStoredItem(STORAGE_KEYS.PANELS, data),

  loadMeters: () => getStoredItem<MeterDetails[]>(STORAGE_KEYS.METERS, INITIAL_METERS),
  saveMeters: (data: MeterDetails[]) => setStoredItem(STORAGE_KEYS.METERS, data),

  // Logs
  loadTrippings: () => getStoredItem<TrippingLog[]>(STORAGE_KEYS.TRIPPINGS, INITIAL_TRIPPINGS),
  saveTrippings: (data: TrippingLog[]) => setStoredItem(STORAGE_KEYS.TRIPPINGS, data),

  loadHandTrips: () => getStoredItem<HandTripLog[]>(STORAGE_KEYS.HAND_TRIPS, INITIAL_HAND_TRIPS),
  saveHandTrips: (data: HandTripLog[]) => setStoredItem(STORAGE_KEYS.HAND_TRIPS, data),

  loadShutdowns: () => getStoredItem<ShutdownLog[]>(STORAGE_KEYS.SHUTDOWNS, INITIAL_SHUTDOWNS),
  saveShutdowns: (data: ShutdownLog[]) => setStoredItem(STORAGE_KEYS.SHUTDOWNS, data),

  loadBreakdowns: () => getStoredItem<BreakdownLog[]>(STORAGE_KEYS.BREAKDOWNS, INITIAL_BREAKDOWNS),
  saveBreakdowns: (data: BreakdownLog[]) => setStoredItem(STORAGE_KEYS.BREAKDOWNS, data),

  loadLoadSheddings: () => getStoredItem<LoadSheddingLog[]>(STORAGE_KEYS.LOAD_SHEDDINGS, INITIAL_LOAD_SHEDDINGS),
  saveLoadSheddings: (data: LoadSheddingLog[]) => setStoredItem(STORAGE_KEYS.LOAD_SHEDDINGS, data),

  // Registers
  loadInwardOutward: () => getStoredItem<InwardOutwardLog[]>(STORAGE_KEYS.INWARD_OUTWARD, INITIAL_INWARD_OUTWARD),
  saveInwardOutward: (data: InwardOutwardLog[]) => setStoredItem(STORAGE_KEYS.INWARD_OUTWARD, data),

  loadVoltageLoad: () => getStoredItem<VoltageLoadRegister[]>(STORAGE_KEYS.VOLTAGE_LOAD, INITIAL_VOLTAGE_LOAD),
  saveVoltageLoad: (data: VoltageLoadRegister[]) => setStoredItem(STORAGE_KEYS.VOLTAGE_LOAD, data),

  loadDailyLosses: () => getStoredItem<DailyLossesRegister[]>(STORAGE_KEYS.DAILY_LOSSES, INITIAL_DAILY_LOSSES),
  saveDailyLosses: (data: DailyLossesRegister[]) => setStoredItem(STORAGE_KEYS.DAILY_LOSSES, data),

  loadBatteryInspection: () => getStoredItem<BatteryInspectionLog[]>(STORAGE_KEYS.BATTERY_INSPECTION, INITIAL_BATTERY_INSPECTION),
  saveBatteryInspection: (data: BatteryInspectionLog[]) => setStoredItem(STORAGE_KEYS.BATTERY_INSPECTION, data),

  // SLD state
  loadSLDState: () => getStoredItem<SLDNodeState>(STORAGE_KEYS.SLD_STATE, INITIAL_SLD_STATE),
  saveSLDState: (data: SLDNodeState) => setStoredItem(STORAGE_KEYS.SLD_STATE, data),

  resetToDefaults: () => {
    localStorage.clear();
    window.location.reload();
  },

  exportAllDataJSON: () => {
    const backup = {
      substation: SubstationStorage.loadSubstation(),
      transformers: SubstationStorage.loadTransformers(),
      cts: SubstationStorage.loadCTs(),
      pts: SubstationStorage.loadPTs(),
      vcbs: SubstationStorage.loadVCBs(),
      battery: SubstationStorage.loadBattery(),
      panels: SubstationStorage.loadPanels(),
      meters: SubstationStorage.loadMeters(),
      trippings: SubstationStorage.loadTrippings(),
      handTrips: SubstationStorage.loadHandTrips(),
      shutdowns: SubstationStorage.loadShutdowns(),
      breakdowns: SubstationStorage.loadBreakdowns(),
      loadSheddings: SubstationStorage.loadLoadSheddings(),
      inwardOutward: SubstationStorage.loadInwardOutward(),
      voltageLoad: SubstationStorage.loadVoltageLoad(),
      dailyLosses: SubstationStorage.loadDailyLosses(),
      batteryInspection: SubstationStorage.loadBatteryInspection(),
      exportedAt: new Date().toISOString()
    };
    return JSON.stringify(backup, null, 2);
  },

  importAllDataJSON: (jsonString: string) => {
    try {
      const data = JSON.parse(jsonString);
      if (data.substation) SubstationStorage.saveSubstation(data.substation);
      if (data.transformers) SubstationStorage.saveTransformers(data.transformers);
      if (data.cts) SubstationStorage.saveCTs(data.cts);
      if (data.pts) SubstationStorage.savePTs(data.pts);
      if (data.vcbs) SubstationStorage.saveVCBs(data.vcbs);
      if (data.battery) SubstationStorage.saveBattery(data.battery);
      if (data.panels) SubstationStorage.savePanels(data.panels);
      if (data.meters) SubstationStorage.saveMeters(data.meters);
      if (data.trippings) SubstationStorage.saveTrippings(data.trippings);
      if (data.handTrips) SubstationStorage.saveHandTrips(data.handTrips);
      if (data.shutdowns) SubstationStorage.saveShutdowns(data.shutdowns);
      if (data.breakdowns) SubstationStorage.saveBreakdowns(data.breakdowns);
      if (data.loadSheddings) SubstationStorage.saveLoadSheddings(data.loadSheddings);
      if (data.inwardOutward) SubstationStorage.saveInwardOutward(data.inwardOutward);
      if (data.voltageLoad) SubstationStorage.saveVoltageLoad(data.voltageLoad);
      if (data.dailyLosses) SubstationStorage.saveDailyLosses(data.dailyLosses);
      if (data.batteryInspection) SubstationStorage.saveBatteryInspection(data.batteryInspection);
      return true;
    } catch (e) {
      console.error('Import failed:', e);
      return false;
    }
  }
};
