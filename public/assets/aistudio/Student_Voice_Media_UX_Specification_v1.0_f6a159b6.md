# STUDENT VOICE MEDIA

## UX Specification

**Document version:** 1.0\
**Product:** Student Voice Media (SVM)\
**Related documents:** PRD v1.0; Design System v1.0\
**Launch institution:** Southern Delta University (SDU), Delta State,
Nigeria\
**Launch campuses:** Ozoro and Orerokpe\
**Status:** Initial V1 UX specification

------------------------------------------------------------------------

# 1. Purpose and Scope

This document defines the user experience structure for Student Voice
Media V1. It describes the information architecture, navigation,
screens, user journeys, interactions, interface states and
permission-sensitive behaviour required for implementation.

It is intended to guide product design and frontend/backend
implementation. It complements the PRD and Design System:

-   The PRD defines what the product must do.
-   The Design System defines how the product should look and behave
    visually.
-   This UX Specification defines how people move through the product
    and complete tasks.

Where a behaviour remains undecided, it is identified as an open
decision rather than silently assumed.

# 2. Product Experience Overview

Student Voice Media is a public campus media platform with a connected
community experience and a central editorial operation.

The product has three connected environments:

1.  **Public website:** for discovering and reading published stories.
2.  **Member and contributor experience:** for registered users to
    manage profiles, interact and submit stories.
3.  **Editorial dashboard:** for authorised editors and administrators
    to review, publish and moderate content.

The three environments must share the same brand identity, content model
and navigation principles while providing role-appropriate controls.

## 2.1 Core Experience Rules

-   Published stories are publicly readable without registration.
-   Both Ozoro and Orerokpe belong to one connected community.
-   Campus selection during registration is optional.
-   Campus and account type are self-declared at launch.
-   Student verification is deferred until after launch.
-   Public-facing identities use usernames, not legal names.
-   Visitors can comment using a username and email address.
-   Guest email addresses must never be publicly displayed.
-   Registered users can submit stories.
-   All submitted stories require editorial review before publication.
-   Only authorised editors can publish.
-   Only authorised administrators can grant privileged roles.

# 3. User Types and Experience Permissions

## 3.1 Visitor

A visitor does not have a registered SVM account.

Can: - Browse the homepage and public categories. - Read published
articles. - Search and filter content. - View public author profiles. -
Share article links. - Submit a guest comment using username and
email. - Report inappropriate content where reporting is available.

Cannot: - Submit stories. - Save account-based bookmarks. - Like
articles using an account identity. - Access member dashboards. - Access
editorial tools.

## 3.2 Registered Member

A registered member has an SVM account.

Can: - Manage their profile and username. - Comment while signed in. -
Like and bookmark articles. - View saved articles. - Receive account
notifications. - Report inappropriate content.

## 3.3 Student Contributor

A registered member who uses the story submission feature.

Can: - Create and save drafts. - Submit stories for editorial review. -
View submission status. - Read editor feedback. - Edit and resubmit
stories when revisions are requested. - View their published stories.

## 3.4 Campus Correspondent

An authorised contributor with an assigned campus coverage
responsibility.

Can: - Submit campus reports. - Add supporting media and source
information. - Access relevant editorial instructions. - Receive
editorial feedback.

A correspondent remains subject to the same editorial approval process
as other contributors unless a separately documented editorial policy
grants additional permissions.

## 3.5 Editor

An authorised editorial team member.

Can: - Review submissions. - Edit article content. - Request
revisions. - Approve or reject submissions. - Publish approved
articles. - Schedule publication if scheduling is enabled. - Manage
categories and editorial metadata within assigned permissions. -
Moderate comments.

## 3.6 Administrator

An authorised platform administrator.

Can: - Manage users and roles. - Manage university and campus records. -
Configure platform settings. - Assign editorial permissions. - Manage
content and moderation. - Access platform analytics.

Permissions must be enforced by backend security rules and trusted
server-side operations, not only by hiding interface elements.

# 4. Information Architecture

## 4.1 Public Website

``` text
Public Website
├── Home
├── Campus News
│   └── Article Detail
├── Interviews & Podcasts
│   └── Article / Media Detail
├── Student Opinions
│   └── Article Detail
├── Entertainment & Lifestyle
│   └── Article Detail
├── Events & Publicity
│   └── Event Detail
├── Student Businesses
│   └── Business Detail
├── Search
│   └── Search Results
├── Public Author Profile
├── About
├── Contact
├── Editorial Policy
├── Community Guidelines
├── Privacy Policy
└── Terms of Use
```

## 4.2 Member Experience

``` text
Member Experience
├── Sign Up
├── Sign In
├── Forgot Password
├── Email Verification
├── Member Dashboard
├── Profile
│   ├── Edit Profile
│   └── Account Settings
├── Story Submission
│   ├── New Draft
│   ├── Edit Draft
│   ├── Preview
│   └── Submission Confirmation
├── My Submissions
│   └── Submission Detail / Feedback
├── Saved Stories
└── Notifications
```

## 4.3 Editorial Dashboard

``` text
Editorial Dashboard
├── Overview
├── Submissions
│   ├── Pending
│   ├── Under Review
│   ├── Revision Requested
│   ├── Approved
│   ├── Rejected
│   └── Published
├── Article Management
├── Comment Moderation
├── User Management
├── Categories
├── Campus Management
├── Events
├── Student Businesses
├── Analytics
└── Settings
```

# 5. Global Navigation

## 5.1 Public Desktop Navigation

Primary navigation:

-   Home
-   Campus News
-   Opinions
-   Interviews
-   Lifestyle
-   Events
-   Student Businesses

Utility actions: - Search. - Sign In or account menu. - Submit a Story.

The header should not become overcrowded. Secondary pages such as About,
Contact and policies belong in the footer or an appropriate secondary
navigation area.

## 5.2 Public Mobile Navigation

The mobile header should contain: - Wordmark. - Search access. - Menu
control.

The menu should expose the same primary destinations as desktop. The
story-submission action should remain easy to locate.

## 5.3 Member Navigation

Registered users should have access to: - Dashboard. - My Submissions. -
Saved Stories. - Notifications. - Profile and Settings. - Sign Out.

Public website navigation should remain available so users can move
between reading and account tasks.

## 5.4 Editorial Navigation

The editorial dashboard should provide persistent access to: -
Overview. - Submissions. - Articles. - Comments. - Users. - Content
management. - Analytics. - Settings.

On smaller screens, the navigation may collapse into a drawer or compact
menu. Editorial actions must remain usable on tablet and mobile, even if
desktop is the primary work environment.

# 6. Screen Specifications --- Public Website

## 6.1 Screen P01 --- Homepage

**Purpose:** Help visitors discover current stories and community
content across both campuses.

### Required regions

1.  Global header.
2.  Search access.
3.  Campus filter.
4.  Latest stories feed.
5.  Featured or pinned story region.
6.  Category shortcuts or sections.
7.  Popular or selected discussions.
8.  Interviews and podcasts.
9.  Events and student business highlights.
10. Story submission invitation.
11. Footer.

### Content behaviour

-   The default feed includes stories from both campuses and stories
    without a campus association.
-   The default ordering is newest first.
-   Editors may pin or feature selected stories in a separate, clearly
    identified area.
-   Campus filters are All Campuses, Ozoro and Orerokpe.
-   Selecting a campus updates the story feed and relevant content
    sections.
-   The selected filter must be visually and programmatically
    identifiable.
-   The campus filter must not create separate user communities.

### Story feed item

A feed item may contain: - Cover image or thumbnail. - Category. -
Campus label, when applicable. - Headline. - Short summary. - Author
username. - Publication date.

The layout may vary between a lead story, standard story row and compact
story item. Repeated content must remain visually consistent.

### Primary actions

-   Open a story.
-   Search.
-   Select a campus.
-   Open a category.
-   Sign in.
-   Submit a story.

### States

-   Loading: show a stable skeleton layout.
-   Empty: explain that no stories match the current filter and provide
    a way to clear it.
-   Error: show a concise message and retry action.
-   Partial content: display available sections without making the
    entire page appear broken.

## 6.2 Screen P02 --- Category Listing

**Purpose:** Let users explore content within one editorial category.

### Required elements

-   Category title.
-   Short category description.
-   Campus filter.
-   Featured category story, where available.
-   Latest category stories.
-   Pagination or load-more control.
-   Empty and error states.

Category pages must use the same story item patterns as the homepage.

## 6.3 Screen P03 --- Article Detail

**Purpose:** Provide a focused, readable article experience and support
discussion.

### Required elements

1.  Breadcrumb or back navigation.
2.  Category label.
3.  Campus label, if relevant.
4.  Headline.
5.  Summary or standfirst.
6.  Author username and public profile link.
7.  Publication date.
8.  Reading time.
9.  Cover image and caption where applicable.
10. Article body.
11. Supporting media.
12. Share action.
13. Like action for registered users.
14. Bookmark action for registered users.
15. Related stories.
16. Comments section.

### Reading behaviour

-   Article text should use the reading width defined in the Design
    System.
-   Headings, quotations, lists and images should be visually distinct.
-   Share actions should share the canonical public article URL.
-   Related stories should be relevant and should not interrupt the
    reading flow.
-   The page should remain usable when an optional image or embed fails
    to load.

### Like and bookmark behaviour

-   Registered users can like or unlike an article.
-   Registered users can bookmark or remove a bookmark.
-   Visitors who select these actions should receive a clear sign-in
    prompt.
-   Do not silently discard an action without feedback.

## 6.4 Screen P04 --- Comments

**Purpose:** Allow public discussion while protecting user privacy and
platform quality.

### Registered-user comment flow

1.  User is signed in.
2.  User enters a comment.
3.  Client validates the input.
4.  Server validates permissions and applies spam controls.
5.  Comment is stored.
6.  Interface displays the comment according to the configured
    moderation policy.

### Guest comment flow

Required fields: - Username. - Email address. - Comment body.

Rules: - Email is private and must not appear in public API responses or
rendered comment markup. - Guest email must be stored and protected
according to the privacy policy. - The system should apply rate limits
and abuse controls. - Guest commenters should receive clear feedback
after submission. - A guest comment must not create a registered
account.

### Comment states

-   Empty: show an invitation to join the conversation.
-   Submitting: prevent duplicate submission and show progress.
-   Success: confirm the comment was received or published, matching the
    moderation policy.
-   Validation error: identify missing or invalid fields.
-   Rate limited: explain that the user should wait before trying again.
-   Moderated or removed: show an appropriate state without exposing
    private moderation details.

**Open implementation decision:** whether guest and registered comments
appear immediately or enter a moderation queue. This must be confirmed
before production implementation.

## 6.5 Screen P05 --- Search

**Purpose:** Help users find relevant stories and people.

### Search input

Search should support: - Article headlines. - Article body text where
supported by the search implementation. - Author usernames. -
Categories.

### Results

Each result should show: - Headline. - Category. - Campus where
applicable. - Short excerpt. - Author. - Date. - Image where useful.

### Filters

-   Campus: All, Ozoro, Orerokpe.
-   Category.

### States

-   Initial: show a helpful search prompt or recent/popular content if
    available.
-   Loading: show result skeletons.
-   Results: display matching content.
-   No results: explain that no matches were found and suggest changing
    the query or filters.
-   Error: show retry guidance.

## 6.6 Screen P06 --- Public Author Profile

**Purpose:** Let readers discover an author's published contributions.

### Public fields

-   Username.
-   Profile image or avatar.
-   Bio.
-   Public account type, if the user chooses to display it.
-   Campus affiliation, if supplied and chosen for display.
-   Published stories.

### Privacy rules

-   Do not display email address.
-   Do not display private account information.
-   Do not infer or display verified student status before verification
    exists.
-   Users should be able to control optional profile details.

# 7. Screen Specifications --- Authentication and Member Experience

## 7.1 Screen M01 --- Registration

**Purpose:** Allow anyone to create an SVM account.

### Required fields

-   Username.
-   Email address.
-   Password.
-   Account type.
-   Terms and privacy acceptance.

### Optional field

-   Campus selection.

Account types: - SDU Student. - Graduate / Alumnus. - University
Staff. - General Community Member.

### Flow

1.  User opens Sign Up.
2.  Enters username, email and password.
3.  Selects account type.
4.  Optionally selects Ozoro or Orerokpe.
5.  Accepts terms and privacy policy.
6.  Submits registration.
7.  Completes email verification.
8.  Arrives at the member experience.

### Validation

-   Username must meet documented length and character rules.
-   Username must be unique.
-   Email must have a valid format and be unique.
-   Password must meet the configured security policy.
-   Required fields must be completed.
-   Terms and privacy acceptance must be recorded.

### Important distinction

Email verification confirms control of an email address. It does not
verify that the user is an SDU student.

Campus and account type are self-declared at launch. Student
verification is a future feature.

## 7.2 Screen M02 --- Sign In

Fields: - Email or supported login identifier. - Password.

Actions: - Sign In. - Forgot Password. - Create Account.

States: - Invalid credentials. - Account verification required. -
Temporarily rate limited. - Network or service error. - Successful
authentication.

Error messages should not reveal whether an unrelated person's email
address has an account.

## 7.3 Screen M03 --- Password Recovery

Flow: 1. User enters account email. 2. System sends a recovery message
if appropriate. 3. User follows the secure recovery link. 4. User
creates a new password. 5. User receives confirmation. 6. User returns
to sign in.

The interface should avoid exposing account existence through
distinguishable public messages.

## 7.4 Screen M04 --- Member Dashboard

**Purpose:** Give registered users a simple starting point for account
and contribution tasks.

### Required regions

-   Welcome message using username.
-   Primary Submit a Story action.
-   Submission overview.
-   Recent submission activity.
-   Saved stories shortcut.
-   Notifications preview.
-   Profile/settings access.

The dashboard should prioritise the next useful action. It should not be
dominated by decorative charts.

### Empty states

-   No submissions: explain how to submit the first story.
-   No saved stories: provide a link to browse articles.
-   No notifications: show a quiet empty state.

## 7.5 Screen M05 --- Profile and Settings

### Profile editing

Users may manage: - Username, subject to availability. - Profile
image. - Bio. - Account type and self-declared campus information, where
permitted. - Optional public profile visibility settings.

### Account settings

Provide: - Email/account information. - Password change or recovery. -
Notification preferences. - Sign out. - Account deletion request or
documented account closure process.

Private account information must never be included in public profile
responses.

## 7.6 Screen M06 --- Saved Stories

**Purpose:** Allow registered users to revisit bookmarked articles.

Each item should show: - Headline. - Category. - Campus where
applicable. - Author. - Publication date. - Remove bookmark action.

If an article is unpublished or removed, show an appropriate unavailable
state rather than a broken link.

## 7.7 Screen M07 --- Notifications

**Purpose:** Keep users informed about relevant account and submission
activity.

Notification types may include: - Submission received. - Revision
requested. - Submission approved. - Submission rejected. - Article
published. - Relevant account interactions.

Each notification should: - Have a clear message. - Include a
timestamp. - Link to the relevant destination when available. - Support
read/unread state.

Notification delivery channels and preferences are to be finalised
during implementation planning.

# 8. Screen Specifications --- Story Submission

## 8.1 Screen C01 --- Submission Entry

**Purpose:** Let registered members begin a story submission.

The entry point should be visible from: - Public navigation. - Member
dashboard. - Relevant contributor areas.

If a visitor selects Submit a Story, direct them to sign in or register
and explain that an account is required.

## 8.2 Screen C02 --- Story Editor

### Required fields

-   Headline.
-   Category.
-   Summary.
-   Story content.
-   Editorial declaration.

### Optional fields

-   Campus.
-   Cover image.
-   Supporting media.
-   Sources or references.

### Actions

-   Save Draft.
-   Preview.
-   Submit for Review.

### Form behaviour

-   Clearly label required and optional fields.
-   Validate required fields.
-   Preserve content after recoverable errors.
-   Warn users before navigating away if unsaved changes may be lost.
-   Show upload progress and failure states.
-   Provide clear content guidance without making the form intimidating.

### Editorial declaration

The contributor should confirm that the submission is accurate to the
best of their knowledge, does not knowingly infringe rights and is
suitable for editorial review.

The exact declaration wording should be approved before launch.

## 8.3 Screen C03 --- Story Preview

Show the story as it is expected to appear in the public article layout.

The preview should include: - Headline. - Summary. - Category. - Campus
label. - Cover image. - Article body. - Author username.

Preview is not publication. Make this distinction clear.

## 8.4 Screen C04 --- Submission Confirmation

After successful submission: - Confirm receipt. - Explain that editorial
review is required. - Display the current status. - Provide a link to My
Submissions. - Explain how the contributor will receive updates.

Do not imply that the story is already public.

## 8.5 Screen C05 --- My Submissions

Display submissions with: - Headline. - Category. - Submission date. -
Current status. - Last updated date. - Available next action.

Statuses: - Draft. - Submitted. - Under Review. - Revision Requested. -
Approved. - Rejected. - Published.

The status must be displayed using text and a consistent visual
treatment.

## 8.6 Screen C06 --- Submission Detail and Feedback

Show: - Submitted content. - Current status. - Editorial feedback. -
Revision history where available. - Relevant timestamps. - Available
contributor actions.

When revision is requested: - Explain what needs to change. - Allow the
contributor to edit and resubmit. - Preserve previous editorial feedback
and history.

When rejected: - Show the decision and appropriate feedback where
provided. - Do not provide an edit action unless the editorial workflow
explicitly permits resubmission.

# 9. Screen Specifications --- Editorial Dashboard

## 9.1 Screen E01 --- Editorial Overview

**Purpose:** Give editors a concise view of editorial operations.

Potential metrics: - Pending submissions. - Under-review submissions. -
Published articles. - Reported comments. - Registered members.

Primary focus: - Pending editorial work. - Recent submissions. -
Reported content. - Quick access to article management.

Avoid unnecessary charts and decorative metrics.

## 9.2 Screen E02 --- Submission Queue

Provide: - Submission list. - Search. - Status filters. - Category
filters. - Campus filters. - Submission date. - Contributor username.

Editors should be able to open a submission and understand its status
without navigating through unrelated screens.

## 9.3 Screen E03 --- Submission Review

Show: - Headline. - Summary. - Article body. - Category and campus. -
Contributor username. - Supporting media. - Sources or references. -
Submission history.

Actions: - Request Revision. - Reject. - Approve. - Edit. - Publish,
where workflow conditions permit.

### Editorial action rules

-   Require feedback when requesting revisions.
-   Require a reason or internal note for rejection according to
    editorial policy.
-   Confirm destructive actions.
-   Record who performed each action and when.
-   Prevent unauthorised role escalation.
-   Prevent publication of content that has not passed the required
    approval workflow.

The precise distinction between Approved and Published must be
implemented consistently. Approval should not automatically mean public
publication unless the editorial team explicitly selects that workflow.

## 9.4 Screen E04 --- Article Management

Editors should be able to: - View published and unpublished articles. -
Search and filter articles. - Edit article metadata and content. -
Change featured/pinned status. - Unpublish or archive content when
authorised. - View publication history.

Changes to already published stories should preserve an appropriate
audit trail.

## 9.5 Screen E05 --- Comment Moderation

Provide: - Comment list. - Report status. - Report reason. - Article
association. - Commenter identity as appropriate to permissions. - Date
and time.

Actions: - Hide. - Remove. - Restore where permitted. - Restrict or
escalate an account where authorised. - Mark a report as reviewed.

Guest email addresses must not be exposed to roles that do not need
them. Access to guest contact information should be limited and logged
where practical.

## 9.6 Screen E06 --- User Management

Administrators should be able to: - Search users. - View account
status. - View username and relevant public profile data. - Manage
roles. - Restrict or suspend accounts. - Review account reports.

Role changes must require appropriate administrator permissions and
should be auditable.

## 9.7 Screen E07 --- Categories and Campus Management

Authorised administrators should manage: - Category names and
descriptions. - Category visibility and ordering. - University
records. - Campus records. - Active/inactive status.

Avoid deleting records that are referenced by existing content. Prefer
safe deactivation or controlled migration.

## 9.8 Screen E08 --- Events and Student Businesses

Authorised editors should create and manage: - Event title, description,
date, location and media. - Business name, description, category, image
and public contact information.

The interface should clearly distinguish an editorially managed listing
from a user-submitted listing if a submission feature is introduced
later.

## 9.9 Screen E09 --- Analytics

Initial analytics may include: - Article views. - Published content
volume. - Submission volume and status. - Engagement activity. - Campus
distribution. - Popular categories.

Analytics should support editorial decisions and should not expose
unnecessary personal information.

# 10. End-to-End User Journeys

## 10.1 Journey A --- Visitor Reads and Comments

1.  Visitor opens the homepage.
2.  Visitor browses the latest feed.
3.  Visitor selects Ozoro, Orerokpe or All Campuses.
4.  Visitor opens an article.
5.  Visitor reads the story.
6.  Visitor moves to the comments section.
7.  Visitor enters username, email and comment.
8.  System validates the fields and applies abuse controls.
9.  Comment is stored and displayed or held according to the configured
    moderation policy.
10. Visitor continues browsing or shares the article.

**Success outcome:** the visitor can read and participate without
creating an account.

## 10.2 Journey B --- User Registers

1.  User opens Sign Up.
2.  User enters username, email and password.
3.  User selects an account type.
4.  User optionally selects a campus.
5.  User accepts terms and privacy policy.
6.  User submits registration.
7.  User verifies their email.
8.  User enters the member experience.

**Success outcome:** the user has an account without needing student
verification.

## 10.3 Journey C --- Student Submits a Story

1.  Registered user selects Submit a Story.
2.  User completes the submission form.
3.  User adds supporting media if needed.
4.  User saves a draft or previews the story.
5.  User submits for review.
6.  System records the submission and status.
7.  User receives confirmation.
8.  User checks My Submissions for progress.
9.  If revisions are requested, user edits and resubmits.
10. User receives publication or rejection outcome.

**Success outcome:** the contributor understands the submission process
and status at every stage.

## 10.4 Journey D --- Editor Publishes a Story

1.  Editor signs in.
2.  Editor opens the submission queue.
3.  Editor selects a submission.
4.  Editor reviews content, sources and media.
5.  Editor requests revisions, rejects or approves.
6.  Contributor is notified of the decision.
7.  Editor prepares final article metadata and presentation.
8.  Editor publishes the article.
9.  Article appears on the public website and relevant category.
10. Editorial action is recorded.

**Success outcome:** no unapproved submission bypasses editorial
control.

## 10.5 Journey E --- Moderator Handles a Report

1.  A visitor or member reports a comment.
2.  Report enters the moderation queue.
3.  Moderator reviews the comment and report reason.
4.  Moderator chooses an appropriate action.
5.  System records the moderation decision.
6.  Comment visibility updates.
7.  Any relevant account restriction is applied by an authorised role.

**Success outcome:** reported content can be reviewed and handled
consistently.

# 11. Core Interaction and State Requirements

Every interactive screen must account for the following states.

## 11.1 Loading

-   Show skeletons or progress indicators.
-   Preserve layout dimensions where possible.
-   Prevent duplicate submissions.
-   Communicate long-running operations.

## 11.2 Empty

-   Explain why no content is present.
-   Provide a useful next action.
-   Avoid treating a normal empty state as an error.

## 11.3 Error

-   Explain the problem in plain language.
-   Preserve user input where possible.
-   Provide a retry or recovery action.
-   Do not expose internal technical details.

## 11.4 Success

-   Confirm the completed action.
-   Explain what happens next where relevant.
-   Provide a path to the resulting content or task.

## 11.5 Permission Denied

-   Explain that the user does not have permission.
-   Do not reveal restricted data.
-   Provide a safe route back to an accessible area.

# 12. Responsive UX Requirements

## 12.1 Mobile

-   Prioritise reading, search and story discovery.
-   Keep primary actions reachable.
-   Use stacked layouts.
-   Avoid horizontal overflow.
-   Use touch-friendly controls.
-   Ensure forms work with mobile keyboards.
-   Keep article reading comfortable.

## 12.2 Tablet

-   Use intermediate grid layouts.
-   Allow editorial and member tasks to remain usable.
-   Adapt navigation without hiding essential actions.

## 12.3 Desktop

-   Use the editorial grid and wider content areas.
-   Keep article reading width constrained.
-   Use wider layouts for editorial queues and management tables.
-   Maintain consistent alignment and spacing.

# 13. Accessibility and Usability Requirements

-   Follow the accessibility goals in the Design System, targeting WCAG
    2.2 AA.
-   Use semantic headings and landmarks.
-   Provide visible keyboard focus.
-   Label all form fields.
-   Associate validation messages with their fields.
-   Ensure menus and dialogs are keyboard accessible.
-   Provide alternative text for meaningful images.
-   Do not communicate status by colour alone.
-   Respect reduced-motion preferences.
-   Ensure interactive controls have usable touch targets.

# 14. Privacy, Safety and Trust UX

## 14.1 Public and Private Information

Public: - Username. - User-selected profile information. - Published
articles. - Public comments.

Private: - Email address. - Authentication credentials. - Account
recovery information. - Guest commenter email. - Internal moderation
notes. - Non-public submission drafts.

## 14.2 Guest Comment Privacy

Guest email addresses must not be rendered publicly or returned in
public-facing comment queries.

Only authorised backend operations should access guest contact details
when needed for moderation or abuse prevention.

## 14.3 Editorial Transparency

Contributors should understand: - Their story is a submission, not an
automatically published article. - The editorial team may edit, request
changes or reject content. - Status changes will be communicated. -
Publication is controlled by authorised editors.

## 14.4 Reporting and Moderation

Users should have a clear way to report inappropriate content.
Moderators should receive enough context to assess the report without
exposing unnecessary private information.

# 15. UX Acceptance Criteria

The V1 UX is ready for implementation sign-off when:

1.  Public navigation provides access to all six content categories.
2.  Visitors can read published stories without registration.
3.  Campus filters support All Campuses, Ozoro and Orerokpe.
4.  Registration supports open access and optional campus selection.
5.  Public-facing account identity uses usernames.
6.  Guest comments require username and email.
7.  Guest email is never publicly displayed.
8.  Registered users can manage their profiles.
9.  Registered users can submit and track stories.
10. Submission statuses and editorial feedback are understandable.
11. Editors can review and publish through a controlled workflow.
12. Moderators can review reported comments.
13. Restricted dashboard routes enforce role permissions.
14. All core screens have loading, empty, error and success states where
    applicable.
15. The core journeys work on mobile and desktop.
16. Accessibility requirements are included in implementation and
    testing.

# 16. Open UX and Product Decisions

The following items require confirmation before or during
implementation:

1.  Whether guest and registered comments publish immediately or enter
    moderation first.
2.  Whether comment replies and threaded discussions are included in V1.
3.  Exact submission text and media size limits.
4.  Whether article scheduling is included in the first release.
5.  Whether users can edit comments after posting.
6.  Notification delivery channels.
7.  Account deletion and content-retention behaviour.
8.  Exact public profile visibility controls.
9.  Whether event and business listings are editor-created only at
    launch.

These decisions should be resolved before the affected feature is
implemented.

# 17. Implementation Handoff Notes

-   Use the PRD as the functional scope reference.
-   Use the Design System as the visual and component reference.
-   Use this document for screen structure, interaction and journey
    behaviour.
-   Build shared components for repeated patterns.
-   Implement access rules in Firebase security rules and trusted
    backend logic.
-   Keep public data queries separate from private account and
    moderation data.
-   Test each role independently.
-   Test both campus filters and content with no campus association.
-   Test guest comments without exposing guest email.
-   Test the full submission-to-publication lifecycle.
-   Do not invent unresolved product behaviour; confirm open decisions
    before implementation.

------------------------------------------------------------------------

**End of Document --- Student Voice Media UX Specification v1.0**
