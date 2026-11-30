import React, { useState } from 'react';
import {
  Layers,
  Cpu,
  Radio,
  Zap,
  Battery,
  Shield,
  Activity,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  AlertCircle,
  Search,
  SlidersHorizontal,
  Save,
  X
} from 'lucide-react';
import {
  TransformerDetails,
  CTDetails,
  PTDetails,
  VCBDetails,
  BatteryDetails,
  PanelDetails,
  MeterDetails
} from '../../types/substation';

interface EquipmentViewProps {
  transformers: TransformerDetails[];
  onUpdateTransformers: (t: TransformerDetails[]) => void;
  cts: CTDetails[];
  onUpdateCTs: (c: CTDetails[]) => void;
  pts: PTDetails[];
  onUpdatePTs: (p: PTDetails[]) => void;
  vcbs: VCBDetails[];
  onUpdateVCBs: (v: VCBDetails[]) => void;
  battery: BatteryDetails;
  onUpdateBattery: (b: BatteryDetails) => void;
  panels: PanelDetails[];
  onUpdatePanels: (p: PanelDetails[]) => void;
  meters: MeterDetails[];
  onUpdateMeters: (m: MeterDetails[]) => void;
}

type EquipmentTab = 'TRANSFORMERS' | 'CTS' | 'PTS' | 'VCBS' | 'BATTERY' | 'PANELS' | 'METERS';

export const EquipmentView: React.FC<EquipmentViewProps> = ({
  transformers,
  onUpdateTransformers,
  cts,
  onUpdateCTs,
  pts,
  onUpdatePTs,
  vcbs,
  onUpdateVCBs,
  battery,
  onUpdateBattery,
  panels,
  onUpdatePanels,
  meters,
  onUpdateMeters
}) => {
  const [activeTab, setActiveTab] = useState<EquipmentTab>('TRANSFORMERS');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingItem, setEditingItem] = useState<{ tab: EquipmentTab; data: any } | null>(null);

  return (
    <div className="space-y-6">
      {/* Tab Navigation for All 7 Equipment Categories */}
      <div className="bg-slate-900 border border-slate-800 p-2 rounded-xl flex items-center gap-1.5 overflow-x-auto shadow-lg">
        <button
          onClick={() => { setActiveTab('TRANSFORMERS'); setEditingItem(null); }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'TRANSFORMERS'
              ? 'bg-blue-600 text-white shadow'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Cpu className="w-4 h-4 text-cyan-400" />
          १. पॉवर ट्रान्सफॉर्मर ({transformers.length})
        </button>
        <button
          onClick={() => { setActiveTab('CTS'); setEditingItem(null); }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'CTS'
              ? 'bg-blue-600 text-white shadow'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Radio className="w-4 h-4 text-sky-400" />
          २. C.T. तपशील ({cts.length})
        </button>
        <button
          onClick={() => { setActiveTab('PTS'); setEditingItem(null); }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'PTS'
              ? 'bg-blue-600 text-white shadow'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Zap className="w-4 h-4 text-amber-400" />
          ३. P.T. तपशील ({pts.length})
        </button>
        <button
          onClick={() => { setActiveTab('VCBS'); setEditingItem(null); }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'VCBS'
              ? 'bg-blue-600 text-white shadow'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Activity className="w-4 h-4 text-red-400" />
          ४. VCB ब्रेकर ({vcbs.length})
        </button>
        <button
          onClick={() => { setActiveTab('BATTERY'); setEditingItem(null); }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'BATTERY'
              ? 'bg-blue-600 text-white shadow'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Battery className="w-4 h-4 text-emerald-400" />
          ५. बॅटरी व चार्जर (110V)
        </button>
        <button
          onClick={() => { setActiveTab('PANELS'); setEditingItem(null); }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'PANELS'
              ? 'bg-blue-600 text-white shadow'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Shield className="w-4 h-4 text-purple-400" />
          ६. C&R पॅनल ({panels.length})
        </button>
        <button
          onClick={() => { setActiveTab('METERS'); setEditingItem(null); }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
            activeTab === 'METERS'
              ? 'bg-blue-600 text-white shadow'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
          ७. मीटर डिटेल्स ({meters.length})
        </button>
      </div>

      {/* 1. TRANSFORMERS TAB */}
      {activeTab === 'TRANSFORMERS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Cpu className="w-5 h-5 text-cyan-400" />
                पॉवर ट्रान्सफॉर्मर तपशील (Power Transformers Master)
              </h3>
              <p className="text-xs text-slate-400">
                सरतोडी उपकेंद्रामध्ये 5 MVA चे 2 ट्रान्सफॉर्मर (PTR-1 व PTR-2) कार्यरत आहेत
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {transformers.map((tr) => (
              <div
                key={tr.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 hover:border-slate-700 transition shadow-lg"
              >
                <div className="flex items-start justify-between border-b border-slate-800 pb-3">
                  <div>
                    <h4 className="text-sm font-bold text-cyan-300">{tr.name}</h4>
                    <span className="text-xs text-slate-400 font-mono">Sr No: {tr.serialNumber}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    {tr.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div><span className="text-slate-400">क्षमता:</span> <span className="font-bold text-white">{tr.capacityMVA} MVA</span></div>
                  <div><span className="text-slate-400">व्होल्टेज रेशो:</span> <span className="font-bold text-white">{tr.voltageRatio}</span></div>
                  <div><span className="text-slate-400">मेक (Make):</span> <span className="text-slate-200">{tr.make}</span></div>
                  <div><span className="text-slate-400">उत्पादन वर्ष:</span> <span className="text-slate-200">{tr.yearOfMfg}</span></div>
                  <div><span className="text-slate-400">व्हेक्टर ग्रुप:</span> <span className="text-slate-200">{tr.vectorGroup}</span></div>
                  <div><span className="text-slate-400">% Impedance:</span> <span className="text-slate-200">{tr.impedancePercent}%</span></div>
                  <div><span className="text-slate-400">HV / LV करंट:</span> <span className="text-slate-200">{tr.hvCurrentRating}A / {tr.lvCurrentRating}A</span></div>
                  <div><span className="text-slate-400">ऑइल क्षमता:</span> <span className="text-slate-200">{tr.oilCapacityLiters} लिटर</span></div>
                  <div><span className="text-slate-400">ऑइल BDV:</span> <span className="font-bold text-emerald-400">{tr.oilBDVkV} kV</span></div>
                  <div><span className="text-slate-400">टॅप पोझिशन:</span> <span className="font-bold text-amber-400">Tap {tr.currentTap}</span></div>
                  <div><span className="text-slate-400">WTI / OTI:</span> <span className="text-slate-200">{tr.windingTempC}°C / {tr.oilTempC}°C</span></div>
                  <div><span className="text-slate-400">सिलिका जेल:</span> <span className="text-sky-300">{tr.silicaGelCondition}</span></div>
                </div>

                <div className="pt-2 border-t border-slate-800 flex justify-end gap-2">
                  <button
                    onClick={() => {
                      const newTap = prompt('नवीन टॅप पोझिशन प्रविष्ट करा (1 ते 17):', String(tr.currentTap));
                      if (newTap && !isNaN(Number(newTap))) {
                        onUpdateTransformers(
                          transformers.map(t => t.id === tr.id ? { ...t, currentTap: Number(newTap) } : t)
                        );
                      }
                    }}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-semibold"
                  >
                    टॅप बदला
                  </button>
                  <button
                    onClick={() => {
                      const newBDV = prompt('नवीन ऑइल BDV व्हॅल्यू प्रविष्ट करा (kV):', String(tr.oilBDVkV));
                      if (newBDV && !isNaN(Number(newBDV))) {
                        onUpdateTransformers(
                          transformers.map(t => t.id === tr.id ? { ...t, oilBDVkV: Number(newBDV) } : t)
                        );
                      }
                    }}
                    className="px-3 py-1.5 bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300 rounded text-xs font-semibold"
                  >
                    BDV अपडेट करा
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. CT DETAILS TAB */}
      {activeTab === 'CTS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Radio className="w-5 h-5 text-sky-400" />
                Current Transformer (C.T.) तपशील रजिस्टर
              </h3>
              <p className="text-xs text-slate-400">
                33 KV मेन लाईन, PTR HV, 11 KV इन्कमर व सर्व 11 KV फिडरसाठी स्वतंत्र C.T.
              </p>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-800/80 text-slate-200 font-bold uppercase tracking-wider text-[11px] border-b border-slate-700">
                  <tr>
                    <th className="p-3">स्थान (Location)</th>
                    <th className="p-3">व्होल्टेज ग्रेड</th>
                    <th className="p-3">रेशो (Ratio)</th>
                    <th className="p-3">मेक व सिरीयल नं.</th>
                    <th className="p-3">Core 1 (Metering)</th>
                    <th className="p-3">Core 2 (Protection)</th>
                    <th className="p-3">बर्डन (VA)</th>
                    <th className="p-3">चाचणी तारीख</th>
                    <th className="p-3">स्थिती</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-sans">
                  {cts.map((ct) => (
                    <tr key={ct.id} className="hover:bg-slate-800/50 transition">
                      <td className="p-3 font-semibold text-white">{ct.location}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded font-bold ${ct.voltageGradeKV === 33 ? 'bg-sky-500/20 text-sky-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                          {ct.voltageGradeKV} KV
                        </span>
                      </td>
                      <td className="p-3 font-mono text-amber-300 font-bold">{ct.ratio}</td>
                      <td className="p-3 text-slate-300">{ct.make} ({ct.serialNumber})</td>
                      <td className="p-3">{ct.accuracyClassCore1}</td>
                      <td className="p-3">{ct.accuracyClassCore2}</td>
                      <td className="p-3">{ct.burdenVA} VA</td>
                      <td className="p-3 text-slate-400">{ct.lastTestingDate}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-emerald-400 bg-emerald-500/10 font-medium">
                          {ct.healthinessStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. PT DETAILS TAB */}
      {activeTab === 'PTS' && (
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-400" />
              Potential Transformer (P.T.) तपशील रजिस्टर
            </h3>
            <p className="text-xs text-slate-400">
              33 KV लाईन PT, 33 KV बस PT (दोन्ही ट्रान्सफॉर्मरसाठी कॉमन) आणि 11 KV कॉमन बस PT
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {pts.map((pt) => (
              <div key={pt.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="border-b border-slate-800 pb-2">
                  <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider">
                    {pt.voltageGradeKV} KV P.T.
                  </span>
                  <h4 className="text-sm font-bold text-white">{pt.location}</h4>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between"><span className="text-slate-400">रेशो (Ratio):</span> <span className="font-mono text-amber-300 font-bold">{pt.ratio}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">मेक:</span> <span className="text-white">{pt.make}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">सिरीयल नं:</span> <span className="font-mono text-slate-300">{pt.serialNumber}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">अचूकता वर्ग:</span> <span className="text-white">{pt.accuracyClass}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">बर्डन:</span> <span className="text-white">{pt.burdenVA} VA</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">प्रकार:</span> <span className="text-white">{pt.type}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">फ्युज रेटिंग:</span> <span className="text-white">{pt.fuseRatingAmps} A</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">तपासणी दिनांक:</span> <span className="text-slate-400">{pt.lastTestingDate}</span></div>
                </div>

                <div className="pt-2 border-t border-slate-800">
                  <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5" />
                    स्थिती: {pt.healthinessStatus}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. VCB DETAILS TAB */}
      {activeTab === 'VCBS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-red-400" />
                Vacuum Circuit Breaker (VCB) ब्रेकर तपशील
              </h3>
              <p className="text-xs text-slate-400">
                PTR HV-1, HV-2, 11KV LV-1, LV-2 व सर्व 11 KV आउटगोइंग फिडर ब्रेकर
              </p>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-800 text-slate-200 font-bold uppercase tracking-wider text-[11px] border-b border-slate-700">
                  <tr>
                    <th className="p-3">बे क्र. / नाव</th>
                    <th className="p-3">व्होल्टेज</th>
                    <th className="p-3">मेक (Make) व मॉडेल</th>
                    <th className="p-3">रेटेड करंट</th>
                    <th className="p-3">ब्रेकिंग क्षमता</th>
                    <th className="p-3">ऑपरेशन मेकॅनिझम</th>
                    <th className="p-3">काउंटर</th>
                    <th className="p-3">वर्तमान स्थिती</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-sans">
                  {vcbs.map((vcb) => (
                    <tr key={vcb.id} className="hover:bg-slate-800/50 transition">
                      <td className="p-3">
                        <span className="font-bold text-white block">{vcb.bayName}</span>
                        {vcb.bayNumber && <span className="text-[11px] text-cyan-400 font-mono">Bay: {vcb.bayNumber}</span>}
                      </td>
                      <td className="p-3 font-semibold">{vcb.voltageGradeKV} KV</td>
                      <td className="p-3 text-slate-200">{vcb.make}</td>
                      <td className="p-3 font-semibold text-white">{vcb.ratedCurrentAmps} A</td>
                      <td className="p-3 text-slate-300">{vcb.breakingCapacityKA} kA</td>
                      <td className="p-3 text-slate-300">{vcb.operatingMechanism}</td>
                      <td className="p-3 font-mono text-amber-300 font-bold">{vcb.operationCounter}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded font-bold text-xs ${
                          vcb.status === 'CLOSED'
                            ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        }`}>
                          {vcb.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. BATTERY TAB */}
      {activeTab === 'BATTERY' && (
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Battery className="w-5 h-5 text-emerald-400" />
              110V DC उपकेंद्र बॅटरी बँक व चार्जर तपशील
            </h3>
            <p className="text-xs text-slate-400">
              संरक्षण रिले, VCB ट्रिप/क्लोज कॉईल्स आणि इंडिकेशनसाठी 110V DC सिस्टीम
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
              <h4 className="text-sm font-bold text-emerald-400 border-b border-slate-800 pb-2 flex items-center gap-2">
                <Battery className="w-4 h-4" />
                बॅटरी बँक तपशील (55 Cells Lead Acid)
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between"><span className="text-slate-400">बँक नाव:</span> <span className="font-semibold text-white">{battery.bankName}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">एकूण सेल्स:</span> <span className="font-bold text-white">{battery.totalCells} Cells (2V each)</span></div>
                <div className="flex justify-between"><span className="text-slate-400">प्रकार:</span> <span className="text-white">{battery.cellType}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">क्षमता:</span> <span className="font-bold text-white">{battery.capacityAh} Ah</span></div>
                <div className="flex justify-between"><span className="text-slate-400">बॅटरी मेक:</span> <span className="text-white">{battery.batteryMake}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">कमिशनिंग दिनांक:</span> <span className="text-slate-300">{battery.commissioningDate}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">पायलट सेल क्र.:</span> <span className="text-amber-300 font-bold">Cell #{battery.pilotCellNumber}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">पायलट सेल व्होल्टेज:</span> <span className="text-emerald-400 font-bold">{battery.pilotCellVoltage} V</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Specific Gravity:</span> <span className="text-cyan-400 font-bold">{battery.pilotCellSpecificGravity}</span></div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
              <h4 className="text-sm font-bold text-sky-400 border-b border-slate-800 pb-2 flex items-center gap-2">
                <Zap className="w-4 h-4" />
                बॅटरी चार्जर तपशील (Float-cum-Boost Charger)
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between"><span className="text-slate-400">चार्जर मेक:</span> <span className="font-semibold text-white">{battery.chargerMake}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">वर्तमान मोड:</span> <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">{battery.chargerMode} Mode</span></div>
                <div className="flex justify-between"><span className="text-slate-400">फ्लोट व्होल्टेज सेटिंग:</span> <span className="text-white font-bold">{battery.floatVoltageSetting} V</span></div>
                <div className="flex justify-between"><span className="text-slate-400">बूस्ट व्होल्टेज सेटिंग:</span> <span className="text-white font-bold">{battery.boostVoltageSetting} V</span></div>
                <div className="flex justify-between"><span className="text-slate-400">DC अर्थ लिकेज स्थिती:</span> <span className="text-emerald-400 font-bold">{battery.dcEarthLeakageStatus}</span></div>
              </div>

              <div className="pt-4 border-t border-slate-800">
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 text-[11px] text-slate-400">
                  💡 <span className="text-slate-300 font-semibold">नियम:</span> दररोज सकाळी पायलट सेलचे व्होल्टेज व हायड्रोमीटरने स्पेसिफिक ग्रॅव्हिटी तपासावी. डिस्टिल्ड वॉटर पातळी प्लेट्सच्या 10-15 मिमी वर असावी.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. PANELS TAB */}
      {activeTab === 'PANELS' && (
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-purple-400" />
              कंट्रोल व रिले पॅनल तपशील (C&R Panels)
            </h3>
            <p className="text-xs text-slate-400">
              33 KV व 11 KV फिडर संरक्षणासाठी न्यूमरिकल रिले व ॲनन्सिएटर सिस्टीम
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {panels.map((p) => (
              <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="border-b border-slate-800 pb-2">
                  <h4 className="text-sm font-bold text-white">{p.panelName}</h4>
                  <span className="text-xs text-slate-400">{p.make}</span>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-slate-400">न्यूमरिकल रिले:</span>
                    <span className="font-semibold text-purple-300 block">{p.numericalRelayModel}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">प्रोटेक्शन फंक्शन्स:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {p.protectionFunctions.map((fn, idx) => (
                        <span key={idx} className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300 border border-slate-700">
                          {fn}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex justify-between"><span className="text-slate-400">ॲनन्सिएटर विन्डोज:</span> <span className="text-white font-bold">{p.annunciatorWindowsCount} Windows</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">मास्टर ट्रिप (86) स्थिती:</span> <span className="text-emerald-400 font-semibold">{p.masterTripRelayStatus}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">DC फेल अलार्म:</span> <span className="text-emerald-400 font-semibold">{p.dcFailAlarmStatus}</span></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. METERS TAB */}
      {activeTab === 'METERS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-emerald-400" />
                एनर्जी मीटर डिटेल्स (TOD / ABT Tri-Vector Meters)
              </h3>
              <p className="text-xs text-slate-400">
                33 KV मेन इन्कमर व 11 KV आउटगोइंग फिडर्सचे एनर्जी मीटर्स
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {meters.map((meter) => (
              <div key={meter.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="border-b border-slate-800 pb-2">
                  <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">{meter.meterType}</span>
                  <h4 className="text-sm font-bold text-white">{meter.meterLocation}</h4>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between"><span className="text-slate-400">मेक:</span> <span className="text-white font-medium">{meter.meterMake}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">मीटर सिरीयल नं:</span> <span className="font-mono text-white font-bold">{meter.meterSerialNo}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">CT / PT रेशो:</span> <span className="text-slate-200">{meter.ctRatio} / {meter.ptRatio}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Multiplying Factor (MF):</span> <span className="font-mono text-amber-300 font-bold">{meter.multiplyingFactorMF}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">अचूकता वर्ग:</span> <span className="text-white">{meter.accuracyClass}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">AMR / मोडेम IMEI:</span> <span className="font-mono text-slate-400">{meter.modemImei}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">शेवटचे वाचन (kWh):</span> <span className="font-mono text-emerald-400 font-bold">{meter.lastReadingKWH.toLocaleString()}</span></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
