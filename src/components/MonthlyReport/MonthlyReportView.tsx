import React, { useState } from 'react';
import {
  FileText,
  Download,
  Printer,
  Calendar,
  CheckCircle,
  TrendingDown,
  AlertTriangle,
  Zap,
  Activity,
  Layers,
  Award,
  Clock,
  Sparkles
} from 'lucide-react';
import {
  SubstationInfo,
  DailyLossesRegister,
  TrippingLog,
  ShutdownLog,
  BreakdownLog,
  VoltageLoadRegister,
  TransformerDetails
} from '../../types/substation';
import { calculateMonthlyStats, generateSubstationMonthlyPDF } from '../../utils/pdfGenerator';

interface MonthlyReportViewProps {
  substation: SubstationInfo;
  dailyLosses: DailyLossesRegister[];
  trippings: TrippingLog[];
  shutdowns: ShutdownLog[];
  breakdowns: BreakdownLog[];
  voltageLoad: VoltageLoadRegister[];
  transformers: TransformerDetails[];
}

export const MonthlyReportView: React.FC<MonthlyReportViewProps> = ({
  substation,
  dailyLosses,
  trippings,
  shutdowns,
  breakdowns,
  voltageLoad,
  transformers
}) => {
  const [selectedMonth, setSelectedMonth] = useState<number>(10); // November (0-indexed: 10)
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [showPrintPreview, setShowPrintPreview] = useState<boolean>(false);

  const stats = calculateMonthlyStats(
    selectedMonth,
    selectedYear,
    dailyLosses,
    trippings,
    shutdowns,
    breakdowns,
    voltageLoad
  );

  const handleDownloadPDF = () => {
    generateSubstationMonthlyPDF(
      substation,
      stats,
      transformers,
      trippings,
      shutdowns
    );
  };

  const handleBrowserPrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Month Selector Bar & Action Buttons */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-wrap items-center justify-between gap-4 shadow">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-500/10 rounded-xl border border-amber-500/20 text-amber-400">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">मासिक ऊर्जा ताळेबंद व कामगिरी अहवाल</h3>
            <p className="text-xs text-slate-400">
              महिना निवडा, स्वयंचलित आकडेमोड (Automatic Calculations) पहा व अधिकृत PDF डाउनलोड करा
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <select
              value={selectedMonth}
              onChange={e => setSelectedMonth(Number(e.target.value))}
              className="bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs font-semibold"
            >
              <option value={0}>जानेवारी (January)</option>
              <option value={1}>फेब्रुवारी (February)</option>
              <option value={2}>मार्च (March)</option>
              <option value={3}>एप्रिल (April)</option>
              <option value={4}>मे (May)</option>
              <option value={5}>जून (June)</option>
              <option value={6}>जुलै (July)</option>
              <option value={7}>ऑगस्ट (August)</option>
              <option value={8}>सप्टेंबर (September)</option>
              <option value={9}>ऑक्टोबर (October)</option>
              <option value={10}>नोव्हेंबर (November)</option>
              <option value={11}>डिसेंबर (December)</option>
            </select>

            <select
              value={selectedYear}
              onChange={e => setSelectedYear(Number(e.target.value))}
              className="bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs font-semibold"
            >
              <option value={2026}>2026</option>
              <option value={2025}>2025</option>
            </select>
          </div>

          <button
            onClick={() => setShowPrintPreview(true)}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg flex items-center gap-2 transition"
          >
            <Printer className="w-4 h-4" />
            प्रिंट व्ह्यू (Print View)
          </button>

          <button
            onClick={handleDownloadPDF}
            className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-extrabold rounded-lg flex items-center gap-2 transition shadow-lg"
          >
            <Download className="w-4 h-4" />
            अधिकृत PDF डाउनलोड करा
          </button>
        </div>
      </div>

      {/* Main KPI Summary Dashboard Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Incomer Units */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>33 KV एकूण इनपुट ऊर्जा</span>
            <Zap className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-cyan-300">
            {stats.totalIncomerKWH.toLocaleString()} <span className="text-xs text-slate-400 font-sans">kWh</span>
          </div>
          <p className="text-[11px] text-slate-400">पालघर 33 KV मेन लाईन द्वारे प्राप्त</p>
        </div>

        {/* Total Outgoing Units */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>11 KV एकूण आउटपुट विक्री</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400">
            {stats.totalOutgoingKWH.toLocaleString()} <span className="text-xs text-slate-400 font-sans">kWh</span>
          </div>
          <p className="text-[11px] text-slate-400">4 आउटगोइंग फिडर्सद्वारे वितरित</p>
        </div>

        {/* Technical Substation Losses */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>उपकेंद्र तांत्रिक लॉसेस %</span>
            <TrendingDown className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-300">
            {stats.averageLossPercentage.toFixed(2)} %
          </div>
          <p className="text-[11px] text-slate-400">
            लॉस युनिट्स: <span className="text-amber-400 font-mono font-bold">{stats.totalLossKWH.toLocaleString()} kWh</span>
          </p>
        </div>

        {/* Outage & Reliability Metric */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>ट्रिपिंग व आउटेज आकडेवारी</span>
            <Clock className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            {stats.totalTrippingsCount} <span className="text-xs text-slate-400 font-sans">वेळा ({stats.totalTrippingDurationMinutes} मि.)</span>
          </div>
          <p className="text-[11px] text-slate-400">
            शटडाउन: {stats.totalShutdownsCount} | ब्रेकडाउन: {stats.totalBreakdownsCount}
          </p>
        </div>
      </div>

      {/* Feeder Wise Contribution Bar & Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow space-y-4">
          <h4 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
            <Zap className="w-4 h-4 text-amber-400" />
            11 KV फिडरनिहाय ऊर्जा वापर व वाटा (Feeder Energy Share)
          </h4>

          <div className="space-y-3">
            {/* Feeder 205 */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-white">11 KV सफाळा फिडर (205)</span>
                <span className="font-mono text-cyan-300 font-bold">
                  {stats.feedersBreakdown.feeder205TotalKWH.toLocaleString()} kWh ({((stats.feedersBreakdown.feeder205TotalKWH / (stats.totalOutgoingKWH || 1)) * 100).toFixed(1)}%)
                </span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-cyan-500 rounded-full"
                  style={{ width: `${(stats.feedersBreakdown.feeder205TotalKWH / (stats.totalOutgoingKWH || 1)) * 100}%` }}
                />
              </div>
            </div>

            {/* Feeder 204 */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-amber-300">11 KV DFCCIL RAILWAY EXPRESS (204)</span>
                <span className="font-mono text-amber-300 font-bold">
                  {stats.feedersBreakdown.feeder204TotalKWH.toLocaleString()} kWh ({((stats.feedersBreakdown.feeder204TotalKWH / (stats.totalOutgoingKWH || 1)) * 100).toFixed(1)}%)
                </span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full"
                  style={{ width: `${(stats.feedersBreakdown.feeder204TotalKWH / (stats.totalOutgoingKWH || 1)) * 100}%` }}
                />
              </div>
            </div>

            {/* Feeder 203 */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-white">11 KV नवघर फिडर (203)</span>
                <span className="font-mono text-emerald-400 font-bold">
                  {stats.feedersBreakdown.feeder203TotalKWH.toLocaleString()} kWh ({((stats.feedersBreakdown.feeder203TotalKWH / (stats.totalOutgoingKWH || 1)) * 100).toFixed(1)}%)
                </span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full"
                  style={{ width: `${(stats.feedersBreakdown.feeder203TotalKWH / (stats.totalOutgoingKWH || 1)) * 100}%` }}
                />
              </div>
            </div>

            {/* Feeder 201 */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-white">11 KV पारगाव फिडर (201)</span>
                <span className="font-mono text-blue-400 font-bold">
                  {stats.feedersBreakdown.feeder201TotalKWH.toLocaleString()} kWh ({((stats.feedersBreakdown.feeder201TotalKWH / (stats.totalOutgoingKWH || 1)) * 100).toFixed(1)}%)
                </span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full"
                  style={{ width: `${(stats.feedersBreakdown.feeder201TotalKWH / (stats.totalOutgoingKWH || 1)) * 100}%` }}
                />
              </div>
            </div>

            {/* Station Auxiliary */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-400">स्टेशन ऑक्झिलरी (लाईटिंग व चार्जर)</span>
                <span className="font-mono text-slate-300">
                  {stats.totalAuxiliaryKWH.toLocaleString()} kWh ({((stats.totalAuxiliaryKWH / (stats.totalIncomerKWH || 1)) * 100).toFixed(2)}%)
                </span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-slate-600 rounded-full"
                  style={{ width: `${(stats.totalAuxiliaryKWH / (stats.totalIncomerKWH || 1)) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Substation Technical Parameters Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow space-y-3">
          <h4 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
            <Award className="w-4 h-4 text-emerald-400" />
            उपकेंद्र कार्यक्षमता व लोड तपशील
          </h4>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">उपकेंद्र पीक लोड:</span>
              <span className="font-mono text-amber-300 font-bold">{stats.peakDemandMW} MW</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">उपकेंद्र किमान लोड:</span>
              <span className="font-mono text-slate-300">{stats.minDemandMW} MW</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">33 KV व्होल्टेज श्रेणी:</span>
              <span className="font-mono text-cyan-300">{stats.minVoltage33KV} - {stats.maxVoltage33KV} KV</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">शटडाउन तास (PTW Hours):</span>
              <span className="font-mono text-white">{stats.totalShutdownDurationHours} तास</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">एकूण ब्रेकडाउन वेळ:</span>
              <span className="font-mono text-red-400">{stats.totalBreakdownMinutes} मिनिटे</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-400">सर्टिफाइड स्टेटस:</span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" /> प्रमाणित अहवाल
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Official Print Preview Modal */}
      {showPrintPreview && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white text-slate-950 rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-8 shadow-2xl space-y-6">
            {/* Header with MSEDCL Emblem */}
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-amber-700">
                  महाराष्ट्र राज्य विद्युत वितरण कंपनी मर्यादित (महावितरण)
                </div>
                <h2 className="text-xl font-black text-slate-900">
                  33/11 KV सरतोडी उपकेंद्र (कोड: 284619)
                </h2>
                <p className="text-xs text-slate-600">
                  पालघर मंडळ | पालघर विभाग | सफाळा उपविभाग
                </p>
              </div>

              <div className="text-right">
                <span className="px-3 py-1 bg-amber-100 text-amber-900 text-xs font-bold rounded border border-amber-300">
                  मासिक ऊर्जा व कार्यप्रदर्शन अहवाल
                </span>
                <p className="text-xs text-slate-600 mt-1">
                  महिना: <strong>{stats.monthName} {stats.year}</strong>
                </p>
              </div>
            </div>

            {/* Performance Summary Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="border border-slate-300 p-3 rounded bg-slate-50">
                <span className="text-[11px] text-slate-500 block">33 KV इनपुट (kWh):</span>
                <span className="text-base font-bold text-slate-900 font-mono">{stats.totalIncomerKWH.toLocaleString()}</span>
              </div>
              <div className="border border-slate-300 p-3 rounded bg-slate-50">
                <span className="text-[11px] text-slate-500 block">11 KV आउटपुट (kWh):</span>
                <span className="text-base font-bold text-slate-900 font-mono">{stats.totalOutgoingKWH.toLocaleString()}</span>
              </div>
              <div className="border border-slate-300 p-3 rounded bg-slate-50">
                <span className="text-[11px] text-slate-500 block">उपकेंद्र लॉसेस %:</span>
                <span className="text-base font-bold text-amber-700 font-mono">{stats.averageLossPercentage.toFixed(2)} %</span>
              </div>
              <div className="border border-slate-300 p-3 rounded bg-slate-50">
                <span className="text-[11px] text-slate-500 block">एकूण ट्रिपिंग संख्या:</span>
                <span className="text-base font-bold text-slate-900">{stats.totalTrippingsCount} Nos.</span>
              </div>
            </div>

            {/* Feeder Output Table */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2">
                १. आउटगोइंग फिडरवार ऊर्जा विक्री व भार तपशील:
              </h4>
              <table className="w-full text-xs text-left border border-slate-300">
                <thead className="bg-slate-100 border-b border-slate-300 font-bold">
                  <tr>
                    <th className="p-2 border-r border-slate-300">बे क्र.</th>
                    <th className="p-2 border-r border-slate-300">फिडरचे नाव</th>
                    <th className="p-2 border-r border-slate-300">फिडर प्रकार</th>
                    <th className="p-2 border-r border-slate-300 text-right">ऊर्जा वापर (kWh)</th>
                    <th className="p-2 text-right">% वाटा</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="p-2 border-r border-slate-200">205</td>
                    <td className="p-2 border-r border-slate-200 font-semibold">11 KV सफाळा फिडर</td>
                    <td className="p-2 border-r border-slate-200">ग्रामीण / व्यापारी</td>
                    <td className="p-2 border-r border-slate-200 text-right font-mono">{stats.feedersBreakdown.feeder205TotalKWH.toLocaleString()}</td>
                    <td className="p-2 text-right font-mono">{((stats.feedersBreakdown.feeder205TotalKWH / (stats.totalOutgoingKWH || 1)) * 100).toFixed(1)}%</td>
                  </tr>
                  <tr>
                    <td className="p-2 border-r border-slate-200">204</td>
                    <td className="p-2 border-r border-slate-200 font-semibold text-amber-900">11 KV DFCCIL RAILWAY EXPRESS</td>
                    <td className="p-2 border-r border-slate-200">डेडिकेटेड रेल्वे एक्सप्रेस</td>
                    <td className="p-2 border-r border-slate-200 text-right font-mono">{stats.feedersBreakdown.feeder204TotalKWH.toLocaleString()}</td>
                    <td className="p-2 text-right font-mono">{((stats.feedersBreakdown.feeder204TotalKWH / (stats.totalOutgoingKWH || 1)) * 100).toFixed(1)}%</td>
                  </tr>
                  <tr>
                    <td className="p-2 border-r border-slate-200">203</td>
                    <td className="p-2 border-r border-slate-200 font-semibold">11 KV नवघर फिडर</td>
                    <td className="p-2 border-r border-slate-200">गावठाण / कृषी</td>
                    <td className="p-2 border-r border-slate-200 text-right font-mono">{stats.feedersBreakdown.feeder203TotalKWH.toLocaleString()}</td>
                    <td className="p-2 text-right font-mono">{((stats.feedersBreakdown.feeder203TotalKWH / (stats.totalOutgoingKWH || 1)) * 100).toFixed(1)}%</td>
                  </tr>
                  <tr>
                    <td className="p-2 border-r border-slate-200">201</td>
                    <td className="p-2 border-r border-slate-200 font-semibold">11 KV पारगाव फिडर</td>
                    <td className="p-2 border-r border-slate-200">सागरी / कृषी</td>
                    <td className="p-2 border-r border-slate-200 text-right font-mono">{stats.feedersBreakdown.feeder201TotalKWH.toLocaleString()}</td>
                    <td className="p-2 text-right font-mono">{((stats.feedersBreakdown.feeder201TotalKWH / (stats.totalOutgoingKWH || 1)) * 100).toFixed(1)}%</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Official Signatures Footer */}
            <div className="pt-8 border-t border-slate-300 grid grid-cols-3 gap-4 text-center text-xs text-slate-700">
              <div>
                <div className="h-10"></div>
                <div className="border-t border-slate-400 pt-1 font-bold">उपकेंद्र ऑपरेटर / अटेंडंट</div>
                <div className="text-[10px] text-slate-500">33/11 KV सरतोडी उपकेंद्र</div>
              </div>
              <div>
                <div className="h-10"></div>
                <div className="border-t border-slate-400 pt-1 font-bold">कनिष्ठ अभियंता (JE)</div>
                <div className="text-[10px] text-slate-500">महावितरण, सफाळा उपविभाग</div>
              </div>
              <div>
                <div className="h-10"></div>
                <div className="border-t border-slate-400 pt-1 font-bold">अतिरिक्त कार्यकारी अभियंता</div>
                <div className="text-[10px] text-slate-500">महावितरण, पालघर विभाग</div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <button
                onClick={() => setShowPrintPreview(false)}
                className="px-4 py-2 border border-slate-300 rounded text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                बंद करा
              </button>
              <button
                onClick={handleBrowserPrint}
                className="px-4 py-2 bg-slate-900 text-white rounded text-xs font-bold hover:bg-slate-800 flex items-center gap-2"
              >
                <Printer className="w-4 h-4" /> प्रिंट करा (Print)
              </button>
              <button
                onClick={handleDownloadPDF}
                className="px-4 py-2 bg-amber-600 text-white rounded text-xs font-bold hover:bg-amber-500 flex items-center gap-2"
              >
                <Download className="w-4 h-4" /> PDF डाउनलोड करा
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
