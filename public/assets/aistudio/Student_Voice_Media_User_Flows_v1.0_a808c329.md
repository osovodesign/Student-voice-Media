# Student Voice Media --- User Flows

**Document version:** 1.0\
**Status:** Proposed user-flow specification\
**Product:** Student Voice Media (SVM)\
**Initial institution:** Southern Delta University (SDU), Delta State,
Nigeria\
**Initial campuses:** Ozoro and Orerokpe

------------------------------------------------------------------------

## 1. Purpose

This document maps the main journeys people will take through Student
Voice Media (SVM). It is intended to guide UX design, frontend
implementation, backend workflow design and acceptance testing.

SVM is a digital campus-media platform and connected student community.
The first release serves the Southern Delta University community across
Ozoro and Orerokpe campuses.

The flows cover: - Public visitors reading and discovering stories. -
Visitors registering and signing in. - Members engaging with content. -
Contributors creating and submitting stories. - Contributors responding
to editorial feedback. - Editors reviewing and publishing content. -
Editors and administrators moderating comments and managing the
platform.

The flows describe intended behaviour. Where a product policy remains
undecided, the flow identifies the decision rather than silently
assuming an answer.

## 2. Core experience principles

1.  **Reading is open:** anyone can read public stories without creating
    an account.
2.  **One connected SDU community:** Ozoro and Orerokpe stories appear
    in one public experience, with campus filters.
3.  **Registration is open:** anyone may register. Campus selection is
    optional.
4.  **Public identity uses usernames:** legal names are not required for
    public display.
5.  **Private information stays private:** account email addresses are
    not displayed publicly.
6.  **Contributions are reviewed:** submitted stories do not publish
    automatically.
7.  **Status is understandable:** contributors can see what is happening
    to their submissions and what action is required.
8.  **Editorial decisions are controlled:** only authorised editors can
    approve and publish stories.
9.  **Accessible interactions:** flows must work with keyboard
    navigation, assistive technology and mobile layouts.
10. **Errors should not destroy work:** forms preserve user input where
    possible and explain how to recover.

## 3. User roles

  -----------------------------------------------------------------------
  Role                    Main goal               Main permissions
  ----------------------- ----------------------- -----------------------
  Visitor                 Read and discover       Browse, search, filter,
                          campus stories          share and use permitted
                                                  guest interactions

  Registered member       Participate in the      Manage profile,
                          community               comment, like and
                                                  bookmark where enabled

  Contributor             Share stories           Create drafts, submit
                                                  stories and respond to
                                                  editorial feedback

  Campus correspondent    Report campus           Submit authorised
                          developments            campus reports within
                                                  assigned campus scope

  Editor                  Maintain editorial      Review, edit, request
                          quality                 revisions, reject,
                                                  approve and publish

  Administrator           Manage the platform     Manage users, roles,
                                                  institutions, settings
                                                  and platform-wide
                                                  operations
  -----------------------------------------------------------------------

A user may have more than one permission role. The interface should show
the capabilities available to the signed-in user without exposing
administrative controls to unauthorised users.

## 4. Public visitor flows

### 4.1 Discover the homepage

**Goal:** Find relevant stories quickly without signing in.

``` mermaid
flowchart TD
    A[Open SVM website] --> B[Load homepage]
    B --> C[View latest stories and featured content]
    C --> D{Choose an action}
    D --> E[Open a story]
    D --> F[Filter by campus]
    D --> G[Choose a category]
    D --> H[Search]
    D --> I[Open an event or business listing]
    F --> J[Refresh story feed for selected campus]
    G --> K[Open category feed]
    H --> L[Show relevant search results]
```

**Detailed behaviour** 1. Visitor opens the SVM homepage. 2. The page
displays the latest published stories and a separately curated featured
or pinned story area. 3. Stories from Ozoro and Orerokpe are included in
the shared SDU feed. 4. Visitor may select `All Campuses`, `Ozoro` or
`Orerokpe`. 5. Visitor may open a category, search for content or select
a story. 6. The selected content opens in a readable article page.

**Requirements** - Default campus filter is `All Campuses`. - Campus
filtering changes the feed without creating a separate community. - Only
published and publicly visible content appears. - Loading, empty and
error states must be provided. - Preserve the selected filter while the
visitor moves between relevant feed views where practical.

### 4.2 Read a story

**Goal:** Read and share a published article.

``` mermaid
flowchart TD
    A[Select story card] --> B[Open article page]
    B --> C[Display headline, summary and metadata]
    C --> D[Read article body and media]
    D --> E{Choose an action}
    E --> F[Share article]
    E --> G[Open related story]
    E --> H[View comments]
    E --> I[Like or bookmark]
    I --> J{Signed in?}
    J -->|Yes| K[Complete action]
    J -->|No| L[Show sign-in prompt]
```

**Article page should show** - Category and campus labels where
relevant. - Headline and summary. - Author username. - Publication date
and reading time where available. - Cover image and caption where
provided. - Article body and supporting media. - Share action. - Related
stories. - Comments according to the approved comment policy.

A visitor can read without signing in. If a visitor tries to use a
member-only action, explain why sign-in is needed and provide a clear
route to sign in or register.

### 4.3 Search for stories

**Goal:** Find content using a keyword or phrase.

``` mermaid
flowchart TD
    A[Open search] --> B[Enter search phrase]
    B --> C[Submit search]
    C --> D[Show matching results]
    D --> E{Results found?}
    E -->|Yes| F[Open a result]
    E -->|No| G[Show helpful empty state]
    G --> H[Edit search or browse categories]
```

**Requirements** - Search results must only include content the visitor
is allowed to see. - Provide a clear empty state and a way to clear or
change the query. - Support category and campus filters where
available. - Do not promise typo-tolerant or full-text search until the
selected search implementation supports it.

### 4.4 Guest comment

**Goal:** Allow a visitor to participate without creating an account, if
guest comments are enabled.

``` mermaid
flowchart TD
    A[Visitor opens comments] --> B[Select comment form]
    B --> C[Enter username, email and comment]
    C --> D[Validate fields]
    D --> E{Valid?}
    E -->|No| F[Show field-level errors]
    F --> C
    E -->|Yes| G[Submit comment]
    G --> H[Apply configured moderation policy]
    H --> I[Show confirmation and comment status]
```

**Required fields** - Username or public display name. - Email
address. - Comment text.

**Privacy requirements** - Email is private and must never appear
publicly. - Store guest email separately from public comment content. -
Do not expose guest email in ordinary editorial views unless an
explicitly authorised operational need exists.

**Open policy decision:** guest comments may be published immediately or
placed in a moderation queue. The final interface and confirmation
message must match the selected policy. Do not imply a comment is
publicly visible if it is awaiting review.

## 5. Registration and authentication flows

### 5.1 Create an account

**Goal:** Create an SVM account.

``` mermaid
flowchart TD
    A[Select Register] --> B[Open registration form]
    B --> C[Enter username, email and password]
    C --> D[Choose account type]
    D --> E[Optionally select campus]
    E --> F[Accept terms and privacy policy]
    F --> G[Validate form]
    G --> H{Valid and username available?}
    H -->|No| I[Show errors and preserve input]
    I --> C
    H -->|Yes| J[Create authentication account]
    J --> K[Create public and private user records]
    K --> L[Send email verification]
    L --> M[Show account created confirmation]
    M --> N[Open member experience]
```

**Required inputs** - Username. - Email address. - Password. - Account
type. - Acceptance of terms and privacy policy.

**Optional input** - Campus selection.

**Account types** - SDU Student. - Graduate/Alumnus. - University
Staff. - General Community Member.

**Requirements** - Registration is open to everyone. - Do not require a
campus selection. - Enforce username uniqueness. - Keep email in private
account data. - Student status and campus affiliation are self-declared
at launch. - Email verification is for account security, not student
verification. - Do not claim a user is a verified student unless a
future verification process has been completed.

### 5.2 Sign in

``` mermaid
flowchart TD
    A[Select Sign In] --> B[Enter email and password]
    B --> C[Submit credentials]
    C --> D{Credentials valid?}
    D -->|No| E[Show safe error and recovery link]
    E --> B
    D -->|Yes| F[Load account and permissions]
    F --> G[Open member dashboard or intended destination]
```

**Requirements** - Provide clear invalid-credential feedback without
revealing whether a particular email is registered. - Return users to
the page they originally intended to access where practical. - Load role
permissions securely. - Do not rely on frontend-only role values.

### 5.3 Password recovery

``` mermaid
flowchart TD
    A[Select Forgot password] --> B[Enter account email]
    B --> C[Request reset email]
    C --> D[Show neutral confirmation]
    D --> E[User opens email link]
    E --> F[Set new password]
    F --> G[Show success]
    G --> H[Return to sign in]
```

Use a neutral confirmation message to avoid disclosing whether an email
address has an account. Follow Firebase Authentication's supported
password reset process.

### 5.4 Sign out

1.  User opens account menu.
2.  User selects Sign Out.
3.  Application ends the authenticated session.
4.  User returns to a public page.
5.  Member-only controls are no longer available.

If a user has unsaved work, warn them before leaving a page where
practical.

## 6. Member engagement flows

### 6.1 Like a story

``` mermaid
flowchart TD
    A[Member selects Like] --> B[Check authentication]
    B --> C{Signed in?}
    C -->|No| D[Prompt sign in or register]
    C -->|Yes| E[Create or remove member's like]
    E --> F[Update displayed like state]
```

**Requirements** - One active like per user per article. - A user can
remove their own like. - Prevent duplicate likes. - Do not allow
unauthenticated users to create member likes. - Keep counters consistent
through trusted aggregation or transaction logic.

### 6.2 Bookmark a story

``` mermaid
flowchart TD
    A[Member selects Bookmark] --> B{Signed in?}
    B -->|No| C[Prompt sign in or register]
    B -->|Yes| D[Save or remove bookmark]
    D --> E[Show updated state]
    E --> F[Member opens Saved Stories]
    F --> G[View bookmarked articles]
```

Bookmarks are private to the account owner. A member must not be able to
read another user's saved-story list.

### 6.3 Manage profile

1.  Member opens account menu.
2.  Member selects Profile or Settings.
3.  Application displays editable public profile fields.
4.  Member updates allowed fields such as bio, avatar and display name.
5.  Application validates and saves changes.
6.  Updated public fields appear on the member's public profile.

The email address is managed separately as private account data.
Username changes must pass the uniqueness process and should be handled
through a trusted transaction.

### 6.4 View notifications

1.  Member opens the notifications area.
2.  Application lists notifications newest first.
3.  Member opens a notification.
4.  Application navigates to the relevant submission, article or account
    page.
5.  Notification is marked as read.
6.  Member may return to the notification list.

Only the intended recipient may read their notifications.

## 7. Contributor flows

### 7.1 Start a story draft

**Goal:** Create a story and save progress before submitting it.

``` mermaid
flowchart TD
    A[Open member dashboard] --> B[Select Submit a Story]
    B --> C[Open submission form]
    C --> D[Enter headline, category, summary and story]
    D --> E[Optionally select campus and add media or sources]
    E --> F[Select Save Draft]
    F --> G[Validate draft fields]
    G --> H{Save successful?}
    H -->|No| I[Show error and preserve content]
    I --> C
    H -->|Yes| J[Save draft]
    J --> K[Show saved confirmation]
    K --> L[Open My Submissions]
```

**Required before submission** - Headline. - Category. - Summary. -
Story content. - Editorial declaration.

Campus, cover image, supporting media and sources are optional unless
the editorial policy later changes.

**Requirements** - A signed-in user must have contributor permission to
submit. - Drafts are private to the contributor and authorised editorial
roles. - Show a clear saved state. - Preserve entered content after
recoverable validation or network errors. - Warn before leaving with
unsaved changes.

### 7.2 Preview a story

1.  Contributor selects Preview.
2.  Application displays a preview using the public article layout.
3.  Preview is clearly labelled as unpublished.
4.  Contributor checks headline, summary, body, campus, category and
    media.
5.  Contributor returns to editing or proceeds to submission.

Preview must not create a public article or make the draft discoverable.

### 7.3 Submit a story for review

``` mermaid
flowchart TD
    A[Open saved draft] --> B[Review submission fields]
    B --> C[Select Submit for Review]
    C --> D[Validate required fields and declaration]
    D --> E{Valid?}
    E -->|No| F[Show missing or invalid fields]
    F --> B
    E -->|Yes| G[Confirm submission]
    G --> H[Trusted backend validates and changes status]
    H --> I[Set status to Submitted]
    I --> J[Create submission history event]
    J --> K[Notify contributor]
    K --> L[Show awaiting editorial review]
```

**Confirmation message should explain** - The story has been received. -
It is awaiting editorial review. - It is not yet public. - The
contributor can track its status in My Submissions.

The backend must validate author identity, role, status transition,
content and institution/campus references.

### 7.4 Track a submission

``` mermaid
flowchart TD
    A[Open My Submissions] --> B[View submission list]
    B --> C[Select a submission]
    C --> D[View current status and history]
    D --> E{Status}
    E -->|Draft| F[Continue editing]
    E -->|Submitted or Under Review| G[Wait for editorial decision]
    E -->|Revision Requested| H[Review editor feedback]
    E -->|Approved| I[Await publication or view next step]
    E -->|Rejected| J[Read decision and reason]
    E -->|Published| K[Open public article]
```

Display: - Headline. - Submission date and latest update. - Current
status. - Editorial feedback visible to the contributor. - Available
next action.

Do not display internal editorial notes.

### 7.5 Respond to a revision request

``` mermaid
flowchart TD
    A[Receive revision notification] --> B[Open submission]
    B --> C[Read editor feedback]
    C --> D[Edit story]
    D --> E[Preview changes]
    E --> F[Select Resubmit]
    F --> G[Validate changes]
    G --> H{Valid?}
    H -->|No| I[Show errors and preserve edits]
    I --> D
    H -->|Yes| J[Return status to Submitted]
    J --> K[Append submission history]
    K --> L[Notify editorial team]
```

**Requirements** - Preserve prior submission history. - Keep revision
feedback visible. - Do not silently erase previous editorial actions. -
Re-enter the editorial queue after resubmission.

### 7.6 Campus correspondent report

A campus correspondent follows the contributor submission flow, with
additional assignment checks.

1.  Correspondent signs in.
2.  Opens the reporting or submission form.
3.  Selects an assigned campus, or the assigned campus is preselected.
4.  Adds the report, supporting media and sources.
5.  Saves a draft or submits for editorial review.
6.  Backend verifies the correspondent's active campus assignment.
7.  Submission enters the editorial workflow.
8.  Editor reviews and makes the publishing decision.

A correspondent must not be able to submit under a campus they are not
authorised to cover merely by changing a form value.

## 8. Editorial flows

### 8.1 Open editorial dashboard

1.  Editor signs in.
2.  Application loads the editor's authorised institution scope.
3.  Dashboard displays operational priorities:
    -   Pending submissions.
    -   Submissions under review.
    -   Published articles.
    -   Reported comments.
    -   Registered members, where permitted.
4.  Editor selects a queue or task.
5.  Application displays only records within the editor's permissions.

Prioritise pending editorial work and moderation over decorative
analytics.

### 8.2 Review a submission

``` mermaid
flowchart TD
    A[Open editorial queue] --> B[Filter or select submission]
    B --> C[Open review screen]
    C --> D[Read story, metadata, media and sources]
    D --> E{Editorial decision}
    E --> F[Request revision]
    E --> G[Reject]
    E --> H[Approve]
    F --> I[Enter contributor feedback]
    G --> J[Enter rejection reason according to policy]
    H --> K[Confirm approval]
    I --> L[Save status and history]
    J --> L
    K --> L
    L --> M[Notify contributor]
```

The review screen should include: - Story headline, summary and body. -
Category and campus. - Contributor username. - Supporting media and
references. - Submission history. - Current status. - Editorial actions
appropriate to the editor's role.

**Revision request** - Require clear feedback for the contributor. - Set
status to `revision_requested`. - Record the action and notify the
contributor.

**Rejection** - Capture a reason according to the editorial policy. -
Set status to `rejected`. - Record the action and notify the
contributor.

**Approval** - Set status to `approved`. - Record the action. - Approval
does not automatically mean the story is publicly available.

### 8.3 Edit and publish an approved story

``` mermaid
flowchart TD
    A[Open approved submission] --> B[Review final article content]
    B --> C[Edit article fields if needed]
    C --> D[Preview public presentation]
    D --> E{Publish now?}
    E -->|No| F[Save approved content]
    E -->|Yes| G[Confirm publication]
    G --> H[Backend checks editor permission and status]
    H --> I[Create or update article record]
    I --> J[Set published status and timestamp]
    J --> K[Link article to submission]
    K --> L[Write audit record]
    L --> M[Notify contributor]
    M --> N[Display public article]
```

**Requirements** - Only authorised editors can publish. - Publication
must be a trusted backend operation. - Do not allow a client to set
`status = published` directly. - Ensure the resulting article has a
valid institution, category and slug. - Record who published and when. -
Keep the submission linked to the resulting article. - Update public
feeds and relevant metadata.

Article scheduling is not confirmed for V1. If scheduling is later
included, add a separate scheduled state and a trusted
scheduled-publication process.

### 8.4 Manage featured and pinned stories

1.  Editor opens article management.
2.  Editor selects a published article.
3.  Editor selects Feature or Pin.
4.  Backend checks permission and institution scope.
5.  Article flag is updated.
6.  Homepage or relevant feed reflects the editorial selection.

Define any maximum number of featured or pinned stories in product
configuration rather than hardcoding arbitrary limits.

### 8.5 Unpublish or archive an article

1.  Editor opens article management.
2.  Editor selects an article.
3.  Editor chooses Unpublish or Archive.
4.  Application requests confirmation and reason where required.
5.  Backend validates permission.
6.  Article visibility/status is changed.
7.  Audit record is created.
8.  Public routes and feeds stop presenting the article as published.

Do not hard-delete an article as the default response to an editorial
correction or removal request. Follow the approved retention and
correction policy.

## 9. Moderation flows

### 9.1 Review a reported comment

``` mermaid
flowchart TD
    A[Open moderation queue] --> B[Select reported comment]
    B --> C[View comment, article and report reason]
    C --> D{Moderation decision}
    D --> E[Keep visible]
    D --> F[Hide comment]
    D --> G[Remove comment]
    D --> H[Dismiss report]
    E --> I[Record moderation action]
    F --> I
    G --> I
    H --> I
    I --> J[Update report status]
```

**Requirements** - Only authorised moderators can act. - Show enough
context to make a fair decision. - Do not expose guest email addresses
in ordinary moderation views. - Record the moderator, action and time. -
Keep internal moderation notes private. - Provide a way to restore a
hidden comment if policy permits.

### 9.2 Handle a reported article

1.  Moderator opens the report.
2.  Moderator reviews the article and report details.
3.  Moderator may dismiss the report, request editorial review, or take
    an authorised content action.
4.  Backend records the decision.
5.  Report status is updated.
6.  Any article visibility change follows the editorial permission model
    and creates an audit record.

A report does not automatically prove that content violates policy.
Human review is required.

## 10. Administrator flows

### 10.1 Manage user roles

``` mermaid
flowchart TD
    A[Admin opens user management] --> B[Find user]
    B --> C[Open user permissions]
    C --> D[Select role or scope change]
    D --> E[Review proposed permissions]
    E --> F[Confirm change]
    F --> G[Trusted backend validates admin authority]
    G --> H[Update role record]
    H --> I[Write audit log]
    I --> J[Show confirmation]
```

**Requirements** - Only administrators can assign privileged roles. -
Require explicit confirmation for granting or removing editor/admin
access. - Record the acting administrator and change details. - Support
institution-scoped permissions. - Never let a user grant permissions to
themselves.

### 10.2 Manage campuses and categories

1.  Admin opens platform settings.
2.  Admin selects Campuses or Categories.
3.  Admin creates or edits a record.
4.  Backend validates unique identifiers and parent relationships.
5.  Record is saved.
6.  Relevant public and editorial interfaces reflect the change.

Prefer deactivation over deleting records referenced by existing stories
or submissions.

### 10.3 Manage events and student business listings

1.  Authorised editor or administrator opens listings management.
2.  Selects an event or business record.
3.  Creates or edits approved public information.
4.  Reviews contact information and media.
5.  Publishes, updates, archives or rejects the listing as permitted.
6.  Backend validates and records the action.

Whether members may submit event or business listings for editorial
approval remains an open product decision.

## 11. Form and error-handling behaviour

All major forms should follow consistent interaction rules.

### 11.1 Validation

-   Validate required fields before submission.
-   Show errors next to the relevant fields.
-   Explain what needs to be corrected.
-   Preserve valid entered content after validation failures.
-   Do not rely only on colour to communicate errors.
-   Move focus to an error summary or first invalid field where
    appropriate.

### 11.2 Network and server errors

-   Show a clear message when a save or submission fails.
-   Preserve entered content where possible.
-   Allow the user to retry safely.
-   Prevent accidental duplicate submission.
-   Use idempotent backend operations for sensitive actions.
-   Do not show raw stack traces or internal service errors.

### 11.3 Upload behaviour

-   Show selected file name and upload progress.
-   Validate file type and size before upload for usability.
-   Revalidate on the backend.
-   Explain unsupported or failed uploads.
-   Allow retry or removal where practical.
-   Do not expose unreviewed submission media publicly.

### 11.4 Unsaved changes

-   Warn users before navigating away from a form with unsaved changes.
-   Provide Save Draft where appropriate.
-   Do not discard work silently.
-   Where autosave is implemented, show the latest saved state and time.

## 12. Notifications and user feedback

Potential notification events: - Submission received. - Revision
requested. - Submission approved. - Submission rejected. - Story
published. - Relevant account activity.

Initial channel and provider are not yet confirmed. In-app notifications
can be implemented as the first channel if included in the release
scope.

Every important action should produce clear feedback: - Draft saved. -
Story submitted for review. - Revision requested. - Changes saved. -
Article published. - Comment submitted or awaiting moderation. - Report
received. - Role updated.

Do not claim an action succeeded until the backend confirms it.

## 13. Navigation and return-path rules

-   Preserve a visitor's reading context when prompting for sign-in.
-   After sign-in, return the user to the intended page where safe.
-   Keep member and editorial navigation visually distinct.
-   Do not show admin navigation to non-admin users.
-   Ensure the public homepage and article pages remain accessible
    without registration.
-   On mobile, keep the primary actions discoverable without
    overcrowding the header.
-   Provide breadcrumbs or clear back-navigation on deep editorial
    screens.

## 14. Accessibility requirements across flows

Target WCAG 2.2 AA.

-   All controls must be keyboard accessible.
-   Form inputs must have persistent labels.
-   Error and success messages must be announced appropriately to
    assistive technology.
-   Dialogs must manage focus and return it on close.
-   Focus indicators must remain visible.
-   Status must be conveyed with text as well as colour.
-   Interactive targets must be usable on touch devices.
-   Respect reduced-motion preferences.
-   Images must have appropriate alternative text.
-   Media requiring audio understanding should have captions or
    transcripts where relevant.

## 15. Critical end-to-end acceptance journeys

### Journey A --- Visitor reads a story

1.  Visitor opens homepage.
2.  Visitor sees stories from both SDU campuses.
3.  Visitor filters to Ozoro or Orerokpe.
4.  Visitor opens a story.
5.  Visitor reads the full public article without signing in.

**Pass condition:** public content is accessible and campus filters
return the correct institution-scoped stories.

### Journey B --- New member registers

1.  Visitor opens registration.
2.  Enters username, email and password.
3.  Selects an account type.
4.  Leaves campus blank or chooses a campus.
5.  Accepts terms and privacy policy.
6.  Creates account and receives verification email.

**Pass condition:** account is created, username is unique, email
remains private and campus selection is optional.

### Journey C --- Contributor submits a story

1.  Contributor signs in.
2.  Creates and saves a draft.
3.  Previews the story.
4.  Submits for review.
5.  Sees the `submitted` status.
6.  Story does not appear in public feeds.

**Pass condition:** submission is stored and visible to authorised
editorial users only.

### Journey D --- Editor requests revision

1.  Editor opens the editorial queue.
2.  Reviews a submission.
3.  Enters contributor feedback.
4.  Requests revision.
5.  Contributor receives notification.
6.  Contributor edits and resubmits.
7.  Submission returns to the editorial queue.

**Pass condition:** feedback is visible to the contributor and history
is preserved.

### Journey E --- Editor publishes a story

1.  Editor reviews a submission.
2.  Editor approves it.
3.  Editor previews and publishes.
4.  Backend creates or updates the article.
5.  Audit history is recorded.
6.  Contributor receives notification.
7.  Article appears in the public feed.

**Pass condition:** only an authorised editor can publish, and the
public feed displays only published content.

### Journey F --- Moderator handles a report

1.  User reports a comment.
2.  Report appears in the moderation queue.
3.  Moderator reviews the comment and reason.
4.  Moderator takes an authorised action.
5.  Report status and audit history update.

**Pass condition:** moderation is permission-controlled and guest email
remains private.

### Journey G --- Permission boundary

1.  A contributor attempts to publish a submission by manipulating a
    request.
2.  Backend and security rules reject the operation.
3.  No public article is created.
4.  The failed attempt is handled safely.

**Pass condition:** frontend restrictions are not the only security
control.

## 16. Open flow decisions

  Decision                                                     Status
  ------------------------------------------------------------ ----------
  Guest comments: immediate display or moderation first        Open
  Registered comments: immediate display or moderation first   Open
  Comment replies/threading in V1                              Open
  Comment editing in V1                                        Open
  Exact submission text and media limits                       TBD
  Article scheduling in V1                                     Open
  Notification channels                                        Open
  Event listing submission by members                          Open
  Student business listing submission by members               Open
  Account deletion and content-retention behaviour             Open
  Public profile visibility controls                           Open
  Student verification process and timing                      Deferred

## 17. Implementation checklist

-   [ ] Public visitor can browse without registration.
-   [ ] Homepage shows stories from both SDU campuses.
-   [ ] Campus filter supports All Campuses, Ozoro and Orerokpe.
-   [ ] Category and search flows have loading, empty and error states.
-   [ ] Registration allows optional campus selection.
-   [ ] Public usernames are separate from private email addresses.
-   [ ] Sign-in, sign-out and password recovery work.
-   [ ] Member-only actions prompt for authentication.
-   [ ] Contributor can save and preview drafts.
-   [ ] Contributor can submit a story for editorial review.
-   [ ] Unapproved submissions are never publicly visible.
-   [ ] Contributor can view status and feedback.
-   [ ] Revision and resubmission preserve history.
-   [ ] Editors can review, reject, request revision and approve.
-   [ ] Publication is backend-controlled.
-   [ ] Publication creates an audit record and contributor
    notification.
-   [ ] Comment and report moderation is permission-controlled.
-   [ ] Guest email is private.
-   [ ] Administrator role changes are protected and audited.
-   [ ] Forms preserve content after recoverable errors.
-   [ ] Mobile and accessibility acceptance checks are completed.

------------------------------------------------------------------------

**End of document --- Student Voice Media User Flows v1.0**
