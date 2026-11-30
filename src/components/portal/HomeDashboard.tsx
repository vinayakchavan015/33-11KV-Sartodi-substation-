import React, { useRef, useState } from 'react';
import {
  Download,
  Upload,
  GitBranch,
  BarChart3,
  Cpu,
  AlertTriangle,
  Users,
  BatteryCharging,
  FileText,
  Calculator,
  ClipboardList,
  Wrench,
  ChevronRight,
  Building2,
  Phone,
  MapPin,
  Calendar,
  ShieldCheck,
  UserCheck,
  Info,
  Pencil,
  Save,
  X,
  Sparkles
} from 'lucide-react';
import { PortalViewId, SubstationContactProfile, SubstationRecord } from '../../types/portal';
import { DEFAULT_SARTODI_CONTACT_PROFILE } from '../../utils/portalStorage';
import {
  buildMergedSubstationKpis,
  LiveMonthRollup
} from '../../utils/automationEngine';
import {
  AutomationHubPanel,
  SmartAlertsBanner
} from './AutomationHubPanel';
import substationHeroImg from '../../assets/images/substation_hero_banner_1795116303242.jpg';

const DEV_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toAsciiDigits = (s: string) =>
  (s || '').replace(/[०-९]/g, (ch) => String(DEV_DIGITS.indexOf(ch)));
const toMarathiDigits = (s: string) =>
  toAsciiDigits(s).replace(/[0-9]/g, (d) => DEV_DIGITS[Number(d)] ?? d);
const toTelHref = (s: string) => {
  const digits = toAsciiDigits(s).replace(/[^\d+]/g, '');
  if (!digits) return '';
  if (digits.startsWith('+')) return `tel:${digits}`;
  return digits.length === 10 ? `tel:+91${digits}` : `tel:${digits}`;
};

interface HomeDashboardProps {
  sub: SubstationRecord;
  isAdmin: boolean;
  onNavigate: (view: PortalViewId) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onSaveContactProfile: (profile: SubstationContactProfile) => void;
  onSyncMonthlyAnalytics: (months: LiveMonthRollup[]) => void;
  onNotify: (text: string, type?: 'success' | 'warn' | 'error') => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  sub,
  isAdmin,
  onNavigate,
  onExportJson,
  onImportJson,
  onSaveContactProfile,
  onSyncMonthlyAnalytics,
  onNotify
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const liveContact: SubstationContactProfile = {
    aeName: sub.contactProfile?.aeName || DEFAULT_SARTODI_CONTACT_PROFILE.aeName,
    aePhone: sub.contactProfile?.aePhone || DEFAULT_SARTODI_CONTACT_PROFILE.aePhone,
    controlRoomPhone:
      sub.contactProfile?.controlRoomPhone || DEFAULT_SARTODI_CONTACT_PROFILE.controlRoomPhone
  };

  const [editingContact, setEditingContact] = useState(false);
  const [aeNameDraft, setAeNameDraft] = useState(liveContact.aeName);
  const [aePhoneDraft, setAePhoneDraft] = useState(liveContact.aePhone);
  const [crPhoneDraft, setCrPhoneDraft] = useState(liveContact.controlRoomPhone);

  const startEditContact = () => {
    if (!isAdmin) return;
    setAeNameDraft(liveContact.aeName);
    setAePhoneDraft(liveContact.aePhone);
    setCrPhoneDraft(liveContact.controlRoomPhone);
    setEditingContact(true);
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    onSaveContactProfile({
      aeName: aeNameDraft.trim() || DEFAULT_SARTODI_CONTACT_PROFILE.aeName,
      aePhone: aePhoneDraft.trim() || DEFAULT_SARTODI_CONTACT_PROFILE.aePhone,
      controlRoomPhone:
        crPhoneDraft.trim() || DEFAULT_SARTODI_CONTACT_PROFILE.controlRoomPhone
    });
    setEditingContact(false);
  };

  // Live + Historical merged KPIs (auto-updates from daily registers)
  const mergedKpis = buildMergedSubstationKpis(sub);
  const latestLoss = mergedKpis.latestLoss;
  const totalTripping = mergedKpis.totalTripping;
  const totalDuration = mergedKpis.totalDuration;

  const activeFaultsOnly = (sub.faults || []).filter(
    (f) => f.status === 'बिघाड (Open)'
  ).length;
  const pendingRepairCount = (sub.faults || []).filter(
    (f) => f.status === 'दुरुस्ती सुरू' || f.status === 'प्रलंबित'
  ).length;
  const latestHandover = [...(sub.handovers || [])].sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  )[0];
  const hasPendingPermit = Boolean(
    latestHandover?.permits &&
      latestHandover.permits.trim() !== '' &&
      !/नाही|none|nil|no\s*lc|no\s*permit/i.test(latestHandover.permits)
  );
  const pendingMaintenanceCount = pendingRepairCount + (hasPendingPermit ? 1 : 0);
  const openFaultsCount = activeFaultsOnly + pendingRepairCount;
  const totalAttentionCount = activeFaultsOnly + pendingMaintenanceCount;

  const totalNameplates =
    (sub.nameplates?.transformers?.length || 0) +
    (sub.nameplates?.cts?.length || 0) +
    (sub.nameplates?.pts?.length || 0) +
    (sub.nameplates?.vcbs?.length || 0) +
    (sub.nameplates?.aux?.length || 0);

  const modules: {
    id: PortalViewId;
    title: string;
    subtitle: string;
    meta: string;
    icon: React.ReactNode;
    accent: string;
  }[] = [
    {
      id: 'sld',
      title: 'सिंगल लाईन डायग्राम (SLD)',
      subtitle: '33kV/11kV बसबार, T/F-1/2, DTC, Cap Banks, Bypass G.O.D. व नेमप्लेट क्लिक',
      meta: 'Interactive SVG',
      icon: <GitBranch className="w-5 h-5" />,
      accent: 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
    },
    {
      id: 'analytics',
      title: 'मासिक इतिहास व अ‍ॅनालिटिक्स (2024+)',
      subtitle: 'जानेवारी २०२४ पासून पुढे — रिअल-टाईम ट्रिपिंग, लोड, व्होल्टेज, वार्षिक एप्रिल–मार्च विश्लेषण व लॉस चार्ट',
      meta: `${sub.lossHistory.length} महिने डेटा`,
      icon: <BarChart3 className="w-5 h-5" />,
      accent: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
    },
    {
      id: 'equipment',
      title: 'उपकरण मास्टर (R-Y-B नेमप्लेट)',
      subtitle: 'T/F, R-Y-B CT व PT, VCB ब्रेकर, मीटर्स, बॅटरी चार्जर व प्रोटेक्शन रिले तांत्रिक डेटा',
      meta: `${totalNameplates} उपकरणे`,
      icon: <Cpu className="w-5 h-5" />,
      accent: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
    },
    {
      id: 'tripping',
      title: 'दैनिक ट्रिपिंग / ब्रेकडाउन रजिस्टर',
      subtitle: 'T/P, H/T, S/D, B/D, L/S व P/L नोंदणी आणि आपोआप कालावधी गणना',
      meta: `${sub.trips.length} नोंदी`,
      icon: <AlertTriangle className="w-5 h-5" />,
      accent: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
    },
    {
      id: 'handover',
      title: 'शिफ्ट हँडओव्हर (Shift Charge)',
      subtitle: 'शिफ्ट 1/2/3 ऑपरेटर चार्ज देवाणघेवाण, चालू फिडर्स, LC व DC स्थिती',
      meta: `${sub.handovers.length} नोंदी`,
      icon: <Users className="w-5 h-5" />,
      accent: 'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800'
    },
    {
      id: 'batio',
      title: 'बॅटरी बँक रजिस्टर (5 बॅटरी • 15 सेल्स)',
      subtitle: '5 बॅटरी (प्रत्येक बॅटरीचे स्वतंत्र व्होल्टेज) • 15 सेल्स Sp.Gr. व PDF रजिस्टर',
      meta: `${sub.battery.length} नोंदी`,
      icon: <BatteryCharging className="w-5 h-5" />,
      accent: 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800'
    },
    {
      id: 'pdf',
      title: 'आवक-जावक व मासिक PDF अहवाल',
      subtitle: 'पत्रव्यवहार रजिस्टर व २०२४ पासून पुढील A4 प्रिंट-रेडी अधिकृत मासिक अहवाल',
      meta: `${sub.io.length} पत्रे`,
      icon: <FileText className="w-5 h-5" />,
      accent: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
    },
    {
      id: 'dlosses',
      title: 'दैनिक लॉस कॅल्क्युलेशन (10 मीटर्स)',
      subtitle: '24:00 Final टाका — 00:00 Initial ऑटो! 9 लॉस %, रंगीत Daily PDF व WhatsApp शेअर + मासिक रजिस्टर',
      meta: `${Object.keys(sub.dailyLosses || {}).length} दिवस`,
      icon: <Calculator className="w-5 h-5" />,
      accent: 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800'
    },
    {
      id: 'mmreport',
      title: 'दैनिक Min-Max व अधिकृत PDF पॅक',
      subtitle: '12 आयटम्स दैनंदिन Min-Max (33kV व 11kV व्होल्टेजसह) व 7 रंगीत अधिकृत MSEDCL A4 अहवाल',
      meta: `${Object.keys(sub.minmax || {}).length} दिवस`,
      icon: <ClipboardList className="w-5 h-5" />,
      accent: 'bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800'
    },
    {
      id: 'faults',
      title: 'उपकरण बिघाड / दुरुस्ती रजिस्टर',
      subtitle: 'CT, PT, VCB, T/F, मीटर बिघाड, बदललेले S/N, प्रलंबित दिवस व स्थिती',
      meta: openFaultsCount > 0 ? `${openFaultsCount} प्रलंबित` : `${sub.faults.length} नोंदी`,
      icon: <Wrench className="w-5 h-5" />,
      accent: 'bg-pink-50 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 border-pink-200 dark:border-pink-800'
    }
  ];

  return (
    <section className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden bg-blue-950 rounded-2xl p-5 sm:p-7 text-white shadow-lg border border-blue-800/40">
        <img
          src={substationHeroImg}
          alt="33/11 kV उपकेंद्र स्विचयार्ड"
          referrerPolicy="no-referrer"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center blur-[2.5px] scale-105 opacity-80 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-blue-950/85 via-blue-900/72 to-sky-900/62 pointer-events-none"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="drop-shadow-sm">
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-200 mb-1">
              MSEDCL SUBSTATION DIGITAL MANAGEMENT PORTAL
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              {sub.name} ({sub.code})
            </h1>
            <p className="text-xs sm:text-sm text-blue-100 mt-1">
              {sub.division} • {isAdmin ? 'ॲडमिन मोड सक्रिय (सर्व बदल व नोंदी खुल्या)' : 'सदस्य व्यू (Read-Only) — संपादनासाठी वरून ॲडमिन लॉगिन करा'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                document
                  .getElementById('sartodi-automation-hub')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="inline-flex items-center gap-1.5 bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-300/40 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>ऑटोमेशन व WhatsApp रिपोर्ट</span>
            </button>

            {(sub.code === '284619' || sub.id === 'sub_284619') && (
              <button
                type="button"
                onClick={() => {
                  document
                    .getElementById('sartodi-official-profile')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap"
              >
                <Info className="w-3.5 h-3.5" />
                <span>उपकेंद्र प्रोफाइल व संपर्क</span>
              </button>
            )}

            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={onExportJson}
                  className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>JSON बॅकअप</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportJson(f);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>JSON रिस्टोअर</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 5 Live KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
          <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            ताजा 33kV इन्कमर ({latestLoss ? `${latestLoss.month.slice(0, 3)} ${latestLoss.year}` : '-'})
          </div>
          <div className="text-2xl font-black text-blue-700 dark:text-blue-400 mt-1 tabular-nums">
            {latestLoss ? latestLoss.incomerKwh.toLocaleString('en-IN') : '0'}
            <span className="text-xs font-bold text-slate-500 ml-1">kWh</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            33 kV Saphale Main Incomer (MF 600)
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
          <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            ताजा 11kV आउटगोइंग ({latestLoss ? `${latestLoss.month.slice(0, 3)} ${latestLoss.year}` : '-'})
          </div>
          <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
            {latestLoss ? latestLoss.outgoingKwh.toLocaleString('en-IN') : '0'}
            <span className="text-xs font-bold text-slate-500 ml-1">kWh</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            फरक (Diff): {latestLoss ? latestLoss.diffKwh.toLocaleString('en-IN') : 0} kWh
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
          <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            उपकेंद्र लॉस टक्केवारी (%)
          </div>
          <div
            className={`text-2xl font-black mt-1 tabular-nums ${
              latestLoss && latestLoss.lossPct > 1.5
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-indigo-700 dark:text-indigo-400'
            }`}
          >
            {latestLoss ? `${latestLoss.lossPct.toFixed(3)}%` : '0.000%'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            एकूण {mergedKpis.totalLossMonths} महिन्यांचा इतिहास {mergedKpis.latestLossIsLive ? '• लाईव्ह दैनिक' : 'उपलब्ध'}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
          <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            एकूण ट्रिपिंग ({mergedKpis.latestTripLabel})
          </div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
            {totalTripping}
            <span className="text-xs font-bold text-slate-500 ml-1">वेळा</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            एकूण खंडित कालावधी: {totalDuration.toLocaleString('en-IN')} मिनिटे
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('faults')}
          className={`text-left rounded-2xl p-4 shadow-sm border transition-all hover:shadow-md group ${
            totalAttentionCount > 0
              ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/80 hover:border-rose-400'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-400'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              सक्रिय बिघाड व प्रलंबित कामे
            </span>
            <Wrench
              className={`w-3.5 h-3.5 shrink-0 ${
                totalAttentionCount > 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            />
          </div>
          <div
            className={`text-2xl font-black mt-1 tabular-nums ${
              totalAttentionCount > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {totalAttentionCount}
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 ml-1">
              {totalAttentionCount > 0 ? 'प्रलंबित' : 'सामान्य'}
            </span>
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
            सक्रिय बिघाड: <strong className="text-rose-600 dark:text-rose-400">{activeFaultsOnly}</strong> • दुरुस्ती/कामे:{' '}
            <strong className="text-amber-700 dark:text-amber-400">{pendingMaintenanceCount}</strong>
          </div>
        </button>
      </div>

      {/* Smart Dashboard Alerts (Free Real-Time Monitoring) */}
      <SmartAlertsBanner sub={sub} onNavigate={onNavigate} />

      {/* Automation Hub (Daily WhatsApp Report & Monthly Auto-Sync) */}
      <AutomationHubPanel
        sub={sub}
        isAdmin={isAdmin}
        onNavigate={onNavigate}
        onSyncMonthlyAnalytics={onSyncMonthlyAnalytics}
        onNotify={onNotify}
      />

      {/* 10 Module Cards Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-slate-100">
            उपकेंद्र विभाग व रजिस्टर्स (10 मॉड्यूल्स)
          </h2>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            तपशील पाहण्यासाठी किंवा नोंदणीसाठी कार्डवर क्लिक करा
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {modules.map((mod, idx) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => onNavigate(mod.id)}
              className="group text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all flex items-start gap-3.5"
            >
              <div
                className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${mod.accent}`}
              >
                {mod.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    मॉड्यूल {idx + 1}
                  </span>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                    {mod.meta}
                  </span>
                </div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors mt-0.5 truncate">
                  {mod.title}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                  {mod.subtitle}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
            </button>
          ))}
        </div>
      </div>

      {/* Official Sartodi Grid Substation Overview, Administrative Profile & Contact Desk */}
      {(sub.code === '284619' || sub.id === 'sub_284619') && (
        <div
          id="sartodi-official-profile"
          className="scroll-mt-20 space-y-4 pt-1"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Sartodi Grid — उपकेंद्र अधिकृत परिचय व प्रशासकीय प्रोफाइल</span>
            </h2>
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              स्थापना: २८ मार्च २०१५ • कोड: 284619
            </span>
          </div>

          {/* 1. Substation Overview */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-black">
                १
              </span>
              <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                केंद्राची संक्षिप्त माहिती (Substation Overview)
              </h3>
            </div>
            <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed">
              33/11 kV सरतोडी उपकेंद्र (सांकेतांक: <strong>284619</strong>) हे महावितरणच्या (MSEDCL) कल्याण परिमंडळ, पालघर लघुमंडळ व पालघर विभागांतर्गत सफाळा उपविभागातील एक महत्त्वाचे वीज वितरण केंद्र आहे. महावितरणच्या पायाभूत सुविधा विकास योजनेअंतर्गत (Infra Scheme) उभारण्यात आलेल्या या उपकेंद्राची अधिकृत स्थापना <strong>२८ मार्च २०१५</strong> रोजी झाली. सफाळा पूर्व, पारगाव व नवघर परिसरातील घरगुती व औद्योगिक ग्राहकांसह <strong>११ kV DFCCIL रेल्वे एक्सप्रेस फीडरला</strong> (चार्जिंग दिनांक: <strong>०८ नोव्हेंबर २०२३, सायं. १७:३० वाजता</strong>) अखंडित व दर्जेदार वीज पुरवठा करण्याची महत्त्वाची जबाबदारी हे उपकेंद्र पार पाडते.
            </p>
          </div>

          {/* 2 & 3 Grid: Administrative Profile + Assistant Engineer & Control Room Desk */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* 2. Administrative Profile */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-black">
                  २
                </span>
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                  प्रशासकीय तपशील (Administrative Profile)
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {[
                  {
                    label: 'कंपनी',
                    value: 'महाराष्ट्र राज्य विद्युत वितरण कंपनी मर्यादित (महावितरण / MSEDCL)',
                    span: true
                  },
                  { label: 'परिमंडळ (Zone)', value: 'कल्याण परिमंडळ (Kalyan Zone)' },
                  { label: 'लघुमंडळ (Circle)', value: 'पालघर लघुमंडळ (Palghar Circle)' },
                  { label: 'विभाग (Division)', value: 'पालघर विभाग (Palghar Division)' },
                  { label: 'उपविभाग / शाखा (Sub-Division)', value: 'सफाळा उपविभाग (Saphale Sub-Division)' },
                  {
                    label: 'उपकेंद्राचे नाव व कोड',
                    value: '33/11 kV सरतोडी उपकेंद्र (Substation Code: 284619)',
                    span: true
                  },
                  {
                    label: 'ठिकाण',
                    value: 'सरतोडी गाव, सफाळा पूर्व, ता. व जि. पालघर',
                    icon: <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  },
                  {
                    label: 'स्थापना दिनांक (Commissioning Date)',
                    value: '२८ मार्च २०१५ (28.03.2015)',
                    icon: <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  },
                  {
                    label: 'उभारणी योजना (Scheme)',
                    value: 'पायाभूत सुविधा विकास योजना (Infra Scheme)',
                    span: true
                  }
                ].map((row) => (
                  <div
                    key={row.label}
                    className={`rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 px-3 py-2 ${
                      row.span ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      {row.label}
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-0.5 flex items-start gap-1.5">
                      {row.icon}
                      <span>{row.value}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Assistant Engineer & Control Room Desk */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-3.5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-black shrink-0">
                      ३
                    </span>
                    <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                      सहाय्यक अभियंता व नियंत्रण कक्ष तपशील
                    </h3>
                  </div>

                  {isAdmin && !editingContact && (
                    <button
                      type="button"
                      onClick={startEditContact}
                      className="inline-flex items-center gap-1 bg-slate-100 hover:bg-blue-100 dark:bg-slate-800 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 text-[11px] font-bold px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors shrink-0"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>संपादन</span>
                    </button>
                  )}
                </div>

                {isAdmin && editingContact ? (
                  <form
                    onSubmit={handleSaveContact}
                    className="rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-300 dark:border-amber-700 p-3.5 space-y-2.5 text-xs"
                  >
                    <div className="text-[11px] font-extrabold text-amber-800 dark:text-amber-300">
                      ॲडमिन संपादन मोड — तपशील बदलून सेव्ह करा
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        सहाय्यक अभियंता नाव (Assistant Engineer)
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={120}
                        value={aeNameDraft}
                        onChange={(e) => setAeNameDraft(e.target.value)}
                        placeholder="सहाय्यक अभियंत्याचे पूर्ण नाव"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        सहाय्यक अभियंता मोबाईल क्रमांक
                      </label>
                      <input
                        type="tel"
                        required
                        maxLength={32}
                        value={aePhoneDraft}
                        onChange={(e) => setAePhoneDraft(e.target.value)}
                        placeholder="उदा. 9029154283"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        उपकेंद्र कंट्रोल रूम संपर्क क्रमांक
                      </label>
                      <input
                        type="tel"
                        required
                        maxLength={32}
                        value={crPhoneDraft}
                        onChange={(e) => setCrPhoneDraft(e.target.value)}
                        placeholder="उदा. 9028154294"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingContact(false)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 font-bold text-xs"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>रद्द करा</span>
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>बदल सेव्ह करा</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    {/* Assistant Engineer Card */}
                    <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/35 border border-blue-200/80 dark:border-blue-800/80 p-3.5 space-y-2">
                      <div className="flex items-center gap-2 text-[11px] font-bold text-blue-700 dark:text-blue-300">
                        <UserCheck className="w-4 h-4 shrink-0" />
                        <span>सहाय्यक अभियंता (Assistant Engineer)</span>
                      </div>
                      <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                        {liveContact.aeName}
                      </div>
                      {liveContact.aePhone && (
                        <a
                          href={toTelHref(liveContact.aePhone)}
                          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors shadow-sm"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>
                            संपर्क: {toMarathiDigits(liveContact.aePhone)} ({toAsciiDigits(liveContact.aePhone)})
                          </span>
                        </a>
                      )}
                    </div>

                    {/* Control Room Operations */}
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 p-3.5 space-y-2">
                      <div className="flex items-center gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>नियंत्रण कक्ष कार्यप्रणाली (Control Room Desk)</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        २४ × ७ शिफ्ट संचलन, दैनिक एनर्जी लॉस नोंदणी, फीडर शटडाऊन व सुरक्षा परवाना (PTW) व्यवस्थापन.
                      </p>
                      <div className="pt-1">
                        <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                          उपकेंद्र संपर्क क्रमांक (24×7 Control Room)
                        </div>
                        {liveContact.controlRoomPhone && (
                          <a
                            href={toTelHref(liveContact.controlRoomPhone)}
                            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors shadow-sm"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>
                              {toMarathiDigits(liveContact.controlRoomPhone)} ({toAsciiDigits(liveContact.controlRoomPhone)})
                            </span>
                          </a>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
