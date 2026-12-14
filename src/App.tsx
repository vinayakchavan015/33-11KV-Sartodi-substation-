import React, { useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User
} from 'firebase/auth';
import { UploadCloud } from 'lucide-react';
import {
  NameplateCategory,
  PortalStore,
  PortalViewId,
  SubstationRecord
} from './types/portal';
import {
  ensureSubSchema,
  loadPortalStore,
  savePortalStore,
  THEME_KEY
} from './utils/portalStorage';
import { LiveMonthRollup } from './utils/automationEngine';
import { createDefaultSartodi, getTodayStr } from './data/sartodiMasterData';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, googleProvider } from './firebase';
import {
  approveStaffAccessRequest,
  CloudAccessRequest,
  CloudMember,
  deleteAccessRequest,
  ensureUserProfile,
  getOwnAccessRequest,
  listUserMemberships,
  RecordModuleKey,
  rejectStaffAccessRequest,
  resolveUserSubstationRole,
  revokeMember,
  seedCloudSubstation,
  StaffRole,
  submitAccessRequest,
  subscribeAdminStaffRoster,
  subscribeOwnMemberDoc,
  subscribeSubstationRealtime,
  SyncChipStatus,
  updateMemberRole,
  updateSubstationMeta,
  uploadLocalSubstationToCloud,
  writeRecordModule
} from './utils/firestoreSync';
import { PortalHeader } from './components/portal/PortalHeader';
import { HomeDashboard } from './components/portal/HomeDashboard';
import { SldView } from './components/portal/SldView';
import { AnalyticsView } from './components/portal/AnalyticsView';
import {
  EquipmentMasterView,
  NameplateModal
} from './components/portal/EquipmentMasterView';
import {
  BatteryView,
  EnergyView,
  HandoverView,
  PdfAndIoView,
  TrippingView
} from './components/portal/DailyRegistersView';
import { DailyLossCalcView } from './components/portal/DailyLossCalcView';
import {
  ALL_MM_SHEETS,
  FaultsView,
  MinMaxReportView,
  MmReportSheetId
} from './components/portal/MinMaxAndFaultsView';
import { StaffSyncModal } from './components/portal/StaffSyncModal';
import {
  AppLaunchSplash,
  AppUpdateToast,
  OfflineIndicator,
  PlayStoreInstallBanner
} from './components/portal/PWAInstallButton';
import { AdminFaultChatbot } from './components/portal/AdminFaultChatbot';
import { AttendanceView } from './components/portal/AttendanceView';
import { MobileBottomNav } from './components/portal/MobileBottomNav';

const VALID_PORTAL_VIEWS: PortalViewId[] = [
  'home',
  'sld',
  'analytics',
  'equipment',
  'tripping',
  'energy',
  'handover',
  'batio',
  'pdf',
  'dlosses',
  'mmreport',
  'faults',
  'attendance'
];

function getInitialViewFromUrl(): PortalViewId {
  try {
    const param = new URLSearchParams(window.location.search).get('view') as PortalViewId | null;
    if (param && VALID_PORTAL_VIEWS.includes(param)) {
      return param;
    }
  } catch {
    // ignore URL parse errors
  }
  return 'home';
}

interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'warn' | 'error';
}

export default function App() {
  const [store, setStore] = useState<PortalStore>(() => loadPortalStore());
  const [activeView, setActiveView] = useState<PortalViewId>(() => getInitialViewFromUrl());
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Firebase Auth & Real-Time Live Sync State
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [cloudRole, setCloudRole] = useState<StaffRole | null>(null);
  const [cloudCanDownloadPdf, setCloudCanDownloadPdf] = useState<boolean>(false);
  const [cloudLoaded, setCloudLoaded] = useState<boolean>(false);
  const [remoteEmpty, setRemoteEmpty] = useState<boolean>(false);
  const [uploadedOnce, setUploadedOnce] = useState<boolean>(false);
  const [syncErrorCode, setSyncErrorCode] = useState<string | null>(null);
  const [writePhase, setWritePhase] = useState<'idle' | 'pending' | 'saving' | 'saved' | 'error'>('idle');
  const [offlineFallback, setOfflineFallback] = useState<boolean>(false);
  const [minMaxNeedsCloudSync, setMinMaxNeedsCloudSync] = useState<boolean>(false);
  const autoSyncedMinMaxRef = useRef<boolean>(false);
  const [nameplatesNeedsCloudSync, setNameplatesNeedsCloudSync] = useState<boolean>(false);
  const autoSyncedNameplatesRef = useRef<boolean>(false);
  const [analyticsNeedsCloudSync, setAnalyticsNeedsCloudSync] = useState<boolean>(false);
  const autoSyncedAnalyticsRef = useRef<boolean>(false);
  const [dailyLossesNeedsCloudSync, setDailyLossesNeedsCloudSync] = useState<boolean>(false);
  const autoSyncedDailyLossesRef = useRef<boolean>(false);
  const [attendanceNeedsCloudSync, setAttendanceNeedsCloudSync] = useState<boolean>(false);
  const autoSyncedAttendanceRef = useRef<boolean>(false);

  // First-time cloud upload inline confirmation state (no window.confirm)
  const [confirmingUpload, setConfirmingUpload] = useState<boolean>(false);
  const [uploadingCloud, setUploadingCloud] = useState<boolean>(false);

  const [members, setMembers] = useState<CloudMember[]>([]);
  const [requests, setRequests] = useState<CloudAccessRequest[]>([]);
  const [ownRequest, setOwnRequest] = useState<CloudAccessRequest | null>(null);
  const [showStaffModal, setShowStaffModal] = useState<boolean>(false);

  const debounceTimers = useRef<Record<string, number>>({});
  const savedResetTimer = useRef<number | null>(null);

  // Shared Nameplate Modal state (can be opened from SLD or Equipment Master)
  const [npModal, setNpModal] = useState<{
    cat: NameplateCategory;
    id: string | null;
  } | null>(null);

  // Module 11 deep-link configuration (from Module 10 or Module 12)
  const [mmConfig, setMmConfig] = useState<{
    tab: 'entry' | 'pdf';
    ym: string;
    sheets: MmReportSheetId[];
    key: number;
  }>({
    tab: 'entry',
    ym: getTodayStr().slice(0, 7),
    sheets: ALL_MM_SHEETS,
    key: 0
  });

  useEffect(() => {
    savePortalStore(store);
  }, [store]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#090e1a' : '#0f2952');
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [isDark]);

  // Native Android hardware back button / gesture support inside installed PWA
  const navigateToView = (nextView: PortalViewId) => {
    setActiveView((curr) => {
      if (curr === nextView) return curr;
      try {
        window.history.pushState({ portalView: nextView }, '');
      } catch {
        // ignore sandboxed history errors
      }
      return nextView;
    });
  };

  useEffect(() => {
    try {
      if (!window.history.state?.portalView) {
        window.history.replaceState({ portalView: activeView }, '');
      }
    } catch {
      // ignore sandboxed history errors
    }
    const handlePopState = (ev: PopStateEvent) => {
      const target = ev.state?.portalView as PortalViewId | undefined;
      if (target && VALID_PORTAL_VIEWS.includes(target)) {
        setActiveView(target);
      } else {
        setActiveView('home');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const notify = (
    text: string,
    type: 'success' | 'warn' | 'error' = 'success'
  ) => {
    const id = Date.now();
    setToast({ id, text, type });
    window.setTimeout(() => {
      setToast((curr) => (curr && curr.id === id ? null : curr));
    }, 3800);
  };

  const activeSub: SubstationRecord =
    store.substations[store.activeId] || Object.values(store.substations)[0];

  // Effective permissions:
  // Member View is live Read-Only without login. Verified Admin/Operator unlocks editing.
  // PDF downloads are strictly locked unless Admin or explicitly granted by Admin.
  const isAdmin = Boolean(fbUser && fbUser.emailVerified && cloudRole === 'admin');
  const canOperate = Boolean(
    fbUser && fbUser.emailVerified && (cloudRole === 'admin' || cloudRole === 'operator')
  );
  const canDownloadPdf =
    isAdmin || Boolean(fbUser && fbUser.emailVerified && cloudRole && cloudCanDownloadPdf);
  const canCloudWrite = canOperate && cloudLoaded && (!remoteEmpty || uploadedOnce);

  useEffect(() => {
    document.body.classList.toggle('pdf-locked', !canDownloadPdf);
    return () => {
      document.body.classList.remove('pdf-locked');
    };
  }, [canDownloadPdf]);

  const handlePdfLocked = () => {
    notify(
      'PDF डाउनलोड करण्यासाठी ॲडमिनची परवानगी आवश्यक आहे. कृपया Google लॉगिन करून ॲडमिनकडून PDF परवानगी घ्या.',
      'warn'
    );
    setShowStaffModal(true);
  };

  // Compute header Live Sync Status Chip matching index_1.html
  const syncStatus: SyncChipStatus = (() => {
    if (syncErrorCode === 'permission-denied') return 'rules-error';
    if (syncErrorCode) return 'error';
    if (!cloudLoaded) return offlineFallback ? 'offline' : 'loading';
    if (remoteEmpty && !uploadedOnce) return 'empty';
    if (writePhase === 'pending') return 'pending';
    if (writePhase === 'saving') return 'saving';
    if (writePhase === 'saved') return 'saved';
    if (writePhase === 'error') return 'error';
    return canOperate ? 'synced' : 'live-ro';
  })();

  // 1. Live Cloud Subscription — starts IMMEDIATELY on mount without requiring login (Member View Read-Only)
  useEffect(() => {
    let cancelled = false;
    setCloudLoaded(false);
    setOfflineFallback(false);
    setSyncErrorCode(null);

    const offlineTimer = window.setTimeout(() => {
      if (!cancelled) setOfflineFallback(true);
    }, 12000);

    const unsub = subscribeSubstationRealtime(
      store.activeId,
      (patch) => {
        if (cancelled) return;
        setStore((prev) => {
          const current = prev.substations[store.activeId];
          if (!current) return prev;
          return {
            ...prev,
            substations: {
              ...prev.substations,
              [store.activeId]: { ...current, ...patch }
            }
          };
        });
      },
      (meta) => {
        if (cancelled) return;
        window.clearTimeout(offlineTimer);
        setCloudLoaded(meta.loaded);
        setRemoteEmpty(meta.remoteEmpty);
        setSyncErrorCode(meta.errorCode);
        if (!meta.remoteEmpty) {
          setUploadedOnce(true);
        }
      },
      (needsSync) => {
        if (!cancelled) setMinMaxNeedsCloudSync(needsSync);
      },
      (needsSync) => {
        if (!cancelled) setNameplatesNeedsCloudSync(needsSync);
      },
      (needsSync) => {
        if (!cancelled) setAnalyticsNeedsCloudSync(needsSync);
      },
      (needsSync) => {
        if (!cancelled) setDailyLossesNeedsCloudSync(needsSync);
      },
      (needsSync) => {
        if (!cancelled) setAttendanceNeedsCloudSync(needsSync);
      }
    );

    return () => {
      cancelled = true;
      window.clearTimeout(offlineTimer);
      unsub();
    };
  }, [store.activeId]);

  // 1b. Automatically push merged Nov 1–17, 2026 Min-Max data to Firestore once when Admin/Operator is connected
  useEffect(() => {
    if (
      !fbUser ||
      !canCloudWrite ||
      !minMaxNeedsCloudSync ||
      activeSub.id !== 'sub_284619' ||
      autoSyncedMinMaxRef.current
    ) {
      return;
    }
    const curMinMax = activeSub.minmax || {};
    if (Object.keys(curMinMax).length === 0) return;
    autoSyncedMinMaxRef.current = true;
    setMinMaxNeedsCloudSync(false);
    setWritePhase('saving');
    void writeRecordModule(
      activeSub.id,
      'minmax',
      { dataMap: curMinMax },
      fbUser.uid
    )
      .then(() => {
        markSavedTransient();
        notify('ऑक्टोबर व नोव्हेंबर २०२६ Min-Max डेटा Firebase क्लाउडवर सेव्ह झाला!', 'success');
      })
      .catch(() => {
        autoSyncedMinMaxRef.current = false;
        setWritePhase('error');
      });
  }, [fbUser, canCloudWrite, minMaxNeedsCloudSync, activeSub.id, activeSub.minmax]);

  // 1c. Automatically push upgraded real Sartodi nameplates to Firestore once when Admin is connected
  useEffect(() => {
    if (
      !fbUser ||
      !isAdmin ||
      !canCloudWrite ||
      !nameplatesNeedsCloudSync ||
      activeSub.id !== 'sub_284619' ||
      autoSyncedNameplatesRef.current
    ) {
      return;
    }
    if (!activeSub.nameplates?.transformers?.length) return;
    autoSyncedNameplatesRef.current = true;
    setNameplatesNeedsCloudSync(false);
    setWritePhase('saving');
    void writeRecordModule(
      activeSub.id,
      'nameplates',
      { dataMap: activeSub.nameplates as unknown as Record<string, unknown> },
      fbUser.uid
    )
      .then(() => {
        markSavedTransient();
        notify('सरतोडी उपकेंद्राचा अद्ययावत नेमप्लेट डेटा Firebase क्लाउडवर सेव्ह झाला!', 'success');
      })
      .catch(() => {
        autoSyncedNameplatesRef.current = false;
        setWritePhase('error');
      });
  }, [fbUser, isAdmin, canCloudWrite, nameplatesNeedsCloudSync, activeSub.id, activeSub.nameplates]);

  // 1d. Automatically push updated Oct 2026 Substation Loss row to Firestore once when Admin is connected
  useEffect(() => {
    if (
      !fbUser ||
      !isAdmin ||
      !canCloudWrite ||
      !analyticsNeedsCloudSync ||
      activeSub.id !== 'sub_284619' ||
      autoSyncedAnalyticsRef.current
    ) {
      return;
    }
    if (!activeSub.lossHistory?.length) return;
    autoSyncedAnalyticsRef.current = true;
    setAnalyticsNeedsCloudSync(false);
    setWritePhase('saving');
    void writeRecordModule(
      activeSub.id,
      'analytics',
      {
        dataMap: {
          monthlySummary: activeSub.monthlySummary,
          lossHistory: activeSub.lossHistory
        }
      },
      fbUser.uid
    )
      .then(() => {
        markSavedTransient();
      })
      .catch(() => {
        autoSyncedAnalyticsRef.current = false;
        setWritePhase('error');
      });
  }, [fbUser, isAdmin, canCloudWrite, analyticsNeedsCloudSync, activeSub.id, activeSub.monthlySummary, activeSub.lossHistory]);

  // 1e. Automatically push Oct & Nov 2026 10-meter initial/final readings to Firestore once when Admin/Operator is connected
  useEffect(() => {
    if (
      !fbUser ||
      !canCloudWrite ||
      !dailyLossesNeedsCloudSync ||
      activeSub.id !== 'sub_284619' ||
      autoSyncedDailyLossesRef.current
    ) {
      return;
    }
    if (!activeSub.dailyLosses || Object.keys(activeSub.dailyLosses).length === 0) return;
    autoSyncedDailyLossesRef.current = true;
    setDailyLossesNeedsCloudSync(false);
    setWritePhase('saving');
    void writeRecordModule(
      activeSub.id,
      'dailyLosses',
      { dataMap: activeSub.dailyLosses },
      fbUser.uid
    )
      .then(() => {
        markSavedTransient();
        notify('नोव्हेंबर २०२६ दैनिक लॉस रीडिंग्स Firebase क्लाउडवर सेव्ह झाले!', 'success');
      })
      .catch(() => {
        autoSyncedDailyLossesRef.current = false;
        setWritePhase('error');
      });
  }, [fbUser, canCloudWrite, dailyLossesNeedsCloudSync, activeSub.id, activeSub.dailyLosses]);

  // 1f. Automatically push Nov 2026 Attendance & Duty Chart seed to Firestore once when Admin/Operator is connected
  useEffect(() => {
    if (
      !fbUser ||
      !canCloudWrite ||
      !attendanceNeedsCloudSync ||
      activeSub.id !== 'sub_284619' ||
      autoSyncedAttendanceRef.current
    ) {
      return;
    }
    if (!activeSub.attendance || Object.keys(activeSub.attendance).length === 0) return;
    autoSyncedAttendanceRef.current = true;
    setAttendanceNeedsCloudSync(false);
    setWritePhase('saving');
    void writeRecordModule(
      activeSub.id,
      'attendance',
      { dataMap: activeSub.attendance as unknown as Record<string, unknown> },
      fbUser.uid
    )
      .then(() => {
        markSavedTransient();
        notify('नोव्हेंबर २०२६ हजेरी व ड्युटी चार्ट Firebase क्लाउडवर सेव्ह झाला!', 'success');
      })
      .catch(() => {
        autoSyncedAttendanceRef.current = false;
        setWritePhase('error');
      });
  }, [fbUser, canCloudWrite, attendanceNeedsCloudSync, activeSub.id, activeSub.attendance]);

  // 2. Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      setAuthReady(true);
      if (!user) {
        setCloudRole(null);
        setCloudCanDownloadPdf(false);
        setMembers([]);
        setRequests([]);
        setOwnRequest(null);
        return;
      }

      if (!user.emailVerified) {
        setCloudRole(null);
        setCloudCanDownloadPdf(false);
        return;
      }

      try {
        await ensureUserProfile(user);
        const memberships = await listUserMemberships(user);
        if (memberships.length > 0) {
          setStore((prev) => {
            const nextSubs = { ...prev.substations };
            memberships.forEach((m) => {
              if (!nextSubs[m.substationId]) {
                nextSubs[m.substationId] = {
                  ...createDefaultSartodi(),
                  id: m.substationId,
                  name: m.substationName,
                  code: m.substationCode
                };
              }
            });
            return { ...prev, substations: nextSubs };
          });
        }
      } catch (err) {
        console.error('Auth profile sync error:', err);
      }
    });
    return () => unsub();
  }, []);

  // 3. Resolve signed-in user's role, live PDF permission & admin staff roster
  useEffect(() => {
    if (!authReady || !fbUser || !fbUser.emailVerified) return;

    let cancelled = false;
    let unsubRoster: (() => void) | null = null;
    let unsubOwnMember: (() => void) | null = null;

    const resolveRole = async () => {
      try {
        const resolved = await resolveUserSubstationRole(fbUser, store.activeId);
        if (cancelled) return;

        setCloudRole(resolved.role);
        setCloudCanDownloadPdf(resolved.canDownloadPdf);

        if (!resolved.isGlobalAdmin) {
          unsubOwnMember = subscribeOwnMemberDoc(store.activeId, fbUser.uid, (m) => {
            if (cancelled) return;
            setCloudRole(m.role);
            setCloudCanDownloadPdf(m.canDownloadPdf);
          });
        }

        if (!resolved.role) {
          const req = await getOwnAccessRequest(store.activeId, fbUser.uid);
          if (!cancelled) setOwnRequest(req);
          return;
        }

        if (resolved.role === 'admin') {
          unsubRoster = subscribeAdminStaffRoster(
            store.activeId,
            (mList) => {
              if (!cancelled) setMembers(mList);
            },
            (rList) => {
              if (!cancelled) setRequests(rList);
            }
          );
        }
      } catch (err) {
        console.error('Role resolution error:', err);
      }
    };

    void resolveRole();

    return () => {
      cancelled = true;
      unsubRoster?.();
      unsubOwnMember?.();
    };
  }, [authReady, fbUser, store.activeId]);

  const markSavedTransient = () => {
    setWritePhase('saved');
    if (savedResetTimer.current) window.clearTimeout(savedResetTimer.current);
    savedResetTimer.current = window.setTimeout(() => {
      setWritePhase('idle');
    }, 2500);
  };

  const updateActiveSub = (
    updater: (sub: SubstationRecord) => SubstationRecord
  ) => {
    setStore((prev) => {
      const current = prev.substations[prev.activeId];
      if (!current) return prev;
      return {
        ...prev,
        substations: {
          ...prev.substations,
          [prev.activeId]: updater(current)
        }
      };
    });
  };

  // Push module update to Firestore when cloud sync is active and cloud is initialized
  const pushModuleToCloud = (
    recordKey: RecordModuleKey,
    payload: { items?: unknown[]; dataMap?: Record<string, unknown> },
    debounceMs = 0
  ) => {
    if (!fbUser || !canCloudWrite) return;
    if (
      cloudRole === 'operator' &&
      (recordKey === 'nameplates' || recordKey === 'analytics' || recordKey === 'profile')
    ) {
      return;
    }
    const subId = store.activeId;
    const uid = fbUser.uid;

    const run = () => {
      setWritePhase('saving');
      void writeRecordModule(subId, recordKey, payload, uid)
        .then(() => {
          markSavedTransient();
        })
        .catch((err) => {
          console.error('Cloud module write failed:', err);
          setWritePhase('error');
          notify('क्लाउडवर सेव्ह झाले नाही. कृपया इंटरनेट तपासा.', 'error');
        });
    };

    if (debounceMs > 0) {
      setWritePhase('pending');
      window.clearTimeout(debounceTimers.current[recordKey]);
      debounceTimers.current[recordKey] = window.setTimeout(run, debounceMs);
    } else {
      run();
    }
  };

  const pushMetaToCloud = (patch: {
    switches?: SubstationRecord['switches'];
    lossMf?: Record<string, number>;
  }) => {
    if (!fbUser || !canCloudWrite) return;
    setWritePhase('saving');
    void updateSubstationMeta(store.activeId, patch)
      .then(() => {
        markSavedTransient();
      })
      .catch((err) => {
        console.error('Cloud meta update failed:', err);
        setWritePhase('error');
        notify('क्लाउड अपडेट त्रुटी.', 'error');
      });
  };

  // First-time Cloud Upload (matches index_1.html uploadAll — strips demo IDs before uploading)
  const handleFirstTimeCloudUpload = async () => {
    if (!fbUser || !isAdmin) return;
    setUploadingCloud(true);
    setWritePhase('saving');
    try {
      const cleaned = await uploadLocalSubstationToCloud(activeSub, fbUser, {
        stripDemo: true,
        forceOverwrite: true
      });
      updateActiveSub(() => cleaned);
      setUploadedOnce(true);
      setRemoteEmpty(false);
      setConfirmingUpload(false);
      markSavedTransient();
      notify('⬆️ डेटा क्लाउडवर अपलोड झाला! आता सर्व डिव्हाइसवर लाईव्ह दिसेल.', 'success');
    } catch (err) {
      console.error('First-time cloud upload failed:', err);
      setWritePhase('error');
      notify('क्लाउडवर अपलोड करताना त्रुटी आली.', 'error');
    } finally {
      setUploadingCloud(false);
    }
  };

  const handleGoogleLogin = async () => {
    await signInWithPopup(auth, googleProvider);
    notify('🛡️ ॲडमिन लॉगिन यशस्वी! आता तुम्ही नोंदी करू शकता.', 'success');
  };

  const handleEmailPasswordLogin = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    if (!cred.user.emailVerified) {
      notify('तुमचा ईमेल व्हेरिफाय झालेला नाही. कृपया वरच्या बटनावरून व्हेरिफिकेशन लिंक पाठवा किंवा Google ने लॉगिन करा.', 'warn');
    } else {
      notify('🛡️ ॲडमिन व्यू सक्रिय झाला! आता तुम्ही नोंदी करू शकता.', 'success');
    }
  };

  const handleResetAdminPassword = async () => {
    try {
      const targetEmail = fbUser?.email || BOOTSTRAPPED_ADMIN_EMAIL;
      await sendPasswordResetEmail(auth, targetEmail);
      notify(`📧 पासवर्ड रीसेट लिंक ${targetEmail} वर पाठवली आहे!`, 'success');
    } catch (err) {
      console.error('Password reset error:', err);
      notify('पासवर्ड रीसेट लिंक पाठवताना त्रुटी आली.', 'error');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      notify('👁️ सदस्य व्यू (Read-Only Mode) सक्रिय झाला.', 'warn');
    } catch (err) {
      console.error('Sign-out error:', err);
    }
  };

  const handleAddSubstation = (
    name: string,
    code: string,
    division: string
  ) => {
    const cleanCode = code.replace(/[^a-zA-Z0-9_-]/g, '');
    const id = `sub_${cleanCode || 'new'}_${Date.now()}`;
    const base = createDefaultSartodi();
    const created: SubstationRecord = {
      ...base,
      id,
      name,
      code,
      division,
      trips: [],
      energy: [],
      loads: [],
      battery: [],
      io: [],
      handovers: [],
      dailyLosses: {},
      minmax: {},
      faults: [],
      attendance: {}
    };
    setStore((prev) => ({
      activeId: id,
      substations: { ...prev.substations, [id]: created }
    }));
    if (fbUser && isAdmin) {
      void seedCloudSubstation(created, fbUser).catch((e) =>
        console.error('Create cloud substation failed:', e)
      );
    }
    notify(`नवीन उपकेंद्र "${name}" जोडले गेले.`, 'success');
  };

  const handleExportJson = () => {
    if (!isAdmin) return;
    const blob = new Blob([JSON.stringify(store, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MSEDCL_Sartodi_${activeSub.code}_Backup_${getTodayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('संपूर्ण JSON बॅकअप डाउनलोड झाला!', 'success');
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PortalStore;
        if (parsed && parsed.substations && Object.keys(parsed.substations).length > 0) {
          const normalized: Record<string, SubstationRecord> = {};
          Object.keys(parsed.substations).forEach((k) => {
            normalized[k] = ensureSubSchema(parsed.substations[k]);
          });
          const nextActive = normalized[parsed.activeId]
            ? parsed.activeId
            : Object.keys(normalized)[0];
          setStore({ activeId: nextActive, substations: normalized });
          if (fbUser && isAdmin && normalized[nextActive]) {
            void uploadLocalSubstationToCloud(normalized[nextActive], fbUser, {
              stripDemo: false,
              forceOverwrite: true
            });
          }
          notify('JSON बॅकअप यशस्वीरित्या रिस्टोअर व सिंक झाला!', 'success');
        } else {
          notify('अवैध बॅकअप फाईल फॉरमॅट.', 'error');
        }
      } catch {
        notify('JSON फाईल वाचताना त्रुटी आली.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleSyncMonthlyAnalytics = (months: LiveMonthRollup[]) => {
    if (!isAdmin || months.length === 0) return;
    let nextLoss = [...activeSub.lossHistory];
    let nextMs = [...activeSub.monthlySummary];

    months.forEach((m) => {
      if (m.lossRow) {
        nextLoss = [
          ...nextLoss.filter(
            (l) => !(l.year === m.year && l.monthIdx === m.monthIdx)
          ),
          m.lossRow
        ];
      }
      if (m.feederRows.length > 0) {
        nextMs = [
          ...nextMs.filter(
            (r) => !(r.year === m.year && r.monthIdx === m.monthIdx)
          ),
          ...m.feederRows
        ];
      }
    });

    updateActiveSub((s) => ({
      ...s,
      lossHistory: nextLoss,
      monthlySummary: nextMs
    }));
    pushModuleToCloud('analytics', {
      dataMap: { monthlySummary: nextMs, lossHistory: nextLoss }
    });
    notify(
      `${months.map((m) => m.label).join(', ')} चा मासिक रिपोर्ट दैनिक नोंदींवरून ऑटो-अपडेट व सिंक झाला!`,
      'success'
    );
  };

  const pendingRequestsCount = requests.filter((r) => r.status === 'pending').length;
  const openFaultsCount = (activeSub.faults || []).filter(
    (f) => f.status === 'बिघाड (Open)' || f.status === 'दुरुस्ती सुरू' || f.status === 'प्रलंबित'
  ).length;

  return (
    <div className="min-h-screen flex flex-col">
      <AppLaunchSplash />
      <AppUpdateToast />

      <PortalHeader
        store={store}
        activeSub={activeSub}
        isAdmin={isAdmin}
        canOperate={canOperate}
        isDark={isDark}
        fbUser={fbUser}
        cloudRole={cloudRole}
        syncStatus={syncStatus}
        pendingRequestsCount={pendingRequestsCount}
        onGoogleLogin={handleGoogleLogin}
        onEmailPasswordLogin={handleEmailPasswordLogin}
        onResetAdminPassword={handleResetAdminPassword}
        onLogout={handleLogout}
        onOpenStaffModal={() => setShowStaffModal(true)}
        onToggleTheme={() => setIsDark((d) => !d)}
        onSwitchSubstation={(id) => {
          setStore((prev) => ({ ...prev, activeId: id }));
          notify('उपकेंद्र बदलले गेले.', 'success');
        }}
        onAddSubstation={handleAddSubstation}
        onNavigate={(v) => navigateToView(v)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 pt-4 pb-24 lg:py-5">
        {/* Play Store-style App Install Card (Auto-hides once installed in Standalone App mode) */}
        <PlayStoreInstallBanner />
        {/* Email verification helper banner ONLY if signed in with unverified Email/Password */}
        {fbUser && !fbUser.emailVerified && (
          <div className="no-print mb-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-amber-950 dark:text-amber-200">
              <div className="font-extrabold mb-0.5">ईमेल व्हेरिफिकेशन आवश्यक आहे</div>
              <div>
                क्लाउडवर डेटा सेव्ह करण्यासाठी तुमचा ईमेल व्हेरिफाय असणे आवश्यक आहे किंवा 1-क्लिक Google लॉगिन वापरा.
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await sendEmailVerification(fbUser);
                    notify('व्हेरिफिकेशन ईमेल पाठवला गेला! इनबॉक्स तपासा.', 'success');
                  } catch {
                    notify('व्हेरिफिकेशन ईमेल पाठवताना त्रुटी आली.', 'error');
                  }
                }}
                className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg whitespace-nowrap"
              >
                व्हेरिफिकेशन लिंक पाठवा
              </button>
              <button
                type="button"
                onClick={() => void handleGoogleLogin()}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg whitespace-nowrap"
              >
                Google लॉगिन वापरा
              </button>
            </div>
          </div>
        )}

        {/* First-Time Cloud Upload Banner (Matches index_1.html fbUploadBanner) */}
        {isAdmin && cloudLoaded && remoteEmpty && !uploadedOnce && (
          <div className="no-print mb-4 bg-amber-50 dark:bg-amber-950/35 border-2 border-amber-400 dark:border-amber-600 rounded-2xl p-4 shadow-sm">
            <div className="text-sm font-extrabold text-slate-900 dark:text-white mb-1 flex items-center gap-2">
              <UploadCloud className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>☁️ क्लाउड (Firestore) अजून रिकामे आहे</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mb-3 leading-relaxed">
              तुमचा खरा डेटा ज्या फोन/कॉम्प्युटरवर आहे, त्यावरच हे बटण दाबा. फक्त पहिल्यांदाच करायचे आहे. त्यानंतर सर्व नोंदी आपोआप क्लाउडवर सेव्ह होतील व सर्व डिव्हाइसवर दिसतील.
            </p>
            {!confirmingUpload ? (
              <button
                type="button"
                onClick={() => setConfirmingUpload(true)}
                className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-sm"
              >
                <span>⬆️ या डिव्हाइसचा डेटा क्लाउडवर अपलोड करा</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-xl p-3">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 mr-auto">
                  नमुना/डेमो नोंदी वगळून सध्याचा डेटा क्लाउडवर अपलोड करायचा?
                </span>
                <button
                  type="button"
                  disabled={uploadingCloud}
                  onClick={() => setConfirmingUpload(false)}
                  className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold px-3 py-1.5 rounded-lg"
                >
                  रद्द करा
                </button>
                <button
                  type="button"
                  disabled={uploadingCloud}
                  onClick={() => void handleFirstTimeCloudUpload()}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg"
                >
                  {uploadingCloud ? 'अपलोड होत आहे…' : 'होय, अपलोड करा'}
                </button>
              </div>
            )}
          </div>
        )}

        {activeView === 'home' && (
          <HomeDashboard
            sub={activeSub}
            isAdmin={isAdmin}
            onNavigate={(v) => {
              if (v === 'mmreport') {
                setMmConfig((c) => ({
                  ...c,
                  tab: 'entry',
                  sheets: ALL_MM_SHEETS,
                  key: c.key + 1
                }));
              }
              navigateToView(v);
            }}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onSaveContactProfile={(profile) => {
              if (!isAdmin) return;
              const clean = {
                aeName: profile.aeName.trim().slice(0, 120),
                aePhone: profile.aePhone.trim().slice(0, 32),
                controlRoomPhone: profile.controlRoomPhone.trim().slice(0, 32)
              };
              updateActiveSub((s) => ({ ...s, contactProfile: clean }));
              pushModuleToCloud('profile', { dataMap: clean });
              notify('सहाय्यक अभियंता व कंट्रोल रूम संपर्क तपशील सेव्ह व सिंक झाले!', 'success');
            }}
          />
        )}

        {activeView === 'sld' && (
          <SldView
            sub={activeSub}
            isAdmin={canOperate}
            canDownloadPdf={canDownloadPdf}
            onPdfLocked={handlePdfLocked}
            onBack={() => setActiveView('home')}
            onToggleSwitch={(key) => {
              const nextSwitches = {
                ...activeSub.switches,
                [key]: !activeSub.switches[key]
              };
              updateActiveSub((s) => ({ ...s, switches: nextSwitches }));
              pushMetaToCloud({ switches: nextSwitches });
              notify('स्विच स्थिती सर्वांसाठी लाईव्ह अद्ययावत झाली!', 'success');
            }}
            onOpenNameplate={(cat, id) => setNpModal({ cat, id })}
            onNotify={notify}
          />
        )}

        {activeView === 'analytics' && (
          <AnalyticsView
            sub={activeSub}
            isAdmin={isAdmin}
            canDownloadPdf={canDownloadPdf}
            onPdfLocked={handlePdfLocked}
            onBack={() => setActiveView('home')}
            onSaveMonthEntry={(lossRow, feederRows) => {
              const nextLoss = [
                ...activeSub.lossHistory.filter(
                  (l) => !(l.year === lossRow.year && l.monthIdx === lossRow.monthIdx)
                ),
                lossRow
              ];
              const nextMs = [
                ...activeSub.monthlySummary.filter(
                  (m) => !(m.year === lossRow.year && m.monthIdx === lossRow.monthIdx)
                ),
                ...feederRows
              ];
              updateActiveSub((s) => ({
                ...s,
                lossHistory: nextLoss,
                monthlySummary: nextMs
              }));
              pushModuleToCloud('analytics', {
                dataMap: { monthlySummary: nextMs, lossHistory: nextLoss }
              });
              notify('मासिक इतिहास व लॉस डेटा जतन व सिंक झाला!', 'success');
            }}
            onSyncMonthlyAnalytics={handleSyncMonthlyAnalytics}
          />
        )}

        {activeView === 'equipment' && (
          <EquipmentMasterView
            sub={activeSub}
            isAdmin={isAdmin}
            onBack={() => setActiveView('home')}
            onOpenNameplate={(cat, id) => setNpModal({ cat, id })}
          />
        )}

        {activeView === 'tripping' && (
          <TrippingView
            sub={activeSub}
            isAdmin={canOperate}
            canDownloadPdf={canDownloadPdf}
            onPdfLocked={handlePdfLocked}
            onBack={() => setActiveView('home')}
            onAdd={(rec) => {
              const next = [rec, ...activeSub.trips];
              updateActiveSub((s) => ({ ...s, trips: next }));
              pushModuleToCloud('trips', { items: next });
              notify('ट्रिपिंग नोंद जतन व सिंक झाली!', 'success');
            }}
            onUpdate={(rec) => {
              const next = activeSub.trips.map((x) => (x.id === rec.id ? rec : x));
              updateActiveSub((s) => ({ ...s, trips: next }));
              pushModuleToCloud('trips', { items: next });
              notify('ट्रिपिंग नोंद अद्ययावत व सेव्ह झाली!', 'success');
            }}
            onDelete={(id) => {
              const next = activeSub.trips.filter((x) => x.id !== id);
              updateActiveSub((s) => ({ ...s, trips: next }));
              pushModuleToCloud('trips', { items: next });
              notify('नोंद काढली गेली.', 'warn');
            }}
          />
        )}

        {activeView === 'energy' && (
          <EnergyView
            sub={activeSub}
            isAdmin={canOperate}
            onBack={() => setActiveView('home')}
            onAdd={(rec) => {
              const next = [rec, ...activeSub.energy];
              updateActiveSub((s) => ({ ...s, energy: next }));
              pushModuleToCloud('energy', { items: next });
              notify('एनर्जी रीडिंग जतन व सिंक झाले!', 'success');
            }}
            onUpdate={(rec) => {
              const next = activeSub.energy.map((x) => (x.id === rec.id ? rec : x));
              updateActiveSub((s) => ({ ...s, energy: next }));
              pushModuleToCloud('energy', { items: next });
              notify('एनर्जी रीडिंग अद्ययावत व सेव्ह झाले!', 'success');
            }}
            onDelete={(id) => {
              const next = activeSub.energy.filter((x) => x.id !== id);
              updateActiveSub((s) => ({ ...s, energy: next }));
              pushModuleToCloud('energy', { items: next });
              notify('नोंद काढली गेली.', 'warn');
            }}
          />
        )}

        {activeView === 'handover' && (
          <HandoverView
            sub={activeSub}
            isAdmin={canOperate}
            onBack={() => setActiveView('home')}
            onAdd={(rec) => {
              const next = [rec, ...activeSub.handovers];
              updateActiveSub((s) => ({ ...s, handovers: next }));
              pushModuleToCloud('handovers', { items: next });
              notify('शिफ्ट हँडओव्हर नोंद जतन व सिंक झाली!', 'success');
            }}
            onUpdate={(rec) => {
              const next = activeSub.handovers.map((x) => (x.id === rec.id ? rec : x));
              updateActiveSub((s) => ({ ...s, handovers: next }));
              pushModuleToCloud('handovers', { items: next });
              notify('शिफ्ट हँडओव्हर नोंद अद्ययावत व सेव्ह झाली!', 'success');
            }}
            onDelete={(id) => {
              const next = activeSub.handovers.filter((x) => x.id !== id);
              updateActiveSub((s) => ({ ...s, handovers: next }));
              pushModuleToCloud('handovers', { items: next });
              notify('नोंद काढली गेली.', 'warn');
            }}
          />
        )}

        {activeView === 'batio' && (
          <BatteryView
            sub={activeSub}
            isAdmin={canOperate}
            canDownloadPdf={canDownloadPdf}
            onPdfLocked={handlePdfLocked}
            onBack={() => setActiveView('home')}
            onAdd={(rec) => {
              const next = [rec, ...activeSub.battery];
              updateActiveSub((s) => ({ ...s, battery: next }));
              pushModuleToCloud('battery', { items: next });
              notify('बॅटरी तपासणी नोंद जतन व सिंक झाली!', 'success');
            }}
            onUpdate={(rec) => {
              const next = activeSub.battery.map((x) => (x.id === rec.id ? rec : x));
              updateActiveSub((s) => ({ ...s, battery: next }));
              pushModuleToCloud('battery', { items: next });
              notify('बॅटरी तपासणी नोंद अद्ययावत व सेव्ह झाली!', 'success');
            }}
            onDelete={(id) => {
              const next = activeSub.battery.filter((x) => x.id !== id);
              updateActiveSub((s) => ({ ...s, battery: next }));
              pushModuleToCloud('battery', { items: next });
              notify('नोंद काढली गेली.', 'warn');
            }}
          />
        )}

        {activeView === 'pdf' && (
          <PdfAndIoView
            sub={activeSub}
            isAdmin={canOperate}
            canDownloadPdf={canDownloadPdf}
            onPdfLocked={handlePdfLocked}
            onBack={() => setActiveView('home')}
            onAddIo={(rec) => {
              const next = [rec, ...activeSub.io];
              updateActiveSub((s) => ({ ...s, io: next }));
              pushModuleToCloud('io', { items: next });
              notify('आवक/जावक नोंद जतन व सिंक झाली!', 'success');
            }}
            onUpdateIo={(rec) => {
              const next = activeSub.io.map((x) => (x.id === rec.id ? rec : x));
              updateActiveSub((s) => ({ ...s, io: next }));
              pushModuleToCloud('io', { items: next });
              notify('आवक/जावक नोंद अद्ययावत व सेव्ह झाली!', 'success');
            }}
            onDeleteIo={(id) => {
              const next = activeSub.io.filter((x) => x.id !== id);
              updateActiveSub((s) => ({ ...s, io: next }));
              pushModuleToCloud('io', { items: next });
              notify('नोंद काढली गेली.', 'warn');
            }}
          />
        )}

        {activeView === 'dlosses' && (
          <DailyLossCalcView
            sub={activeSub}
            isAdmin={canOperate}
            canDownloadPdf={canDownloadPdf}
            onPdfLocked={handlePdfLocked}
            onBack={() => setActiveView('home')}
            onSaveDay={(date, dayRec) => {
              const cleanF: Record<string, string> = {};
              const cleanI: Record<string, string> = {};
              Object.entries(dayRec.f || {}).forEach(([k, v]) => {
                if (String(v).trim() !== '') cleanF[k] = String(v).trim();
              });
              Object.entries(dayRec.i || {}).forEach(([k, v]) => {
                if (String(v).trim() !== '') cleanI[k] = String(v).trim();
              });
              const nextDailyLosses = { ...(activeSub.dailyLosses || {}) };
              if (
                Object.keys(cleanF).length === 0 &&
                Object.keys(cleanI).length === 0
              ) {
                delete nextDailyLosses[date];
              } else {
                nextDailyLosses[date] = { f: cleanF, i: cleanI };
              }
              updateActiveSub((s) => ({ ...s, dailyLosses: nextDailyLosses }));
              pushModuleToCloud('dailyLosses', { dataMap: nextDailyLosses });
              notify('दैनिक लॉस रीडिंग्स सेव्ह व सिंक झाले!', 'success');
            }}
            onClearDay={(date) => {
              const nextDailyLosses = { ...(activeSub.dailyLosses || {}) };
              delete nextDailyLosses[date];
              updateActiveSub((s) => ({ ...s, dailyLosses: nextDailyLosses }));
              pushModuleToCloud('dailyLosses', { dataMap: nextDailyLosses });
              notify('दिवसाची लॉस नोंद काढली गेली.', 'warn');
            }}
            onSaveAllMf={(mfMap) => {
              updateActiveSub((s) => ({ ...s, lossMf: mfMap }));
              pushMetaToCloud({ lossMf: mfMap });
              notify('M.F. सेव्ह झाले!', 'success');
            }}
            onResetMf={() => {
              updateActiveSub((s) => ({ ...s, lossMf: {} }));
              pushMetaToCloud({ lossMf: {} });
              notify('सर्व M.F. डिफॉल्ट केले गेले.', 'success');
            }}
            onJumpToMonthlyLossPdf={(ym) => {
              setMmConfig({
                tab: 'pdf',
                ym,
                sheets: ['lossm', 'lossd'],
                key: Date.now()
              });
              setActiveView('mmreport');
            }}
          />
        )}

        {activeView === 'mmreport' && (
          <MinMaxReportView
            key={mmConfig.key}
            sub={activeSub}
            isAdmin={canOperate}
            canDownloadPdf={canDownloadPdf}
            onPdfLocked={handlePdfLocked}
            initialTab={mmConfig.tab}
            initialYm={mmConfig.ym}
            initialSheets={mmConfig.sheets}
            onBack={() => setActiveView('home')}
            onUpdateMinMax={(date, itemId, field, value) => {
              const dayObj = { ...(activeSub.minmax?.[date] || {}) };
              const itemObj = { ...(dayObj[itemId] || {}) };
              const trimmed = value.trim();
              if (trimmed === '') {
                delete itemObj[field];
              } else {
                itemObj[field] = trimmed;
              }
              if (Object.keys(itemObj).length === 0) {
                delete dayObj[itemId];
              } else {
                dayObj[itemId] = itemObj;
              }
              const nextMinMax = { ...(activeSub.minmax || {}) };
              if (Object.keys(dayObj).length === 0) {
                delete nextMinMax[date];
              } else {
                nextMinMax[date] = dayObj;
              }
              updateActiveSub((s) => ({ ...s, minmax: nextMinMax }));
              pushModuleToCloud('minmax', { dataMap: nextMinMax });
            }}
            onSaveMinMaxDay={(date, dayRec) => {
              const nextMinMax = { ...(activeSub.minmax || {}) };
              if (!dayRec || Object.keys(dayRec).length === 0) {
                delete nextMinMax[date];
              } else {
                nextMinMax[date] = dayRec;
              }
              updateActiveSub((s) => ({ ...s, minmax: nextMinMax }));
              pushModuleToCloud('minmax', { dataMap: nextMinMax });
              notify('दैनिक Min-Max नोंदी सेव्ह व सिंक झाल्या!', 'success');
            }}
            onClearMinMaxDay={(date) => {
              const nextMinMax = { ...(activeSub.minmax || {}) };
              delete nextMinMax[date];
              updateActiveSub((s) => ({ ...s, minmax: nextMinMax }));
              pushModuleToCloud('minmax', { dataMap: nextMinMax });
              notify('दिवसाची Min-Max नोंद काढली गेली.', 'warn');
            }}
            cloudSynced={canCloudWrite}
            onSyncMinMaxToCloud={() => {
              if (!fbUser || !canCloudWrite) {
                notify('क्लाउडवर सेव्ह करण्यासाठी वरून ॲडमिन / ऑपरेटर Google लॉगिन करा.', 'warn');
                return;
              }
              pushModuleToCloud('minmax', { dataMap: activeSub.minmax || {} });
              notify('संपूर्ण Min-Max डेटा Firebase क्लाउडवर सेव्ह व सिंक केला गेला!', 'success');
            }}
          />
        )}

        {activeView === 'faults' && (
          <FaultsView
            sub={activeSub}
            isAdmin={canOperate}
            onBack={() => setActiveView('home')}
            onAdd={(rec) => {
              const next = [rec, ...activeSub.faults];
              updateActiveSub((s) => ({ ...s, faults: next }));
              pushModuleToCloud('faults', { items: next });
              notify('बिघाड नोंद जतन व सिंक झाली!', 'success');
            }}
            onUpdate={(id, patch) => {
              const next = activeSub.faults.map((f) =>
                f.id === id ? { ...f, ...patch } : f
              );
              updateActiveSub((s) => ({ ...s, faults: next }));
              pushModuleToCloud('faults', { items: next });
              notify('बिघाड स्थिती अद्ययावत व सिंक झाली!', 'success');
            }}
            onDelete={(id) => {
              const next = activeSub.faults.filter((x) => x.id !== id);
              updateActiveSub((s) => ({ ...s, faults: next }));
              pushModuleToCloud('faults', { items: next });
              notify('नोंद काढली गेली.', 'warn');
            }}
            onJumpToFaultsPdf={() => {
              setMmConfig({
                tab: 'pdf',
                ym: getTodayStr().slice(0, 7),
                sheets: ['faults'],
                key: Date.now()
              });
              setActiveView('mmreport');
            }}
          />
        )}

        {activeView === 'attendance' && (
          <AttendanceView
            sub={activeSub}
            isAdmin={canOperate}
            canDownloadPdf={canDownloadPdf}
            onPdfLocked={handlePdfLocked}
            onBack={() => setActiveView('home')}
            onSaveMonth={(ym, sheet) => {
              const nextAttendance = {
                ...(activeSub.attendance || {}),
                [ym]: sheet
              };
              updateActiveSub((s) => ({ ...s, attendance: nextAttendance }));
              pushModuleToCloud('attendance', {
                dataMap: nextAttendance as unknown as Record<string, unknown>
              });
              notify(`${ym} हजेरी व ड्युटी चार्ट जतन व क्लाउडवर सिंक झाला!`, 'success');
            }}
            onDeleteMonth={(ym) => {
              const nextAttendance = { ...(activeSub.attendance || {}) };
              delete nextAttendance[ym];
              updateActiveSub((s) => ({ ...s, attendance: nextAttendance }));
              pushModuleToCloud('attendance', {
                dataMap: nextAttendance as unknown as Record<string, unknown>
              });
              notify(`${ym} महिन्याचा हजेरी डेटा काढला गेला.`, 'warn');
            }}
            onNotify={notify}
          />
        )}
      </main>

      {/* Shared Nameplate Modal (SLD + Equipment Master) */}
      {npModal && (
        <NameplateModal
          key={`${npModal.cat}_${npModal.id || 'new'}`}
          sub={activeSub}
          cat={npModal.cat}
          itemId={npModal.id}
          isAdmin={isAdmin}
          onClose={() => setNpModal(null)}
          onSave={(cat, item) => {
            const list = activeSub.nameplates[cat] as { id: string }[];
            const exists = list.some((x) => x.id === item.id);
            const nextList = exists
              ? list.map((x) => (x.id === item.id ? item : x))
              : [...list, item];
            const nextNp = { ...activeSub.nameplates, [cat]: nextList };
            updateActiveSub((s) => ({ ...s, nameplates: nextNp }));
            pushModuleToCloud('nameplates', {
              dataMap: nextNp as unknown as Record<string, unknown>
            });
            notify('उपकरण नेमप्लेट जतन व सिंक झाली!', 'success');
          }}
        />
      )}

      {/* Staff Cloud Sync & RBAC Modal */}
      {showStaffModal && (
        <StaffSyncModal
          sub={activeSub}
          user={fbUser}
          cloudRole={cloudRole}
          canDownloadPdf={canDownloadPdf}
          cloudSynced={cloudLoaded && !remoteEmpty}
          members={members}
          requests={requests}
          ownRequest={ownRequest}
          onClose={() => setShowStaffModal(false)}
          onGoogleLogin={handleGoogleLogin}
          onLogout={handleLogout}
          onRequestAccess={async (role) => {
            if (!fbUser) return;
            try {
              await submitAccessRequest(activeSub.id, fbUser, role);
              const updated = await getOwnAccessRequest(activeSub.id, fbUser.uid);
              setOwnRequest(updated);
              notify('प्रवेश विनंती ॲडमिनकडे पाठवली गेली!', 'success');
            } catch {
              notify('विनंती पाठवताना त्रुटी आली.', 'error');
            }
          }}
          onApproveRequest={async (req, role) => {
            if (!fbUser) return;
            try {
              await approveStaffAccessRequest(activeSub, req, role, fbUser.uid, false);
              notify(`${req.displayName} यांना मंजुरी दिली गेली! (PDF परवानगी खालील यादीतून सुरू करता येईल)`, 'success');
            } catch {
              notify('मंजुरी देताना त्रुटी आली.', 'error');
            }
          }}
          onRejectRequest={async (reqUid) => {
            try {
              await rejectStaffAccessRequest(activeSub.id, reqUid);
              notify('विनंती नाकारली गेली. (आवश्यक असल्यास खालील नाकारलेल्या यादीतून पुन्हा मंजूर करता येईल)', 'warn');
            } catch {
              notify('त्रुटी आली.', 'error');
            }
          }}
          onDeleteRequest={async (reqUid) => {
            try {
              await deleteAccessRequest(activeSub.id, reqUid);
              notify('नाकारलेली विनंती यादीतून काढली गेली.', 'warn');
            } catch {
              notify('विनंती काढताना त्रुटी आली.', 'error');
            }
          }}
          onUpdateMember={async (uid, role, active, allowPdf) => {
            try {
              await updateMemberRole(activeSub, uid, role, active, allowPdf);
              notify(
                allowPdf
                  ? 'स्टाफ भूमिका व PDF डाउनलोड परवानगी मंजूर केली गेली!'
                  : 'स्टाफ भूमिका अद्ययावत झाली (PDF डाउनलोड बंद).',
                'success'
              );
            } catch {
              notify('भूमिका बदलताना त्रुटी आली.', 'error');
            }
          }}
          onRevokeMember={async (uid) => {
            try {
              await revokeMember(activeSub.id, uid);
              notify('स्टाफ प्रवेश काढून घेतला गेला.', 'warn');
            } catch {
              notify('प्रवेश काढताना त्रुटी आली.', 'error');
            }
          }}
        />
      )}

      {/* Admin & Operator Free Offline Substation Smart Agent */}
      {canOperate && (
        <AdminFaultChatbot
          sub={activeSub}
          isAdmin={canOperate}
          onNavigate={(v) => navigateToView(v)}
          onAddTrip={(rec) => {
            const next = [rec, ...activeSub.trips];
            updateActiveSub((s) => ({ ...s, trips: next }));
            pushModuleToCloud('trips', { items: next });
            notify('ट्रिपिंग नोंद एजंटद्वारे जतन व क्लाउडवर सिंक झाली!', 'success');
          }}
          onAddFault={(rec) => {
            const next = [rec, ...activeSub.faults];
            updateActiveSub((s) => ({ ...s, faults: next }));
            pushModuleToCloud('faults', { items: next });
            notify('बिघाड नोंद एजंटद्वारे जतन व क्लाउडवर सिंक झाली!', 'success');
          }}
          onNotify={notify}
        />
      )}

      {/* Native Android Material-3 Mobile Bottom Navigation Dock */}
      <MobileBottomNav
        activeView={activeView}
        onNavigate={(v) => navigateToView(v)}
        openFaultsCount={openFaultsCount}
      />

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`no-print fixed ${
            canOperate ? 'bottom-36 lg:bottom-20' : 'bottom-20 lg:bottom-4'
          } right-4 z-50 px-4 py-2.5 rounded-xl shadow-lg text-xs font-bold text-white border ${
            toast.type === 'error'
              ? 'bg-rose-600 border-rose-400'
              : toast.type === 'warn'
              ? 'bg-amber-600 border-amber-400'
              : 'bg-emerald-600 border-emerald-400'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
