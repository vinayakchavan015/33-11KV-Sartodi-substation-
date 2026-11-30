import React from 'react';
import {
  Zap,
  Activity,
  Layers,
  FileText,
  PieChart,
  Download,
  Upload,
  RefreshCw,
  Cpu,
  ShieldCheck,
  Building2,
  Calendar
} from 'lucide-react';
import { SubstationInfo, SLDNodeState } from '../types/substation';

export type ActiveNavTab = 'SLD' | 'EQUIPMENT' | 'DAILY_LOGS' | 'REGISTERS' | 'MONTHLY_REPORT';

interface NavbarProps {
  substation: SubstationInfo;
  activeTab: ActiveNavTab;
  onTabChange: (tab: ActiveNavTab) => void;
  sldState: SLDNodeState;
  onExportJSON: () => void;
  onImportJSON: () => void;
  onResetData: () => void;
  totalTrippingCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  substation,
  activeTab,
  onTabChange,
  sldState,
  onExportJSON,
  onImportJSON,
  onResetData,
  totalTrippingCount
}) => {
  return (
    <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40 shadow-xl backdrop-blur-md">
      {/* Top Strip with Official Branding & Substation Info */}
      <div className="max-w-7xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          {/* MSEDCL Emblem Badge */}
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-600 via-amber-500 to-yellow-400 p-0.5 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Zap className="w-5 h-5 text-amber-400 fill-amber-400 animate-pulse" />
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                महावितरण • MSEDCL
              </span>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                महाराष्ट्र राज्य विद्युत वितरण कंपनी मर्यादित
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <h1 className="text-base font-extrabold text-white tracking-tight">
                {substation.name}
              </h1>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                कोड: {substation.code}
              </span>
              <span className="text-xs text-slate-400 hidden md:inline">
                ({substation.subDivision}, {substation.division})
              </span>
            </div>
          </div>
        </div>

        {/* Right Status Indicators & Tools */}
        <div className="flex items-center gap-3 text-xs">
          {/* Live Incomer Status */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-slate-300">
              33 KV इनपुट: <strong className="text-white font-mono">{sldState.lineVoltage33KV} KV</strong>
            </span>
          </div>

          {/* Backup & Reset Action Menu */}
          <div className="flex items-center gap-1 bg-slate-800/60 p-1 rounded-lg border border-slate-700/80">
            <button
              onClick={onExportJSON}
              title="सर्व डेटा JSON बॅकअप सेव्ह करा"
              className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-[11px]">बॅकअप</span>
            </button>
            <button
              onClick={onImportJSON}
              title="JSON बॅकअप रिस्टोअर करा"
              className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition flex items-center gap-1"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-[11px]">रिस्टोअर</span>
            </button>
            <button
              onClick={onResetData}
              title="सरतोडी उपकेंद्र डीफॉल्ट डेटा रीसेट करा"
              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Module Tabs Bar */}
      <div className="max-w-7xl mx-auto px-4">
        <nav className="flex space-x-1 overflow-x-auto py-2">
          {/* Tab 1: Single Line Circuit Diagram */}
          <button
            onClick={() => onTabChange('SLD')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'SLD'
                ? 'bg-amber-500 text-slate-950 font-extrabold shadow-md'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Zap className={`w-4 h-4 ${activeTab === 'SLD' ? 'text-slate-950 fill-slate-950' : 'text-amber-400'}`} />
            १. सिंगल लाइन सर्किट डायग्राम (SLD)
          </button>

          {/* Tab 2: Substation Equipment Master */}
          <button
            onClick={() => onTabChange('EQUIPMENT')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'EQUIPMENT'
                ? 'bg-amber-500 text-slate-950 font-extrabold shadow-md'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Cpu className={`w-4 h-4 ${activeTab === 'EQUIPMENT' ? 'text-slate-950' : 'text-cyan-400'}`} />
            २. उपकेंद्र उपकरण तपशील (Asset Master)
          </button>

          {/* Tab 3: Daily Operational Logs */}
          <button
            onClick={() => onTabChange('DAILY_LOGS')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'DAILY_LOGS'
                ? 'bg-amber-500 text-slate-950 font-extrabold shadow-md'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Activity className={`w-4 h-4 ${activeTab === 'DAILY_LOGS' ? 'text-slate-950' : 'text-red-400'}`} />
            ३. दैनिक कामकाज नोंदी (Tripping / PTW / Breakdown)
            {totalTrippingCount > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeTab === 'DAILY_LOGS' ? 'bg-slate-950 text-amber-400' : 'bg-red-500/20 text-red-300 border border-red-500/40'
              }`}>
                {totalTrippingCount}
              </span>
            )}
          </button>

          {/* Tab 4: Substation Registers */}
          <button
            onClick={() => onTabChange('REGISTERS')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'REGISTERS'
                ? 'bg-amber-500 text-slate-950 font-extrabold shadow-md'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <FileText className={`w-4 h-4 ${activeTab === 'REGISTERS' ? 'text-slate-950' : 'text-emerald-400'}`} />
            ४. उपकेंद्र रजिस्टर्स (आवक-जावक / लॉसेस / बॅटरी)
          </button>

          {/* Tab 5: Monthly Calculation & PDF Generator */}
          <button
            onClick={() => onTabChange('MONTHLY_REPORT')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'MONTHLY_REPORT'
                ? 'bg-amber-500 text-slate-950 font-extrabold shadow-md'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <PieChart className={`w-4 h-4 ${activeTab === 'MONTHLY_REPORT' ? 'text-slate-950' : 'text-purple-400'}`} />
            ५. मासिक गणना व PDF रिपोर्ट
          </button>
        </nav>
      </div>
    </header>
  );
};
