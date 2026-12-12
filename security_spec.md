# Security Specification & Payload-First TDD (`security_spec.md`)

## 1. Data Invariants
1. **Identity & Ownership**: Every document under `/users/{userId}` and its subcollections (`/private/info`, `/sync/reading`, `/bookmarks/{bookmarkId}`) belongs exclusively to the verified Firebase Auth user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. **PII Isolation**: Subscriber email is isolated in `/users/{userId}/private/info` and is readable/writable only by the owning user. No blanket `isSignedIn()` reads or collection `list` queries are allowed on `/users`, `/private`, or `/sync`.
3. **Master Gate**: Subcollection documents (`/private/*`, `/sync/*`, `/bookmarks/*`) require the parent `/users/{userId}` document to exist.
4. **Immutable Ownership & Timestamps**: `uid` and `createdAt` cannot change after creation. `createdAt == request.time` on `create`, and `updatedAt == request.time` on both `create` and `update`.
5. **Strict Key Allowlisting & Bounded Ranges**: All writes reject unknown/ghost fields (`hasOnly`), enforce `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128`), enforce `.size()` limits on every string, and validate Mushaf numeric bounds (`currentPage` 1..605, `stoppingSurahNumber` 0..114, `fontSize` 18..48, `spreadMode` 1..2, `scrollSpeed` 1..10).
6. **Secure List Queries**: `/users/{userId}/bookmarks` allows `list` only when `isOwner(userId)` and `resource.data.uid == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: Create `/users/userA` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: Write `/users/userA` with `request.auth.uid == 'userA'` and `email_verified: false` -> `PERMISSION_DENIED`.
3. **Cross-User Read (PII Leak)**: UserB attempts `get` on `/users/userA/private/info` -> `PERMISSION_DENIED`.
4. **Cross-User Reading State Hijack**: UserB attempts `update` on `/users/userA/sync/reading` -> `PERMISSION_DENIED`.
5. **UID Spoofing on Create**: UserA attempts to create `/users/userA/sync/reading` with `uid: 'userB'` -> `PERMISSION_DENIED`.
6. **Ghost / Shadow Field Injection**: UserA creates `/users/userA` with extra `{ role: 'admin' }` or `{ isVerified: true }` -> `PERMISSION_DENIED`.
7. **Path Variable ID Poisoning**: Request targeting `/users/userA/bookmarks/bad$id..with.1500.chars` -> `PERMISSION_DENIED`.
8. **Orphaned Subcollection Write**: Create `/users/userA/sync/reading` before `/users/userA` parent doc exists -> `PERMISSION_DENIED`.
9. **Immutable `createdAt` Tampering**: Update `/users/userA/sync/reading` modifying `createdAt` -> `PERMISSION_DENIED`.
10. **Forged Future Timestamp**: Create `/users/userA/bookmarks/b1` with client-forged `createdAt` != `request.time` -> `PERMISSION_DENIED`.
11. **Out-of-Bounds / Type Poisoning**: Update `/users/userA/sync/reading` with `currentPage: 9999` or `stoppingPreview` exceeding 500 chars -> `PERMISSION_DENIED`.
12. **Blanket Collection Scrape**: UserB attempts `list` on `/users` or `/users/userA/bookmarks` -> `PERMISSION_DENIED`.
