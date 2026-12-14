import React, { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BatteryCharging,
  Calculator,
  CalendarCheck2,
  ClipboardList,
  Cpu,
  FileText,
  GitBranch,
  Home,
  LayoutGrid,
  Users,
  Wrench,
  X
} from 'lucide-react';
import { PortalViewId } from '../../types/portal';

interface MobileBottomNavProps {
  activeView: PortalViewId;
  onNavigate: (view: PortalViewId) => void;
  openFaultsCount: number;
}

const ALL_APP_MODULES: {
  id: PortalViewId;
  label: string;
  icon: React.ReactNode;
  color: string;
}[] = [
  {
    id: 'home',
    label: 'मुख्यपृष्ठ',
    icon: <Home className="w-5 h-5" />,
    color: 'bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300'
  },
  {
    id: 'sld',
    label: 'SLD डायग्राम',
    icon: <GitBranch className="w-5 h-5" />,
    color: 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
  },
  {
    id: 'dlosses',
    label: 'दैनिक लॉस',
    icon: <Calculator className="w-5 h-5" />,
    color: 'bg-cyan-100 dark:bg-cyan-950/70 text-cyan-700 dark:text-cyan-300'
  },
  {
    id: 'tripping',
    label: 'ट्रिपिंग',
    icon: <AlertTriangle className="w-5 h-5" />,
    color: 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300'
  },
  {
    id: 'mmreport',
    label: 'Min-Max PDF',
    icon: <ClipboardList className="w-5 h-5" />,
    color: 'bg-orange-100 dark:bg-orange-950/70 text-orange-700 dark:text-orange-300'
  },
  {
    id: 'attendance',
    label: 'मासिक हजेरी',
    icon: <CalendarCheck2 className="w-5 h-5" />,
    color: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
  },
  {
    id: 'analytics',
    label: 'अ‍ॅनालिटिक्स',
    icon: <BarChart3 className="w-5 h-5" />,
    color: 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300'
  },
  {
    id: 'equipment',
    label: 'नेमप्लेट्स',
    icon: <Cpu className="w-5 h-5" />,
    color: 'bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300'
  },
  {
    id: 'handover',
    label: 'हँडओव्हर',
    icon: <Users className="w-5 h-5" />,
    color: 'bg-violet-100 dark:bg-violet-950/70 text-violet-700 dark:text-violet-300'
  },
  {
    id: 'batio',
    label: 'बॅटरी बँक',
    icon: <BatteryCharging className="w-5 h-5" />,
    color: 'bg-teal-100 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300'
  },
  {
    id: 'faults',
    label: 'बिघाड नोंद',
    icon: <Wrench className="w-5 h-5" />,
    color: 'bg-pink-100 dark:bg-pink-950/70 text-pink-700 dark:text-pink-300'
  },
  {
    id: 'pdf',
    label: 'मासिक PDF',
    icon: <FileText className="w-5 h-5" />,
    color: 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
  }
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeView,
  onNavigate,
  openFaultsCount
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const primaryTabs: { id: PortalViewId; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'होम', icon: <Home className="w-5 h-5" /> },
    { id: 'sld', label: 'SLD', icon: <GitBranch className="w-5 h-5" /> },
    { id: 'dlosses', label: 'लॉस', icon: <Calculator className="w-5 h-5" /> },
    { id: 'attendance', label: 'हजेरी', icon: <CalendarCheck2 className="w-5 h-5" /> }
  ];

  const isDrawerViewActive = !primaryTabs.some((t) => t.id === activeView);

  const handleSelect = (view: PortalViewId) => {
    setDrawerOpen(false);
    onNavigate(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* Native Android Bottom Sheet Drawer for All 11 Modules */}
      {drawerOpen && (
        <div
          className="no-print lg:hidden fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-full bg-white dark:bg-slate-900 rounded-t-3xl border-t border-slate-200 dark:border-slate-700 shadow-2xl p-4 pb-safe app-sheet-enter"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Native drag handle */}
            <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-3" />

            <div className="flex items-center justify-between mb-3 px-1">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  सर्व विभाग व रजिस्टर्स
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Sartodi Grid (284619) • जलद नेव्हिगेशन
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-300"
                aria-label="बंद करा"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 max-h-[62vh] overflow-y-auto pb-2">
              {ALL_APP_MODULES.map((mod) => {
                const isActive = activeView === mod.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleSelect(mod.id)}
                    className={`relative flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border transition-transform active:scale-95 ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 ring-1 ring-blue-500/40'
                        : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200/80 dark:border-slate-700/70'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${mod.color}`}
                    >
                      {mod.icon}
                    </div>
                    <span className="text-[11px] font-extrabold text-slate-800 dark:text-slate-100 text-center leading-tight">
                      {mod.label}
                    </span>
                    {mod.id === 'faults' && openFaultsCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center tabular-nums">
                        {openFaultsCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Material-3 Native Bottom Navigation Bar (Mobile & Tablet) */}
      <nav
        aria-label="मुख्य ॲप नेव्हिगेशन"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_16px_rgba(15,23,42,0.08)] pb-safe select-none"
      >
        <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
          {primaryTabs.map((tab) => {
            const active = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelect(tab.id)}
                className="flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform"
              >
                <span
                  className={`w-12 h-7 rounded-full flex items-center justify-center transition-colors ${
                    active
                      ? 'bg-blue-100 dark:bg-blue-900/70 text-blue-700 dark:text-blue-300'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tab.icon}
                </span>
                <span
                  className={`text-[10px] font-extrabold leading-none ${
                    active
                      ? 'text-blue-700 dark:text-blue-300'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}

          {/* 5th Tab: All Modules Drawer */}
          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            className="relative flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform"
          >
            <span
              className={`relative w-12 h-7 rounded-full flex items-center justify-center transition-colors ${
                drawerOpen || isDrawerViewActive
                  ? 'bg-blue-100 dark:bg-blue-900/70 text-blue-700 dark:text-blue-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <LayoutGrid className="w-5 h-5" />
              {openFaultsCount > 0 && (
                <span className="absolute -top-0.5 right-2 w-2 h-2 rounded-full bg-rose-600 ring-2 ring-white dark:ring-slate-900" />
              )}
            </span>
            <span
              className={`text-[10px] font-extrabold leading-none ${
                drawerOpen || isDrawerViewActive
                  ? 'text-blue-700 dark:text-blue-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              विभाग
            </span>
          </button>
        </div>
      </nav>
    </>
  );
};
