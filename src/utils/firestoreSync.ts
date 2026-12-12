import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType
} from '../firebase';
import {
  LossHistoryRow,
  MonthlySummaryRow,
  NameplateStore,
  SubstationRecord,
  SwitchState
} from '../types/portal';
import {
  mergeDefaultAttendance,
  needsNov2026AttendanceCloudSync
} from '../data/nov2026AttendanceSeed';
import {
  mergeDefaultMinMax,
  needsNov2026MinMaxCloudSync
} from '../data/nov2026MinMaxSeed';
import {
  mergeDefaultDailyLosses,
  mergeOct2026LossHistory,
  needsOct2026DailyLossesCloudSync,
  needsOct2026LossCloudSync
} from '../data/oct2026DataSeed';
import {
  needsRealNameplatesCloudSync,
  upgradeSartodiNameplates
} from '../data/sartodiRealNameplates';

export type StaffRole = 'admin' | 'operator' | 'viewer';

export type SyncChipStatus =
  | 'loading'
  | 'live-ro'
  | 'synced'
  | 'pending'
  | 'saving'
  | 'saved'
  | 'empty'
  | 'offline'
  | 'rules-error'
  | 'error';

export type RecordModuleKey =
  | 'nameplates'
  | 'analytics'
  | 'profile'
  | 'trips'
  | 'energy'
  | 'loads'
  | 'battery'
  | 'io'
  | 'handovers'
  | 'faults'
  | 'dailyLosses'
  | 'minmax'
  | 'attendance';

export const ALL_RECORD_KEYS: RecordModuleKey[] = [
  'nameplates',
  'analytics',
  'profile',
  'trips',
  'energy',
  'loads',
  'battery',
  'io',
  'handovers',
  'faults',
  'dailyLosses',
  'minmax',
  'attendance'
];

export const DEMO_RECORD_IDS = new Set<string>([
  'tr_1',
  'en_1',
  'en_2',
  'en_3',
  'en_4',
  'en_5',
  'en_6',
  'en_7',
  'en_8',
  'en_9',
  'ld_1',
  'bt_1',
  'io_1',
  'ho_1'
]);

export interface CloudMember {
  uid: string;
  substationId: string;
  displayName: string;
  role: StaffRole;
  active: boolean;
  canDownloadPdf?: boolean;
  addedBy: string;
}

export interface CloudAccessRequest {
  uid: string;
  substationId: string;
  displayName: string;
  requestedRole: 'operator' | 'viewer';
  status: 'pending' | 'approved' | 'rejected';
}

export interface CloudMembershipIndex {
  uid: string;
  substationId: string;
  substationName: string;
  substationCode: string;
  role: StaffRole;
}

export interface RealtimeSyncMeta {
  loaded: boolean;
  remoteEmpty: boolean;
  errorCode: string | null;
}

const sanitizeStr = (s: string | null | undefined, max: number, fallback: string): string => {
  const clean = (s || '').trim();
  if (!clean) return fallback.slice(0, max);
  return clean.slice(0, max);
};

export const isBootstrappedAdminUser = (user: User | null): boolean =>
  Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );

export function stripDemoRecords(sub: SubstationRecord): SubstationRecord {
  return {
    ...sub,
    trips: (sub.trips || []).filter((x) => !DEMO_RECORD_IDS.has(x.id)),
    energy: (sub.energy || []).filter((x) => !DEMO_RECORD_IDS.has(x.id)),
    loads: (sub.loads || []).filter((x) => !DEMO_RECORD_IDS.has(x.id)),
    battery: (sub.battery || []).filter((x) => !DEMO_RECORD_IDS.has(x.id)),
    io: (sub.io || []).filter((x) => !DEMO_RECORD_IDS.has(x.id)),
    handovers: (sub.handovers || []).filter((x) => !DEMO_RECORD_IDS.has(x.id))
  };
}

export async function ensureUserProfile(user: User): Promise<void> {
  const pubPath = `users/${user.uid}`;
  const privPath = `users/${user.uid}/private/info`;
  const displayName = sanitizeStr(user.displayName || user.email?.split('@')[0], 120, 'MSEDCL Staff');
  const email = sanitizeStr(user.email, 200, 'staff@msedcl.local');

  try {
    const pubRef = doc(db, 'users', user.uid);
    const pubSnap = await getDoc(pubRef);
    if (!pubSnap.exists()) {
      await setDoc(pubRef, {
        uid: user.uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else if (pubSnap.data()?.displayName !== displayName) {
      await updateDoc(pubRef, {
        displayName,
        updatedAt: serverTimestamp()
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, pubPath);
  }

  try {
    const privRef = doc(db, 'users', user.uid, 'private', 'info');
    const privSnap = await getDoc(privRef);
    if (!privSnap.exists()) {
      await setDoc(privRef, {
        uid: user.uid,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else if (privSnap.data()?.email !== email) {
      await updateDoc(privRef, {
        email,
        updatedAt: serverTimestamp()
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, privPath);
  }
}

export async function resolveUserSubstationRole(
  user: User,
  substationId: string
): Promise<{
  isGlobalAdmin: boolean;
  role: StaffRole | null;
  active: boolean;
  canDownloadPdf: boolean;
}> {
  let isGlobalAdmin = isBootstrappedAdminUser(user);
  if (!isGlobalAdmin) {
    try {
      const admSnap = await getDoc(doc(db, 'admins', user.uid));
      if (admSnap.exists()) isGlobalAdmin = true;
    } catch {
      // non-admin read error ignored safely
    }
  }

  if (isGlobalAdmin) {
    return { isGlobalAdmin: true, role: 'admin', active: true, canDownloadPdf: true };
  }

  const mPath = `substations/${substationId}/members/${user.uid}`;
  try {
    const memSnap = await getDoc(doc(db, 'substations', substationId, 'members', user.uid));
    if (memSnap.exists()) {
      const d = memSnap.data() as CloudMember;
      const isActive = Boolean(d.active);
      return {
        isGlobalAdmin: false,
        role: isActive ? d.role : null,
        active: isActive,
        canDownloadPdf: isActive && (d.role === 'admin' || Boolean(d.canDownloadPdf))
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, mPath);
  }
  return { isGlobalAdmin: false, role: null, active: false, canDownloadPdf: false };
}

export function subscribeOwnMemberDoc(
  substationId: string,
  uid: string,
  onChange: (member: { role: StaffRole | null; active: boolean; canDownloadPdf: boolean }) => void
): () => void {
  return onSnapshot(
    doc(db, 'substations', substationId, 'members', uid),
    (snap) => {
      if (!snap.exists()) {
        onChange({ role: null, active: false, canDownloadPdf: false });
        return;
      }
      const d = snap.data() as CloudMember;
      const isActive = Boolean(d.active);
      onChange({
        role: isActive ? d.role : null,
        active: isActive,
        canDownloadPdf: isActive && (d.role === 'admin' || Boolean(d.canDownloadPdf))
      });
    },
    (err) => {
      console.error('Own member listener error:', err);
    }
  );
}

export async function listUserMemberships(user: User): Promise<CloudMembershipIndex[]> {
  const path = `users/${user.uid}/memberships`;
  try {
    const q = query(collection(db, 'users', user.uid, 'memberships'), where('uid', '==', user.uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudMembershipIndex);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function uploadLocalSubstationToCloud(
  sub: SubstationRecord,
  user: User,
  options?: { stripDemo?: boolean; forceOverwrite?: boolean }
): Promise<SubstationRecord> {
  const targetSub = options?.stripDemo ? stripDemoRecords(sub) : sub;
  const subPath = `substations/${targetSub.id}`;
  const subRef = doc(db, 'substations', targetSub.id);

  try {
    const existing = await getDoc(subRef);
    if (!existing.exists()) {
      await setDoc(subRef, {
        id: targetSub.id,
        name: sanitizeStr(targetSub.name, 160, 'MSEDCL Substation'),
        code: sanitizeStr(targetSub.code, 32, '000000'),
        division: sanitizeStr(targetSub.division, 200, 'MSEDCL Maharashtra'),
        ownerUid: user.uid,
        switches: targetSub.switches,
        lossMf: targetSub.lossMf || {},
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      const batch = writeBatch(db);
      const displayName = sanitizeStr(user.displayName || user.email?.split('@')[0], 120, 'Admin');
      batch.set(doc(db, 'substations', targetSub.id, 'members', user.uid), {
        uid: user.uid,
        substationId: targetSub.id,
        displayName,
        role: 'admin',
        active: true,
        canDownloadPdf: true,
        addedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      batch.set(doc(db, 'users', user.uid, 'memberships', targetSub.id), {
        uid: user.uid,
        substationId: targetSub.id,
        substationName: sanitizeStr(targetSub.name, 160, 'MSEDCL Substation'),
        substationCode: sanitizeStr(targetSub.code, 32, '000000'),
        role: 'admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      await batch.commit();
    } else if (!options?.forceOverwrite) {
      return targetSub;
    } else {
      await updateDoc(subRef, {
        name: sanitizeStr(targetSub.name, 160, 'MSEDCL Substation'),
        code: sanitizeStr(targetSub.code, 32, '000000'),
        division: sanitizeStr(targetSub.division, 200, 'MSEDCL Maharashtra'),
        switches: targetSub.switches,
        lossMf: targetSub.lossMf || {},
        updatedAt: serverTimestamp()
      });
    }

    await Promise.all([
      writeRecordModule(
        targetSub.id,
        'nameplates',
        { dataMap: targetSub.nameplates as unknown as Record<string, unknown> },
        user.uid
      ),
      writeRecordModule(
        targetSub.id,
        'analytics',
        {
          dataMap: {
            monthlySummary: targetSub.monthlySummary,
            lossHistory: targetSub.lossHistory
          }
        },
        user.uid
      ),
      ...(targetSub.contactProfile
        ? [
            writeRecordModule(
              targetSub.id,
              'profile',
              {
                dataMap: {
                  aeName: sanitizeStr(targetSub.contactProfile.aeName, 120, ''),
                  aePhone: sanitizeStr(targetSub.contactProfile.aePhone, 32, ''),
                  controlRoomPhone: sanitizeStr(targetSub.contactProfile.controlRoomPhone, 32, '')
                }
              },
              user.uid
            )
          ]
        : []),
      writeRecordModule(targetSub.id, 'trips', { items: targetSub.trips }, user.uid),
      writeRecordModule(targetSub.id, 'energy', { items: targetSub.energy }, user.uid),
      writeRecordModule(targetSub.id, 'loads', { items: targetSub.loads }, user.uid),
      writeRecordModule(targetSub.id, 'battery', { items: targetSub.battery }, user.uid),
      writeRecordModule(targetSub.id, 'io', { items: targetSub.io }, user.uid),
      writeRecordModule(targetSub.id, 'handovers', { items: targetSub.handovers }, user.uid),
      writeRecordModule(targetSub.id, 'faults', { items: targetSub.faults }, user.uid),
      writeRecordModule(targetSub.id, 'dailyLosses', { dataMap: targetSub.dailyLosses || {} }, user.uid),
      writeRecordModule(targetSub.id, 'minmax', { dataMap: targetSub.minmax || {} }, user.uid),
      writeRecordModule(targetSub.id, 'attendance', { dataMap: targetSub.attendance || {} }, user.uid)
    ]);

    return targetSub;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, subPath);
  }
}

export async function seedCloudSubstation(
  sub: SubstationRecord,
  user: User
): Promise<void> {
  await uploadLocalSubstationToCloud(sub, user, { stripDemo: false, forceOverwrite: false });
}

export async function updateSubstationMeta(
  substationId: string,
  patch: { switches?: SwitchState; lossMf?: Record<string, number> }
): Promise<void> {
  const path = `substations/${substationId}`;
  try {
    await updateDoc(doc(db, 'substations', substationId), {
      ...patch,
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function writeRecordModule(
  substationId: string,
  recordKey: RecordModuleKey,
  payload: { items?: unknown[]; dataMap?: Record<string, unknown> },
  uid: string
): Promise<void> {
  const path = `substations/${substationId}/records/${recordKey}`;
  const ref = doc(db, 'substations', substationId, 'records', recordKey);

  const boundedPayload: Record<string, unknown> = {};
  if (payload.items !== undefined) {
    boundedPayload.items = payload.items.slice(0, 1000);
  }
  if (payload.dataMap !== undefined) {
    const entries = Object.entries(payload.dataMap).slice(0, 1000);
    boundedPayload.dataMap = Object.fromEntries(entries);
  }

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        substationId,
        recordKey,
        updatedBy: uid,
        ...boundedPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      await updateDoc(ref, {
        updatedBy: uid,
        ...boundedPayload,
        updatedAt: serverTimestamp()
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Live Read-Only & Authenticated Cloud Sync listener.
 * Works immediately without login for Member View (read-only) and seamlessly upgrades when Admin/Operator signs in.
 */
export function subscribeSubstationRealtime(
  substationId: string,
  onPatch: (patch: Partial<SubstationRecord>) => void,
  onMeta?: (meta: RealtimeSyncMeta) => void,
  onMinMaxNeedsCloudSync?: (needsSync: boolean) => void,
  onNameplatesNeedsCloudSync?: (needsSync: boolean) => void,
  onAnalyticsNeedsCloudSync?: (needsSync: boolean) => void,
  onDailyLossesNeedsCloudSync?: (needsSync: boolean) => void,
  onAttendanceNeedsCloudSync?: (needsSync: boolean) => void
): () => void {
  const unsubs: Unsubscribe[] = [];

  const handleListenError = (err: { code?: string; message?: string }, path: string) => {
    console.error(`Firestore listen error at ${path}:`, err);
    onMeta?.({
      loaded: true,
      remoteEmpty: false,
      errorCode: err.code || 'unknown'
    });
  };

  // 1. Root substation document
  const rootPath = `substations/${substationId}`;
  unsubs.push(
    onSnapshot(
      doc(db, 'substations', substationId),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          onPatch({
            id: d.id,
            name: d.name,
            code: d.code,
            division: d.division,
            switches: d.switches,
            lossMf: d.lossMf || {}
          });
          onMeta?.({ loaded: true, remoteEmpty: false, errorCode: null });
        } else if (!snap.metadata.fromCache) {
          onMeta?.({ loaded: true, remoteEmpty: true, errorCode: null });
        }
      },
      (err) => handleListenError(err, rootPath)
    )
  );

  // 2. All 11 module record documents (each uses exact-ID `allow get`)
  ALL_RECORD_KEYS.forEach((key) => {
    const recPath = `substations/${substationId}/records/${key}`;
    unsubs.push(
      onSnapshot(
        doc(db, 'substations', substationId, 'records', key),
        (snap) => {
          if (!snap.exists()) {
            if (key === 'minmax' && substationId === 'sub_284619') {
              onMinMaxNeedsCloudSync?.(true);
            }
            if (key === 'nameplates' && substationId === 'sub_284619') {
              onNameplatesNeedsCloudSync?.(true);
            }
            if (key === 'analytics' && substationId === 'sub_284619') {
              onAnalyticsNeedsCloudSync?.(true);
            }
            if (key === 'dailyLosses' && substationId === 'sub_284619') {
              onDailyLossesNeedsCloudSync?.(true);
            }
            if (key === 'attendance' && substationId === 'sub_284619') {
              onAttendanceNeedsCloudSync?.(true);
            }
            return;
          }
          const d = snap.data();
          if (key === 'nameplates' && d.dataMap) {
            const remoteNp = d.dataMap as unknown as NameplateStore;
            const needsSync = needsRealNameplatesCloudSync(substationId, remoteNp);
            onNameplatesNeedsCloudSync?.(needsSync);
            onPatch({ nameplates: upgradeSartodiNameplates(substationId, remoteNp) });
          } else if (key === 'analytics' && d.dataMap) {
            const remoteLoss = (d.dataMap.lossHistory as LossHistoryRow[]) || [];
            onAnalyticsNeedsCloudSync?.(needsOct2026LossCloudSync(substationId, remoteLoss));
            onPatch({
              monthlySummary: (d.dataMap.monthlySummary as MonthlySummaryRow[]) || [],
              lossHistory: mergeOct2026LossHistory(substationId, remoteLoss)
            });
          } else if (key === 'profile' && d.dataMap) {
            const p = d.dataMap as Record<string, unknown>;
            onPatch({
              contactProfile: {
                aeName: typeof p.aeName === 'string' ? p.aeName : '',
                aePhone: typeof p.aePhone === 'string' ? p.aePhone : '',
                controlRoomPhone:
                  typeof p.controlRoomPhone === 'string' ? p.controlRoomPhone : ''
              }
            });
          } else if (key === 'dailyLosses' && d.dataMap) {
            const remoteDl = d.dataMap as SubstationRecord['dailyLosses'];
            onDailyLossesNeedsCloudSync?.(needsOct2026DailyLossesCloudSync(substationId, remoteDl));
            onPatch({ dailyLosses: mergeDefaultDailyLosses(substationId, remoteDl) });
          } else if (key === 'minmax' && d.dataMap) {
            const remoteMap = d.dataMap as SubstationRecord['minmax'];
            onMinMaxNeedsCloudSync?.(needsNov2026MinMaxCloudSync(substationId, remoteMap));
            onPatch({ minmax: mergeDefaultMinMax(substationId, remoteMap) });
          } else if (key === 'attendance' && d.dataMap) {
            const remoteAtt = d.dataMap as SubstationRecord['attendance'];
            onAttendanceNeedsCloudSync?.(needsNov2026AttendanceCloudSync(substationId, remoteAtt));
            onPatch({ attendance: mergeDefaultAttendance(substationId, remoteAtt) });
          } else if (Array.isArray(d.items)) {
            onPatch({ [key]: d.items } as Partial<SubstationRecord>);
          }
        },
        (err) => handleListenError(err, recPath)
      )
    );
  });

  return () => {
    unsubs.forEach((u) => u());
  };
}

// ==================== STAFF ACCESS & MANAGEMENT ====================
export async function getOwnAccessRequest(
  substationId: string,
  uid: string
): Promise<CloudAccessRequest | null> {
  const path = `substations/${substationId}/accessRequests/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'substations', substationId, 'accessRequests', uid));
    return snap.exists() ? (snap.data() as CloudAccessRequest) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function submitAccessRequest(
  substationId: string,
  user: User,
  requestedRole: 'operator' | 'viewer'
): Promise<void> {
  const path = `substations/${substationId}/accessRequests/${user.uid}`;
  try {
    await setDoc(doc(db, 'substations', substationId, 'accessRequests', user.uid), {
      uid: user.uid,
      substationId,
      displayName: sanitizeStr(user.displayName || user.email?.split('@')[0], 120, 'MSEDCL Operator'),
      requestedRole,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function approveStaffAccessRequest(
  sub: SubstationRecord,
  req: CloudAccessRequest,
  role: StaffRole,
  adminUid: string,
  canDownloadPdf = false
): Promise<void> {
  const path = `substations/${sub.id}/members/${req.uid}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'substations', sub.id, 'members', req.uid), {
      uid: req.uid,
      substationId: sub.id,
      displayName: sanitizeStr(req.displayName, 120, 'Staff Member'),
      role,
      active: true,
      canDownloadPdf: role === 'admin' ? true : Boolean(canDownloadPdf),
      addedBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    batch.set(doc(db, 'users', req.uid, 'memberships', sub.id), {
      uid: req.uid,
      substationId: sub.id,
      substationName: sanitizeStr(sub.name, 160, 'MSEDCL Substation'),
      substationCode: sanitizeStr(sub.code, 32, '000000'),
      role,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    batch.update(doc(db, 'substations', sub.id, 'accessRequests', req.uid), {
      status: 'approved',
      updatedAt: serverTimestamp()
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function rejectStaffAccessRequest(
  substationId: string,
  reqUid: string
): Promise<void> {
  const path = `substations/${substationId}/accessRequests/${reqUid}`;
  try {
    await updateDoc(doc(db, 'substations', substationId, 'accessRequests', reqUid), {
      status: 'rejected',
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteAccessRequest(
  substationId: string,
  reqUid: string
): Promise<void> {
  const path = `substations/${substationId}/accessRequests/${reqUid}`;
  try {
    await deleteDoc(doc(db, 'substations', substationId, 'accessRequests', reqUid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function updateMemberRole(
  sub: SubstationRecord,
  memberUid: string,
  role: StaffRole,
  active: boolean,
  canDownloadPdf?: boolean
): Promise<void> {
  const path = `substations/${sub.id}/members/${memberUid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'substations', sub.id, 'members', memberUid), {
      role,
      active,
      canDownloadPdf: role === 'admin' ? true : Boolean(canDownloadPdf),
      updatedAt: serverTimestamp()
    });
    batch.update(doc(db, 'users', memberUid, 'memberships', sub.id), {
      role,
      substationName: sanitizeStr(sub.name, 160, 'MSEDCL Substation'),
      substationCode: sanitizeStr(sub.code, 32, '000000'),
      updatedAt: serverTimestamp()
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function revokeMember(
  substationId: string,
  memberUid: string
): Promise<void> {
  const path = `substations/${substationId}/members/${memberUid}`;
  try {
    await deleteDoc(doc(db, 'substations', substationId, 'members', memberUid));
    try {
      await deleteDoc(doc(db, 'users', memberUid, 'memberships', substationId));
    } catch {
      // membership index may already be absent
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeAdminStaffRoster(
  substationId: string,
  onMembers: (members: CloudMember[]) => void,
  onRequests: (reqs: CloudAccessRequest[]) => void
): () => void {
  const mPath = `substations/${substationId}/members`;
  const rPath = `substations/${substationId}/accessRequests`;

  const unsubM = onSnapshot(
    query(collection(db, 'substations', substationId, 'members'), where('substationId', '==', substationId)),
    (snap) => {
      onMembers(snap.docs.map((d) => d.data() as CloudMember));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, mPath);
    }
  );

  const unsubR = onSnapshot(
    query(
      collection(db, 'substations', substationId, 'accessRequests'),
      where('substationId', '==', substationId)
    ),
    (snap) => {
      onRequests(snap.docs.map((d) => d.data() as CloudAccessRequest));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, rPath);
    }
  );

  return () => {
    unsubM();
    unsubR();
  };
}
