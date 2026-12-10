# Wordigo Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Every document in `/users/{userId}`, `/users/{userId}/progress/{progressId}`, and `/users/{userId}/sessions/{sessionId}` belongs exclusively to the authenticated parent (`request.auth.uid == userId` and `data.ownerId == request.auth.uid`).
2. Verified parent authentication (`request.auth.token.email_verified == true`) is required for all cloud writes.
3. No raw child audio recordings, child full legal names, or third-party PII fields are permitted in any document (strict `hasOnly()` key enforcement).
4. Subcollection writes (`/progress/*`, `/sessions/*`) verify parent profile existence via Master Gate `exists(/databases/$(database)/documents/users/$(userId))`.
5. `ownerId` and `createdAt` are immortal/immutable after creation; `createdAt` and `updatedAt` strictly equal `request.time`.
6. All arrays (`completedLessonIds`, `masteredWordIds`, `unlockedAccessoryIds`, `unlockedBadgeIds`) are strictly size-bounded to prevent Denial-of-Wallet attacks.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read** of `/users/uid1`.
2. **Cross-user read** of `/users/uid2` while authenticated as `uid1`.
3. **Shadow field injection** on `/users/uid1` adding `isAdmin: true` or `rawAudioUrl: "https://..."`.
4. **Unverified email write** where `email_verified == false`.
5. **Identity spoofing** creating `/users/uid1` with `ownerId: "uid2"`.
6. **Invalid childAge** creating `/users/uid1` with `childAge: 15` (outside `[6, 7, 8]`).
7. **Timestamp forgery** creating `/users/uid1` with client-supplied `createdAt` != `request.time`.
8. **Immutable field mutation** updating `ownerId` or `createdAt` on `/users/uid1`.
9. **ID poisoning** creating `/users/uid1/sessions/<200-char-invalid-id>` with illegal characters.
10. **Array overflow** updating `/users/uid1/progress/summary` with 150 items in `completedLessonIds`.
11. **Value poisoning** updating `speechRate` to `99` or string `"fast"`.
12. **Orphaned session write** creating `/users/uid1/sessions/s1` when `/users/uid1` parent doc does not exist, or blanket listing `/users`.
