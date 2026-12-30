# Student Voice Media --- Technical Architecture

**Document version:** 1.0\
**Status:** Proposed architecture\
**Product:** Student Voice Media (SVM)\
**Initial institution:** Southern Delta University (SDU), Delta State,
Nigeria\
**Initial campuses:** Ozoro and Orerokpe

------------------------------------------------------------------------

## 1. Purpose

This document defines the proposed technical architecture for Student
Voice Media (SVM). It translates the product requirements and UX
specification into a practical implementation blueprint for the first
release.

The architecture is designed to support:

-   A public digital campus-media website.
-   Member accounts and contributor submissions.
-   A controlled editorial and administration environment.
-   A shared SDU community across Ozoro and Orerokpe campuses.
-   Future expansion to additional universities without rebuilding the
    product around a single institution.

This is a proposed architecture, not a record of an already deployed
system. Hosting provider, final search solution, content limits and
several moderation policies remain decisions to confirm during
implementation.

## 2. Architecture principles

1.  **Editorial control:** submitted stories must not become public
    until an authorised editor approves and publishes them.
2.  **Security by default:** permissions must be enforced by Firebase
    Security Rules and trusted server-side operations, not merely by
    hiding interface controls.
3.  **Multi-institution readiness:** university and campus relationships
    must be represented in the data model from the beginning.
4.  **Privacy separation:** private account information must be
    separated from public profile information and public content.
5.  **One connected campus community:** Ozoro and Orerokpe content
    belongs in one SDU-wide experience, with filters rather than
    isolated campus applications.
6.  **Simple V1, extensible foundation:** prioritise the core publishing
    and community workflows while keeping later capabilities possible.
7.  **Traceability:** important editorial, moderation and permission
    changes should have an attributable history.
8.  **Accessible and responsive delivery:** the public site and
    dashboards must work across mobile, tablet and desktop and follow
    WCAG 2.2 AA as the target.
9.  **No client-side privilege:** privileged changes must be validated
    by trusted backend code.
10. **Operational visibility:** errors, publishing failures, security
    events and system health should be observable.

## 3. High-level system overview

### 3.1 Proposed technology stack

  -----------------------------------------------------------------------
  Layer                   Proposed technology     Responsibility
  ----------------------- ----------------------- -----------------------
  Frontend                React + TypeScript      Public website, member
                                                  experience and
                                                  editorial dashboard

  Styling                 Tailwind CSS            Responsive styling and
                                                  design-system
                                                  implementation

  Authentication          Firebase Authentication Registration, login,
                                                  email verification and
                                                  password recovery

  Primary database        Cloud Firestore         Users, institutions,
                                                  campuses, articles,
                                                  submissions, comments
                                                  and related records

  File storage            Firebase Storage        Article images,
                                                  contributor uploads and
                                                  approved media

  Trusted backend         Cloud Functions for     Privileged workflows,
                          Firebase or another     validation,
                          trusted server runtime  notifications and
                                                  moderation operations

  Hosting                 TBD: Vercel or Firebase Hosting and deployment
                          App Hosting             

  AI assistance           Optional Gemini         Editorial assistance
                          integration             such as headline
                                                  suggestions or copy
                                                  editing, with human
                                                  approval

  Analytics/monitoring    Firebase/Google         Application errors,
                          monitoring services or  performance and usage
                          equivalent              insights
  -----------------------------------------------------------------------

The final hosting and backend deployment arrangement should be confirmed
before production setup. Do not place secret keys or privileged service
credentials in frontend code.

### 3.2 Logical architecture

``` mermaid
flowchart TD
    V[Public visitors] --> WEB[React + TypeScript application]
    M[Registered members] --> WEB
    C[Contributors and correspondents] --> WEB
    E[Editors and administrators] --> WEB

    WEB --> AUTH[Firebase Authentication]
    WEB --> API[Application service layer]
    API --> FS[Cloud Firestore]
    API --> ST[Firebase Storage]

    API --> TRUSTED[Trusted backend operations]
    TRUSTED --> FS
    TRUSTED --> ST
    TRUSTED --> NOTIFY[Notification delivery]
    TRUSTED --> LOG[Audit and operational logs]

    FS --> PUBLIC[Public article and profile views]
    TRUSTED --> EDIT[Editorial workflow]
```

The diagram is conceptual. Actual access paths must be controlled by
security rules and backend validation.

## 4. Application environments

Use separate environments to prevent development and testing activity
from affecting live users or published stories.

  -----------------------------------------------------------------------
  Environment             Purpose                 Data
  ----------------------- ----------------------- -----------------------
  Development             Local implementation    Synthetic or test data
                          and developer testing   

  Staging                 End-to-end testing and  Test data; no
                          editorial acceptance    unnecessary real
                                                  personal data

  Production              Live SVM service        Real user and editorial
                                                  data
  -----------------------------------------------------------------------

Each environment should have its own Firebase project or clearly
isolated resources, authentication configuration, storage bucket and
deployment settings.

Environment variables must be managed outside source control. Never
commit private keys, service-account credentials, passwords or
production secrets to GitHub.

## 5. Frontend architecture

### 5.1 Application areas

The frontend should be organised around three connected experiences:

**A. Public media website** - Homepage and latest-story feed. - Article
detail pages. - Category pages. - Campus filters for All Campuses, Ozoro
and Orerokpe. - Search. - Interviews and podcasts. - Opinions and
lifestyle. - Events and student-business listings. - Public contributor
profiles. - About, contact and policy pages.

**B. Member and contributor area** - Registration, login and account
recovery. - Member profile and settings. - Story submission and draft
management. - Submission status and editorial feedback. - Likes,
bookmarks and notifications as included in the release scope.

**C. Editorial and administration area** - Editorial overview. -
Submission queue and review screen. - Article editing and publishing. -
Featured and pinned content management. - Comment and report
moderation. - User and role management. - Campus, category, event and
business management. - Analytics and audit history.

### 5.2 Route access

Example route structure:

  Route                        Access
  ---------------------------- ------------------------------------------
  `/`                          Public
  `/stories/:slug`             Public
  `/category/:slug`            Public
  `/campus/:campusSlug`        Public
  `/search`                    Public
  `/people/:username`          Public, using public profile fields only
  `/register`                  Signed out
  `/login`                     Signed out
  `/account`                   Authenticated member
  `/account/submissions`       Authenticated contributor
  `/account/submissions/new`   Authenticated contributor
  `/editor`                    Editor or administrator
  `/editor/submissions`        Editor or administrator
  `/editor/articles`           Editor or administrator
  `/admin/users`               Administrator
  `/admin/settings`            Administrator

Route guards improve user experience but are not a security boundary.
Firestore rules and trusted backend checks must independently enforce
permissions.

### 5.3 Suggested project structure

``` text
src/
├── app/
│   ├── routes/
│   ├── layouts/
│   ├── providers/
│   └── config/
├── components/
│   ├── ui/
│   ├── navigation/
│   ├── editorial/
│   ├── stories/
│   ├── forms/
│   └── feedback/
├── features/
│   ├── authentication/
│   ├── profiles/
│   ├── articles/
│   ├── submissions/
│   ├── comments/
│   ├── bookmarks/
│   ├── notifications/
│   ├── campuses/
│   ├── events/
│   ├── businesses/
│   └── editorial/
├── services/
│   ├── firebase/
│   ├── repositories/
│   ├── storage/
│   └── notifications/
├── hooks/
├── types/
├── schemas/
├── utils/
├── styles/
└── main.tsx

functions/
├── src/
│   ├── editorial/
│   ├── moderation/
│   ├── users/
│   ├── notifications/
│   ├── uploads/
│   └── shared/
└── package.json

tests/
├── unit/
├── integration/
└── e2e/
```

This is a recommended starting structure. The implementation may adjust
names and grouping, but should keep UI components, domain workflows,
data access and privileged backend operations clearly separated.

### 5.4 Frontend layering

-   **Pages and layouts:** compose screens and manage route-level
    loading and error states.
-   **Feature components:** implement domain-specific interface elements
    such as story cards, submission forms and review panels.
-   **Shared UI components:** buttons, inputs, dialogs, badges, menus
    and accessible primitives.
-   **Hooks and state:** encapsulate reusable client-side state and
    interaction logic.
-   **Services:** coordinate application use cases such as submitting a
    story or requesting publication.
-   **Repositories:** provide controlled access to Firestore data.
-   **Schemas and types:** validate input and define consistent data
    contracts.

Avoid placing large Firestore queries and permission-sensitive business
logic directly inside visual components.

## 6. Identity, accounts and roles

### 6.1 Authentication

Firebase Authentication is proposed for: - Email and password
registration. - Login and logout. - Email verification for account
security. - Password reset. - Session handling.

Email verification confirms control of an email address. It does **not**
prove that someone is an SDU student.

### 6.2 Public and private user data

Use separate records for public profile information and private account
information.

**Public profile record --- `publicProfiles/{uid}`** - `uid` -
`username` - `displayName` (optional) - `avatarUrl` (optional) - `bio`
(optional) - `accountType` - `universityId` (optional) - `campusId`
(optional) - `createdAt` - `profileVisibility`

**Private account record --- `privateUsers/{uid}`** - `uid` - `email` -
`emailVerified` - `accountStatus` - `createdAt` - `updatedAt` - security
and account-management metadata as required

Do not return private account records to public profile queries.
Guest-comment email addresses and abuse-prevention metadata must also be
kept out of public comment documents.

### 6.3 Role model

Suggested roles: - `member` - `contributor` - `correspondent` -
`editor` - `admin`

A person may have a base member account and additional permissions.
Campus correspondent assignments should be represented explicitly rather
than inferred from a profile's selected campus.

Role assignment and changes must be performed by an authorised
administrator through trusted backend code. Never allow users to assign
themselves editor or admin permissions.

### 6.4 Role and permission summary

  -----------------------------------------------------------------------------------------
  Capability         Visitor     Member   Contributor   Correspondent     Editor      Admin
  --------------- ---------- ---------- ------------- --------------- ---------- ----------
  Read published         Yes        Yes           Yes             Yes        Yes        Yes
  stories                                                                        

  Create account         Yes        ---           ---             ---        ---        ---

  Like/bookmark           No        Yes           Yes             Yes        Yes        Yes

  Submit a story          No         No           Yes             Yes        Yes        Yes

  Manage own              No         No           Yes             Yes        Yes        Yes
  drafts                                                                         

  Submit assigned         No         No            No             Yes        Yes        Yes
  campus reports                                                                 

  Review                  No         No            No      No, unless        Yes        Yes
  submissions                                              separately            
                                                              granted            

  Publish                 No         No            No      No, unless        Yes        Yes
  articles                                                 separately            
                                                              granted            

  Moderate                No         No            No      No, unless        Yes        Yes
  comments                                                 separately            
                                                              granted            

  Manage roles            No         No            No              No         No        Yes
  and system                                                                     
  settings                                                                       
  -----------------------------------------------------------------------------------------

The table describes intended capabilities. Any additional permissions
must be explicitly assigned and tested.

## 7. Multi-university and campus model

SVM must not hardcode SDU as the only institution in the database.

### 7.1 Core relationship

``` mermaid
erDiagram
    UNIVERSITY ||--o{ CAMPUS : contains
    UNIVERSITY ||--o{ ARTICLE : owns
    UNIVERSITY ||--o{ USER_PROFILE : associated_with
    CAMPUS ||--o{ ARTICLE : tags
    CAMPUS ||--o{ USER_PROFILE : optionally_selects
    USER_PROFILE ||--o{ SUBMISSION : creates
    SUBMISSION ||--o| ARTICLE : may_become
```

### 7.2 Initial records

Create one university record for Southern Delta University and two
campus records: - Ozoro - Orerokpe

Use stable document IDs rather than relying on campus names as
identifiers. User campus selection is optional. Article campus
association may also be optional when a story concerns the wider
university or multiple campuses.

### 7.3 Tenant scoping

Every institution-owned content record should include `universityId`.
Campus-specific content should include `campusId` where applicable.

Queries and backend operations must scope records to the correct
institution. This prevents future multi-university expansion from
becoming a cross-institution data leak.

At launch, public SVM editorial administration may operate across the
SDU tenant. If the platform later supports separate university editorial
teams, introduce explicit tenant-scoped roles and permissions before
onboarding those institutions.

## 8. Firestore data model

The following is a logical starting model. Exact field names and indexes
may be refined during implementation.

### 8.1 Core collections

  -----------------------------------------------------------------------
  Collection              Purpose                 Key fields
  ----------------------- ----------------------- -----------------------
  `universities`          Institution directory   `name`, `slug`,
                                                  `status`, `createdAt`

  `campuses`              Campuses under an       `universityId`, `name`,
                          institution             `slug`, `status`

  `publicProfiles`        Public-facing user      `uid`, `username`,
                          profile                 `accountType`,
                                                  `universityId`,
                                                  `campusId`

  `privateUsers`          Private account and     `uid`, `email`,
                          security data           `emailVerified`,
                                                  `accountStatus`

  `articles`              Published and           `universityId`,
                          editorially managed     `campusId`, `title`,
                          articles                `slug`, `status`,
                                                  `categoryId`,
                                                  `publishedAt`

  `submissions`           Contributor drafts and  `authorUid`,
                          review workflow         `universityId`,
                                                  `campusId`, `status`,
                                                  `content`,
                                                  `submittedAt`

  `categories`            Editorial categories    `name`, `slug`,
                                                  `sortOrder`, `status`

  `comments`              Article comments        `articleId`,
                                                  `authorUid`,
                                                  `displayName`, `body`,
                                                  `status`, `createdAt`

  `guestCommentPrivate`   Private guest-comment   `commentId`, `email`,
                          contact details         abuse metadata

  `likes`                 Article likes           `articleId`, `uid`,
                                                  `createdAt`

  `bookmarks`             User-saved stories      `uid`, `articleId`,
                                                  `createdAt`

  `events`                Approved event listings `universityId`,
                                                  `campusId`, `title`,
                                                  `status`, `startAt`

  `businesses`            Student business        `universityId`,
                          listings                `campusId`, `ownerUid`,
                                                  `name`, `status`

  `notifications`         User notifications      `uid`, `type`,
                                                  `readAt`, `createdAt`

  `reports`               User reports of content `targetType`,
                          or comments             `targetId`, `reason`,
                                                  `status`, `createdAt`

  `editorialAuditLogs`    Editorial and           `actorUid`, `action`,
                          administrative history  `targetType`,
                                                  `targetId`, `createdAt`
  -----------------------------------------------------------------------

### 8.2 Example article document

``` json
{
  "universityId": "sdu",
  "campusId": "ozoro",
  "title": "Example campus story headline",
  "slug": "example-campus-story-headline",
  "summary": "A short editorial summary of the story.",
  "body": "Article content stored in the approved content format.",
  "categoryId": "campus-news",
  "authorUid": "firebase-auth-uid",
  "authorUsernameSnapshot": "campusvoice",
  "coverImagePath": "articles/article-id/cover.webp",
  "status": "published",
  "featured": false,
  "publishedAt": "server timestamp",
  "createdAt": "server timestamp",
  "updatedAt": "server timestamp"
}
```

The example is illustrative. Production timestamps must be Firestore
timestamps, not the literal string shown in the example. Keep a username
snapshot for attribution history, while retaining the author UID as the
stable identity reference.

### 8.3 Example submission document

``` json
{
  "universityId": "sdu",
  "campusId": "or erokpe",
  "authorUid": "firebase-auth-uid",
  "title": "Proposed story headline",
  "summary": "Contributor-provided summary.",
  "body": "Submitted story content.",
  "categoryId": "student-opinions",
  "status": "submitted",
  "createdAt": "server timestamp",
  "submittedAt": "server timestamp",
  "updatedAt": "server timestamp",
  "assignedEditorUid": null,
  "linkedArticleId": null
}
```

Replace the illustrative campus value with the stable Orerokpe campus
document ID during implementation. Do not use display names as foreign
keys.

### 8.4 Data modelling guidance

-   Use document IDs for stable references.
-   Store timestamps consistently as Firestore timestamps.
-   Use denormalised snapshots only where they support stable display or
    efficient queries.
-   Avoid copying private email addresses into article, profile or
    public comment documents.
-   Use deterministic IDs for user/article likes and bookmarks to
    prevent duplicate records.
-   Avoid unbounded arrays for comments, likes or audit history; use
    separate collections.
-   Define deletion and retention behaviour before production.
-   Use server-generated timestamps for security-sensitive workflow
    transitions.

## 9. Editorial and publishing workflow

### 9.1 Submission lifecycle

``` mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Submitted: Contributor submits
    Submitted --> UnderReview: Editor begins review
    UnderReview --> RevisionRequested: Changes required
    RevisionRequested --> Submitted: Contributor resubmits
    UnderReview --> Rejected: Editor rejects
    UnderReview --> Approved: Editor approves
    Approved --> Published: Editor publishes
    Published --> Archived: Authorised editorial action
```

The lifecycle must be enforced by trusted backend operations. The
frontend must not be able to set a submission directly to `published`.

### 9.2 Separation of submissions and articles

A submission is a contributor's proposed content and its review history.
An article is the editorial content record used by the public website.

When an editor approves and publishes a submission, the backend
should: 1. Confirm the actor has publishing permission. 2. Confirm the
submission is in a valid state. 3. Validate required content and
institution/campus references. 4. Create or update the article record.
5. Set the publication status and timestamp. 6. Link the submission to
the resulting article. 7. Record an audit event. 8. Trigger relevant
notifications.

Approval and publication are separate states in the proposed workflow.
Scheduling can be added once the team confirms whether it is required in
V1.

### 9.3 Editorial history

Record: - Actor UID. - Action performed. - Target submission or
article. - Previous and new status where relevant. - Feedback or reason
where applicable. - Timestamp.

Audit records should be append-only for ordinary users. Only authorised
backend processes should create them.

## 10. Comments, reports and moderation

The final policy for immediate publication versus moderation of comments
remains to be decided.

Regardless of that decision: - Validate comment length and required
fields. - Apply rate limits and abuse controls. - Keep guest email
private. - Store comment status independently from its text. - Support
reporting and an editorial moderation queue. - Restrict hide, remove,
restore and other moderation actions to authorised roles. - Record
moderation actions in the audit history. - Do not expose internal
moderation notes to public readers.

For guest comments, use a public comment record containing only the
display name, body, article reference, status and safe timestamps. Store
the guest email and abuse-prevention metadata in a separate private
record with tightly restricted access.

## 11. Trusted backend operations

Use Cloud Functions for Firebase or an equivalent trusted server runtime
for operations that require privileged validation.

Recommended operations include:

  -----------------------------------------------------------------------
  Operation                           Why it belongs on the trusted
                                      backend
  ----------------------------------- -----------------------------------
  Assign or change roles              Prevent privilege escalation

  Submit or transition editorial      Enforce valid workflow transitions
  status                              

  Publish an article                  Ensure approval, validation and
                                      audit logging

  Request revision or reject          Validate editor permission and
                                      record feedback

  Moderate a comment                  Protect moderation permissions and
                                      history

  Create notifications                Avoid trusting clients to generate
                                      system notifications

  Validate uploaded media             Enforce file type, size and
                                      ownership checks

  Maintain counters                   Reduce client tampering and
                                      inconsistent counts

  Process scheduled publication       Publish only when authorised and
                                      due

  Delete or deactivate accounts       Apply retention and content
                                      ownership rules
  -----------------------------------------------------------------------

All operations should validate the authenticated caller, role, tenant
scope, input schema and current record state. Return safe, actionable
error messages without leaking private information.

## 12. Firebase Storage architecture

Suggested storage paths:

``` text
user-avatars/{uid}/{fileName}
submission-media/{uid}/{submissionId}/{fileName}
articles/{articleId}/{fileName}
event-media/{eventId}/{fileName}
business-media/{businessId}/{fileName}
```

Storage rules should: - Require authentication for contributor
uploads. - Restrict uploads to the owner's permitted paths. - Restrict
editors/admins to authorised editorial paths. - Validate content type
and maximum size. - Prevent executable or unsupported file types. -
Avoid public access to unreviewed submission files. - Make approved
article media publicly readable where needed.

Exact file-size limits, supported formats, image dimensions and
retention rules are not yet confirmed. Store these as configurable
product decisions and enforce them consistently in both client
validation and trusted backend validation.

For public media, generate optimised image variants where practical.
Avoid serving unnecessarily large originals to mobile devices.

## 13. Search, discovery and content queries

Firestore supports structured queries and indexes, but it is not a
general full-text search engine.

For V1: - Support filtering by category, campus and publication date. -
Support exact or prefix-style search only if the selected data structure
can provide reliable results. - Use curated featured stories and
recent-story feeds. - Define Firestore composite indexes for common
query combinations. - Paginate feeds rather than loading all stories at
once.

For richer full-text search, typo tolerance and relevance ranking,
evaluate a dedicated search service later. Do not describe Firestore
metadata queries as full-text search.

## 14. Security architecture

### 14.1 Security boundaries

-   Firebase Authentication establishes identity.
-   Firestore and Storage Security Rules enforce client-access
    permissions.
-   Trusted backend code validates privileged actions and performs
    protected state transitions.
-   Frontend route guards provide navigation and user experience only.

### 14.2 Security rule principles

1.  Deny access by default, then grant only required operations.
2.  Public users can read only published public content and explicitly
    public profile fields.
3.  A contributor can read and edit their own permitted drafts and
    submissions.
4.  Contributors cannot approve, reject or publish content.
5.  Editors can perform editorial actions only within their assigned
    institution scope.
6.  Only administrators can manage privileged roles and global settings.
7.  Users cannot write their own role or trusted permission claims.
8.  Private user records are readable only by the owner and explicitly
    authorised backend processes.
9.  Guest-comment private records are never publicly readable.
10. Validate allowed fields and prevent clients from changing protected
    fields.
11. Enforce institution and campus scope in every relevant query and
    write.
12. Storage permissions must align with the corresponding content
    workflow.

### 14.3 Illustrative rules concept

The following is pseudocode for the security approach, not
production-ready Firebase Rules:

``` text
allow read:
  if article.status == "published"
  and article.isPublic == true

allow create submission:
  if request.auth != null
  and request.resource.data.authorUid == request.auth.uid
  and request.resource.data.status == "submitted"
  and caller has contributor permission

deny client updates to:
  role
  publishedAt
  editorial approval fields
  audit history
  trusted counters
```

Production rules must be written using the actual schema and tested with
the Firebase Emulator Suite. Do not copy this pseudocode directly into a
deployed rules file.

### 14.4 Abuse protection

Consider: - Rate limits for comments, reports and submissions. -
Firebase App Check where suitable. - Server-side input validation and
sanitisation. - Spam detection and moderation queues. - Upload
validation and malware scanning where feasible. - Safe rendering of
user-submitted content. - Protection against script injection and
malicious links. - Monitoring for repeated failed authentication and
suspicious activity.

## 15. Privacy and data governance

-   Publish a privacy policy and terms before public launch.
-   Collect only data needed for account, publishing and safety
    purposes.
-   Keep account email addresses private.
-   Do not treat self-declared student status as verified status.
-   Define retention periods for guest-comment contact data, reports and
    audit logs.
-   Define what happens to published articles when a contributor closes
    an account.
-   Provide a process for account correction and deletion requests.
-   Restrict access to private data by role and operational need.
-   Avoid placing sensitive user information in logs or analytics
    events.

Data retention, account deletion and contributor-content ownership
policies require explicit product and legal review before launch.

## 16. SEO, rendering and public performance

The public media website depends on stories being discoverable and
shareable.

Implementation should support: - Unique page titles and meta
descriptions. - Canonical article URLs. - Open Graph and social-sharing
metadata. - Article structured data where appropriate. - Sitemap
generation and robots directives. - Clean, stable article slugs. -
Meaningful image alt text. - Fast first content display and responsive
images.

**Rendering decision to confirm:** a client-rendered React application
can be suitable for dashboards, but public editorial pages may benefit
from server-side rendering or static/prerendered output for search
indexing and social previews. Confirm the rendering and hosting approach
before building the public article system.

## 17. Performance and reliability

-   Paginate story feeds and editorial queues.
-   Use Firestore indexes for known query patterns.
-   Load images responsively and defer below-the-fold media.
-   Avoid unnecessary real-time listeners on public pages.
-   Use real-time listeners selectively for submission status or
    editorial queues where they add clear value.
-   Cache stable public content where appropriate.
-   Provide loading, empty, offline and error states.
-   Use retry behaviour carefully for transient failures.
-   Make privileged operations idempotent where possible to avoid
    duplicate publishing or notifications.

Set measurable performance targets during implementation and test on
representative mobile devices and slower network connections.

## 18. Accessibility and responsive engineering

Target WCAG 2.2 AA.

Implementation requirements: - Semantic HTML landmarks and heading
order. - Keyboard-operable navigation, menus, dialogs and forms. -
Visible focus indicators. - Accessible names and labels for controls. -
Error messages associated with their form fields. - Sufficient text and
control contrast. - Status labels that do not rely on colour alone. -
Appropriate alt text for meaningful images. - Captions or transcripts
for relevant audio/video. - Reduced-motion support. - Touch targets
appropriate for mobile use. - Responsive layouts that preserve reading
hierarchy.

## 19. Notifications and integrations

Notifications may include: - Submission received. - Revision
requested. - Submission approved or rejected. - Story published. -
Relevant account activity.

In-app notifications are the simplest initial channel. Email or push
delivery can be added once channel requirements and provider choices are
confirmed.

Notifications should be created by trusted backend operations, not by
arbitrary client writes. Store delivery state and avoid exposing another
user's private details.

Optional Gemini assistance may support: - Grammar and clarity
suggestions. - Headline alternatives. - Summary drafting. - Category
suggestions.

AI output must be treated as an editorial suggestion. It must not
independently verify factual claims, approve submissions or publish
content.

## 20. Deployment and delivery pipeline

Recommended delivery process:

1.  Developer creates a feature branch.
2.  Run formatting, linting, type checks and unit tests.
3.  Run integration tests against Firebase emulators.
4.  Open a pull request and review changes.
5.  Deploy to staging.
6.  Run end-to-end and editorial acceptance tests.
7.  Obtain approval for production deployment.
8.  Deploy frontend and trusted backend changes.
9.  Run smoke tests and monitor errors.

Keep database and security-rule changes version-controlled. Review rules
changes as carefully as application code.

## 21. Testing strategy

  -----------------------------------------------------------------------------
  Test type                           What to verify
  ----------------------------------- -----------------------------------------
  Unit tests                          Validation, status transitions,
                                      formatting and permission helpers

  Component tests                     Forms, story cards, navigation, dialogs
                                      and status feedback

  Integration tests                   Authentication, Firestore repositories,
                                      Storage and backend operations

  Security rules tests                Visitor/member/contributor/editor/admin
                                      access boundaries

  End-to-end tests                    Registration, submission, review,
                                      publication and public reading

  Accessibility tests                 Keyboard access, labels, contrast and
                                      screen-reader basics

  Performance tests                   Mobile feed loading, image delivery and
                                      article rendering

  Regression tests                    Existing workflows after feature or rules
                                      changes
  -----------------------------------------------------------------------------

Critical end-to-end acceptance path:

1.  A visitor reads a published story.
2.  A new user registers and verifies their email.
3.  The user creates a story submission.
4.  The submission appears in the editorial queue, not the public feed.
5.  An editor requests a revision.
6.  The contributor revises and resubmits.
7.  An authorised editor approves and publishes.
8.  The story appears publicly with the correct campus and category.
9.  An unauthorised user cannot publish or change editorial status
    directly.

## 22. Observability, backups and recovery

Monitor: - Frontend and backend errors. - Authentication failures and
unusual activity. - Failed uploads. - Submission and publishing
failures. - Firestore permission-denied errors. - Notification
failures. - Latency and availability.

Establish: - A production backup schedule. - A tested restore
procedure. - Access restrictions for backups. - Incident response
ownership. - A way to pause publishing if a serious editorial or
security issue occurs.

Backup frequency, recovery-point objective and recovery-time objective
must be chosen before production launch.

## 23. V1 implementation sequence

### Phase 1 --- Foundation

-   Create repository and project structure.
-   Set up React, TypeScript and Tailwind.
-   Establish design tokens and shared components.
-   Configure development Firebase project.
-   Implement authentication and user profile separation.
-   Create university and campus records.

### Phase 2 --- Public media experience

-   Build public layout and navigation.
-   Build homepage and story feed.
-   Build article detail pages.
-   Implement categories and campus filters.
-   Add basic search and pagination.
-   Add SEO and social metadata approach.

### Phase 3 --- Contributor workflows

-   Build member dashboard.
-   Implement story drafts and submission form.
-   Add media uploads and validation.
-   Implement submission status and feedback display.

### Phase 4 --- Editorial operations

-   Build editorial dashboard and queue.
-   Implement review, revision, rejection and approval.
-   Implement secure publication workflow.
-   Add featured-story controls and audit history.

### Phase 5 --- Community and launch readiness

-   Implement comments and agreed moderation policy.
-   Add basic reporting and moderation.
-   Add agreed V1 engagement features.
-   Complete security, accessibility and mobile testing.
-   Deploy staging and conduct editorial acceptance.
-   Prepare production launch and monitoring.

## 24. Decisions still to confirm

  -----------------------------------------------------------------------
  Decision                            Current status
  ----------------------------------- -----------------------------------
  Hosting: Vercel or Firebase App     TBD
  Hosting                             

  Public-page rendering: client, SSR  TBD
  or prerendered                      

  Final full-text search provider     Deferred; Firestore is not
                                      full-text search

  Guest comment publication policy    Open

  Registered comment publication      Open
  policy                              

  Comment replies/threading in V1     Open

  Upload file-size and format limits  Open

  Article scheduling in V1            Open

  Notification channels               Open

  Account deletion and content        Open
  retention                           

  Event and business listing          Open
  submission model                    

  Backup and recovery targets         Open
  -----------------------------------------------------------------------

## 25. Architecture acceptance checklist

Before production launch, confirm that:

-   [ ] Public users can only read content marked as publicly published.
-   [ ] Both Ozoro and Orerokpe are represented as campus records under
    SDU.
-   [ ] Campus filtering does not split the SDU community into isolated
    systems.
-   [ ] University and campus IDs are used consistently in relevant
    records.
-   [ ] Public profile data is separated from private account data.
-   [ ] Guest-comment email is not exposed through public queries.
-   [ ] Contributors cannot approve or publish their own submissions.
-   [ ] Editors can only perform authorised editorial actions.
-   [ ] Role assignment is protected by trusted backend code.
-   [ ] Publication creates an audit record.
-   [ ] Storage access protects unreviewed contributor uploads.
-   [ ] Security rules have automated tests.
-   [ ] Public story pages have suitable SEO and sharing metadata.
-   [ ] Mobile, accessibility and performance checks have been
    completed.
-   [ ] Backup and recovery procedures have been tested.

------------------------------------------------------------------------

**End of document --- Student Voice Media Technical Architecture v1.0**
