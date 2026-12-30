# Student Voice Media (SVM) — Phase 7 QA & Launch Readiness Report

**Institution:** Southern Delta University (SDU), Delta State, Nigeria (Ozoro & Orerokpe campuses)  
**Firebase Project:** `regal-trail-58chg`  
**Firestore Database ID:** `ai-studio-studentvoicemedi-cd96fa4d-16f5-4aac-bcb7-36f7d5a40b0b`  
**Date:** 2026-12-30  
**Scope:** Phase 7 — Quality Assurance and Launch Readiness (no Phase 8 production launch changes executed)

---

## 1. Defects Found & Fixed During Phase 7

| Area | Finding | Fix Applied |
| --- | --- | --- |
| Functional / Dialog (`ReportDialog.tsx`) | `submitting` was included in the form-reset `useEffect` dependency array, causing confirmation state (`submitted`, `reason`, `details`) to reset after submission finished. | Split form-reset effect (`[open, targetType, targetId]`) from focus/scroll-lock and `Escape`-key effects. |
| Accessibility (`ReportDialog.tsx`) | Missing initial focus, focus restoration on close, and `aria-describedby` linkage (unlike `ConfirmDialog.tsx`). | Added initial focus on close button, focus restoration to previously focused element, and `aria-describedby="report-dialog-description"`. |
| Accessibility (`ArticleCommentsSection.tsx`) | Per-comment `Report` button had a compact touch area and identical accessible name across multiple comments. | Added `min-h-[32px]`, padding, and per-comment `aria-label` identifying the commenter. |
| URL Hygiene (UI & Mapping) | `SupportingMediaGallery`, `StoryCard`, `CategoryDirectorySection`, `ArticleDetailPage`, and `userRepository.mapPublicProfile` did not uniformly re-check `isSafeMediaUrl` at render/mapping time. | Added defense-in-depth `isSafeMediaUrl` checks across all five modules so only `https://` or `/assets/` URLs are rendered in `src`/`href`. |
| Firestore Rules (`firestore.rules`) | `publicProfiles.avatarUrl` used `isOptionalString(data, 'avatarUrl', 500)` rather than `isOptionalSafeUrl(data, 'avatarUrl', 500)`. | Updated to `isOptionalSafeUrl(data, 'avatarUrl', 500)`, linted with `npx eslint firestore.rules` (exit 0), and deployed. |
| Mobile Performance (`AppRouter.tsx`) | Single production JS bundle was `1,565.24 kB` (`417.73 kB` gzip). | Added `React.lazy` + `Suspense` route-level code splitting for auth, onboarding, design system, member, contributor, editorial, and admin routes. Initial entry chunk reduced to `1,274.54 kB` (`366.79 kB` gzip), ~51 kB gzip saved on initial load. |

---

## 2. Static & Automated Checks Executed

- **Firestore Security Rules Lint:** `npx eslint firestore.rules` — exit code 0 (zero errors/warnings).
- **TypeScript Check:** `tsc --noEmit` (`lint_applet`) — run at end of phase (see final verification summary).
- **Production Build:** `npm run build` (`vite build`) — succeeded; generated split chunks for lazy routes.
- **Unsafe DOM/Code Sink Scan:** Zero matches across `src/` for `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `eval(`, `new Function`, `window.alert`, `window.open`, `console.log(`, `TODO`, or `FIXME`.
- **External Link Safety:** All 6 `target="_blank"` links include `rel="noopener noreferrer"`.
- **Query Bounds Check:** All `getDocs(...)` calls in `src/services/repositories/` include explicit `limit(...)` bounds.
- **Configuration & SEO Check:** `firestore.indexes.json` parses cleanly (`19` composite indexes), `firebase-blueprint.json` parses cleanly (`22` entities), `public/robots.txt` disallows `/account`, `/editor`, `/admin`, and `/onboarding`, and `index.html` defines `lang="en"`, `<title>`, `<meta name="description">`, OpenGraph, and Twitter card metadata.
- **Dependency Audit Note:** `npm audit --omit=dev` could not run because no `package-lock.json` is present in this environment.

---

## 3. Security & Privacy Verification Summary

**Verified in codebase and rules:**
- Default-deny catch-all at the root of `firestore.rules`.
- Strict private PII isolation: account emails live only in `privateUsers/{uid}` (owner/admin read), and guest-comment emails live only in `guestCommentPrivate/{commentId}` (admin-only read, atomically created with pending guest comments).
- Internal editorial notes live only in `submissionInternalNotes/{noteId}` (editor/admin read).
- Contributor submissions require mandatory human editorial review; non-admin editors cannot approve or publish their own submissions.
- Verified member comments publish as `visible`; guest comments always enter moderation as `pending`.
- Likes and bookmarks use deterministic IDs (`{articleId}_{uid}`) with atomic `likeCount` deltas (`±1`).
- Media and external URL fields validate `https://` or `/assets/` schemes in both client validation and Firestore Security Rules.

**Recommended pre-launch hardening (NOT yet executed here):**
- **Review & Emulator-Test `firestore.rules`:** Firebase Emulator Suite tests have not been run in this environment. Test anonymous, member, contributor, editor, cross-university, and admin scenarios before broad public launch.
- **Abuse & Rate Limiting:** Configure Firebase App Check and/or server-side Cloud Functions rate limiting for unauthenticated guest comments and content reports.
- **Self-Review Policy:** Single bootstrapped global admin (`osovoyoronogheneovo@gmail.com`) can self-review test submissions; assign separate editor/admin accounts for live editorial checks and remove self-review flexibility if desired.
- **Auth Providers:** Confirm Email/Password and Google Sign-In settings and authorized domains in Firebase Console before inviting students.

---

## 4. Accessibility Checklist (WCAG 2.2 AA Target)

**Verified in code:**
- Skip-to-content links present in `PublicLayout`, `MemberLayout`, and `EditorialLayout`.
- Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), labeled form fields (`FormField` `htmlFor`/`id`), and `aria-invalid` on errored inputs.
- Visible `:focus-visible` outlines (`#702B3A`) and `@media (prefers-reduced-motion: reduce)` handling in `src/index.css`.
- Dialogs (`ConfirmDialog` and `ReportDialog`) set `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`, `Escape` dismissal, initial focus, and focus restoration.
- All `<img>` elements include `alt` attributes and graceful fallback states on image load error.
- Live status announcement (`aria-live="polite"`) on article share-link feedback.

**Manual verification still required:**
- Keyboard-only walkthrough of every journey on desktop and mobile browsers.
- Screen-reader check (NVDA / VoiceOver / TalkBack) on article reading, comments, dialogs, and editorial queues.
- Visual contrast spot-check on muted stone surfaces (`#E8E1D6`): secondary text `#706C68` meets AA on `#F7F4ED` (~4.74:1) and `#FFFFFF` (~5.22:1), but is approximately ~4.03:1 on `#E8E1D6`—keep small body copy on `#F7F4ED`/`#FFFFFF` or darken if placed on `#E8E1D6`.

---

## 5. Manual Functional & Editorial Launch Checklist (Go / No-Go)

Before executing Phase 8 (Production Launch), complete these manual items:

- [ ] **Manual E2E Browser Walkthrough:** Verify guest reading/filtering (`All SDU`, `Ozoro`, `Orerokpe`), registration/onboarding/username uniqueness, contributor draft → submit → revision → resubmission, editor claim → review → publish, member likes/bookmarks/comments, guest pending comments + email isolation, reports + moderation decisions, and editor-managed Events / Student Businesses.
- [ ] **Deploy Firestore Indexes:** Deploy `firestore.indexes.json` (`19` composite indexes) via Firebase CLI (`firebase deploy --only firestore:indexes`) so large queries never fail with missing-index errors.
- [ ] **Run Lockfile & Dependency Audit:** Generate lockfile in CI/local repo and run `npm audit --omit=dev`.
- [ ] **Editorial Readiness:** Assign real editor/admin accounts for SDU Ozoro & Orerokpe, seed approved launch stories, confirm direct contact email/channels on `/contact`, and have leadership review `/editorial-policy`, `/community-guidelines`, `/privacy`, and `/terms`.
- [ ] **Operations & Recovery:** Confirm Firestore automated backups/export schedule, Firebase billing/quota alerts, custom domain & SSL plan, and optional Firebase Storage provisioning if direct image/media uploads are required instead of external `https://` URLs.
- [ ] **Design System Route Decision:** Decide whether to keep or restrict `/design-system` before public launch.
- [ ] **Further Bundle Trim (Optional):** Initial chunk still includes Firebase SDK and core public shell (`1.27 MB` raw / `366.8 kB` gzip). Consider manual vendor chunking (`firebase`, `react`) if targeting very slow 2G/3G networks.
