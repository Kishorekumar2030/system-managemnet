# Security Specification — Deepak Ghelot Plastics Shop

## 1. Data Invariants
1. **Strict Multi-Tenant Ownership**: Every `/users/{userId}`, `/parties/{partyId}`, and `/bilties/{biltyId}` document belongs to a single verified Firebase Auth user (`request.auth.uid`) with `email_verified == true`.
2. **Referential Integrity on Bilty Creation**: A `/bilties/{biltyId}` document cannot be created unless its referenced `partyId` exists in `/parties/{partyId}` and that parent party's `ownerId` matches `request.auth.uid`.
3. **Immutable Ownership & Timestamps**: `ownerId` (and `uid` on `/users`) and `createdAt` cannot be modified after creation. `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
4. **Strict Payload Boundaries**: Every write enforces `keys().hasAll(...) && keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update, along with strict type, numeric range, regex, and string length limits.
5. **No Blanket List or PII Leakage**: Every `allow list` rule explicitly enforces `resource.data.ownerId == request.auth.uid` without `get()` calls; `/users/{userId}` forbids `list` completely and restricts `get` to `request.auth.uid == userId`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Read or write `/parties/party1` with `auth == null`.
2. **Unverified Email Write**: Create `/parties/party1` with `auth.token.email_verified == false`.
3. **UID Spoofing on Party Create**: Create `/parties/party1` with `ownerId: "victim_uid"` while signed in as `"attacker_uid"`.
4. **Shadow / Ghost Field Injection**: Create `/parties/party1` with valid fields plus `isAdmin: true` or `verified: true`.
5. **Path ID Poisoning**: Create `/parties/a..b` or a 500-character document ID violating `isValidId()`.
6. **Orphaned Bilty Creation**: Create `/bilties/b1` referencing a non-existent `partyId: "missing_party"`.
7. **Cross-Tenant Bilty Attachment**: Create `/bilties/b1` with `ownerId: attackerUid` referencing `partyId` owned by `victimUid`.
8. **Immutable Field Tampering**: Update `/bilties/b1` changing `ownerId` or `createdAt`.
9. **Client Timestamp Forgery**: Create `/parties/party1` with `createdAt` set to a past timestamp instead of `request.time`.
10. **Negative / Overflow Financial Value**: Create `/bilties/b1` with `billAmount: -500` or `paidAmount: 999999999999`.
11. **Oversized String Exhaustion**: Create `/parties/party1` with `name` of 5,000 characters (`> 100`).
12. **Cross-User Query / Scrape**: List `/parties` or `/bilties` without constraining to `ownerId == request.auth.uid`, or `get` another user's `/users/{victimUid}`.
