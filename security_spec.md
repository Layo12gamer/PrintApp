# Security Specification — Print App Changelog & Social Feed

## 1. Architecture & Roles
- **Unauthenticated Visitor:** May read `/changelogItems/{itemId}` aggregate counters (`upVotes`, `downVotes`) and `/test/connection` health probe. Cannot read any user profiles or per-user vote documents, and cannot mutate any documents.
- **Authenticated User (Google Sign-In Only):** Signs in via `GoogleAuthProvider` + `signInWithPopup`. May read/write their own `/users/{userId}` profile and `/users/{userId}/votes/{itemId}` subcollection, and atomically update `/changelogItems/{itemId}` counters strictly matching their vote transition.

## 2. PII & Privacy Isolation
- Public collections (`/changelogItems`) contain zero emails, UIDs, display names, or avatars.
- `/users/{userId}` and `/users/{userId}/votes/{itemId}` strictly enforce `request.auth != null && request.auth.uid == userId` and disable cross-user listing.
- No comments collection exists (likes/upvotes/downvotes only).

## 3. Data Invariants & Atomic Batch Rules
- Vote writes execute inside a Firestore `writeBatch` updating both `/users/{uid}/votes/{itemId}` and `/changelogItems/{itemId}`.
- Security rules enforce `vote in [-1, 0, 1]`, field whitelisting via `hasOnly(...)`, type validation (`int`, `timestamp`, bounded `string`), `nextVote != prevVote`, and exact counter delta matching via `get()`, `exists()`, `getAfter()`, and `existsAfter()`.
- Deletes are disabled across all collections to preserve counter integrity (unvoting sets `vote: 0`).

## 4. Red-Team Audit (Dirty Dozen)
1. **Default Deny:** Root wildcard `/{document=**}` denies all reads/writes by default.
2. **Auth Spoofing:** All mutations require `request.auth != null` and `request.auth.uid == uid`.
3. **Counter Tampering:** Direct edits to `/changelogItems` without a corresponding valid `/users/{uid}/votes/{itemId}` transition are rejected by `existsAfter` / `getAfter` delta checks.
4. **Negative Counts:** Enforced `upVotes >= 0` and `downVotes >= 0`.
5. **Cross-User Vote Probing:** Eliminated by nesting votes under `/users/{userId}/votes/{itemId}` (`isOwner(userId)`).
6. **Mass Assignment:** Strict `keys().hasOnly(...)` on every create/update rule.
7. **Immutable Keys:** `uid` on `/users/{userId}` and `id` on `/changelogItems/{itemId}` cannot change after creation.
