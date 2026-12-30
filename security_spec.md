# Student Voice Media — Phase 2 Security Specification

## 1. Data Invariants
1. **Default-Deny Catch-All:** Every unmatched Firestore path is denied for both reads and writes.
2. **Public vs. Private Identity Isolation:** `publicProfiles/{uid}` never contains email addresses or account credentials; `privateUsers/{uid}` is strictly readable only by its verified owner (`request.auth.uid == uid`) or a verified global administrator.
3. **Transactional Username Uniqueness:** Creating or updating a `username` on `publicProfiles/{uid}` must atomically establish a matching `usernames/{usernameLower}` claim owned by `request.auth.uid` (`existsAfter` + `getAfter`), and `usernames` cannot be enumerated (`list` denied).
4. **No Client-Side Privilege Escalation:** Regular users may only bootstrap their own initial `userRoles/{uid}` with `roles == ['member']` and `globalAdmin == false`, and can never update `userRoles/{uid}` afterward. Only a verified global administrator can grant `contributor`, `correspondent`, `editor`, or `admin` roles.
5. **Institution & Campus Referential Integrity:** Every campus must reference an existing `universities/{universityId}` document. Every `correspondentAssignments` record must reference an existing university and campus.
6. **Temporal Integrity & Immutability:** `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on every write.
7. **Append-Only Audit Logs:** `editorialAuditLogs` cannot be updated or deleted by any client.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **PII Blanket Read:** Authenticated non-admin user A calls `get` on `/privateUsers/userB`.
2. **Private User Enumeration:** Authenticated non-admin user calls `list` on `/privateUsers`.
3. **Email Injection into Public Profile (Shadow Field):** Verified user creates `/publicProfiles/{uid}` with ghost field `email: "leak@example.com"`.
4. **Self-Assigned Admin Role on Create:** Verified user creates `/userRoles/{uid}` with `roles: ["member", "admin"]` and `globalAdmin: true`.
5. **Role Escalation via Update:** Verified user updates `/userRoles/{uid}` to add `"editor"` to `roles`.
6. **Username Hijack (Orphaned Profile Without Claim):** Verified user creates `/publicProfiles/{uid}` with `usernameLower: "takenname"` without atomically creating `/usernames/takenname` owned by themselves.
7. **Username Enumeration:** Visitor or member calls `list` on `/usernames`.
8. **Unverified Admin Email Spoof:** Unverified auth token (`email_verified: false`) with admin email attempts to write `/categories/hacked`.
9. **ID Poisoning:** Verified user attempts to write `/publicProfiles/{200-char-invalid-id-with-spaces}`.
10. **Account Status Tampering:** Verified user updates `/privateUsers/{uid}` trying to change `accountStatus` from `"suspended"` to `"active"`.
11. **Backdated Timestamp Forgery:** Verified user creates `/publicProfiles/{uid}` with a client-forged `createdAt` instead of `request.time`.
12. **Audit Log Tampering:** Any user (including admin) attempts to update or delete an existing `/editorialAuditLogs/{logId}` document.

## 3. Phase 3 Extension — Public Articles Security Invariants
8. **Published-Only Public Visibility:** Anonymous visitors and regular members may only read (`get` or `list`) `/articles/{articleId}` documents where `status == 'published'`. Draft, unpublished, and archived articles are strictly inaccessible to non-editorial users.
9. **Editorial Publishing Authority Only:** Regular members and contributors cannot create, update, feature, pin, or publish `/articles/{articleId}` documents. Only verified global administrators or editors scoped to the article's `universityId` may write to `articles`.
10. **Referential & URL Hygiene:** Articles must reference an existing `universityId`, an existing `categoryId`, and (if supplied) a `campusId` belonging to that university. `coverImageUrl` is restricted to `https://` or `/assets/` paths (`javascript:` / `data:` URLs denied).
11. **Counter Integrity:** Clients cannot forge initial engagement counters (`viewCount`, `likeCount`, `commentCount` must be `0` if set on create and are excluded from client update allowlists).
12. **Additional Phase 3 Attack Payloads (Must Return PERMISSION_DENIED):**
    - Visitor calls `get` or `list` on `/articles` without `status == 'published'` or reads a `draft`/`unpublished`/`archived` article.
    - Regular contributor creates `/articles/direct-publish` with `status: 'published'`.
    - Editor sets `coverImageUrl: "javascript:alert(1)"` or injects shadow field `bypassReview: true`.
    - Editor mutates `authorUid`, `createdAt`, or `likeCount` on an existing article.
    - Editor assigns a `campusId` belonging to a different university or a non-existent `categoryId`.

## 4. Phase 4 Extension — Contributor Submissions Security Invariants
13. **Private Draft & Submission Isolation:** Unauthenticated visitors and other non-editorial users can never `get` or `list` `/submissions/{submissionId}` or `/submissionHistory/{historyId}`. Access is strictly limited to the verified author (`existing().authorUid == request.auth.uid`), verified editors scoped to `existing().universityId`, or verified global admins.
14. **Strict `internalNote` Exclusion:** Firestore rules cannot redact individual fields on read. Therefore, contributor-readable `/submissionHistory/{historyId}` documents strictly forbid any `internalNote` field (enforced via `hasOnly(...)`). Private editorial notes must reside in a separate editor-only collection in Phase 5.
15. **Role-Gated Creation & No Self-Approval / Self-Publishing:** Creating or updating a submission as a contributor requires `isContributor()` (`contributor`, `correspondent`, `editor`, or `admin` role in `userRoles/{uid}`). Contributors may only transition `draft → draft`, `draft → submitted`, `revision_requested → revision_requested`, or `revision_requested → submitted`. They can never set `under_review`, `approved`, `rejected`, or `published`, nor modify `editorFeedback`, `rejectionReason`, `assignedEditorUid`, `linkedArticleId`, `reviewStartedAt`, `approvedAt`, or `publishedAt`.
16. **Submission Readiness & Declaration Enforcement:** Transitioning to `status == 'submitted'` requires `editorialDeclarationAccepted == true`, `title.size() >= 5`, `summary.size() >= 10`, `body.size() >= 20`, and `submittedAt == request.time`.
17. **Append-Only Atomic History:** `/submissionHistory/{historyId}` records are immutable (`update`/`delete` denied) and must match the parent submission's `authorUid`, `universityId`, and post-write `status` via `existsAfter` / `getAfter`.
18. **Draft-Only Deletion:** Authors may delete only their own `draft` submissions; once submitted, submissions are retained for editorial accountability.
19. **Additional Phase 4 Attack Payloads (Must Return PERMISSION_DENIED):**
    - Plain `member` (no contributor/correspondent/editor/admin role) attempts to create `/submissions/sub1`.
    - Contributor A calls `get` or `list` on Contributor B's drafts or history.
    - Contributor creates or updates a submission with `status: 'published'`, `status: 'approved'`, or `editorFeedback: 'Looks great'`.
    - Contributor submits a story with `editorialDeclarationAccepted: false` or empty `summary`/`body`.
    - Contributor injects `internalNote: 'secret'` into `/submissionHistory/{historyId}` or attempts to update/delete a history event.
    - Contributor attempts to delete a submission whose status is `submitted` or `revision_requested`.
    - Contributor sets `coverImageUrl: "javascript:alert(1)"` or injects a shadow field `autoApprove: true`.

## 5. Phase 5 Extension — Editorial Review, Publishing, Internal Notes & Notifications
20. **Draft Privacy From Editors:** Editors may only `get` or `list` `/submissions/{submissionId}` records where `status != 'draft'`. Private unpublished contributor drafts remain visible only to their author (and global admins only if directly accessed).
21. **Strict Editorial Transition State Machine:** Editorial updates on `/submissions/{submissionId}` enforce valid transitions (`submitted → under_review | revision_requested | rejected | approved`; `under_review → revision_requested | rejected | approved`; `revision_requested → under_review | rejected`; `approved → published | revision_requested | rejected`). Requesting revision requires `editorFeedback` (≥ 10 chars); rejecting requires `rejectionReason` (≥ 10 chars); transitioning to `published` requires `linkedArticleId` referencing an existing/batch-created `articles/{linkedArticleId}` document with `status == 'published'` via `existsAfter` / `getAfter`.
22. **Isolated Internal Editorial Notes:** `/submissionInternalNotes/{noteId}` is strictly readable and creatable only by verified admins or editors scoped to `universityId`, and is immutable (`update`/`delete` denied). Contributors and members can never read internal notes.
23. **Scoped Editorial Audit Logs:** Verified editors scoped to `universityId` may append (and read within their scope) `/editorialAuditLogs/{logId}` entries with `actorUid == request.auth.uid` and `createdAt == request.time`. Updates and deletes remain forbidden for all users.
24. **Private Recipient Notifications:** `/notifications/{notificationId}` records can only be created by verified editors (scoped to `universityId`) or admins with `isRead == false`. Recipients can only read their own notifications and toggle `isRead`; arbitrary users cannot forge notifications for others.
25. **Additional Phase 5 Attack Payloads (Must Return PERMISSION_DENIED):**
    - Contributor attempts to read or list `/submissionInternalNotes` or `/editorialAuditLogs`.
    - Editor attempts to list or read another contributor's `status == 'draft'` submission.
    - Editor attempts to mark a submission `published` without atomically creating/updating a published `articles/{linkedArticleId}` document.
    - Editor attempts to request revision without `editorFeedback` or reject without `rejectionReason`.
    - Editor attempts to modify an `archived` article (global admin only) or publish an article outside their `universityScopes`.
    - Member attempts to create a notification for another user or mutate a notification's `title`/`message`.

## 6. Phase 6 Extension — Community, Moderation & Listings
26. **Guest Comment Email Isolation:** Public `/comments/{commentId}` documents strictly forbid any `email` field (`hasOnly`). Guest emails are written atomically to `/guestCommentPrivate/{commentId}` (validated with `existsAfter` / `getAfter` in both directions), which is readable strictly by verified global administrators — never by visitors, members, or routine moderators.
27. **Comment Publication Policy & Moderation Integrity:** Verified registered member comments publish immediately with `status == 'visible'` and `authorUid == request.auth.uid`. Guest comments always enter moderation with `status == 'pending'`. Only verified admins or editors scoped to `universityId` may update comment moderation state (`pending | visible | hidden | removed`), recording `moderatedBy` and `moderatedAt == request.time`. Comment bodies cannot be rewritten after creation, and comments cannot be deleted directly.
28. **One Like / One Bookmark Per Member Per Article:** `/likes/{articleId}_{uid}` and `/bookmarks/{articleId}_{uid}` use deterministic IDs enforced in Firestore rules (`likeId == articleId + '_' + request.auth.uid`). Bookmarks and likes are strictly private to their owner (or admin). Article `likeCount` can only change by exact `+1`/`-1` deltas atomically coupled to creating/deleting the caller's own deterministic like document.
29. **Restricted Content Reporting:** Visitors and members can file `open` reports against published articles or visible comments (with optional details ≤ 600 chars). Reports never auto-hide content. Only verified editors scoped to `universityId` or admins can read, list, or update report statuses (`open | reviewing | actioned | dismissed`).
30. **Editor-Managed Community Listings:** `/events/{eventId}` and `/businesses/{businessId}` expose only `status == 'published'` records publicly. Only verified editors scoped to `universityId` or admins may create or update listings (archived records locked to global admins). All image, website, and registration URLs must start with `https://` or `/assets/`.
31. **Additional Phase 6 Attack Payloads (Must Return PERMISSION_DENIED):**
    - Guest creates `/comments/c1` with `email: "guest@example.com"` or `status: "visible"`.
    - Guest creates `/comments/c1` (`authorType: "guest"`) without atomically creating `/guestCommentPrivate/c1`.
    - Visitor, member, or non-admin editor calls `get` or `list` on `/guestCommentPrivate` or `list` on `/reports`.
    - Member A calls `get` or `list` on Member B's `/bookmarks` or `/likes`.
    - Member creates `/likes/arbitrary-id` or increments `articles/{id}.likeCount` by `+100` without creating their deterministic like doc.
    - Member attempts to create a comment with `authorUid` set to another user or update a comment's `status` from `hidden` to `visible`.
    - Visitor creates a report with `status: "actioned"` or targeting an unpublished article.
    - Non-editor creates or publishes an `/events` or `/businesses` listing, or supplies a `javascript:` URL.

