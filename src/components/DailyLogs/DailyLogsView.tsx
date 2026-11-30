import React, { useState } from 'react';
import {
  AlertTriangle,
  PowerOff,
  ShieldCheck,
  Wrench,
  Clock,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Calendar,
  Zap,
  Users,
  FileText
} from 'lucide-react';
import {
  TrippingLog,
  HandTripLog,
  ShutdownLog,
  BreakdownLog,
  LoadSheddingLog
} from '../../types/substation';

interface DailyLogsViewProps {
  trippings: TrippingLog[];
  onUpdateTrippings: (t: TrippingLog[]) => void;
  handTrips: HandTripLog[];
  onUpdateHandTrips: (h: HandTripLog[]) => void;
  shutdowns: ShutdownLog[];
  onUpdateShutdowns: (s: ShutdownLog[]) => void;
  breakdowns: BreakdownLog[];
  onUpdateBreakdowns: (b: BreakdownLog[]) => void;
  loadSheddings: LoadSheddingLog[];
  onUpdateLoadSheddings: (l: LoadSheddingLog[]) => void;
  prefillTrip?: { feederName: string; bayNumber: string } | null;
  onClearPrefillTrip?: () => void;
}

type LogTab = 'TRIPPING' | 'HAND_TRIP' | 'SHUTDOWN' | 'BREAKDOWN' | 'LOAD_SHEDDING';

export const DailyLogsView: React.FC<DailyLogsViewProps> = ({
  trippings,
  onUpdateTrippings,
  handTrips,
  onUpdateHandTrips,
  shutdowns,
  onUpdateShutdowns,
  breakdowns,
  onUpdateBreakdowns,
  loadSheddings,
  onUpdateLoadSheddings,
  prefillTrip,
  onClearPrefillTrip
}) => {
  const [activeTab, setActiveTab] = useState<LogTab>(prefillTrip ? 'TRIPPING' : 'TRIPPING');
  const [showAddModal, setShowAddModal] = useState<boolean>(!!prefillTrip);

  // New Trip form state
  const [newTrip, setNewTrip] = useState<Partial<TrippingLog>>({
    dateTime: new Date().toISOString().slice(0, 16).replace('T', ' '),
    feederName: prefillTrip?.feederName || '11 KV सफाळा फिडर',
    bayNumber: prefillTrip?.bayNumber || '205',
    relayIndications: '50/51 Overcurrent & Earth Fault',
    faultCurrentR: 450,
    faultCurrentY: 120,
    faultCurrentB: 110,
    trippedTime: '14:20',
    restoredTime: '14:45',
    durationMinutes: 25,
    causeOfTrip: 'झाडाची फांदी तारांवर घासल्याने स्पार्किंग',
    substationAttendant: 'श्री. विनायक चव्हाण (क.अ.)',
    lineStaffInformed: 'श्री. पाटील (लाइन इन्स्पेक्टर)',
    actionTaken: 'लाईन पेट्रोलिंग करून क्लिअर केली व चार्ज केली.'
  });

  // New Shutdown / PTW form state
  const [newPTW, setNewPTW] = useState<Partial<ShutdownLog>>({
    ptwNumber: `PTW/SRT/${new Date().getFullYear()}/${new Date().getMonth() + 1}/${Math.floor(10 + Math.random() * 90)}`,
    date: new Date().toISOString().slice(0, 10),
    feederOrEquipment: '11 KV नवघर फिडर (203)',
    issuedToName: 'श्री. रमेश भोईर (वायरमन)',
    designation: 'Wireman / Staff',
    workDescription: 'पावसाळापूर्व झाडांच्या फांद्या छाटणे व पिन इन्सुलेटर तपासणी',
    permitIssueTime: '10:00',
    earthSwitchClosed: true,
    dangerBoardPlaced: true,
    permitReturnedTime: '12:00',
    totalDurationHours: 2.0,
    issuedByEngineer: 'श्री. विनायक चव्हाण (JE)',
    status: 'ISSUED'
  });

  // New Hand Trip form state
  const [newHandTrip, setNewHandTrip] = useState<Partial<HandTripLog>>({
    dateTime: new Date().toISOString().slice(0, 16).replace('T', ' '),
    feederName: '11 KV पारगाव फिडर',
    bayNumber: '201',
    reason: 'आऊटडोअर बस जंपरवर अचानक स्पार्किंग व धूर दिसल्याने तातडीने बंद केले',
    authorizedBy: 'श्री. विनायक चव्हाण (कनिष्ठ अभियंता)',
    handTrippedTime: '11:00',
    restoredTime: '11:20',
    durationMinutes: 20,
    operatorName: 'श्री. गणेश म्हात्रे'
  });

  // New Breakdown form state
  const [newBreakdown, setNewBreakdown] = useState<Partial<BreakdownLog>>({
    date: new Date().toISOString().slice(0, 10),
    feederName: '11 KV सफाळा फिडर',
    locationDetails: 'सफाळा रेल्वे क्रॉसिंग जवळ, पोल क्र. 52',
    breakdownType: 'Conductor Snapped',
    breakdownTime: '15:10',
    restorationTime: '18:30',
    totalOutageMinutes: 200,
    materialsUsed: '20 मीटर कंडक्टर, 2 PG क्लॅम्प, डिस्क इन्सुलेटर',
    restorationIncharge: 'श्री. के. एस. पाटील',
    reportedToDivision: true
  });

  // New Load Shedding form state
  const [newLoadShed, setNewLoadShed] = useState<Partial<LoadSheddingLog>>({
    date: new Date().toISOString().slice(0, 10),
    groupOrFeeder: '11 KV नवघर फिडर (ग्रुप बी)',
    instructionFrom: 'ALDC Vashi',
    startTime: '08:00',
    endTime: '10:00',
    durationMinutes: 120,
    loadRelievedMW: 2.1,
    remarks: 'ग्रीड फ्रिक्वेन्सी घटल्याने भारनियमन'
  });

  const handleSaveTrip = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: TrippingLog = {
      id: `trip_${Date.now()}`,
      dateTime: newTrip.dateTime || '',
      feederName: newTrip.feederName || '11 KV सफाळा फिडर',
      bayNumber: newTrip.bayNumber || '205',
      relayIndications: newTrip.relayIndications || 'O/C & E/F',
      faultCurrentR: Number(newTrip.faultCurrentR || 0),
      faultCurrentY: Number(newTrip.faultCurrentY || 0),
      faultCurrentB: Number(newTrip.faultCurrentB || 0),
      trippedTime: newTrip.trippedTime || '12:00',
      restoredTime: newTrip.restoredTime || '12:30',
      durationMinutes: Number(newTrip.durationMinutes || 30),
      causeOfTrip: newTrip.causeOfTrip || '',
      substationAttendant: newTrip.substationAttendant || '',
      lineStaffInformed: newTrip.lineStaffInformed || '',
      actionTaken: newTrip.actionTaken || ''
    };
    onUpdateTrippings([entry, ...trippings]);
    setShowAddModal(false);
    if (onClearPrefillTrip) onClearPrefillTrip();
  };

  const handleSavePTW = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: ShutdownLog = {
      id: `ptw_${Date.now()}`,
      ptwNumber: newPTW.ptwNumber || `PTW-${Date.now()}`,
      date: newPTW.date || '',
      feederOrEquipment: newPTW.feederOrEquipment || '',
      issuedToName: newPTW.issuedToName || '',
      designation: newPTW.designation || '',
      workDescription: newPTW.workDescription || '',
      permitIssueTime: newPTW.permitIssueTime || '10:00',
      earthSwitchClosed: !!newPTW.earthSwitchClosed,
      dangerBoardPlaced: !!newPTW.dangerBoardPlaced,
      permitReturnedTime: newPTW.permitReturnedTime || '12:00',
      totalDurationHours: Number(newPTW.totalDurationHours || 2),
      issuedByEngineer: newPTW.issuedByEngineer || '',
      status: 'ISSUED'
    };
    onUpdateShutdowns([entry, ...shutdowns]);
    setShowAddModal(false);
  };

  const handleSaveHandTrip = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: HandTripLog = {
      id: `ht_${Date.now()}`,
      dateTime: newHandTrip.dateTime || '',
      feederName: newHandTrip.feederName || '',
      bayNumber: newHandTrip.bayNumber || '',
      reason: newHandTrip.reason || '',
      authorizedBy: newHandTrip.authorizedBy || '',
      handTrippedTime: newHandTrip.handTrippedTime || '10:00',
      restoredTime: newHandTrip.restoredTime || '10:30',
      durationMinutes: Number(newHandTrip.durationMinutes || 30),
      operatorName: newHandTrip.operatorName || ''
    };
    onUpdateHandTrips([entry, ...handTrips]);
    setShowAddModal(false);
  };

  const handleSaveBreakdown = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: BreakdownLog = {
      id: `bd_${Date.now()}`,
      date: newBreakdown.date || '',
      feederName: newBreakdown.feederName || '',
      locationDetails: newBreakdown.locationDetails || '',
      breakdownType: newBreakdown.breakdownType as any || 'Conductor Snapped',
      breakdownTime: newBreakdown.breakdownTime || '12:00',
      restorationTime: newBreakdown.restorationTime || '15:00',
      totalOutageMinutes: Number(newBreakdown.totalOutageMinutes || 180),
      materialsUsed: newBreakdown.materialsUsed || '',
      restorationIncharge: newBreakdown.restorationIncharge || '',
      reportedToDivision: !!newBreakdown.reportedToDivision
    };
    onUpdateBreakdowns([entry, ...breakdowns]);
    setShowAddModal(false);
  };

  const handleSaveLoadShed = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: LoadSheddingLog = {
      id: `ls_${Date.now()}`,
      date: newLoadShed.date || '',
      groupOrFeeder: newLoadShed.groupOrFeeder || '',
      instructionFrom: newLoadShed.instructionFrom as any || 'ALDC Vashi',
      startTime: newLoadShed.startTime || '08:00',
      endTime: newLoadShed.endTime || '10:00',
      durationMinutes: Number(newLoadShed.durationMinutes || 120),
      loadRelievedMW: Number(newLoadShed.loadRelievedMW || 1.8),
      remarks: newLoadShed.remarks || ''
    };
    onUpdateLoadSheddings([entry, ...loadSheddings]);
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Controls & Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 rounded-xl shadow">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('TRIPPING')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'TRIPPING'
                ? 'bg-amber-500 text-slate-950 font-extrabold shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            १. ट्रिपिंग रजिस्टर ({trippings.length})
          </button>
          <button
            onClick={() => setActiveTab('HAND_TRIP')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'HAND_TRIP'
                ? 'bg-amber-500 text-slate-950 font-extrabold shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <PowerOff className="w-4 h-4" />
            २. हॅण्ड ट्रिप ({handTrips.length})
          </button>
          <button
            onClick={() => setActiveTab('SHUTDOWN')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'SHUTDOWN'
                ? 'bg-amber-500 text-slate-950 font-extrabold shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            ३. शटडाउन / PTW ({shutdowns.length})
          </button>
          <button
            onClick={() => setActiveTab('BREAKDOWN')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'BREAKDOWN'
                ? 'bg-amber-500 text-slate-950 font-extrabold shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Wrench className="w-4 h-4" />
            ४. ब्रेकडाउन रजिस्टर ({breakdowns.length})
          </button>
          <button
            onClick={() => setActiveTab('LOAD_SHEDDING')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'LOAD_SHEDDING'
                ? 'bg-amber-500 text-slate-950 font-extrabold shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Clock className="w-4 h-4" />
            ५. लोडशेडींग ({loadSheddings.length})
          </button>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs flex items-center gap-2 transition shadow"
        >
          <Plus className="w-4 h-4" />
          नवीन नोंद प्रविष्ट करा (Add Entry)
        </button>
      </div>

      {/* 1. TRIPPING REGISTER TABLE */}
      {activeTab === 'TRIPPING' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
          <div className="p-4 border-b border-slate-800 flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                दैनिक फिडर व ट्रान्सफॉर्मर ट्रिपिंग रजिस्टर (Tripping Log)
              </h3>
              <p className="text-xs text-slate-400">
                रिले इंडिकेशन्स, फॉल्ट करंट, ट्रिप कालावधी आणि दुरुस्ती अहवाल
              </p>
            </div>
            <span className="text-xs text-slate-400 font-mono">
              एकूण ट्रिपिंग वेळ: {trippings.reduce((a, b) => a + b.durationMinutes, 0)} मिनिटे
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-800 text-slate-200 font-bold uppercase tracking-wider text-[11px] border-b border-slate-700">
                <tr>
                  <th className="p-3">दिनांक व वेळ</th>
                  <th className="p-3">फिडर / बे क्र.</th>
                  <th className="p-3">रिले फ्लॅग (Indications)</th>
                  <th className="p-3">फॉल्ट करंट (R/Y/B)</th>
                  <th className="p-3">ट्रिप ➔ रिस्टोअर</th>
                  <th className="p-3">कालावधी</th>
                  <th className="p-3">ट्रिपिंगचे कारण</th>
                  <th className="p-3">लाईन कर्मचारी / अटेंडंट</th>
                  <th className="p-3">केलेली कारवाई</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-sans">
                {trippings.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-800/50 transition">
                    <td className="p-3 whitespace-nowrap font-mono text-slate-300">{t.dateTime}</td>
                    <td className="p-3">
                      <span className="font-bold text-white">{t.feederName}</span>
                      <span className="block text-[11px] text-cyan-400 font-mono">Bay: {t.bayNumber}</span>
                    </td>
                    <td className="p-3 text-amber-300 font-medium">{t.relayIndications}</td>
                    <td className="p-3 font-mono text-xs">
                      <span className="text-red-400">R:{t.faultCurrentR}A</span>{' '}
                      <span className="text-amber-300">Y:{t.faultCurrentY}A</span>{' '}
                      <span className="text-blue-400">B:{t.faultCurrentB}A</span>
                    </td>
                    <td className="p-3 font-mono whitespace-nowrap">
                      {t.trippedTime} ➔ {t.restoredTime}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                        {t.durationMinutes} मि.
                      </span>
                    </td>
                    <td className="p-3 text-slate-200 max-w-xs">{t.causeOfTrip}</td>
                    <td className="p-3 text-slate-400">
                      <div>{t.substationAttendant}</div>
                      <div className="text-[10px] text-slate-500">{t.lineStaffInformed}</div>
                    </td>
                    <td className="p-3 text-emerald-400">{t.actionTaken}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. HAND TRIP TABLE */}
      {activeTab === 'HAND_TRIP' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
          <div className="p-4 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <PowerOff className="w-4 h-4 text-amber-400" />
              हॅण्ड ट्रिप रजिस्टर (Hand Trip Log)
            </h3>
            <p className="text-xs text-slate-400">
              आपत्कालीन सुरक्षिततेसाठी ऑपरेटर किंवा अभियंत्यांच्या आदेशानुसार हाताने बंद केलेले ब्रेकर
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-800 text-slate-200 font-bold uppercase tracking-wider text-[11px] border-b border-slate-700">
                <tr>
                  <th className="p-3">तारीख व वेळ</th>
                  <th className="p-3">फिडर / बे</th>
                  <th className="p-3">हॅण्ड ट्रिप करण्याचे कारण</th>
                  <th className="p-3">आदेश देणारे अधिकारी</th>
                  <th className="p-3">वेळ (बंद ➔ चालू)</th>
                  <th className="p-3">कालावधी</th>
                  <th className="p-3">ऑपरेटर स्वाक्षरी/नाव</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-sans">
                {handTrips.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-800/50 transition">
                    <td className="p-3 font-mono">{h.dateTime}</td>
                    <td className="p-3 font-bold text-white">{h.feederName} ({h.bayNumber})</td>
                    <td className="p-3 text-slate-200">{h.reason}</td>
                    <td className="p-3 text-cyan-400 font-medium">{h.authorizedBy}</td>
                    <td className="p-3 font-mono">{h.handTrippedTime} ➔ {h.restoredTime}</td>
                    <td className="p-3"><span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-bold">{h.durationMinutes} मि.</span></td>
                    <td className="p-3 text-slate-400">{h.operatorName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. SHUTDOWN / PTW TABLE */}
      {activeTab === 'SHUTDOWN' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
          <div className="p-4 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              शटडाउन व लाईन क्लिअरन्स रजिस्टर (Permit To Work - PTW Log)
            </h3>
            <p className="text-xs text-slate-400">
              पावसाळापूर्व देखभाल, पोल रोवणे व दुरुस्ती कामांसाठी जारी केलेले परमिट
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-800 text-slate-200 font-bold uppercase tracking-wider text-[11px] border-b border-slate-700">
                <tr>
                  <th className="p-3">PTW क्र. व दिनांक</th>
                  <th className="p-3">फिडर / उपकरण</th>
                  <th className="p-3">परमिट कोणास दिले</th>
                  <th className="p-3">कामाचे स्वरूप</th>
                  <th className="p-3">सुरक्षा (अर्थिंग / डेंजर बोर्ड)</th>
                  <th className="p-3">वेळ (इश्यू ➔ रद्द)</th>
                  <th className="p-3">एकूण तास</th>
                  <th className="p-3">इश्यू करणारे अभियंता</th>
                  <th className="p-3">स्थिती</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-sans">
                {shutdowns.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-800/50 transition">
                    <td className="p-3">
                      <span className="font-mono text-cyan-400 font-bold">{s.ptwNumber}</span>
                      <span className="block text-[11px] text-slate-400">{s.date}</span>
                    </td>
                    <td className="p-3 font-bold text-white">{s.feederOrEquipment}</td>
                    <td className="p-3 text-slate-200">
                      <div>{s.issuedToName}</div>
                      <div className="text-[10px] text-slate-400">{s.designation}</div>
                    </td>
                    <td className="p-3 text-slate-300 max-w-xs">{s.workDescription}</td>
                    <td className="p-3">
                      <span className="flex items-center gap-1 text-emerald-400 text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> अर्थ स्विच बंद
                      </span>
                      <span className="flex items-center gap-1 text-emerald-400 text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> डेंजर बोर्ड लाविला
                      </span>
                    </td>
                    <td className="p-3 font-mono">{s.permitIssueTime} ➔ {s.permitReturnedTime}</td>
                    <td className="p-3 font-bold text-white">{s.totalDurationHours} तास</td>
                    <td className="p-3 text-slate-300">{s.issuedByEngineer}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[11px]">
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. BREAKDOWN TABLE */}
      {activeTab === 'BREAKDOWN' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
          <div className="p-4 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Wrench className="w-4 h-4 text-red-400" />
              ब्रेकडाउन रजिस्टर (Line Breakdown Log)
            </h3>
            <p className="text-xs text-slate-400">
              कंडक्टर तुटणे, इन्सुलेटर पंचर, जंपर कट व इतर मोठ्या बिघाडांची नोंद
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-800 text-slate-200 font-bold uppercase tracking-wider text-[11px] border-b border-slate-700">
                <tr>
                  <th className="p-3">दिनांक</th>
                  <th className="p-3">फिडरचे नाव</th>
                  <th className="p-3">घटना स्थळ (Location)</th>
                  <th className="p-3">बिघाडाचा प्रकार</th>
                  <th className="p-3">बिघाड वेळ ➔ रिस्टोर</th>
                  <th className="p-3">एकूण वेळ</th>
                  <th className="p-3">वापरलेले साहित्य</th>
                  <th className="p-3">दुरुस्ती प्रमुख</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-sans">
                {breakdowns.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-800/50 transition">
                    <td className="p-3 font-mono text-slate-400">{b.date}</td>
                    <td className="p-3 font-bold text-white">{b.feederName}</td>
                    <td className="p-3 text-slate-300">{b.locationDetails}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 font-semibold text-[11px]">
                        {b.breakdownType}
                      </span>
                    </td>
                    <td className="p-3 font-mono">{b.breakdownTime} ➔ {b.restorationTime}</td>
                    <td className="p-3 font-bold text-amber-300">{b.totalOutageMinutes} मि. ({(b.totalOutageMinutes / 60).toFixed(1)} तास)</td>
                    <td className="p-3 text-slate-300">{b.materialsUsed}</td>
                    <td className="p-3 text-cyan-400">{b.restorationIncharge}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. LOAD SHEDDING TABLE */}
      {activeTab === 'LOAD_SHEDDING' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
          <div className="p-4 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" />
              लोडशेडींग रजिस्टर (Load Shedding Log)
            </h3>
            <p className="text-xs text-slate-400">
              SLDC / ALDC / मंडळ कार्यालयाच्या आदेशानुसार केलेले भारनियमन
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-800 text-slate-200 font-bold uppercase tracking-wider text-[11px] border-b border-slate-700">
                <tr>
                  <th className="p-3">दिनांक</th>
                  <th className="p-3">फिडर / ग्रुप</th>
                  <th className="p-3">कोणाचे आदेश</th>
                  <th className="p-3">सुरू वेळ ➔ बंद वेळ</th>
                  <th className="p-3">कालावधी</th>
                  <th className="p-3">कमी केलेला लोड (MW)</th>
                  <th className="p-3">शेरा / कारण</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-sans">
                {loadSheddings.map((ls) => (
                  <tr key={ls.id} className="hover:bg-slate-800/50 transition">
                    <td className="p-3 font-mono text-slate-400">{ls.date}</td>
                    <td className="p-3 font-bold text-white">{ls.groupOrFeeder}</td>
                    <td className="p-3 text-cyan-400 font-semibold">{ls.instructionFrom}</td>
                    <td className="p-3 font-mono">{ls.startTime} ➔ {ls.endTime}</td>
                    <td className="p-3 font-bold text-amber-300">{ls.durationMinutes} मिनिटे</td>
                    <td className="p-3 text-emerald-400 font-bold">{ls.loadRelievedMW} MW</td>
                    <td className="p-3 text-slate-300">{ls.remarks}</td>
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
                {activeTab === 'TRIPPING' && 'नवीन ट्रिपिंग नोंद करा'}
                {activeTab === 'HAND_TRIP' && 'नवीन हॅण्ड ट्रिप नोंद करा'}
                {activeTab === 'SHUTDOWN' && 'नवीन शटडाउन (PTW) परमिट नोंद करा'}
                {activeTab === 'BREAKDOWN' && 'नवीन ब्रेकडाउन बिघाड नोंद करा'}
                {activeTab === 'LOAD_SHEDDING' && 'नवीन लोडशेडींग नोंद करा'}
              </h3>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  if (onClearPrefillTrip) onClearPrefillTrip();
                }}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* FORM: TRIPPING */}
            {activeTab === 'TRIPPING' && (
              <form onSubmit={handleSaveTrip} className="p-5 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">दिनांक व वेळ:</label>
                    <input
                      type="text"
                      value={newTrip.dateTime}
                      onChange={e => setNewTrip({ ...newTrip, dateTime: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">फिडर निवडा:</label>
                    <select
                      value={newTrip.feederName}
                      onChange={e => {
                        const val = e.target.value;
                        let bay = '205';
                        if (val.includes('204') || val.includes('DFCCIL')) bay = '204';
                        else if (val.includes('201') || val.includes('पारगाव')) bay = '201';
                        else if (val.includes('203') || val.includes('नवघर')) bay = '203';
                        setNewTrip({ ...newTrip, feederName: val, bayNumber: bay });
                      }}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    >
                      <option value="11 KV सफाळा फिडर">11 KV सफाळा फिडर (205)</option>
                      <option value="11 KV DFCCIL RAILWAY EXPRESS FEEDER">11 KV DFCCIL RAILWAY EXPRESS (204)</option>
                      <option value="11 KV पारगाव फिडर">11 KV पारगाव फिडर (201)</option>
                      <option value="11 KV नवघर फिडर">11 KV नवघर फिडर (203)</option>
                      <option value="33 KV मेन इन्कमर (पालघर)">33 KV मेन इन्कमर (पालघर)</option>
                      <option value="33 KV PTR-1 HV">33 KV PTR-1 HV</option>
                      <option value="33 KV PTR-2 HV">33 KV PTR-2 HV</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">रिले इंडिकेशन्स (Relay Flags):</label>
                  <input
                    type="text"
                    value={newTrip.relayIndications}
                    onChange={e => setNewTrip({ ...newTrip, relayIndications: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    placeholder="उदा. 50/51 Overcurrent & Earth Fault, 86 Master Trip"
                    required
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-red-400 block mb-1">R-Phase फॉल्ट (A):</label>
                    <input
                      type="number"
                      value={newTrip.faultCurrentR}
                      onChange={e => setNewTrip({ ...newTrip, faultCurrentR: Number(e.target.value) })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-amber-300 block mb-1">Y-Phase फॉल्ट (A):</label>
                    <input
                      type="number"
                      value={newTrip.faultCurrentY}
                      onChange={e => setNewTrip({ ...newTrip, faultCurrentY: Number(e.target.value) })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-blue-400 block mb-1">B-Phase फॉल्ट (A):</label>
                    <input
                      type="number"
                      value={newTrip.faultCurrentB}
                      onChange={e => setNewTrip({ ...newTrip, faultCurrentB: Number(e.target.value) })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-slate-400 block mb-1">ट्रिप वेळ:</label>
                    <input
                      type="text"
                      value={newTrip.trippedTime}
                      onChange={e => setNewTrip({ ...newTrip, trippedTime: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">चार्ज/रिस्टोअर वेळ:</label>
                    <input
                      type="text"
                      value={newTrip.restoredTime}
                      onChange={e => setNewTrip({ ...newTrip, restoredTime: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">कालावधी (मिनिटे):</label>
                    <input
                      type="number"
                      value={newTrip.durationMinutes}
                      onChange={e => setNewTrip({ ...newTrip, durationMinutes: Number(e.target.value) })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">ट्रिपिंगचे कारण:</label>
                  <input
                    type="text"
                    value={newTrip.causeOfTrip}
                    onChange={e => setNewTrip({ ...newTrip, causeOfTrip: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">अटेंडंट / ऑपरेटर नाव:</label>
                    <input
                      type="text"
                      value={newTrip.substationAttendant}
                      onChange={e => setNewTrip({ ...newTrip, substationAttendant: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">लाईन कर्मचारी कळवले:</label>
                    <input
                      type="text"
                      value={newTrip.lineStaffInformed}
                      onChange={e => setNewTrip({ ...newTrip, lineStaffInformed: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-medium"
                  >
                    रद्द करा
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg"
                  >
                    ट्रिपिंग सेव्ह करा
                  </button>
                </div>
              </form>
            )}

            {/* FORM: SHUTDOWN / PTW */}
            {activeTab === 'SHUTDOWN' && (
              <form onSubmit={handleSavePTW} className="p-5 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">PTW क्रमांक:</label>
                    <input
                      type="text"
                      value={newPTW.ptwNumber}
                      onChange={e => setNewPTW({ ...newPTW, ptwNumber: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">तारीख:</label>
                    <input
                      type="date"
                      value={newPTW.date}
                      onChange={e => setNewPTW({ ...newPTW, date: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">फिडर / उपकरण:</label>
                  <input
                    type="text"
                    value={newPTW.feederOrEquipment}
                    onChange={e => setNewPTW({ ...newPTW, feederOrEquipment: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">परमिट कोणास दिले:</label>
                    <input
                      type="text"
                      value={newPTW.issuedToName}
                      onChange={e => setNewPTW({ ...newPTW, issuedToName: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                      placeholder="उदा. श्री. पाटील (लाईन इन्स्पेक्टर)"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">पदनाम (Designation):</label>
                    <input
                      type="text"
                      value={newPTW.designation}
                      onChange={e => setNewPTW({ ...newPTW, designation: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">कामाचे स्वरूप (Work Description):</label>
                  <textarea
                    rows={2}
                    value={newPTW.workDescription}
                    onChange={e => setNewPTW({ ...newPTW, workDescription: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                  />
                </div>

                <div className="flex gap-4 p-2 bg-slate-950 rounded border border-slate-800">
                  <label className="flex items-center gap-2 cursor-pointer text-emerald-400">
                    <input
                      type="checkbox"
                      checked={newPTW.earthSwitchClosed}
                      onChange={e => setNewPTW({ ...newPTW, earthSwitchClosed: e.target.checked })}
                    />
                    अर्थ स्विच क्लोज केला (Grounding)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-amber-400">
                    <input
                      type="checkbox"
                      checked={newPTW.dangerBoardPlaced}
                      onChange={e => setNewPTW({ ...newPTW, dangerBoardPlaced: e.target.checked })}
                    />
                    डेंजर बोर्ड टांगला
                  </label>
                </div>

                <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-medium"
                  >
                    रद्द करा
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg"
                  >
                    परमिट (PTW) सेव्ह करा
                  </button>
                </div>
              </form>
            )}

            {/* FORM: HAND TRIP */}
            {activeTab === 'HAND_TRIP' && (
              <form onSubmit={handleSaveHandTrip} className="p-5 space-y-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">फिडर / बे क्र.:</label>
                  <input
                    type="text"
                    value={newHandTrip.feederName}
                    onChange={e => setNewHandTrip({ ...newHandTrip, feederName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    required
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">हॅण्ड ट्रिप करण्याचे कारण:</label>
                  <textarea
                    rows={2}
                    value={newHandTrip.reason}
                    onChange={e => setNewHandTrip({ ...newHandTrip, reason: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">आदेश देणारे अधिकारी:</label>
                    <input
                      type="text"
                      value={newHandTrip.authorizedBy}
                      onChange={e => setNewHandTrip({ ...newHandTrip, authorizedBy: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">कालावधी (मिनिटे):</label>
                    <input
                      type="number"
                      value={newHandTrip.durationMinutes}
                      onChange={e => setNewHandTrip({ ...newHandTrip, durationMinutes: Number(e.target.value) })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                </div>
                <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-medium">रद्द करा</button>
                  <button type="submit" className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg">हॅण्ड ट्रिप नोंदवा</button>
                </div>
              </form>
            )}

            {/* FORM: BREAKDOWN */}
            {activeTab === 'BREAKDOWN' && (
              <form onSubmit={handleSaveBreakdown} className="p-5 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">फिडर:</label>
                    <input
                      type="text"
                      value={newBreakdown.feederName}
                      onChange={e => setNewBreakdown({ ...newBreakdown, feederName: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">बिघाड प्रकार:</label>
                    <select
                      value={newBreakdown.breakdownType}
                      onChange={e => setNewBreakdown({ ...newBreakdown, breakdownType: e.target.value as any })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    >
                      <option value="Conductor Snapped">कंडक्टर तुटला (Conductor Snapped)</option>
                      <option value="Insulator Puncture">इन्सुलेटर पंचर (Insulator Puncture)</option>
                      <option value="Jumper Cut">जंपर कट (Jumper Cut)</option>
                      <option value="Transformer Burnt">ट्रान्सफॉर्मर बिघाड</option>
                      <option value="Cable Burst">केबल बर्स्ट</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">स्थान (Location / Pole No):</label>
                  <input
                    type="text"
                    value={newBreakdown.locationDetails}
                    onChange={e => setNewBreakdown({ ...newBreakdown, locationDetails: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    required
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">वापरलेले साहित्य:</label>
                  <input
                    type="text"
                    value={newBreakdown.materialsUsed}
                    onChange={e => setNewBreakdown({ ...newBreakdown, materialsUsed: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                  />
                </div>
                <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-medium">रद्द करा</button>
                  <button type="submit" className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg">ब्रेकडाउन सेव्ह करा</button>
                </div>
              </form>
            )}

            {/* FORM: LOAD SHEDDING */}
            {activeTab === 'LOAD_SHEDDING' && (
              <form onSubmit={handleSaveLoadShed} className="p-5 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">फिडर / ग्रुप:</label>
                    <input
                      type="text"
                      value={newLoadShed.groupOrFeeder}
                      onChange={e => setNewLoadShed({ ...newLoadShed, groupOrFeeder: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">आदेश स्त्रोत:</label>
                    <select
                      value={newLoadShed.instructionFrom}
                      onChange={e => setNewLoadShed({ ...newLoadShed, instructionFrom: e.target.value as any })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    >
                      <option value="ALDC Vashi">ALDC Vashi</option>
                      <option value="SLDC Kalwa">SLDC Kalwa</option>
                      <option value="Division Office Palghar">Division Office Palghar</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-slate-400 block mb-1">सुरू वेळ:</label>
                    <input
                      type="text"
                      value={newLoadShed.startTime}
                      onChange={e => setNewLoadShed({ ...newLoadShed, startTime: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">बंद वेळ:</label>
                    <input
                      type="text"
                      value={newLoadShed.endTime}
                      onChange={e => setNewLoadShed({ ...newLoadShed, endTime: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">कमी लोड (MW):</label>
                    <input
                      type="number"
                      step="0.1"
                      value={newLoadShed.loadRelievedMW}
                      onChange={e => setNewLoadShed({ ...newLoadShed, loadRelievedMW: Number(e.target.value) })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                </div>
                <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-medium">रद्द करा</button>
                  <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg">लोडशेडींग सेव्ह करा</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
