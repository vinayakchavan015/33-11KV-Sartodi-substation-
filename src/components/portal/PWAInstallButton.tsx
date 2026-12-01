import React, { useState } from 'react';
import { MonitorDown, X, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        title="डेस्कटॉप किंवा मोबाईलवर ॲप आयकॉन इन्स्टॉल करा"
        className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg shadow-sm transition-colors whitespace-nowrap shrink-0"
      >
        <MonitorDown className="w-3.5 h-3.5" />
        <span>ॲप इन्स्टॉल करा</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        title="डेस्कटॉप किंवा होम स्क्रीनवर ॲप आयकॉन जोडा"
        className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 text-xs font-bold px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0"
      >
        <MonitorDown className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">डेस्कटॉप आयकॉन</span>
      </button>

      {showGuide && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <MonitorDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Sartodi Grid — डेस्कटॉप / मोबाईल आयकॉन जोडा</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <div className="text-xs text-slate-700 dark:text-slate-300 space-y-2 leading-relaxed">
                <p className="font-bold text-slate-900 dark:text-white">
                  iPhone / iPad (Safari) वर आयकॉन जोडण्यासाठी:
                </p>
                <ol className="list-decimal list-inside space-y-1.5">
                  <li>Safari च्या खालच्या बारमधील <strong>Share</strong> बटनावर टॅप करा.</li>
                  <li>खाली स्क्रोल करून <strong>Add to Home Screen</strong> निवडा.</li>
                  <li>वरच्या कोपऱ्यातील <strong>Add</strong> दाबा—आयकॉन होम स्क्रीनवर दिसेल.</li>
                </ol>
              </div>
            ) : (
              <div className="text-xs text-slate-700 dark:text-slate-300 space-y-3 leading-relaxed">
                <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-3 space-y-1">
                  <div className="font-extrabold text-blue-900 dark:text-blue-200">
                    कॉम्प्युटर / लॅपटॉप (Chrome किंवा Edge Desktop):
                  </div>
                  <p>
                    वरच्या ॲड्रेस बारच्या उजव्या कोपऱ्यातील <strong>Install (⊕ / मॉनिटर)</strong> आयकॉनवर क्लिक करा किंवा <strong>⋮ मेनू → Cast, save, and share → Install page as app</strong> निवडा—थेट Desktop वर <strong>Sartodi Grid</strong> आयकॉन तयार होईल!
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 space-y-1">
                  <div className="font-extrabold text-emerald-900 dark:text-emerald-200">
                    Android मोबाईल (Chrome):
                  </div>
                  <p>
                    वरच्या <strong>⋮ तीन डॉट्स</strong> वर टॅप करा → <strong>Add to Home screen / Install app</strong> निवडा.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-bold text-xs py-2.5 rounded-xl"
            >
              बंद करा
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="no-print fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 border border-amber-400 px-3.5 py-2 text-xs font-bold text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>ऑफलाईन मोड — जतन केलेला डेटा वापरला जात आहे</span>
    </div>
  );
};
