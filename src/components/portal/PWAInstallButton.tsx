import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  MonitorDown,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  WifiOff,
  X
} from 'lucide-react';
import {
  useOnlineStatus,
  usePWAInstall,
  usePWAUpdate
} from '../../hooks/usePWAInstall';

const BANNER_DISMISSED_KEY = 'sartodi_play_banner_dismissed_v1';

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
        title="Play Store ॲपप्रमाणे मोबाईल किंवा डेस्कटॉपवर इन्स्टॉल करा"
        className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-3 py-1.5 rounded-lg shadow-sm transition-colors whitespace-nowrap shrink-0 active:scale-95"
      >
        <Download className="w-3.5 h-3.5" />
        <span>ॲप इन्स्टॉल करा</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        title="मोबाईल किंवा डेस्कटॉपवर Play Store ॲपप्रमाणे इन्स्टॉल करा"
        className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 text-xs font-bold px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0"
      >
        <MonitorDown className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">ॲप इन्स्टॉल</span>
      </button>

      {showGuide && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 pb-safe shadow-2xl space-y-4 app-sheet-enter"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Play Store-style App Identity Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3.5">
              <div className="flex items-center gap-3">
                <img
                  src="./pwa-192x192.png"
                  alt="Sartodi Grid App Icon"
                  className="w-14 h-14 rounded-2xl shadow-md border border-slate-200 dark:border-slate-700 shrink-0"
                />
                <div>
                  <div className="text-base font-black text-slate-900 dark:text-white leading-tight">
                    Sartodi Grid (284619)
                  </div>
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    महावितरण • अधिकृत उपकेंद्र ॲप
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="w-3 h-3" /> सुरक्षित PWA
                    </span>
                    <span>•</span>
                    <span>ऑफलाईन कार्यरत</span>
                    <span>•</span>
                    <span>फ्री</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="text-xs text-slate-700 dark:text-slate-300 space-y-2 leading-relaxed">
                <p className="font-extrabold text-slate-900 dark:text-white">
                  iPhone / iPad (Safari) वर ॲप इन्स्टॉल करण्यासाठी:
                </p>
                <ol className="list-decimal list-inside space-y-1.5">
                  <li>Safari च्या खालच्या बारमधील <strong>Share</strong> बटनावर टॅप करा.</li>
                  <li>खाली स्क्रोल करून <strong>Add to Home Screen</strong> निवडा.</li>
                  <li>वरच्या कोपऱ्यातील <strong>Add</strong> दाबा — अ‍ॅप फुल-स्क्रीन सुरू होईल.</li>
                </ol>
              </div>
            ) : (
              <div className="text-xs text-slate-700 dark:text-slate-300 space-y-2.5 leading-relaxed">
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 space-y-1">
                  <div className="font-extrabold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Android मोबाईल (Play Store ॲपप्रमाणे इन्स्टॉल):</span>
                  </div>
                  <p>
                    Chrome मध्ये उजव्या वरच्या <strong>⋮ तीन डॉट्स</strong> वर टॅप करा → <strong>Install app / Add to Home screen → Install</strong> दाबा. काही सेकंदांत तुमच्या मोबाईल App Drawer मध्ये <strong>Sartodi Grid</strong> ॲप तयार होईल!
                  </p>
                </div>
                <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-3 space-y-1">
                  <div className="font-extrabold text-blue-900 dark:text-blue-200">
                    लॅपटॉप / कॉम्प्युटर (Chrome / Edge):
                  </div>
                  <p>
                    ॲड्रेस बारच्या उजव्या कोपऱ्यातील <strong>Install (⊕)</strong> आयकॉनवर क्लिक करा किंवा <strong>⋮ मेनू → Install Sartodi Grid</strong> निवडा.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-2.5 rounded-xl shadow-sm"
            >
              ठीक आहे
            </button>
          </div>
        </div>
      )}
    </>
  );
};

/**
 * Play Store-style Native App Install Card shown on mobile/desktop browser
 * when app is not yet installed in standalone mode.
 */
export const PlayStoreInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, isAndroid, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(BANNER_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [showInstructions, setShowInstructions] = useState(false);

  if (isInstalled || dismissed) return null;
  // Show automatically if native install prompt is ready OR user is on Android/iOS mobile browser
  if (!isInstallable && !isAndroid && !isIOS) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(BANNER_DISMISSED_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleInstallClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) setDismissed(true);
    } else {
      setShowInstructions((s) => !s);
    }
  };

  return (
    <div className="no-print mb-4 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 rounded-2xl p-3 sm:p-3.5 shadow-sm">
      <div className="flex items-center gap-3">
        <img
          src="./pwa-192x192.png"
          alt="Sartodi Grid"
          className="w-12 h-12 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-black text-slate-900 dark:text-white truncate">
              Sartodi Grid ॲप
            </span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
            फुल-स्क्रीन अ‍ॅप • ऑफलाईन सपोर्ट • जलद लोड
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleInstallClick()}
          className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl shadow-sm shrink-0 active:scale-95 transition-transform"
        >
          <Download className="w-3.5 h-3.5" />
          <span>इन्स्टॉल</span>
        </button>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="बॅनर बंद करा"
          className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {showInstructions && !isInstallable && (
        <div className="mt-2.5 pt-2.5 border-t border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300 leading-relaxed">
          {isIOS
            ? 'Safari मध्ये खालील Share आयकॉन दाबा → "Add to Home Screen" → "Add" निवडा.'
            : 'Chrome मध्ये उजव्या वरच्या ⋮ मेनूवर टॅप करा → "Install app" किंवा "Add to Home screen" निवडा — Play Store ॲपप्रमाणे होम स्क्रीनवर इन्स्टॉल होईल.'}
        </div>
      )}
    </div>
  );
};

/**
 * Play Store-style Auto-Update Banner whenever a new version of the app is ready.
 */
export const AppUpdateToast: React.FC = () => {
  const { needRefresh, applyUpdate, dismissUpdate } = usePWAUpdate();

  if (!needRefresh) return null;

  return (
    <div className="no-print fixed top-16 right-3 left-3 sm:left-auto sm:w-96 z-50 bg-slate-900 dark:bg-blue-950 text-white border border-blue-500/50 rounded-2xl p-3.5 shadow-2xl flex items-center gap-3">
      <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
        <RefreshCw className="w-4 h-4 text-white animate-spin" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-black">नवीन अ‍ॅप अपडेट उपलब्ध आहे!</div>
        <div className="text-[11px] text-blue-200">
          ताज्या सुविधांसाठी आता १-टॅप अपडेट करा.
        </div>
      </div>
      <button
        type="button"
        onClick={() => void applyUpdate()}
        className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold px-3 py-1.5 rounded-xl shrink-0"
      >
        अपडेट करा
      </button>
      <button
        type="button"
        onClick={dismissUpdate}
        aria-label="बंद करा"
        className="p-1 text-slate-400 hover:text-white shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

/**
 * Brief branded native splash overlay shown ONLY when launched as an installed standalone app.
 */
export const AppLaunchSplash: React.FC = () => {
  const { isInstalled } = usePWAInstall();
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    return standalone;
  });

  useEffect(() => {
    if (!visible) return;
    const t = window.setTimeout(() => setVisible(false), 550);
    return () => window.clearTimeout(t);
  }, [visible]);

  if (!isInstalled || !visible) return null;

  return (
    <div className="no-print fixed inset-0 z-[100] bg-[#0b1f44] text-white flex flex-col items-center justify-center gap-4 app-splash-fade">
      <img
        src="./pwa-192x192.png"
        alt="Sartodi Grid"
        className="w-20 h-20 rounded-3xl shadow-2xl border-2 border-blue-400/40"
      />
      <div className="text-center">
        <div className="text-lg font-black tracking-tight">Sartodi Grid</div>
        <div className="text-xs font-bold text-blue-200 mt-0.5">
          महावितरण 33/11 kV सरतोडी उपकेंद्र (284619)
        </div>
      </div>
    </div>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="no-print fixed bottom-20 lg:bottom-4 left-3 z-50 flex items-center gap-2 rounded-xl bg-amber-600 border border-amber-400 px-3.5 py-2 text-xs font-bold text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>ऑफलाईन मोड — जतन केलेला डेटा वापरला जात आहे</span>
    </div>
  );
};
