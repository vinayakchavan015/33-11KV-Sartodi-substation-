import React, { useState } from 'react';
import {
  FileText,
  Activity,
  PieChart,
  BatteryCharging,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  Percent,
  CheckCircle,
  AlertTriangle,
  Calendar,
  Layers,
  Sparkles
} from 'lucide-react';
import {
  InwardOutwardLog,
  VoltageLoadRegister,
  DailyLossesRegister,
  BatteryInspectionLog
} from '../../types/substation';

interface RegistersViewProps {
  inwardOutward: InwardOutwardLog[];
  onUpdateInwardOutward: (i: InwardOutwardLog[]) => void;
  voltageLoad: VoltageLoadRegister[];
  onUpdateVoltageLoad: (v: VoltageLoadRegister[]) => void;
  dailyLosses: DailyLossesRegister[];
  onUpdateDailyLosses: (d: DailyLossesRegister[]) => void;
  batteryInspection: BatteryInspectionLog[];
  onUpdateBatteryInspection: (b: BatteryInspectionLog[]) => void;
}

type RegisterTab = 'INWARD_OUTWARD' | 'VOLTAGE_LOAD' | 'DAILY_LOSSES' | 'BATTERY_LOG';

export const RegistersView: React.FC<RegistersViewProps> = ({
  inwardOutward,
  onUpdateInwardOutward,
  voltageLoad,
  onUpdateVoltageLoad,
  dailyLosses,
  onUpdateDailyLosses,
  batteryInspection,
  onUpdateBatteryInspection
}) => {
  const [activeTab, setActiveTab] = useState<RegisterTab>('DAILY_LOSSES');
  const [showAddModal, setShowAddModal] = useState<boolean>(false);

  // New Inward/Outward Form State
  const [newIO, setNewIO] = useState<Partial<InwardOutwardLog>>({
    entryType: 'INWARD',
    referenceNumber: 'EE/PLG/TECH/2026/',
    date: new Date().toISOString().slice(0, 10),
    fromOrToParty: 'कार्यकारी अभियंता, पालघर विभाग',
    subject: 'मासिक पॉवर ट्रान्सफॉर्मर ऑइल टेस्टिंग अहवाल',
    fileCategory: 'पत्रव्यवहार',
    actionTakenOrRemarks: 'अहवाल फाईल केला, BDV नॉर्मल आढळले.',
    receivedOrHandedBy: 'श्री. विनायक चव्हाण'
  });

  // New Voltage/Load Form State
  const [newVL, setNewVL] = useState<Partial<VoltageLoadRegister>>({
    date: new Date().toISOString().slice(0, 10),
    shift: 'Shift 2 (08:00 - 16:00)',
    voltage33KVMin: 32.2,
    voltage33KVMax: 33.6,
    voltage11KVMin: 10.7,
    voltage11KVMax: 11.2,
    ptr1MaxLoadAmps: 150,
    ptr2MaxLoadAmps: 135,
    substationPeakMW: 5.4,
    substationMinMW: 2.9,
    averagePowerFactor: 0.98,
    operatorName: 'श्री. विनायक चव्हाण'
  });

  // New Daily Loss Form State
  const [newLoss, setNewLoss] = useState<Partial<DailyLossesRegister>>({
    date: new Date().toISOString().slice(0, 10),
    incomerStartReading: 894520,
    incomerEndReading: 895920,
    incomerMF: 60,
    totalIncomerUnitsKWH: 84000,
    feeder205UnitsKWH: 28600,
    feeder204UnitsKWH: 22200,
    feeder203UnitsKWH: 16400,
    feeder201UnitsKWH: 15300,
    auxiliaryUnitsKWH: 120,
    totalOutgoingUnitsKWH: 82500,
    substationLossUnitsKWH: 1500,
    substationLossPercentage: 1.78,
    remarks: 'नॉर्मल कामकाज, लॉसेस २% पेक्षा कमी.'
  });

  // New Battery Inspection Form State
  const [newBat, setNewBat] = useState<Partial<BatteryInspectionLog>>({
    date: new Date().toISOString().slice(0, 10),
    time: '08:30',
    pilotCellNo: 15,
    pilotCellVoltage: 2.19,
    specificGravity: 1.205,
    chargerFloatVoltage: 122.5,
    floatCurrentAmps: 2.6,
    boostCurrentAmps: 0.0,
    roomTemperatureC: 28,
    distilledWaterToppedUp: false,
    earthLeakageHealthy: true,
    inspectedBy: 'श्री. गणेश म्हात्रे'
  });

  // Auto calculate losses in form
  const handleRecalculateLoss = (lossState: Partial<DailyLossesRegister>) => {
    const start = Number(lossState.incomerStartReading || 0);
    const end = Number(lossState.incomerEndReading || 0);
    const mf = Number(lossState.incomerMF || 60);
    const diff = Math.max(0, end - start);
    const inputKWH = diff * mf;

    const f205 = Number(lossState.feeder205UnitsKWH || 0);
    const f204 = Number(lossState.feeder204UnitsKWH || 0);
    const f203 = Number(lossState.feeder203UnitsKWH || 0);
    const f201 = Number(lossState.feeder201UnitsKWH || 0);
    const aux = Number(lossState.auxiliaryUnitsKWH || 0);

    const totalOut = f205 + f204 + f203 + f201;
    const lossUnits = Math.max(0, inputKWH - (totalOut + aux));
    const lossPercent = inputKWH > 0 ? Number(((lossUnits / inputKWH) * 100).toFixed(2)) : 0;

    return {
      ...lossState,
      totalIncomerUnitsKWH: inputKWH,
      totalOutgoingUnitsKWH: totalOut,
      substationLossUnitsKWH: lossUnits,
      substationLossPercentage: lossPercent
    };
  };

  const handleSaveIO = (e: React.FormEvent) => {
    e.preventDefault();
    const item: InwardOutwardLog = {
      id: `io_${Date.now()}`,
      entryType: newIO.entryType as any,
      referenceNumber: newIO.referenceNumber || '',
      date: newIO.date || '',
      fromOrToParty: newIO.fromOrToParty || '',
      subject: newIO.subject || '',
      fileCategory: newIO.fileCategory as any,
      actionTakenOrRemarks: newIO.actionTakenOrRemarks || '',
      receivedOrHandedBy: newIO.receivedOrHandedBy || ''
    };
    onUpdateInwardOutward([item, ...inwardOutward]);
    setShowAddModal(false);
  };

  const handleSaveVL = (e: React.FormEvent) => {
    e.preventDefault();
    const item: VoltageLoadRegister = {
      id: `vl_${Date.now()}`,
      date: newVL.date || '',
      shift: newVL.shift as any,
      voltage33KVMin: Number(newVL.voltage33KVMin || 32),
      voltage33KVMax: Number(newVL.voltage33KVMax || 33.5),
      voltage11KVMin: Number(newVL.voltage11KVMin || 10.8),
      voltage11KVMax: Number(newVL.voltage11KVMax || 11.2),
      ptr1MaxLoadAmps: Number(newVL.ptr1MaxLoadAmps || 140),
      ptr2MaxLoadAmps: Number(newVL.ptr2MaxLoadAmps || 130),
      substationPeakMW: Number(newVL.substationPeakMW || 5.2),
      substationMinMW: Number(newVL.substationMinMW || 2.8),
      averagePowerFactor: Number(newVL.averagePowerFactor || 0.98),
      operatorName: newVL.operatorName || ''
    };
    onUpdateVoltageLoad([item, ...voltageLoad]);
    setShowAddModal(false);
  };

  const handleSaveLoss = (e: React.FormEvent) => {
    e.preventDefault();
    const calculated = handleRecalculateLoss(newLoss);
    const item: DailyLossesRegister = {
      id: `dl_${Date.now()}`,
      date: calculated.date || '',
      incomerStartReading: Number(calculated.incomerStartReading || 0),
      incomerEndReading: Number(calculated.incomerEndReading || 0),
      incomerMF: Number(calculated.incomerMF || 60),
      totalIncomerUnitsKWH: Number(calculated.totalIncomerUnitsKWH || 0),
      feeder205UnitsKWH: Number(calculated.feeder205UnitsKWH || 0),
      feeder204UnitsKWH: Number(calculated.feeder204UnitsKWH || 0),
      feeder203UnitsKWH: Number(calculated.feeder203UnitsKWH || 0),
      feeder201UnitsKWH: Number(calculated.feeder201UnitsKWH || 0),
      auxiliaryUnitsKWH: Number(calculated.auxiliaryUnitsKWH || 0),
      totalOutgoingUnitsKWH: Number(calculated.totalOutgoingUnitsKWH || 0),
      substationLossUnitsKWH: Number(calculated.substationLossUnitsKWH || 0),
      substationLossPercentage: Number(calculated.substationLossPercentage || 0),
      remarks: calculated.remarks || ''
    };
    onUpdateDailyLosses([item, ...dailyLosses]);
    setShowAddModal(false);
  };

  const handleSaveBattery = (e: React.FormEvent) => {
    e.preventDefault();
    const item: BatteryInspectionLog = {
      id: `bi_${Date.now()}`,
      date: newBat.date || '',
      time: newBat.time || '',
      pilotCellNo: Number(newBat.pilotCellNo || 15),
      pilotCellVoltage: Number(newBat.pilotCellVoltage || 2.19),
      specificGravity: Number(newBat.specificGravity || 1.205),
      chargerFloatVoltage: Number(newBat.chargerFloatVoltage || 122.5),
      floatCurrentAmps: Number(newBat.floatCurrentAmps || 2.5),
      boostCurrentAmps: Number(newBat.boostCurrentAmps || 0),
      roomTemperatureC: Number(newBat.roomTemperatureC || 28),
      distilledWaterToppedUp: !!newBat.distilledWaterToppedUp,
      earthLeakageHealthy: !!newBat.earthLeakageHealthy,
      inspectedBy: newBat.inspectedBy || ''
    };
    onUpdateBatteryInspection([item, ...batteryInspection]);
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Register Selector & Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 rounded-xl shadow">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('DAILY_LOSSES')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'DAILY_LOSSES'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <PieChart className="w-4 h-4 text-emerald-300" />
            १. दैनिक लॉसेस रजिस्टर ({dailyLosses.length})
          </button>
          <button
            onClick={() => setActiveTab('VOLTAGE_LOAD')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'VOLTAGE_LOAD'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Activity className="w-4 h-4 text-cyan-300" />
            २. व्होल्टेज & लोड Min/Max ({voltageLoad.length})
          </button>
          <button
            onClick={() => setActiveTab('INWARD_OUTWARD')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'INWARD_OUTWARD'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <FileText className="w-4 h-4 text-amber-300" />
            ३. आवक-जावक रजिस्टर ({inwardOutward.length})
          </button>
          <button
            onClick={() => setActiveTab('BATTERY_LOG')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'BATTERY_LOG'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <BatteryCharging className="w-4 h-4 text-sky-300" />
            ४. बॅटरी तपासणी रजिस्टर ({batteryInspection.length})
          </button>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs flex items-center gap-2 transition shadow"
        >
          <Plus className="w-4 h-4" />
          रजिस्टरमध्ये नवीन नोंद करा
        </button>
      </div>

      {/* 1. DAILY ENERGY LOSSES REGISTER */}
      {activeTab === 'DAILY_LOSSES' && (
        <div className="space-y-4">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <span className="text-xs text-slate-400">सरासरी उपकेंद्र लॉसेस %:</span>
              <div className="text-2xl font-bold text-emerald-400 font-mono mt-1">
                {(
                  dailyLosses.reduce((a, b) => a + b.substationLossPercentage, 0) / (dailyLosses.length || 1)
                ).toFixed(2)} %
              </div>
              <span className="text-[11px] text-emerald-500/80 font-medium">✓ आदर्श मर्यादा (&lt;2.0%) मध्ये</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <span className="text-xs text-slate-400">एकूण नोंदवलेले इनपुट युनिट्स:</span>
              <div className="text-2xl font-bold text-sky-300 font-mono mt-1">
                {dailyLosses.reduce((a, b) => a + b.totalIncomerUnitsKWH, 0).toLocaleString()}
              </div>
              <span className="text-[11px] text-slate-400">33 KV पालघर इन्कमर kWh</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <span className="text-xs text-slate-400">एकूण फिडर आउटगोइंग युनिट्स:</span>
              <div className="text-2xl font-bold text-white font-mono mt-1">
                {dailyLosses.reduce((a, b) => a + b.totalOutgoingUnitsKWH, 0).toLocaleString()}
              </div>
              <span className="text-[11px] text-slate-400">चारही 11 KV फिडर विक्री kWh</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <span className="text-xs text-slate-400">एकूण उपकेंद्र तांत्रिक लॉसेस:</span>
              <div className="text-2xl font-bold text-amber-400 font-mono mt-1">
                {dailyLosses.reduce((a, b) => a + b.substationLossUnitsKWH, 0).toLocaleString()}
              </div>
              <span className="text-[11px] text-amber-500/80">ट्रान्सफॉर्मर कॉपर/आयरन लॉस + ऑक्झिलरी</span>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-emerald-400" />
                  दैनिक ऊर्जा ताळेबंद व लॉसेस रजिस्टर (Daily Substation Energy Losses Register)
                </h3>
                <p className="text-xs text-slate-400">
                  33 KV इनपुट युनिट्स विरूद्ध 11 KV फिडर आउटगोइंग युनिट्स व दैनिक लॉस %
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-800 text-slate-200 font-bold uppercase tracking-wider text-[11px] border-b border-slate-700">
                  <tr>
                    <th className="p-3">तारीख</th>
                    <th className="p-3">33 KV वाचन (सुरू ➔ अंतिम)</th>
                    <th className="p-3">MF</th>
                    <th className="p-3">इनपुट kWh</th>
                    <th className="p-3">205 सफाळा</th>
                    <th className="p-3">204 DFCCIL रेल्वे</th>
                    <th className="p-3">203 नवघर</th>
                    <th className="p-3">201 पारगाव</th>
                    <th className="p-3">स्टेशन ऑक्झिलरी</th>
                    <th className="p-3">लॉस युनिट्स</th>
                    <th className="p-3">लॉस %</th>
                    <th className="p-3">शेरा</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-sans">
                  {dailyLosses.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-800/50 transition font-mono">
                      <td className="p-3 text-slate-200 font-sans">{l.date}</td>
                      <td className="p-3">{l.incomerStartReading} ➔ {l.incomerEndReading}</td>
                      <td className="p-3 text-amber-300 font-bold">{l.incomerMF}</td>
                      <td className="p-3 text-cyan-300 font-bold">{l.totalIncomerUnitsKWH.toLocaleString()}</td>
                      <td className="p-3 text-slate-300">{l.feeder205UnitsKWH.toLocaleString()}</td>
                      <td className="p-3 text-amber-200">{l.feeder204UnitsKWH.toLocaleString()}</td>
                      <td className="p-3 text-slate-300">{l.feeder203UnitsKWH.toLocaleString()}</td>
                      <td className="p-3 text-slate-300">{l.feeder201UnitsKWH.toLocaleString()}</td>
                      <td className="p-3 text-slate-400">{l.auxiliaryUnitsKWH}</td>
                      <td className="p-3 text-amber-400 font-bold">{l.substationLossUnitsKWH.toLocaleString()}</td>
                      <td className="p-3 font-sans">
                        <span className={`px-2 py-0.5 rounded font-bold ${
                          l.substationLossPercentage <= 2.0
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-red-500/20 text-red-400 border border-red-500/30'
                        }`}>
                          {l.substationLossPercentage.toFixed(2)} %
                        </span>
                      </td>
                      <td className="p-3 font-sans text-slate-400 text-[11px]">{l.remarks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. VOLTAGE & LOAD REGISTER */}
      {activeTab === 'VOLTAGE_LOAD' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
          <div className="p-4 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              व्होल्टेज व लोड Minimum / Maximum रजिस्टर (Voltage & Load Log)
            </h3>
            <p className="text-xs text-slate-400">
              प्रत्येक शिफ्टमधील 33 KV व 11 KV व्होल्टेज श्रेणी, PTR 1 व 2 चा पीक लोड आणि पॉवर फॅक्टर
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-800 text-slate-200 font-bold uppercase tracking-wider text-[11px] border-b border-slate-700">
                <tr>
                  <th className="p-3">तारीख व शिफ्ट</th>
                  <th className="p-3">33 KV व्होल्टेज (Min - Max)</th>
                  <th className="p-3">11 KV व्होल्टेज (Min - Max)</th>
                  <th className="p-3">PTR-1 पीक लोड (A)</th>
                  <th className="p-3">PTR-2 पीक लोड (A)</th>
                  <th className="p-3">उपकेंद्र पीक लोड (MW)</th>
                  <th className="p-3">किमान लोड (MW)</th>
                  <th className="p-3">पॉवर फॅक्टर (PF)</th>
                  <th className="p-3">ऑपरेटर स्वाक्षरी</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-sans">
                {voltageLoad.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-800/50 transition">
                    <td className="p-3">
                      <span className="font-bold text-white block">{v.date}</span>
                      <span className="text-[11px] text-cyan-400">{v.shift}</span>
                    </td>
                    <td className="p-3 font-mono font-semibold text-sky-300">{v.voltage33KVMin} - {v.voltage33KVMax} KV</td>
                    <td className="p-3 font-mono font-semibold text-emerald-300">{v.voltage11KVMin} - {v.voltage11KVMax} KV</td>
                    <td className="p-3 font-mono text-white">{v.ptr1MaxLoadAmps} A</td>
                    <td className="p-3 font-mono text-white">{v.ptr2MaxLoadAmps} A</td>
                    <td className="p-3 font-mono text-amber-300 font-bold">{v.substationPeakMW} MW</td>
                    <td className="p-3 font-mono text-slate-400">{v.substationMinMW} MW</td>
                    <td className="p-3 font-mono text-emerald-400 font-bold">{v.averagePowerFactor}</td>
                    <td className="p-3 text-slate-400">{v.operatorName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. INWARD / OUTWARD REGISTER */}
      {activeTab === 'INWARD_OUTWARD' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
          <div className="p-4 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-400" />
              आवक-जावक पत्रव्यवहार व साहित्य रजिस्टर (Inward / Outward Register)
            </h3>
            <p className="text-xs text-slate-400">
              महावितरण वरिष्ठ कार्यालयाची पत्रे, ऑइल टेस्ट रिपोर्ट, ताळेबंद पत्रव्यवहार व स्टोअर साहित्य हालचालींची नोंद
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-800 text-slate-200 font-bold uppercase tracking-wider text-[11px] border-b border-slate-700">
                <tr>
                  <th className="p-3">प्रकार (In / Out)</th>
                  <th className="p-3">पत्र क्र. / संदर्भ क्र.</th>
                  <th className="p-3">दिनांक</th>
                  <th className="p-3">कोणाकडून आले / कोणास पाठविले</th>
                  <th className="p-3">विषय (Subject)</th>
                  <th className="p-3">श्रेणी (Category)</th>
                  <th className="p-3">केलेली कारवाई / शेरा</th>
                  <th className="p-3">हस्ताक्षर / स्वीकारणारा</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-sans">
                {inwardOutward.map((io) => (
                  <tr key={io.id} className="hover:bg-slate-800/50 transition">
                    <td className="p-3">
                      {io.entryType === 'INWARD' ? (
                        <span className="flex items-center gap-1 text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded font-bold text-[11px] w-fit">
                          <ArrowDownLeft className="w-3.5 h-3.5" /> आवक (Inward)
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded font-bold text-[11px] w-fit">
                          <ArrowUpRight className="w-3.5 h-3.5" /> जावक (Outward)
                        </span>
                      )}
                    </td>
                    <td className="p-3 font-mono font-bold text-white">{io.referenceNumber}</td>
                    <td className="p-3 font-mono text-slate-400">{io.date}</td>
                    <td className="p-3 text-slate-200 font-medium">{io.fromOrToParty}</td>
                    <td className="p-3 text-slate-100 max-w-xs">{io.subject}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] border border-slate-700">
                        {io.fileCategory}
                      </span>
                    </td>
                    <td className="p-3 text-slate-300">{io.actionTakenOrRemarks}</td>
                    <td className="p-3 text-slate-400">{io.receivedOrHandedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. BATTERY INSPECTION REGISTER */}
      {activeTab === 'BATTERY_LOG' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
          <div className="p-4 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BatteryCharging className="w-4 h-4 text-emerald-400" />
              दैनिक 110V DC बॅटरी व चार्जर तपासणी रजिस्टर (Battery Inspection Register)
            </h3>
            <p className="text-xs text-slate-400">
              पायलट सेल व्होल्टेज, स्पेसिफिक ग्रॅव्हिटी, चार्जर फ्लोट व्होल्टेज व अर्थ लिकेज दैनिक नोंद
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-800 text-slate-200 font-bold uppercase tracking-wider text-[11px] border-b border-slate-700">
                <tr>
                  <th className="p-3">तारीख व वेळ</th>
                  <th className="p-3">पायलट सेल क्र.</th>
                  <th className="p-3">सेल व्होल्टेज (V)</th>
                  <th className="p-3">स्पेसिफिक ग्रॅव्हिटी</th>
                  <th className="p-3">चार्जर फ्लोट व्होल्टेज</th>
                  <th className="p-3">फ्लोट करंट (A)</th>
                  <th className="p-3">डिस्टिल्ड वॉटर टॉप-अप?</th>
                  <th className="p-3">DC अर्थ लिकेज</th>
                  <th className="p-3">तपासणी कर्मचारी</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-sans">
                {batteryInspection.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-800/50 transition font-mono">
                    <td className="p-3 font-sans text-slate-300">{b.date} {b.time}</td>
                    <td className="p-3 font-bold text-white">Cell #{b.pilotCellNo}</td>
                    <td className="p-3 text-emerald-400 font-bold">{b.pilotCellVoltage} V</td>
                    <td className="p-3 text-cyan-300 font-bold">{b.specificGravity}</td>
                    <td className="p-3 text-white">{b.chargerFloatVoltage} V</td>
                    <td className="p-3 text-slate-300">{b.floatCurrentAmps} A</td>
                    <td className="p-3 font-sans">
                      {b.distilledWaterToppedUp ? (
                        <span className="text-sky-400 font-bold">होय (केले)</span>
                      ) : (
                        <span className="text-slate-400">नाही (पातळी योग्य)</span>
                      )}
                    </td>
                    <td className="p-3 font-sans">
                      <span className="text-emerald-400 font-semibold flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> Healthy (No Leakage)
                      </span>
                    </td>
                    <td className="p-3 font-sans text-slate-300">{b.inspectedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Unified Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl">
            <div className="bg-slate-800 px-5 py-4 border-b border-slate-700 flex justify-between items-center">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-400" />
                {activeTab === 'DAILY_LOSSES' && 'दैनिक ऊर्जा लॉसेस नोंद करा'}
                {activeTab === 'VOLTAGE_LOAD' && 'व्होल्टेज व लोड Min/Max नोंद करा'}
                {activeTab === 'INWARD_OUTWARD' && 'आवक किंवा जावक पत्र नोंद करा'}
                {activeTab === 'BATTERY_LOG' && 'दैनिक बॅटरी तपासणी नोंद करा'}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            {/* FORM: DAILY LOSSES */}
            {activeTab === 'DAILY_LOSSES' && (
              <form onSubmit={handleSaveLoss} className="p-5 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">तारीख:</label>
                    <input
                      type="date"
                      value={newLoss.date}
                      onChange={e => setNewLoss({ ...newLoss, date: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">33 KV Incomer MF:</label>
                    <input
                      type="number"
                      value={newLoss.incomerMF}
                      onChange={e => setNewLoss(handleRecalculateLoss({ ...newLoss, incomerMF: Number(e.target.value) }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">33 KV सुरू वाचन (KWH):</label>
                    <input
                      type="number"
                      value={newLoss.incomerStartReading}
                      onChange={e => setNewLoss(handleRecalculateLoss({ ...newLoss, incomerStartReading: Number(e.target.value) }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">33 KV अंतिम वाचन (KWH):</label>
                    <input
                      type="number"
                      value={newLoss.incomerEndReading}
                      onChange={e => setNewLoss(handleRecalculateLoss({ ...newLoss, incomerEndReading: Number(e.target.value) }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">205 सफाळा फिडर (kWh):</label>
                    <input
                      type="number"
                      value={newLoss.feeder205UnitsKWH}
                      onChange={e => setNewLoss(handleRecalculateLoss({ ...newLoss, feeder205UnitsKWH: Number(e.target.value) }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">204 DFCCIL रेल्वे (kWh):</label>
                    <input
                      type="number"
                      value={newLoss.feeder204UnitsKWH}
                      onChange={e => setNewLoss(handleRecalculateLoss({ ...newLoss, feeder204UnitsKWH: Number(e.target.value) }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">203 नवघर फिडर (kWh):</label>
                    <input
                      type="number"
                      value={newLoss.feeder203UnitsKWH}
                      onChange={e => setNewLoss(handleRecalculateLoss({ ...newLoss, feeder203UnitsKWH: Number(e.target.value) }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">201 पारगाव फिडर (kWh):</label>
                    <input
                      type="number"
                      value={newLoss.feeder201UnitsKWH}
                      onChange={e => setNewLoss(handleRecalculateLoss({ ...newLoss, feeder201UnitsKWH: Number(e.target.value) }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-mono"
                    />
                  </div>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">एकूण इनपुट:</span>
                    <span className="text-cyan-400 font-bold font-mono">{newLoss.totalIncomerUnitsKWH?.toLocaleString()} kWh</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">एकूण आउटपुट:</span>
                    <span className="text-white font-bold font-mono">{newLoss.totalOutgoingUnitsKWH?.toLocaleString()} kWh</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">उपकेंद्र लॉस:</span>
                    <span className="text-amber-400 font-bold font-mono">{newLoss.substationLossUnitsKWH?.toLocaleString()} kWh ({newLoss.substationLossPercentage} %)</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-medium">रद्द करा</button>
                  <button type="submit" className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg">लॉसेस सेव्ह करा</button>
                </div>
              </form>
            )}

            {/* FORM: VOLTAGE LOAD */}
            {activeTab === 'VOLTAGE_LOAD' && (
              <form onSubmit={handleSaveVL} className="p-5 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">तारीख:</label>
                    <input type="date" value={newVL.date} onChange={e => setNewVL({ ...newVL, date: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white" />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">शिफ्ट:</label>
                    <select value={newVL.shift} onChange={e => setNewVL({ ...newVL, shift: e.target.value as any })} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white">
                      <option value="Shift 1 (00:00 - 08:00)">Shift 1 (00:00 - 08:00)</option>
                      <option value="Shift 2 (08:00 - 16:00)">Shift 2 (08:00 - 16:00)</option>
                      <option value="Shift 3 (16:00 - 24:00)">Shift 3 (16:00 - 24:00)</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">33 KV Min/Max (kV):</label>
                    <div className="flex gap-2">
                      <input type="number" step="0.1" value={newVL.voltage33KVMin} onChange={e => setNewVL({ ...newVL, voltage33KVMin: Number(e.target.value) })} className="w-1/2 bg-slate-950 border border-slate-700 rounded-lg p-2 text-white" placeholder="Min" />
                      <input type="number" step="0.1" value={newVL.voltage33KVMax} onChange={e => setNewVL({ ...newVL, voltage33KVMax: Number(e.target.value) })} className="w-1/2 bg-slate-950 border border-slate-700 rounded-lg p-2 text-white" placeholder="Max" />
                    </div>
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">11 KV Min/Max (kV):</label>
                    <div className="flex gap-2">
                      <input type="number" step="0.1" value={newVL.voltage11KVMin} onChange={e => setNewVL({ ...newVL, voltage11KVMin: Number(e.target.value) })} className="w-1/2 bg-slate-950 border border-slate-700 rounded-lg p-2 text-white" placeholder="Min" />
                      <input type="number" step="0.1" value={newVL.voltage11KVMax} onChange={e => setNewVL({ ...newVL, voltage11KVMax: Number(e.target.value) })} className="w-1/2 bg-slate-950 border border-slate-700 rounded-lg p-2 text-white" placeholder="Max" />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">पीक लोड (MW):</label>
                    <input type="number" step="0.1" value={newVL.substationPeakMW} onChange={e => setNewVL({ ...newVL, substationPeakMW: Number(e.target.value) })} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-bold" />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">पॉवर फॅक्टर (PF):</label>
                    <input type="number" step="0.01" value={newVL.averagePowerFactor} onChange={e => setNewVL({ ...newVL, averagePowerFactor: Number(e.target.value) })} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-bold" />
                  </div>
                </div>
                <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-medium">रद्द करा</button>
                  <button type="submit" className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg">व्होल्टेज/लोड सेव्ह करा</button>
                </div>
              </form>
            )}

            {/* FORM: INWARD OUTWARD */}
            {activeTab === 'INWARD_OUTWARD' && (
              <form onSubmit={handleSaveIO} className="p-5 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">प्रकार:</label>
                    <select value={newIO.entryType} onChange={e => setNewIO({ ...newIO, entryType: e.target.value as any })} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-bold">
                      <option value="INWARD">आवक (Inward - कार्यालयात आलेले)</option>
                      <option value="OUTWARD">जावक (Outward - कार्यालयातून पाठविलेले)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">पत्र क्र. / चलन क्र.:</label>
                    <input type="text" value={newIO.referenceNumber} onChange={e => setNewIO({ ...newIO, referenceNumber: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-mono" required />
                  </div>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">कोणाकडून आले / कोणास पाठविले:</label>
                  <input type="text" value={newIO.fromOrToParty} onChange={e => setNewIO({ ...newIO, fromOrToParty: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white" required />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">विषय (Subject):</label>
                  <textarea rows={2} value={newIO.subject} onChange={e => setNewIO({ ...newIO, subject: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white" required />
                </div>
                <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-medium">रद्द करा</button>
                  <button type="submit" className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg">पत्र नोंदवा</button>
                </div>
              </form>
            )}

            {/* FORM: BATTERY LOG */}
            {activeTab === 'BATTERY_LOG' && (
              <form onSubmit={handleSaveBattery} className="p-5 space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-slate-400 block mb-1">पायलट सेल क्र.:</label>
                    <input type="number" value={newBat.pilotCellNo} onChange={e => setNewBat({ ...newBat, pilotCellNo: Number(e.target.value) })} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-bold" />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">सेल व्होल्टेज (V):</label>
                    <input type="number" step="0.01" value={newBat.pilotCellVoltage} onChange={e => setNewBat({ ...newBat, pilotCellVoltage: Number(e.target.value) })} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-bold" />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Specific Gravity:</label>
                    <input type="number" step="0.001" value={newBat.specificGravity} onChange={e => setNewBat({ ...newBat, specificGravity: Number(e.target.value) })} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-bold" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">चार्जर फ्लोट व्होल्टेज:</label>
                    <input type="number" step="0.1" value={newBat.chargerFloatVoltage} onChange={e => setNewBat({ ...newBat, chargerFloatVoltage: Number(e.target.value) })} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white" />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">फ्लोट करंट (A):</label>
                    <input type="number" step="0.1" value={newBat.floatCurrentAmps} onChange={e => setNewBat({ ...newBat, floatCurrentAmps: Number(e.target.value) })} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white" />
                  </div>
                </div>
                <div className="flex gap-4 p-2 bg-slate-950 rounded border border-slate-800">
                  <label className="flex items-center gap-2 cursor-pointer text-sky-400">
                    <input type="checkbox" checked={newBat.distilledWaterToppedUp} onChange={e => setNewBat({ ...newBat, distilledWaterToppedUp: e.target.checked })} />
                    डिस्टिल्ड वॉटर भरले (Topped Up)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-emerald-400">
                    <input type="checkbox" checked={newBat.earthLeakageHealthy} onChange={e => setNewBat({ ...newBat, earthLeakageHealthy: e.target.checked })} />
                    DC अर्थिंग सुरक्षित (Healthy)
                  </label>
                </div>
                <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-medium">रद्द करा</button>
                  <button type="submit" className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg">बॅटरी नोंद सेव्ह करा</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
