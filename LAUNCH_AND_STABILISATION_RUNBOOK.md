# Student Voice Media (SVM) — Phase 8 Launch & Stabilisation Runbook

**Institution:** Southern Delta University (SDU), Delta State, Nigeria (Ozoro & Orerokpe)  
**Firebase Project:** `regal-trail-58chg`  
**Firestore Database ID:** `ai-studio-studentvoicemedi-cd96fa4d-16f5-4aac-bcb7-36f7d5a40b0b`  
**Shared Preview URL:** `https://ais-pre-npv63ct53nulo4gpagawk3-904311468014.europe-west2.run.app`  
**Bootstrapped Admin Email:** `osovoyoronogheneovo@gmail.com`

---

## 1. Pre-Launch Checklist (Before Public Announcement)

1. **Firebase Project & Named Database**
   - Confirm database `ai-studio-studentvoicemedi-cd96fa4d-16f5-4aac-bcb7-36f7d5a40b0b` is active in `regal-trail-58chg`.
   - Seed SDU, Ozoro, Orerokpe, and the 6 editorial categories once via `/admin/taxonomy` if not already seeded.
2. **Deploy Production Rules & Indexes**
   - Security rules (`firestore.rules`) are linted (`npx eslint firestore.rules`) and deployed from AI Studio.
   - Review `firestore.rules` carefully and run Firebase Emulator Suite tests for anonymous, member, contributor, editor, cross-university, and admin permissions.
   - Deploy the 19 composite indexes from `firestore.indexes.json` via Firebase CLI:
     ```json
     {
       "firestore": [
         {
           "database": "ai-studio-studentvoicemedi-cd96fa4d-16f5-4aac-bcb7-36f7d5a40b0b",
           "rules": "firestore.rules",
           "indexes": "firestore.indexes.json"
         }
       ]
     }
     ```
     ```bash
     firebase deploy --only firestore:indexes --project regal-trail-58chg
     ```
3. **Authentication & Domains**
   - Confirm Google Sign-In is enabled and authorized domains include the published hosting domain (and custom domain when connected).
   - If offering Email/Password registration, enable Email/Password under **Firebase Console → Authentication → Sign-in method** and verify sender templates for verification and password reset emails.
4. **Canonical Domain, SSL, SEO & Assets**
   - Confirm HTTPS/SSL on the published URL or custom domain.
   - When attaching a custom domain, replace the origin inside `public/sitemap.xml` and `public/robots.txt`.
   - Confirm browser tab icon (`/favicon.svg`), page titles, and OpenGraph sharing preview cards render correctly.
   - Decide whether `/design-system` should remain accessible (already disallowed in `public/robots.txt`).
5. **Backups, Quota & Abuse Protection**
   - Enable scheduled Firestore exports/backups in Google Cloud / Firebase Console and document restore ownership.
   - Set billing/free-tier quota alerts (Spark/Enterprise daily read/write caps reset at midnight Pacific).
   - Consider enabling Firebase App Check (reCAPTCHA) and/or server-side rate limiting for unauthenticated guest comments and content reports.
   - Note: Firebase Storage is not wired at launch; keep media URLs on reliable `https://` hosts or `/assets/`.
6. **Editorial & Support Readiness**
   - Assign live Editor and Campus Correspondent accounts for Ozoro and Orerokpe in `/admin/users`.
   - Publish initial approved launch stories across the 6 categories (pin one lead story if desired).
   - Publish any initial verified Events and Student Business listings in `/editor/events` and `/editor/businesses`.
   - Confirm direct editorial contact channels on `/contact` and leadership sign-off on `/editorial-policy`, `/community-guidelines`, `/privacy`, and `/terms`.

---

## 2. Launch Day Execution

1. **Publish the App** using the AI Studio Publish flow (or your production CI/CD hosting pipeline).
2. **Smoke-Test Live Site on Mobile & Desktop:**
   - Homepage loads cleanly; `All SDU`, `Ozoro`, and `Orerokpe` filters work.
   - Published article page renders media, structured body, reading time, sharing, and comments.
   - New visitor can sign in / register, complete onboarding, claim a unique `@username`, like, bookmark, and submit a draft story.
   - Editor can claim a submission, request revision, approve, and publish; audit logs and notifications record properly.
   - Guest comment enters `pending` moderation queue with email isolated in `guestCommentPrivate`.
   - Content report appears inside `/editor/moderation` without auto-removing content.
3. **Announce Through Approved SDU Channels** only after smoke tests pass.
4. **Keep Editorial Support Active** for urgent corrections, typos, or takedown requests during launch week.

---

## 3. Stabilisation Plan (Days 1–30)

- **Moderation & Queue Cadence:** Review `/editor/moderation` (pending guest comments and open reports) and `/editor/submissions` daily during launch week.
- **Error & Feedback Monitoring:** Collect reader/contributor feedback, inspect browser console/network errors on reported issues, and watch Firestore daily quota usage in the Firebase Console.
- **Performance Review:** Monitor initial load times on typical campus mobile connections; consider manual Rollup/Rolldown vendor chunking (`firebase`, `react`) if slow 2G/3G networks show sluggish startup.
- **Editorial Balance:** Check `/editor/analytics` weekly to balance Ozoro and Orerokpe story coverage across all 6 categories.
- **Rollback Protocol:**
  - If a content issue occurs: unpublish or archive the affected article in `/editor/articles` (preserves editorial history).
  - If a moderation incident occurs: hide/remove comments in `/editor/moderation` with a recorded reason.
  - If a rules/code regression occurs: revert to the previous deployed revision and re-run `npx eslint firestore.rules`, `tsc --noEmit`, and `npm run build` before redeploying.
- **Post-Launch Backlog (Deferred from v1.0):**
  - Student ID/email verification
  - Firebase Storage direct media uploads
  - Full-text search engine integration
  - Threaded comment replies & editing
  - Multi-university onboarding and separate institution admins
