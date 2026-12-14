import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Zap,
  Moon,
  Sun,
  Lock,
  ShieldCheck,
  KeyRound,
  Plus,
  FileText,
  X,
  Eye,
  Users,
  Mail,
  LogIn
} from 'lucide-react';
import { PortalStore, PortalViewId, SubstationRecord } from '../../types/portal';
import { StaffRole, SyncChipStatus } from '../../utils/firestoreSync';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../../firebase';
import { PWAInstallButton } from './PWAInstallButton';

interface PortalHeaderProps {
  store: PortalStore;
  activeSub: SubstationRecord;
  isAdmin: boolean;
  canOperate: boolean;
  isDark: boolean;
  fbUser: User | null;
  cloudRole: StaffRole | null;
  syncStatus: SyncChipStatus;
  pendingRequestsCount: number;
  onGoogleLogin: () => Promise<void>;
  onEmailPasswordLogin: (email: string, password: string) => Promise<void>;
  onResetAdminPassword: () => Promise<void>;
  onLogout: () => Promise<void>;
  onOpenStaffModal: () => void;
  onToggleTheme: () => void;
  onSwitchSubstation: (id: string) => void;
  onAddSubstation: (name: string, code: string, division: string) => void;
  onNavigate: (view: PortalViewId) => void;
}

const SYNC_CHIP_META: Record<
  SyncChipStatus,
  { text: string; className: string }
> = {
  loading: {
    text: '☁️ लोड होत आहे…',
    className:
      'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700'
  },
  'live-ro': {
    text: '☁️ लाईव्ह (फक्त पाहणे)',
    className:
      'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
  },
  synced: {
    text: '☁️ क्लाउड सिंक चालू',
    className:
      'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
  },
  pending: {
    text: '☁️ सेव्ह प्रलंबित…',
    className:
      'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700'
  },
  saving: {
    text: '☁️ सेव्ह होत आहे…',
    className:
      'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700'
  },
  saved: {
    text: '☁️ क्लाउडवर सेव्ह झाले ✓',
    className:
      'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
  },
  empty: {
    text: '☁️ क्लाउड रिकामे',
    className:
      'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700'
  },
  offline: {
    text: '📴 ऑफलाईन — स्थानिक डेटा',
    className:
      'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700'
  },
  'rules-error': {
    text: '⚠️ Firestore Rules तपासा',
    className:
      'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700'
  },
  error: {
    text: '⚠️ क्लाउड त्रुटी',
    className:
      'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700'
  }
};

export const PortalHeader: React.FC<PortalHeaderProps> = ({
  store,
  activeSub,
  isAdmin,
  canOperate,
  isDark,
  fbUser,
  cloudRole,
  syncStatus,
  pendingRequestsCount,
  onGoogleLogin,
  onEmailPasswordLogin,
  onResetAdminPassword,
  onLogout,
  onOpenStaffModal,
  onToggleTheme,
  onSwitchSubstation,
  onAddSubstation,
  onNavigate
}) => {
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [emailInput, setEmailInput] = useState(BOOTSTRAPPED_ADMIN_EMAIL);
  const [passInput, setPassInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  const [showAddSub, setShowAddSub] = useState(false);
  const [subName, setSubName] = useState('');
  const [subCode, setSubCode] = useState('');
  const [subDiv, setSubDiv] = useState('');

  const chip = SYNC_CHIP_META[syncStatus];
  const substations = Object.values(store.substations);

  const handleEmailLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim() || !passInput) {
      setLoginError('कृपया ईमेल आणि पासवर्ड दोन्ही प्रविष्ट करा.');
      return;
    }
    setLoginBusy(true);
    setLoginError('');
    try {
      await onEmailPasswordLogin(emailInput.trim(), passInput);
      setShowAdminLogin(false);
      setPassInput('');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setLoginError(
          'Firebase Console मध्ये Email/Password सुरू नाही. कृपया वरच्या Google लॉगिन बटणाने 1-क्लिकमध्ये लॉगिन करा किंवा Firebase Console मध्ये Email/Password सुरू करा.'
        );
      } else if (
        code === 'auth/wrong-password' ||
        code === 'auth/invalid-credential' ||
        code === 'auth/user-not-found'
      ) {
        setLoginError('ईमेल किंवा पासवर्ड चुकीचा आहे. कृपया पुन्हा तपासा.');
      } else if (code === 'auth/too-many-requests') {
        setLoginError('खूप वेळा चुकीचा प्रयत्न झाला आहे. कृपया थोड्या वेळाने प्रयत्न करा.');
      } else {
        setLoginError('लॉगिन अयशस्वी झाले. कृपया Google लॉगिन किंवा योग्य पासवर्ड वापरा.');
      }
    } finally {
      setLoginBusy(false);
    }
  };

  const handleGoogleAdminClick = async () => {
    setLoginBusy(true);
    setLoginError('');
    try {
      await onGoogleLogin();
      setShowAdminLogin(false);
    } catch {
      setLoginError('Google लॉगिन रद्द झाले किंवा पॉपअप ब्लॉक झाले.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleConfirmResetPassword = async () => {
    setResetBusy(true);
    try {
      await onResetAdminPassword();
      setShowResetConfirm(false);
    } finally {
      setResetBusy(false);
    }
  };

  const handleCreateSub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim() || !subCode.trim()) return;
    onAddSubstation(
      subName.trim(),
      subCode.trim(),
      subDiv.trim() || 'MSEDCL Maharashtra'
    );
    setSubName('');
    setSubCode('');
    setSubDiv('');
    setShowAddSub(false);
  };

  return (
    <>
      <header className="no-print sticky top-0 z-40 pt-safe bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          {/* Brand Title + Role & Live Sync Chips */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm shrink-0 hover:bg-blue-700 transition-colors"
              aria-label="मुख्यपृष्ठावर जा"
            >
              <Zap className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight text-left hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  महावितरण (MSEDCL) | {activeSub.name} ({activeSub.code})
                </button>
                {/* Role Chip */}
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md border whitespace-nowrap shrink-0 ${
                    isAdmin
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                      : canOperate
                      ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-700'
                      : 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                  }`}
                >
                  {isAdmin ? (
                    <>
                      <ShieldCheck className="w-3 h-3" />
                      <span>ॲडमिन व्यू सक्रिय</span>
                    </>
                  ) : canOperate ? (
                    <>
                      <ShieldCheck className="w-3 h-3" />
                      <span>ऑपरेटर मोड</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3 h-3" />
                      <span>सदस्य व्यू (Read-Only)</span>
                    </>
                  )}
                </span>
                {/* Live Sync Status Chip */}
                <span
                  className={`inline-flex items-center text-[11px] font-bold px-2 py-0.5 rounded-md border whitespace-nowrap shrink-0 ${chip.className}`}
                >
                  {chip.text}
                </span>
              </div>
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {activeSub.division} • ऐतिहासिक व रिअल-टाईम डेटा (2024 पासून पुढे)
              </div>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            {/* Substation Switcher */}
            <select
              value={store.activeId}
              onChange={(e) => onSwitchSubstation(e.target.value)}
              aria-label="उपकेंद्र निवडा"
              className="border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-bold bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 max-w-[165px] sm:max-w-[205px] truncate"
            >
              {substations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowAddSub(true)}
                className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>उपकेंद्र</span>
              </button>
            )}

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              title="लाईट / डार्क मोड बदला"
              className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-amber-300 border border-slate-200 dark:border-slate-700 text-xs font-bold px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isDark ? 'लाईट मोड' : 'डार्क मोड'}</span>
            </button>

            {/* Desktop / Mobile PWA Install Button */}
            <PWAInstallButton />

            {/* Role Switcher Controls (Matches index_1.html) */}
            {!fbUser ? (
              <button
                type="button"
                onClick={() => {
                  setLoginError('');
                  setPassInput('');
                  setShowAdminLogin(true);
                }}
                className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm transition-colors whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>ॲडमिन लॉगिन</span>
              </button>
            ) : (
              <>
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={onOpenStaffModal}
                      className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span className="hidden md:inline">स्टाफ</span>
                      {pendingRequestsCount > 0 && (
                        <span className="ml-0.5 px-1.5 py-0.5 text-[10px] font-black rounded bg-rose-600 text-white tabular-nums">
                          {pendingRequestsCount}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowResetConfirm(true)}
                      className="inline-flex items-center gap-1 bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/40 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-xs font-bold px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span className="hidden lg:inline">पासवर्ड बदला</span>
                    </button>
                  </>
                )}
                {!isAdmin && cloudRole === null && (
                  <button
                    type="button"
                    onClick={onOpenStaffModal}
                    className="inline-flex items-center gap-1 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-xs font-bold px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>प्रवेश विनंती</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void onLogout()}
                  className="inline-flex items-center gap-1 bg-rose-100 hover:bg-rose-200 dark:bg-rose-900/40 dark:hover:bg-rose-900/60 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800 text-xs font-bold px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>सदस्य व्यूवर जा</span>
                </button>
              </>
            )}

            {/* Quick Monthly PDF Button */}
            <button
              type="button"
              onClick={() => onNavigate('pdf')}
              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>मासिक PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Admin Login Modal (Email/Password + 1-Click Google Admin Login) */}
      {showAdminLogin && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-4">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                ॲडमिन लॉगिन (Edit Access)
              </h3>
              <button
                type="button"
                onClick={() => setShowAdminLogin(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
              सदस्य व्यूमध्ये सर्व स्टाफला लॉगिनशिवाय लाईव्ह डेटा दिसतो. नोंदी जोडण्यासाठी, संपादित करण्यासाठी किंवा स्विच बदलण्यासाठी ॲडमिन लॉगिन करा.
            </p>

            {/* Primary 1-Click Google Admin Login */}
            <button
              type="button"
              disabled={loginBusy}
              onClick={() => void handleGoogleAdminClick()}
              className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-xs py-2.5 px-4 rounded-xl shadow-sm transition-colors mb-4"
            >
              <LogIn className="w-4 h-4" />
              <span>Google खात्याने 1-क्लिक ॲडमिन लॉगिन करा</span>
            </button>

            <div className="relative flex items-center justify-center my-3">
              <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
              <span className="bg-white dark:bg-slate-900 px-2.5 text-[11px] font-bold text-slate-400 whitespace-nowrap">
                किंवा ईमेल व पासवर्डने लॉगिन करा
              </span>
              <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
            </div>

            <form onSubmit={handleEmailLoginSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  ॲडमिन ईमेल
                </label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    setLoginError('');
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  ॲडमिन पासवर्ड
                </label>
                <input
                  type="password"
                  required
                  value={passInput}
                  onChange={(e) => {
                    setPassInput(e.target.value);
                    setLoginError('');
                  }}
                  placeholder="पासवर्ड प्रविष्ट करा..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {loginError && (
                <div className="text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg px-3 py-2">
                  {loginError}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdminLogin(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs py-2.5 rounded-xl"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  disabled={loginBusy}
                  className="flex-1 bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-60 text-white font-bold text-xs py-2.5 rounded-xl shadow-sm"
                >
                  {loginBusy ? 'तपासत आहे…' : 'पासवर्डने लॉगिन करा'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password Reset Confirmation Modal (No window.confirm) */}
      {showResetConfirm && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-sm w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-4">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Mail className="w-4 h-4 text-amber-600" />
                ॲडमिन पासवर्ड बदला
              </h3>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
              <span className="font-bold text-slate-900 dark:text-white">
                {fbUser?.email || BOOTSTRAPPED_ADMIN_EMAIL}
              </span>{' '}
              या ईमेलवर पासवर्ड रीसेट लिंक पाठवायची का?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs py-2.5 rounded-xl"
              >
                रद्द करा
              </button>
              <button
                type="button"
                disabled={resetBusy}
                onClick={() => void handleConfirmResetPassword()}
                className="flex-1 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-bold text-xs py-2.5 rounded-xl"
              >
                {resetBusy ? 'पाठवत आहे…' : 'रीसेट लिंक पाठवा'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Substation Modal */}
      {showAddSub && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-4">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                नवीन MSEDCL उपकेंद्र जोडा
              </h3>
              <button
                type="button"
                onClick={() => setShowAddSub(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSub} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  उपकेंद्राचे नाव
                </label>
                <input
                  type="text"
                  required
                  placeholder="उदा. 33/11 kV सफाळा उपकेंद्र"
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  उपकेंद्र कोड
                </label>
                <input
                  type="text"
                  required
                  placeholder="उदा. 284620"
                  value={subCode}
                  onChange={(e) => setSubCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  विभाग / परिमंडळ
                </label>
                <input
                  type="text"
                  placeholder="उदा. पालघर विभाग, कल्याण परिमंडळ"
                  value={subDiv}
                  onChange={(e) => setSubDiv(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddSub(false)}
                  className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs py-2.5 rounded-xl"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2.5 rounded-xl"
                >
                  तयार करा
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
