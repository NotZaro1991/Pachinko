# Security Specification — Japanese Beauty Pachinko (The Five Goddess)

## Data Invariants
1. Every `/players/{userId}` document belongs exclusively to `userId` (`uid == request.auth.uid`) and is readable only by its owner or a verified Admin. Non-admin users can never self-assign `role: 'admin'` on creation or modify `role` on update.
2. Every `/sessions/{sessionId}` document is immutable after creation, owned by `userId == request.auth.uid`, strictly bounded in score (`0..500000`) and ball count (`1..500`), and requires server timestamp `createdAt == request.time`.
3. Every `/leaderboard/{entryId}` document contains zero PII, requires `serverVerified == true`, `isPublic == true`, a valid hex `validationHash`, and strict numeric score bounds (`0..500000`). Only the verified owner can create their entry; entries are immutable after creation (Admin can remove if needed).
4. `/config/{configId}` is readable only when `resource.data.isPublic == true`, and writable strictly by verified Admins (`isAdmin()`).
5. `/admins/{adminUid}` is readable and writable strictly by verified Admins.

## Dirty Dozen Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Admin Escalation on Create**: Creating `/players/{uid}` with `role: "admin"` as a regular user.
2. **Role Tampering on Update**: Updating `/players/{uid}` with `role: "admin"` as a regular user.
3. **Shadow Ghost Field Injection**: Updating `/players/{uid}` with an unlisted field `isVip: true`.
4. **Cross-User Profile Read**: Reading `/players/{otherUid}` as a non-admin authenticated user.
5. **Identity Spoofing on Session**: Creating `/sessions/s_fake` with `userId: "victimUid"`.
6. **Unbounded Score Poisoning**: Creating `/leaderboard/lb_cheat` with `score: 999999999`.
7. **Unverified Leaderboard Submission**: Creating `/leaderboard/lb_fake` with `serverVerified: false`.
8. **Client-Forged Timestamp**: Creating `/sessions/s_time` with client-supplied past timestamp instead of `request.time`.
9. **Path ID Poisoning**: Creating `/sessions/../../etc/passwd` or a 200-char document ID.
10. **Session Mutation After Creation**: Attempting to `update` an immutable `/sessions/{sessionId}` document.
11. **Non-Admin Config Override**: Attempting to write `/config/game` as a standard player.
12. **Unverified Admin Email Spoof**: Attempting admin access with `email_verified == false`.
