# Student Voice Media --- Implementation Roadmap

**Document version:** 1.0\
**Status:** Proposed delivery roadmap\
**Product:** Student Voice Media (SVM)\
**Initial institution:** Southern Delta University (SDU), Delta State,
Nigeria\
**Initial campuses:** Ozoro and Orerokpe

------------------------------------------------------------------------

## 1. Purpose

This roadmap turns the Student Voice Media product documentation into an
actionable implementation sequence.

It is intended to guide the development of SVM using Google AI Studio
and the selected application stack. It identifies the order of work, key
dependencies, expected deliverables, validation gates and
launch-readiness requirements.

The roadmap is organised around working product increments rather than
an arbitrary calendar. Delivery dates and team assignments should be
added once implementation capacity and availability are confirmed.

## 2. Product delivery goal

Deliver a stable, responsive V1 of Student Voice Media that allows the
SDU community across Ozoro and Orerokpe to:

-   Read public campus stories without registering.
-   Discover stories by campus and category.
-   Register and manage a basic account.
-   Submit stories as an authorised contributor.
-   Track editorial review and feedback.
-   Allow authorised editors to review and publish stories.
-   Participate in the agreed comment experience.
-   Use a secure and manageable editorial dashboard.

The first release should prioritise the core media and publishing loop.
Advanced community features and additional listing capabilities should
not delay a reliable editorial workflow.

## 3. Delivery principles

1.  **Build in dependency order:** foundation and data security before
    feature complexity.
2.  **Complete vertical slices:** each phase should produce working,
    testable functionality.
3.  **Protect editorial governance:** no submission may bypass review.
4.  **Validate security continuously:** do not leave access rules until
    the end.
5.  **Keep both campuses in scope:** Ozoro and Orerokpe must work within
    the same SDU community model from the start.
6.  **Use real content carefully:** test with sample content, then use
    approved campus material for launch.
7.  **Avoid premature expansion:** do not build multi-university
    administration, complex recommendations or monetisation before the
    core SDU experience works.
8.  **Test on mobile early:** do not wait until the end to check
    responsive behaviour.
9.  **Track decisions:** unresolved product policies must be decided
    before the dependent feature is finalised.
10. **Ship only what is ready:** use release gates, not a feature
    checklist alone.

## 4. Recommended delivery phases

`<text>`{=html}Phase overview`</text>`{=html}

``` mermaid
flowchart TD
    A[Phase 0: Project setup and decisions] --> B[Phase 1: Design and frontend foundation]
    B --> C[Phase 2: Firebase and identity]
    C --> D[Phase 3: Public media experience]
    D --> E[Phase 4: Contributor workflows]
    E --> F[Phase 5: Editorial dashboard and publishing]
    F --> G[Phase 6: Community and moderation]
    G --> H[Phase 7: QA, security and launch readiness]
    H --> I[Phase 8: Production launch and stabilisation]
```

The phases may overlap where dependencies allow, but security
foundations and editorial workflow must not be bypassed.

## 5. Phase 0 --- Project setup and decisions

**Goal:** Establish the project workspace and resolve decisions that
would otherwise cause rework.

### Tasks

-   Confirm the repository and source-control workflow.
-   Confirm the frontend framework and build tooling.
-   Confirm the hosting direction: Vercel or Firebase App Hosting.
-   Confirm the public-page rendering strategy: client rendering, SSR or
    prerendering.
-   Create development, staging and production environment plans.
-   Confirm Firebase project structure.
-   Confirm the final domain and deployment ownership.
-   Confirm the initial editorial team and administrator.
-   Confirm comment publication and moderation policy.
-   Confirm submission content and upload limits.
-   Confirm whether events and business listings are included in V1.
-   Confirm privacy policy, terms and editorial standards ownership.

### Deliverables

-   Repository created.
-   Project README and contribution guidance.
-   Environment plan.
-   Decision log.
-   Initial backlog and milestone owners.
-   Confirmed launch scope.

### Exit criteria

-   Hosting and rendering decisions are documented.
-   Firebase environment plan is agreed.
-   Critical open policies have owners and decision dates.
-   No unresolved decision blocks the first implementation phase.

## 6. Phase 1 --- Design and frontend foundation

**Goal:** Establish the visual system, reusable interface components and
responsive application shell.

### Tasks

#### 6.1 Design tokens

-   Implement Warm Ivory `#F7F4ED`.
-   Implement Charcoal `#242323`.
-   Implement Editorial Burgundy `#702B3A`.
-   Implement Stone `#E8E1D6`.
-   Implement White `#FFFFFF`.
-   Implement secondary text `#706C68`.
-   Add semantic success, warning, error and information colours.
-   Configure Newsreader for editorial headings.
-   Configure Manrope for body text, controls and navigation.
-   Implement spacing, typography and responsive layout tokens.

#### 6.2 Shared components

-   Buttons and links.
-   Text inputs and text areas.
-   Select controls.
-   Form field and validation components.
-   Navigation and mobile menu.
-   Story cards.
-   Category and campus labels.
-   Status labels.
-   Dialogs and confirmation patterns.
-   Loading, empty and error states.
-   Pagination or feed loading controls.

#### 6.3 Application shell

-   Public site layout.
-   Member layout.
-   Editorial dashboard layout.
-   Responsive navigation.
-   Route structure.
-   Theme and global typography setup.

### Deliverables

-   Working React and TypeScript application shell.
-   Design tokens and reusable UI components.
-   Responsive navigation.
-   Initial public, member and editorial layout shells.

### Exit criteria

-   Components match the approved visual direction.
-   Core layouts work on mobile and desktop.
-   Keyboard focus and basic accessibility are present.
-   Shared components are not duplicated across screens without reason.

## 7. Phase 2 --- Firebase and identity foundation

**Goal:** Establish secure authentication, user records, institution
data and role permissions.

### Tasks

#### 7.1 Firebase setup

-   Create isolated development Firebase project.
-   Configure Authentication.
-   Configure Cloud Firestore.
-   Configure Firebase Storage.
-   Configure trusted backend runtime.
-   Configure environment variables.
-   Set up Firebase Emulator Suite for local testing.

#### 7.2 Institution and category records

-   Create Southern Delta University record.
-   Create Ozoro campus record.
-   Create Orerokpe campus record.
-   Ensure both campuses reference the same university ID.
-   Create the six initial content categories.

#### 7.3 Account system

-   Registration.
-   Login.
-   Logout.
-   Password reset.
-   Email verification.
-   Unique username claims.
-   Public profile creation.
-   Private account record creation.
-   Profile editing.

#### 7.4 Role and permission system

-   Define member, contributor, correspondent, editor and admin roles.
-   Implement trusted role assignment.
-   Implement institution-scoped permission checks.
-   Add correspondent campus assignments where needed.
-   Write initial Firestore and Storage rules.
-   Test rules using the Emulator Suite.

### Deliverables

-   Working authentication.
-   Public/private user data separation.
-   SDU and campus records.
-   Category records.
-   Role and permission foundation.
-   Initial tested security rules.

### Exit criteria

-   A user can register, sign in and recover an account.
-   Campus selection is optional.
-   Email is not exposed in public profile data.
-   Users cannot assign themselves privileged roles.
-   Both campus records are correctly associated with SDU.
-   Security rules pass core role-boundary tests.

## 8. Phase 3 --- Public media experience

**Goal:** Build the public website so visitors can discover and read
stories.

### Tasks

#### 8.1 Homepage

-   Latest story feed.
-   Featured and pinned story area.
-   Campus filter.
-   Category navigation.
-   Responsive story cards.
-   Loading, empty and error states.

#### 8.2 Article pages

-   Article headline and summary.
-   Author username.
-   Category and campus metadata.
-   Publication date.
-   Cover image and caption.
-   Article body rendering.
-   Supporting media.
-   Related stories.
-   Share action.

#### 8.3 Category pages

-   Six initial categories.
-   Category description.
-   Published story feed.
-   Campus filtering where relevant.

#### 8.4 Search and discovery

-   Basic supported search.
-   Search result page.
-   Empty and error states.
-   Filter combinations supported by the chosen search design.

#### 8.5 SEO and sharing

-   Page titles and descriptions.
-   Canonical URLs.
-   Open Graph metadata.
-   Sitemap and robots configuration.
-   Article structured data where appropriate.
-   Social preview verification.

### Deliverables

-   Public homepage.
-   Public article detail pages.
-   Category pages.
-   Campus filtering.
-   Basic search.
-   Shareable article URLs.

### Exit criteria

-   Visitors can read published stories without registration.
-   Stories from both campuses appear in the combined feed.
-   Campus filters return correct results.
-   Unpublished content cannot be accessed publicly.
-   Article pages are readable and shareable on mobile.
-   Search claims match actual implementation capability.

## 9. Phase 4 --- Contributor workflows

**Goal:** Enable authorised contributors to create, save and submit
stories.

### Tasks

-   Contributor dashboard.
-   New submission form.
-   Draft creation and editing.
-   Draft autosave if selected.
-   Preview mode.
-   Cover image and supporting media upload.
-   File validation and upload progress.
-   Sources and references input.
-   Editorial declaration.
-   Submit for review.
-   My Submissions list.
-   Submission detail and history.
-   Revision feedback display.
-   Revision and resubmission flow.

### Backend tasks

-   Validate contributor role.
-   Validate author UID.
-   Validate campus assignment where relevant.
-   Validate category and university references.
-   Enforce allowed submission status transitions.
-   Create submission history events.
-   Trigger contributor notifications where enabled.

### Deliverables

-   Contributor dashboard.
-   Submission editor.
-   Draft and preview flow.
-   Secure submit-for-review operation.
-   Submission tracking and revision flow.

### Exit criteria

-   Contributors can save drafts.
-   Contributors can preview without publishing.
-   Valid stories enter the editorial queue.
-   Invalid submissions show useful errors.
-   Unapproved submissions remain private.
-   Contributors can see feedback without seeing internal editorial
    notes.

## 10. Phase 5 --- Editorial dashboard and publishing

**Goal:** Give editors the tools to manage the publishing workflow
safely.

### Tasks

#### 10.1 Editorial dashboard

-   Pending submission metrics.
-   Under-review metrics.
-   Published article metrics.
-   Reported comment metrics when moderation is enabled.
-   Institution-scoped dashboard access.

#### 10.2 Submission queue

-   List submissions.
-   Filter by status.
-   Filter by campus.
-   Filter by category.
-   Filter by date.
-   Search using supported capabilities.
-   Open review details.

#### 10.3 Review screen

-   Read submission content.
-   View contributor username.
-   View campus and category.
-   View media and sources.
-   View submission history.
-   Request revision.
-   Reject with policy-required reason.
-   Approve.

#### 10.4 Article publishing

-   Edit approved content.
-   Preview public article.
-   Create or update article record.
-   Generate or validate slug.
-   Publish through trusted backend operation.
-   Link article to submission.
-   Record audit history.
-   Notify contributor.

#### 10.5 Editorial management

-   Feature and pin stories.
-   Edit published stories.
-   Archive or unpublish where authorised.
-   View editorial history.

### Deliverables

-   Editorial dashboard.
-   Submission queue and review screen.
-   Secure publishing workflow.
-   Article management.
-   Audit history.

### Exit criteria

-   Editors can process the full submission lifecycle.
-   Contributors cannot approve or publish their own submissions.
-   Only authorised editors can publish.
-   Publishing creates a public article and audit record.
-   Public feeds display only published articles.
-   Editorial actions are institution-scoped.

## 11. Phase 6 --- Community and moderation

**Goal:** Add the agreed interaction and safety features.

### Tasks

#### 11.1 Comments

-   Registered comment form.
-   Guest comment form if retained.
-   Private guest email handling.
-   Comment display.
-   Comment status handling.
-   Agreed immediate-publication or moderation-first policy.

#### 11.2 Reporting and moderation

-   Report action.
-   Report reason and optional details.
-   Moderation queue.
-   Review context.
-   Keep visible, hide, remove or restore actions as approved.
-   Moderation audit history.

#### 11.3 Member engagement

-   Likes.
-   Bookmarks.
-   Saved stories page.
-   In-app notifications where included.

#### 11.4 Optional listings

-   Events.
-   Student businesses.
-   Listing creation and approval workflow according to the final
    policy.

### Deliverables

-   Agreed comment experience.
-   Moderation and reporting tools.
-   Engagement features included in V1.
-   Optional listing features if approved for V1.

### Exit criteria

-   Guest email remains private.
-   Comments follow the approved policy.
-   Reports are visible only to authorised moderators.
-   Members can manage their own likes and bookmarks.
-   Users cannot access another member's private engagement data.
-   Moderation actions are audited.

## 12. Phase 7 --- Quality assurance and launch readiness

**Goal:** Validate the complete system before public release.

### 12.1 Functional testing

-   Registration and login.
-   Password recovery.
-   Profile editing.
-   Campus filtering.
-   Category feeds.
-   Article reading and sharing.
-   Draft saving.
-   Story submission.
-   Editorial review.
-   Revision and resubmission.
-   Publishing.
-   Comments and moderation.
-   Role administration.

### 12.2 Security testing

-   Anonymous access boundaries.
-   Member data isolation.
-   Contributor ownership checks.
-   Editor institution scope.
-   Admin role controls.
-   Private email isolation.
-   Storage access.
-   Direct API/request manipulation.
-   Invalid workflow transitions.
-   Abuse and rate-limit behaviour.

### 12.3 Accessibility testing

-   Keyboard-only navigation.
-   Visible focus.
-   Form labels and errors.
-   Screen-reader announcements.
-   Colour contrast.
-   Status labels.
-   Dialog focus management.
-   Reduced motion.
-   Image alt text.
-   Mobile touch targets.

### 12.4 Performance testing

-   Mobile homepage loading.
-   Article page loading.
-   Image optimisation.
-   Feed pagination.
-   Editorial queue queries.
-   Slow network behaviour.
-   Error and retry behaviour.

### 12.5 Editorial readiness

-   Editorial roles assigned.
-   Editorial workflow tested.
-   Content review standards documented.
-   Correction and takedown process documented.
-   Campus content sources and correspondents confirmed.
-   Initial launch content approved.

### Deliverables

-   Test results.
-   Defect list and resolution status.
-   Security review.
-   Accessibility review.
-   Performance review.
-   Editorial launch checklist.
-   Production deployment approval.

### Exit criteria

-   No unresolved critical security or data-loss defects.
-   Core journeys pass end-to-end tests.
-   Editorial team can operate the publishing workflow.
-   Privacy policy and terms are available.
-   Backups and recovery procedures are tested.
-   Production configuration is verified.

## 13. Phase 8 --- Production launch and stabilisation

**Goal:** Launch SVM safely and monitor the first live usage period.

### Pre-launch tasks

-   Confirm production Firebase resources.
-   Confirm hosting and domain configuration.
-   Confirm SSL and canonical domain.
-   Deploy production security rules and indexes.
-   Configure monitoring and error reporting.
-   Confirm backup schedule.
-   Verify admin access.
-   Verify editorial accounts.
-   Publish approved launch stories.
-   Test public registration and article reading.
-   Confirm contact and support routes.

### Launch tasks

-   Publish the public website.
-   Announce the launch through approved channels.
-   Monitor registration and content activity.
-   Monitor errors, failed uploads and publishing operations.
-   Keep an editorial contact available for urgent corrections.

### Stabilisation tasks

-   Review user feedback.
-   Fix critical usability issues.
-   Review feed and article performance.
-   Review moderation workload.
-   Check backup and monitoring status.
-   Prioritise improvements based on observed usage.

### Exit criteria

-   Public website is reachable and stable.
-   Users can read and register.
-   Editors can publish safely.
-   No critical operational issue remains unresolved.
-   Monitoring and support ownership are active.

## 14. Suggested backlog structure

Organise the development backlog into epics:

  Epic                        Main contents
  --------------------------- -------------------------------------------------------
  E01 --- Foundation          Project setup, design tokens, app shell
  E02 --- Identity            Authentication, profiles, usernames, roles
  E03 --- Institution model   SDU, campuses, categories
  E04 --- Public media        Homepage, feeds, article pages, category pages
  E05 --- Discovery           Campus filter, search, SEO and sharing
  E06 --- Contributor         Drafts, uploads, submissions, status tracking
  E07 --- Editorial           Queue, review, approval, publishing and audit
  E08 --- Community           Comments, likes, bookmarks and notifications
  E09 --- Moderation          Reports, moderation queue and actions
  E10 --- Listings            Events and student businesses
  E11 --- Quality             Testing, accessibility, performance and security
  E12 --- Launch              Production setup, content readiness and stabilisation

Each backlog item should include: - User story or objective. -
Priority. - Dependencies. - Acceptance criteria. - Design reference. -
Data and permission impact. - Test requirements. - Status and owner.

## 15. Definition of done

A feature is not complete merely because its screen has been generated.

A feature is done when: 1. It meets the documented functional
requirements. 2. Its design follows the approved SVM design system. 3.
It works on supported mobile and desktop layouts. 4. It has loading,
empty, success and error states where relevant. 5. Input validation is
implemented. 6. Permissions are enforced in backend and database rules.
7. Private data is appropriately protected. 8. Critical paths have
automated or documented tests. 9. Accessibility basics have been
checked. 10. It has been reviewed in the intended environment. 11.
Documentation and configuration are updated. 12. No critical known
defect remains.

## 16. Release scope recommendation

### Required for the first public release

-   Public homepage and latest story feed.
-   Featured/pinned content.
-   Article detail pages.
-   Six initial categories.
-   Ozoro and Orerokpe campus filters.
-   Basic search and sharing.
-   Open registration and authentication.
-   Public usernames and private account email.
-   Contributor drafts and story submissions.
-   Submission status and editorial feedback.
-   Editorial review and secure publishing.
-   Basic comment experience if the moderation policy is ready.
-   Core security, accessibility and responsive behaviour.

### Good additions if capacity allows

-   Likes.
-   Bookmarks.
-   In-app notifications.
-   Report and moderation queue.
-   Basic events and student business listings.

### Defer until after the core launch

-   Student verification.
-   Multi-university onboarding and independent institution
    administration.
-   Advanced full-text search.
-   Personalised recommendation engine.
-   Complex threaded discussions.
-   Advanced podcast hosting and streaming infrastructure.
-   Monetisation, advertising and sponsored placement systems.
-   Sophisticated analytics.

## 17. Risks and mitigation

  -----------------------------------------------------------------------
  Risk                    Impact                  Mitigation
  ----------------------- ----------------------- -----------------------
  Building many features  Delayed launch and      Complete public
  before the publishing   fragmented product      reading, submission and
  loop works                                      publishing first

  Weak Firestore rules    Data exposure or        Test rules continuously
                          privilege escalation    with emulator-based
                                                  role scenarios

  AI-generated UI         Unprofessional or       Use design tokens and
  inconsistency           inconsistent experience reusable components;
                                                  review every generated
                                                  screen

  Unclear editorial       Slow review and         Assign editor roles and
  ownership               inconsistent decisions  define editorial
                                                  standards

  Unverified campus       Loss of trust           Require sources and
  claims                                          human editorial review

  Poor mobile performance Low engagement          Test on mobile and
                                                  optimise images early

  Search expectations     User frustration        Document actual search
  exceed implementation                           capability and add
                                                  dedicated search later
                                                  if needed

  Unclear comment policy  Abuse or moderation     Decide policy before
                          overload                enabling public
                                                  comments

  Scope expansion         Increased complexity    Use P0/P1/Future
                          and rework              priorities and change
                                                  control

  Unclear data retention  Privacy and operational Approve retention and
                          risk                    deletion policy before
                                                  launch
  -----------------------------------------------------------------------

## 18. Decision log to maintain

Track each decision with: - Decision ID. - Date. - Question. - Options
considered. - Decision. - Reason. - Owner. - Affected documents and
features.

Initial decisions to record: - Hosting provider. - Public-page rendering
strategy. - Comment publication policy. - Comment replies in V1. -
Submission and media limits. - Notification channels. - Event and
business listing permissions. - Account deletion and content
retention. - Search provider. - Scheduling support.

## 19. Roadmap tracking template

Use the following template for each milestone:

  Field                 Entry
  --------------------- ------------------------------------------------
  Milestone             \[Milestone name\]
  Objective             \[Expected outcome\]
  Owner                 \[Person responsible\]
  Start date            \[Date\]
  Target date           \[Date\]
  Dependencies          \[Required prior work\]
  Deliverables          \[Working outputs\]
  Acceptance criteria   \[How completion is verified\]
  Risks                 \[Known risks\]
  Status                Not started / In progress / Blocked / Complete
  Review notes          \[Findings and next actions\]

## 20. Final implementation principle

The first version of Student Voice Media should prove one complete,
trustworthy loop:

**A visitor discovers a story → a contributor submits a new story → an
editor reviews it → an authorised editor publishes it → the SDU
community reads and discusses it.**

Build and validate that loop before investing heavily in secondary
features. A dependable editorial platform with real campus stories is
more valuable than a large collection of incomplete features.

------------------------------------------------------------------------

**End of document --- Student Voice Media Implementation Roadmap v1.0**
