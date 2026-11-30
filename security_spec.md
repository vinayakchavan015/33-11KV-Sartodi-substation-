# Security Specification — 33/11 kV Sartodi Substation Multi-Staff Sync

## 1. Data Invariants
1. **Public Non-PII Read-Only Member View + Strict Write Master Gate**: Non-PII substation telemetry & register documents (`/substations/{substationId}` and `/substations/{substationId}/records/{recordKey}`) allow exact-ID `get` for live Read-Only Member View without login (`list` remains blocked). No user may write any document under `/substations/{substationId}/records/{recordKey}` unless they are either a verified Admin or an active `operator`/`admin` member in `/substations/{substationId}/members/{uid}` (`active == true`). Revoking membership immediately revokes all write access.
2. **PII Isolation**: User email addresses are stored exclusively in `/users/{userId}/private/info` and readable ONLY by the owning user or verified Admin. Public user docs never contain email/phone fields.
3. **Tiered Identity RBAC**:
   - `admin`: Can create substations, manage members/requests, and write all 11 module records (`nameplates`, `analytics`, and daily registers).
   - `operator`: Can write daily operational registers (`trips`, `energy`, `loads`, `battery`, `io`, `handovers`, `faults`, `dailyLosses`, `minmax`) and toggle SLD switches / custom M.F., but CANNOT alter `nameplates`, `analytics`, substation metadata, or staff membership.
   - `viewer` / unauthenticated Member View: Strictly read-only live view of non-PII substation records.
4. **Terminal State Locking**: An `accessRequest` with status `approved` or `rejected` cannot be altered by non-admins; non-admins can only create `status: "pending"`.
5. **Temporal & Identity Integrity**: All `createdAt`/`updatedAt` timestamps must match `request.time`; `createdAt`, `uid`, `ownerUid`, and `substationId` are immutable after creation; `updatedBy` must match `request.auth.uid`.
6. **Atomicity Guarantee**: Creating a substation member must atomically create the corresponding `/users/{memberUid}/memberships/{substationId}` index document (`existsAfter`).
7. **Zero Unverified Writes**: Every write requires `request.auth != null && request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Write**: `UPDATE /substations/sub_284619/records/trips` with `auth == null` (and `GET /users/victim_uid/private/info` with `auth == null`).
2. **Unverified Admin Email Spoof**: `WRITE /substations/sub_284619` with `email: "vinayak.chavan015@gmail.com"` and `email_verified: false`.
3. **Self-Assigned Admin Escalation**: Non-admin `CREATE /admins/{uid}` with `{ uid, grantedBy: uid, createdAt: request.time }`.
4. **Shadow Ghost Field Injection**: Admin or Operator `UPDATE /substations/sub_284619/records/trips` adding undocumented ghost key `isSuperAdmin: true`.
5. **PII Cross-User Read**: Authenticated Operator reading another user's `/users/{otherUid}/private/info`.
6. **Operator Modifying Nameplates**: Operator writing `/substations/sub_284619/records/nameplates` (Tier 1 admin-only module).
7. **Viewer Write Attempt**: Viewer updating `/substations/sub_284619/records/trips`.
8. **ID Poisoning Attack**: Writing document with 200-char or regex-invalid ID `sub_284619$bad/../../`.
9. **Spoofed updatedBy Identity**: Operator writing `/substations/sub_284619/records/trips` with `updatedBy: "another_uid"`.
10. **Forged Client Timestamp**: Creating a record with `createdAt` set to a past date instead of `request.time`.
11. **Terminal State Bypass on Access Request**: Non-admin creating `/substations/sub_284619/accessRequests/{uid}` with `status: "approved"`.
12. **Orphaned Member Without Index (Atomicity Break)**: Admin creating `/substations/sub_284619/members/{uid}` without atomically writing `/users/{uid}/memberships/sub_284619` in the same batch.
