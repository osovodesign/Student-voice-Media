# Student Voice Media --- Feature Specification

**Document version:** 1.0\
**Status:** Proposed V1 feature specification\
**Product:** Student Voice Media (SVM)\
**Initial institution:** Southern Delta University (SDU), Delta State,
Nigeria\
**Initial campuses:** Ozoro and Orerokpe

------------------------------------------------------------------------

## 1. Purpose

This document defines the expected behaviour of the major Student Voice
Media (SVM) features. It translates the product requirements, design
system, UX specification, architecture and user flows into feature-level
requirements that can guide implementation and testing.

SVM is a digital campus-media platform and connected student community.
Its initial launch serves the Southern Delta University community across
Ozoro and Orerokpe campuses.

This document distinguishes the core launch requirements from later
enhancements. Policies that remain undecided are marked as open rather
than assumed.

## 2. Product scope

### 2.1 Core product areas

1.  Public media website.
2.  Authentication and account management.
3.  Member profiles and engagement.
4.  Story drafts and submissions.
5.  Editorial review and publishing.
6.  Comments and moderation.
7.  Campus and category discovery.
8.  Events and student business listings.
9.  Notifications.
10. Administration and platform configuration.

### 2.2 Release priority definitions

  Priority   Meaning
  ---------- --------------------------------------------------
  P0         Required for the initial usable launch
  P1         Valuable enhancement; may follow the core launch
  Future     Later capability, not required for V1

### 2.3 Core product rules

-   Anyone can read public published stories without registration.
-   Registration is open to everyone.
-   Campus selection during registration is optional.
-   The initial institution is SDU, with Ozoro and Orerokpe in one
    connected community.
-   Public identity uses usernames.
-   Email addresses are private.
-   Only registered users with contributor permission can submit
    stories.
-   All story submissions require editorial review.
-   Unapproved submissions must never appear as public stories.
-   Only authorised editors can approve and publish content.
-   Student status and campus affiliation are self-declared at launch;
    student verification is deferred.

## 3. Public website features

### 3.1 Homepage and story feed

**Priority:** P0

**Purpose:** Present the latest SVM stories and help visitors discover
content.

**Functional requirements** - Display the latest published stories in a
feed-oriented layout. - Display featured or pinned stories in a separate
editorially curated area. - Include stories from both Ozoro and Orerokpe
in the default SDU feed. - Show story headline, summary, category,
campus where relevant, author username, date and image where
available. - Link each story card to its article page. - Support
pagination or progressive loading. - Display loading, empty and error
states. - Never show draft, submitted, under-review, rejected or
otherwise unpublished submissions.

**Acceptance criteria** - A visitor can open the homepage without
signing in. - The default feed includes published content from both
campuses. - Featured content is visually distinguishable from the latest
feed. - A story card opens the correct article. - The feed does not
expose private contributor or account information.

### 3.2 Campus filter

**Priority:** P0

**Purpose:** Let visitors filter stories by campus while preserving one
connected community.

**Options** - All Campuses. - Ozoro. - Orerokpe.

**Functional requirements** - Default to All Campuses. - Filter
published content by the selected campus. - Do not require a separate
campus account or community. - Support stories without a campus
association according to the agreed feed policy. - Preserve the selected
filter during relevant navigation where practical.

**Acceptance criteria** - Selecting Ozoro displays matching Ozoro
stories. - Selecting Orerokpe displays matching Orerokpe stories. -
Selecting All Campuses restores the combined feed. - A user from either
campus can still open and engage with stories from the other campus.

### 3.3 Category pages

**Priority:** P0

Initial categories: 1. Campus News. 2. Interviews & Podcasts. 3. Student
Opinions. 4. Entertainment & Lifestyle. 5. Events & Publicity. 6.
Student Businesses.

**Functional requirements** - Each active category has a discoverable
page or feed. - Category pages show published content associated with
that category. - Provide category name and a concise description. -
Support campus filtering where appropriate. - Do not expose inactive
categories as selectable destinations for new content.

**Acceptance criteria** - Visitors can navigate to each active
category. - Category results contain only relevant published content. -
A category page provides a useful empty state when no stories are
available.

### 3.4 Article detail page

**Priority:** P0

**Purpose:** Provide a readable, shareable page for each published
story.

**Functional requirements** - Display headline, summary, category and
campus labels where applicable. - Display author username and
publication date. - Display cover image and caption where supplied. -
Render article body with supported formatting. - Display approved
supporting media. - Provide a share action. - Display comments according
to the final comment policy. - Display related stories where
available. - Provide like and bookmark actions to authenticated members
when enabled. - Include suitable page title, description and
social-sharing metadata.

**Acceptance criteria** - Public visitors can read the full article
without signing in. - Article content is readable on mobile and
desktop. - Unpublished content cannot be opened through a public article
URL. - The page does not expose private user email addresses or internal
editorial notes. - Share metadata uses the correct article title,
summary and image where available.

### 3.5 Search

**Priority:** P0 basic discovery; advanced search is Future

**Purpose:** Help visitors find published stories.

**Functional requirements** - Provide a visible search entry point. -
Accept a keyword or phrase. - Return only publicly accessible published
content. - Support category and campus filters where implemented. -
Provide empty, loading and error states. - Allow the user to clear or
edit the query.

**Technical limitation** Firestore supports structured queries but is
not a general full-text search engine. The initial implementation must
describe its search capabilities accurately. Full-text relevance, typo
tolerance and advanced ranking may require a dedicated search service
later.

**Acceptance criteria** - A visitor can submit a search and see relevant
supported results. - Search results do not reveal unpublished
submissions. - Empty searches show a helpful next step. - The interface
does not claim unsupported advanced search capabilities.

### 3.6 Public sharing

**Priority:** P0

**Functional requirements** - Provide a copy-link or native share action
where supported. - Use a stable canonical article URL. - Ensure shared
links open the public article. - Provide meaningful Open Graph metadata
for supported social platforms.

**Acceptance criteria** - A visitor can copy or share a published
article link. - The shared preview uses correct article metadata where
the platform supports it.

## 4. Authentication and account features

### 4.1 Registration

**Priority:** P0

**Purpose:** Allow people to create an SVM account.

**Required fields** - Username. - Email. - Password. - Account type. -
Terms and privacy acceptance.

**Optional field** - Campus.

**Account types** - SDU Student. - Graduate/Alumnus. - University
Staff. - General Community Member.

**Functional requirements** - Registration is open to everyone. -
Validate required fields. - Enforce unique usernames. - Keep email in
private account data. - Create public profile and private account
records separately. - Support email verification for account security. -
Do not treat email verification as student verification. - Do not
require campus selection.

**Acceptance criteria** - A user can register without selecting a
campus. - A duplicate username is rejected with a clear message. -
Public profile data contains no email address. - Account creation
failures do not leave inconsistent partial records. - The account is not
labelled as a verified student based only on self-declared account type.

### 4.2 Login and logout

**Priority:** P0

**Functional requirements** - Sign in using the configured
authentication method. - Provide safe credential error feedback. -
Support sign out from the account menu. - Return a user to their
intended destination after login where practical. - Load role
permissions from trusted sources.

**Acceptance criteria** - A valid account can sign in and sign out. - An
invalid login displays a safe error. - Signing out removes access to
authenticated member routes. - Frontend role values cannot grant
privileges.

### 4.3 Password recovery

**Priority:** P0

**Functional requirements** - Allow a user to request a password
reset. - Send the supported authentication reset email. - Show a neutral
confirmation that does not reveal whether an email is registered. -
Allow the user to set a new password through the trusted authentication
flow.

**Acceptance criteria** - A user can complete password recovery using
the configured provider. - The interface does not disclose account
existence through its response.

### 4.4 Profile management

**Priority:** P0 basic profile; privacy controls may be P1

**Public profile fields** - Username. - Optional display name. -
Avatar. - Bio. - Account type. - Optional university and campus
association. - Published stories.

**Private account fields** - Email. - Authentication verification
state. - Account status and security metadata.

**Functional requirements** - Members can update permitted public
profile fields. - Username changes must pass uniqueness validation. -
Private account data is not exposed through public profile endpoints. -
Campus and account type remain self-declared at launch. - Provide a
profile visibility model once its policy is finalised.

**Acceptance criteria** - A member can update permitted public fields. -
Another user cannot edit the profile. - Public profile reads do not
expose email. - Username changes cannot claim an existing username.

## 5. Member engagement features

### 5.1 Comments

**Priority:** P0 basic commenting, subject to final moderation policy

**Purpose:** Allow visitors and members to participate in story
discussions.

**Registered comment fields** - Comment text. - Account username/display
name.

**Guest comment fields** - Username or public display name. - Email
address. - Comment text.

**Functional requirements** - Associate each comment with an article. -
Validate comment text and configured length. - Keep guest email private
and separate from public comment content. - Support moderation states
such as pending, visible, hidden and removed. - Provide report action. -
Restrict moderation operations to authorised roles. - Prevent spam and
abusive submission patterns.

**Open decisions** - Whether guest comments publish immediately or
require moderation. - Whether registered comments publish immediately or
require moderation. - Whether threaded replies and comment editing are
included in V1.

**Acceptance criteria** - A comment is associated with the correct
article. - Guest email is never displayed publicly. - A user cannot
moderate comments without permission. - The confirmation accurately
explains whether the comment is visible or awaiting review.

### 5.2 Likes

**Priority:** P1

**Functional requirements** - Authenticated members can like and unlike
published stories. - One active like per member per article. - Prevent
duplicate likes. - Update visible count through trusted aggregation or
transaction logic.

**Acceptance criteria** - A member can add and remove their own like. -
Duplicate likes cannot be created. - Visitors are prompted to sign in
rather than being allowed to create a member like.

### 5.3 Bookmarks

**Priority:** P1

**Functional requirements** - Authenticated members can save and remove
stories. - Provide a Saved Stories view. - Keep bookmark lists private
to the owner.

**Acceptance criteria** - A member can save and remove a story. - A
member can view their own saved stories. - A member cannot read another
user's bookmark list.

### 5.4 Notifications

**Priority:** P1

**Potential notification events** - Submission received. - Revision
requested. - Submission approved. - Submission rejected. - Story
published. - Relevant account activity.

**Functional requirements** - Display notifications for the intended
account. - Support read/unread state. - Link notifications to the
relevant submission or article. - Create notifications through trusted
backend operations. - Keep delivery channel decisions configurable.

**Acceptance criteria** - A user can view only their own
notifications. - Opening a notification marks it read if that behaviour
is implemented. - Arbitrary users cannot create notifications for
another account.

## 6. Contributor features

### 6.1 Contributor access

**Priority:** P0

**Functional requirements** - Only authenticated users with contributor
permission can submit stories. - A regular member without contributor
permission receives a clear explanation and permitted next step. -
Contributor permissions are assigned through trusted administration. -
Campus correspondents must have an active campus assignment for
campus-specific reporting.

**Acceptance criteria** - An unauthenticated visitor cannot submit a
story. - A user cannot grant themselves contributor or correspondent
privileges. - A correspondent cannot submit under an unauthorised
campus.

### 6.2 Story submission form

**Priority:** P0

**Required fields** - Headline. - Category. - Summary. - Story
content. - Editorial declaration.

**Optional fields** - Campus. - Cover image. - Supporting media. -
Sources/references.

**Functional requirements** - Allow a contributor to save a draft. -
Allow preview before submission. - Validate required fields. - Preserve
content after recoverable errors. - Warn about unsaved changes. - Show
upload progress and upload errors. - Submit to editorial review through
a trusted backend operation. - Prevent automatic public publishing.

**Acceptance criteria** - A valid draft can be saved. - A contributor
can preview a draft without making it public. - A valid submission
receives the `submitted` status. - An invalid submission shows
actionable field-level errors. - Unapproved submissions are not visible
in public feeds or article routes.

### 6.3 My Submissions

**Priority:** P0

**Functional requirements** - List the contributor's own submissions. -
Display headline, date, status and latest update. - Show
contributor-visible editorial feedback. - Provide next actions according
to status. - Preserve submission history.

**Statuses** - Draft. - Submitted. - Under Review. - Revision
Requested. - Approved. - Rejected. - Published.

**Acceptance criteria** - Contributors can see their own submissions. -
Contributors cannot access another user's private submissions. -
Internal editorial notes are not exposed. - Status labels are clear and
not communicated by colour alone.

### 6.4 Revision and resubmission

**Priority:** P0

**Functional requirements** - Display editor feedback when revision is
requested. - Allow the contributor to edit and resubmit. - Preserve
previous submission history. - Return the submission to the editorial
queue after resubmission. - Notify the editorial team through the
configured notification mechanism.

**Acceptance criteria** - A revision-requested submission can be updated
by its author. - Resubmission returns it to the correct review state. -
Previous feedback and history remain available.

## 7. Editorial features

### 7.1 Editorial dashboard

**Priority:** P0

**Purpose:** Help editors prioritise review and moderation work.

**Suggested dashboard information** - Pending submissions. - Submissions
under review. - Published articles. - Reported comments. - Registered
members, where permitted.

**Functional requirements** - Display editorial priorities
prominently. - Respect editor institution scope. - Link metrics to
relevant work queues. - Provide loading, empty and error states. - Avoid
presenting unverified or misleading metrics.

**Acceptance criteria** - An editor sees only records within their
authorised scope. - Selecting a queue metric opens the relevant filtered
queue.

### 7.2 Submission queue

**Priority:** P0

**Functional requirements** - List submissions available for editorial
review. - Filter by status, category, campus and date. - Search
submissions using supported search capabilities. - Open a review detail
screen. - Show contributor username and submission metadata. - Keep
private account email out of routine editorial screens.

**Acceptance criteria** - Editors can locate submissions efficiently. -
Queue filters return correctly scoped records. - Contributors cannot
access the editorial queue.

### 7.3 Review actions

**Priority:** P0

**Available actions** - Begin review. - Request revision. - Reject. -
Approve.

**Functional requirements** - Validate editor permission and institution
scope. - Enforce valid status transitions. - Require contributor-facing
feedback for revision requests. - Capture rejection reason according to
policy. - Record action, actor and timestamp. - Notify contributor where
notifications are enabled.

**Acceptance criteria** - An editor can perform permitted actions. - An
unauthorised user cannot perform editorial transitions. - Invalid
transitions are rejected by the backend. - Each action creates a history
record.

### 7.4 Article editing and publishing

**Priority:** P0

**Functional requirements** - Editors can review and edit approved
content. - Provide a preview of the public article. - Publish only
through trusted backend operations. - Create or update the public
article record. - Link the article to the originating submission. -
Record publisher and publication time. - Notify contributor where
configured. - Keep unpublished articles out of public feeds.

**Acceptance criteria** - An approved story can be published by an
authorised editor. - A contributor cannot publish directly. -
Publication creates a traceable audit record. - The public article
displays correct category and campus information.

### 7.5 Featured and pinned content

**Priority:** P0 basic editorial control

**Functional requirements** - Editors can feature or pin published
stories. - Homepage separates curated stories from the latest feed. -
Feature/pin changes are permission-controlled. - Record important
changes in audit history.

**Acceptance criteria** - An authorised editor can feature or pin a
published story. - A visitor sees the correct curated content. - A
non-editor cannot change featured or pinned status.

### 7.6 Article archival and unpublishing

**Priority:** P1

**Functional requirements** - Authorised editors can archive or
unpublish articles. - Confirm consequential actions. - Capture reason
where policy requires. - Remove unpublished content from public feeds
and routes. - Preserve editorial history.

**Acceptance criteria** - An authorised action changes article
visibility. - A direct public URL no longer exposes an unpublished
article as public. - The action is recorded.

### 7.7 Scheduling

**Priority:** Open / optional future enhancement

If implemented: - Editors can set a future publication time. - Backend
validates the schedule. - A trusted scheduled process publishes the
article when due. - Failed scheduled publications are logged and
surfaced for editorial attention. - Client-side clocks must not
determine publication authority.

Do not include scheduling as a committed V1 feature until confirmed.

## 8. Moderation and reporting features

### 8.1 Report content

**Priority:** P1 or P0 if required by launch policy

**Functional requirements** - Allow users to report supported content
such as comments or articles. - Capture a reason and optional details. -
Apply rate limits and abuse prevention. - Create a moderation record. -
Do not automatically remove content solely because it is reported.

**Acceptance criteria** - A report is associated with the correct
target. - A user receives confirmation that the report was received. -
Reports are visible only to authorised moderators.

### 8.2 Moderation queue

**Priority:** P0 if comments are enabled

**Functional requirements** - Show open reports and comments requiring
moderation. - Display relevant context and report reason. - Allow
authorised moderators to keep visible, hide, remove, restore or dismiss
as policy permits. - Record moderator, action and time. - Keep private
guest data restricted.

**Acceptance criteria** - Only authorised moderators can perform
moderation actions. - A moderation action updates the appropriate record
and history. - Guest email is not exposed in ordinary moderation views.

## 9. Events and student business features

### 9.1 Events

**Priority:** P1

**Potential fields** - Event title. - Summary and description. -
Campus. - Organiser. - Venue. - Start and end date/time. - Approved
image. - Approved public contact information. - Publication status.

**Functional requirements** - Display approved published events. -
Support campus filtering where appropriate. - Provide event detail pages
or clear event information. - Allow authorised editors/admins to create
and manage listings.

**Open decision:** whether members can submit event listings for
editorial approval or only editors/admins can create them.

### 9.2 Student businesses

**Priority:** P1

**Potential fields** - Business name. - Description. - Category. -
Campus association. - Approved logo and images. - Approved public
contact details. - Listing status.

**Functional requirements** - Display approved public business
listings. - Provide category and campus discovery where appropriate. -
Restrict public contact fields to information explicitly approved for
display. - Allow authorised editors/admins to manage listings.

**Open decision:** whether business owners can submit listings for
review or listings are editor-created at launch.

## 10. Administration features

### 10.1 User management

**Priority:** P0 for role administration

**Functional requirements** - Search and view user accounts using
permitted fields. - Assign and remove roles through trusted backend
operations. - Support institution-scoped permissions. - Suspend or
reactivate accounts where policy permits. - Record privileged changes. -
Restrict private account information to authorised operational needs.

**Acceptance criteria** - Only administrators can grant privileged
roles. - Role changes are audited. - A user cannot grant themselves
permissions. - Editors do not automatically receive global admin
permissions.

### 10.2 Campus management

**Priority:** P0 basic configuration

**Functional requirements** - Create and update campus records. -
Associate each campus with a valid university. - Activate or deactivate
campuses. - Prevent deletion of referenced records without an approved
migration process.

**Acceptance criteria** - Ozoro and Orerokpe exist under the SDU
university record. - Campus IDs remain stable when display names
change. - Campus references are validated on relevant content.

### 10.3 Category management

**Priority:** P0 basic configuration

**Functional requirements** - Create, edit, reorder and deactivate
categories. - Prevent invalid category references. - Preserve old
content references when a category is deactivated.

**Acceptance criteria** - Active categories appear in appropriate
selection controls. - Deactivated categories cannot be selected for new
submissions. - Existing published stories remain readable.

### 10.4 Platform settings

**Priority:** P1

Potential settings: - Feature flags. - Content limits. - Maintenance
mode. - Upload limits. - Public site configuration.

Never store secret keys or privileged credentials in client-readable
settings.

## 11. Notifications feature specification

**Priority:** P1

### 11.1 In-app notifications

**Functional requirements** - Display notification list for the
authenticated user. - Show read/unread state. - Link to related
content. - Support marking as read. - Create notifications through
trusted backend operations.

### 11.2 External delivery

Email or push notification delivery is not yet confirmed. If
introduced: - Obtain and respect required consent and preferences. - Use
a suitable provider. - Track delivery status. - Avoid exposing private
information in notification previews. - Provide failure handling and
retry rules.

## 12. Non-functional requirements

### 12.1 Security

-   Enforce permissions in Firestore and Storage Security Rules.
-   Use trusted backend operations for privileged actions.
-   Validate all user-controlled input.
-   Keep private account data separate.
-   Protect role assignment and editorial transitions.
-   Apply abuse controls to public forms and uploads.

### 12.2 Privacy

-   Do not display account email addresses publicly.
-   Keep guest-comment email private.
-   Collect only necessary personal data.
-   Define retention and deletion policies before production.
-   Do not imply student verification where none exists.

### 12.3 Performance

-   Paginate feeds and queues.
-   Optimise images for mobile.
-   Use appropriate Firestore indexes.
-   Avoid unnecessary real-time listeners.
-   Provide fast loading and useful fallback states.

### 12.4 Accessibility

Target WCAG 2.2 AA: - Semantic HTML. - Keyboard access. - Visible
focus. - Accessible labels and errors. - Sufficient contrast. - Status
labels in text. - Reduced-motion support. - Meaningful image alt text. -
Captions/transcripts where relevant.

### 12.5 Reliability

-   Preserve user input after recoverable failures.
-   Prevent duplicate privileged operations.
-   Log important failures.
-   Maintain backups and a tested recovery process.
-   Use separate development, staging and production environments.

## 13. Data and permission requirements

### 13.1 Core collections

The feature set is expected to use: - `universities` - `campuses` -
`categories` - `publicProfiles` - `privateUsers` - `userRoles` -
`correspondentAssignments` - `articles` - `submissions` -
`submissionHistory` - `comments` - `guestCommentPrivate` - `likes` -
`bookmarks` - `events` - `businesses` - `notifications` - `reports` -
`editorialAuditLogs`

Refer to the Database Schema document for the proposed field-level
model.

### 13.2 Permission rules

-   Public users can read only published public content.
-   Members can manage their own permitted profile and engagement
    records.
-   Contributors can manage their own drafts and submissions within
    allowed states.
-   Correspondents must be assigned to the campus they report on.
-   Editors can review and publish only within authorised scope.
-   Administrators manage privileged roles and platform settings.
-   Private account and guest-comment data must remain restricted.
-   Client-side route guards are not a security boundary.

## 14. Feature dependencies

  -----------------------------------------------------------------------
  Feature                             Depends on
  ----------------------------------- -----------------------------------
  Public story feed                   Articles, categories, university
                                      and campus records

  Article page                        Published article data, media and
                                      public author profile

  Campus filter                       Campus records and article campus
                                      references

  Registration                        Firebase Authentication, private
                                      user and public profile creation

  Username uniqueness                 Username claim mechanism and
                                      trusted transaction

  Contributor submissions             Authentication, roles, submissions
                                      and Storage

  Editorial review                    Roles, submissions and submission
                                      history

  Publishing                          Approved submission, trusted
                                      backend and articles collection

  Comments                            Articles, authentication/guest
                                      handling and moderation policy

  Likes                               Authentication, articles and
                                      deterministic like records

  Bookmarks                           Authentication, articles and
                                      private bookmark records

  Notifications                       Trusted backend events and
                                      notification collection

  Reports                             Content records and moderation
                                      permissions

  Events/business listings            Institution/campus records and
                                      editorial approval policy
  -----------------------------------------------------------------------

## 15. Suggested V1 implementation order

### Stage 1 --- Foundation

-   Design system and shared UI components.
-   Public and private account data model.
-   Firebase Authentication.
-   User roles and permission checks.
-   SDU, Ozoro and Orerokpe records.
-   Category configuration.

### Stage 2 --- Public media

-   Homepage.
-   Latest and featured story feeds.
-   Campus filters.
-   Category pages.
-   Article pages.
-   Basic search and sharing.
-   Responsive and accessible layouts.

### Stage 3 --- Contribution and editorial

-   Contributor dashboard.
-   Draft and submission form.
-   Submission status and feedback.
-   Editorial queue.
-   Review actions.
-   Secure publication workflow.
-   Audit history.

### Stage 4 --- Community

-   Commenting and agreed moderation.
-   Reporting and moderation tools.
-   Likes and bookmarks according to priority.
-   Notifications according to priority.

### Stage 5 --- Additional listings and launch hardening

-   Events and student businesses.
-   SEO and social metadata verification.
-   Security-rule tests.
-   Accessibility and performance checks.
-   Staging acceptance and production readiness.

## 16. Open product decisions

  Decision                                          Status
  ------------------------------------------------- ----------
  Guest comment publication policy                  Open
  Registered comment publication policy             Open
  Threaded replies in V1                            Open
  Comment editing in V1                             Open
  Exact text and media limits                       TBD
  Article scheduling in V1                          Open
  Notification channels                             Open
  Event listing submission permissions              Open
  Student business listing submission permissions   Open
  Public profile visibility controls                Open
  Account deletion and retention                    Open
  Student verification process                      Deferred
  Advanced full-text search provider                Deferred
  Exact hosting provider and rendering approach     TBD

## 17. Feature acceptance checklist

### Public experience

-   [ ] Anyone can read published stories without registration.
-   [ ] Homepage combines Ozoro and Orerokpe stories.
-   [ ] Campus filters work correctly.
-   [ ] Category pages show relevant published stories.
-   [ ] Article pages are responsive and shareable.
-   [ ] Search does not expose unpublished content.

### Accounts and members

-   [ ] Registration allows optional campus selection.
-   [ ] Usernames are unique.
-   [ ] Email remains private.
-   [ ] Login, logout and password recovery work.
-   [ ] Profile editing respects ownership and privacy.
-   [ ] Member-only engagement requires authentication.

### Contributions and editorial

-   [ ] Contributors can save drafts and preview.
-   [ ] Contributors can submit stories for review.
-   [ ] Submissions remain private until publication.
-   [ ] Contributors can track status and feedback.
-   [ ] Revision and resubmission preserve history.
-   [ ] Editors can review, request revisions, reject and approve.
-   [ ] Only authorised editors can publish.
-   [ ] Publishing creates an article and audit record.

### Moderation and administration

-   [ ] Comment policy is implemented consistently.
-   [ ] Guest email is private.
-   [ ] Reports enter a restricted moderation queue.
-   [ ] Moderation actions are permission-controlled and audited.
-   [ ] Administrators can manage roles and configuration securely.

### Quality

-   [ ] Security rules have automated tests.
-   [ ] Forms preserve content after recoverable failures.
-   [ ] Mobile and desktop layouts are usable.
-   [ ] Accessibility target is tested.
-   [ ] Backup and recovery process is documented.

------------------------------------------------------------------------

**End of document --- Student Voice Media Feature Specification v1.0**
