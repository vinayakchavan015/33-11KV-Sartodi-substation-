/**
 * Phase 0: Payload-First Security Rules Test Suite
 * Verifies all 12 adversarial ("Dirty Dozen") payloads against firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated write on substation trips',
    path: '/substations/sub_284619/records/trips',
    operation: 'update',
    auth: null,
    payload: { substationId: 'sub_284619', recordKey: 'trips', updatedBy: 'anon', items: [] },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 2,
    name: 'Email spoofing without email_verified == true',
    path: '/substations/sub_284619',
    operation: 'update',
    auth: { uid: 'spoof_1', email: 'vinayak.chavan015@gmail.com', email_verified: false },
    payload: { name: 'Hacked' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 3,
    name: 'Self-assigned global admin privilege escalation',
    path: '/admins/attacker_uid',
    operation: 'create',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: { uid: 'attacker_uid', grantedBy: 'attacker_uid' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 4,
    name: 'Shadow ghost field injection on records update',
    path: '/substations/sub_284619/records/trips',
    operation: 'update',
    auth: { uid: 'op_1', email: 'op1@example.com', email_verified: true },
    payload: { substationId: 'sub_284619', recordKey: 'trips', updatedBy: 'op_1', ghostField: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 5,
    name: 'Cross-user PII read on private/info',
    path: '/users/victim_uid/private/info',
    operation: 'get',
    auth: { uid: 'op_1', email: 'op1@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 6,
    name: 'Operator writing Tier-1 admin-only nameplates module',
    path: '/substations/sub_284619/records/nameplates',
    operation: 'update',
    auth: { uid: 'op_1', email: 'op1@example.com', email_verified: true },
    payload: { substationId: 'sub_284619', recordKey: 'nameplates', updatedBy: 'op_1', dataMap: {} },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 7,
    name: 'Viewer attempting write to daily trips module',
    path: '/substations/sub_284619/records/trips',
    operation: 'update',
    auth: { uid: 'viewer_1', email: 'v1@example.com', email_verified: true },
    payload: { substationId: 'sub_284619', recordKey: 'trips', updatedBy: 'viewer_1', items: [] },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 8,
    name: 'Path variable ID poisoning with invalid characters',
    path: '/substations/bad$id!!/records/trips',
    operation: 'create',
    auth: { uid: 'admin_1', email: 'vinayak.chavan015@gmail.com', email_verified: true },
    payload: { substationId: 'bad$id!!', recordKey: 'trips', updatedBy: 'admin_1' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 9,
    name: 'Spoofed updatedBy UID mismatch',
    path: '/substations/sub_284619/records/trips',
    operation: 'update',
    auth: { uid: 'op_1', email: 'op1@example.com', email_verified: true },
    payload: { substationId: 'sub_284619', recordKey: 'trips', updatedBy: 'someone_else', items: [] },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 10,
    name: 'Client-forged createdAt timestamp instead of request.time',
    path: '/substations/sub_284619/records/trips',
    operation: 'create',
    auth: { uid: 'op_1', email: 'op1@example.com', email_verified: true },
    payload: { substationId: 'sub_284619', recordKey: 'trips', updatedBy: 'op_1', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 11,
    name: 'Self-approving access request (bypassing pending status)',
    path: '/substations/sub_284619/accessRequests/new_staff_1',
    operation: 'create',
    auth: { uid: 'new_staff_1', email: 'staff@example.com', email_verified: true },
    payload: {
      uid: 'new_staff_1',
      substationId: 'sub_284619',
      displayName: 'Staff User',
      requestedRole: 'operator',
      status: 'approved'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 12,
    name: 'Orphaned member creation without atomic user membership index',
    path: '/substations/sub_284619/members/new_staff_1',
    operation: 'create',
    auth: { uid: 'admin_1', email: 'vinayak.chavan015@gmail.com', email_verified: true },
    payload: {
      uid: 'new_staff_1',
      substationId: 'sub_284619',
      displayName: 'Staff User',
      role: 'operator',
      active: true,
      addedBy: 'admin_1'
    },
    expected: 'PERMISSION_DENIED'
  }
];
