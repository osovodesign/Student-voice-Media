# Student Voice Media --- Database Schema

**Document version:** 1.0\
**Status:** Proposed implementation schema\
**Product:** Student Voice Media (SVM)\
**Initial institution:** Southern Delta University (SDU), Delta State,
Nigeria\
**Initial campuses:** Ozoro and Orerokpe\
**Primary database:** Cloud Firestore

------------------------------------------------------------------------

## 1. Purpose

This document defines the proposed Firestore data model for Student
Voice Media (SVM). It describes the collections, document fields,
relationships, access boundaries, indexes and lifecycle rules required
to support the public media website, member experience and editorial
dashboard.

The schema is designed for the initial SDU launch while allowing
additional universities and campuses to be added later.

This is a proposed schema. Field names and exact implementation details
may be refined during development. Decisions that remain open in the
product requirements---such as comment moderation policy, upload limits
and retention periods---are marked as configurable or unresolved rather
than treated as settled.

## 2. Data modelling principles

1.  Use stable document IDs for relationships; do not use display names
    as foreign keys.
2.  Include `universityId` on institution-owned content and operational
    records.
3.  Include `campusId` when content or a profile is associated with a
    particular campus. Campus association may be absent where it is not
    applicable.
4.  Separate public profile data from private account information.
5.  Keep guest-comment email addresses and abuse metadata in a private
    collection.
6.  Separate contributor submissions from public article records.
7.  Enforce editorial status transitions through trusted backend
    operations.
8.  Use Firestore timestamps for time fields.
9.  Avoid unbounded arrays for comments, likes, bookmarks, notifications
    or audit events.
10. Use deterministic IDs where uniqueness is required, such as one like
    per user per article.
11. Denormalise carefully for read performance, while retaining stable
    source identifiers.
12. Scope reads and writes by role and institution.
13. Treat client-side validation as a usability feature; enforce
    important validation on the backend and in security rules.
14. Define deletion, archival and retention behaviour before production
    launch.

## 3. Collection overview

  ----------------------------------------------------------------------------
  Collection                   Document ID             Purpose
  ---------------------------- ----------------------- -----------------------
  `universities`               Auto ID or stable slug  Institution records
                               ID                      

  `campuses`                   Auto ID or stable slug  Campus records
                               ID                      belonging to an
                                                       institution

  `categories`                 Stable category ID      Editorial content
                                                       categories

  `publicProfiles`             Firebase Auth UID       Public user profile

  `privateUsers`               Firebase Auth UID       Private account and
                                                       security information

  `userRoles`                  Firebase Auth UID       Trusted role and
                                                       institution-scoped
                                                       permissions

  `correspondentAssignments`   Auto ID                 Campus correspondent
                                                       assignments

  `articles`                   Auto ID                 Article records managed
                                                       by editors

  `submissions`                Auto ID                 Contributor drafts and
                                                       editorial submissions

  `submissionHistory`          Auto ID                 Submission status and
                                                       editorial history

  `comments`                   Auto ID                 Publicly displayable
                                                       article comments

  `guestCommentPrivate`        Comment ID              Private guest-comment
                                                       contact data

  `likes`                      Composite deterministic Article likes
                               ID                      

  `bookmarks`                  Composite deterministic User bookmarks
                               ID                      

  `events`                     Auto ID                 Approved event listings

  `businesses`                 Auto ID                 Student business
                                                       listings

  `notifications`              Auto ID                 User notifications

  `reports`                    Auto ID                 Reports about content
                                                       or comments

  `editorialAuditLogs`         Auto ID                 Privileged editorial
                                                       and admin actions

  `appConfig`                  Stable config key       Restricted application
                                                       configuration
  ----------------------------------------------------------------------------

Firestore does not enforce relational foreign keys. The application and
trusted backend must validate referenced IDs and institution
relationships.

## 4. Institution and campus collections

### 4.1 `universities/{universityId}`

Represents an institution supported by SVM.

  Field           Type          Required Description
  --------------- ----------- ---------- ----------------------------------
  `name`          string             Yes Official institution name
  `slug`          string             Yes URL-safe unique identifier
  `shortName`     string              No Common abbreviation
  `description`   string              No Short institution description
  `logoPath`      string              No Storage path to institution logo
  `status`        string             Yes `active` or `inactive`
  `createdAt`     timestamp          Yes Creation time
  `updatedAt`     timestamp          Yes Last update

Initial record: - Name: Southern Delta University - Short name: SDU -
Slug: `southern-delta-university` - Status: `active`

### 4.2 `campuses/{campusId}`

Represents a campus belonging to one university.

  Field             Type          Required Description
  ----------------- ----------- ---------- -------------------------------
  `universityId`    string             Yes Parent university document ID
  `name`            string             Yes Campus display name
  `slug`            string             Yes URL-safe campus identifier
  `locationLabel`   string              No Human-readable location
  `description`     string              No Optional campus description
  `status`          string             Yes `active` or `inactive`
  `createdAt`       timestamp          Yes Creation time
  `updatedAt`       timestamp          Yes Last update

Initial campus records: - Ozoro - Orerokpe

Both campus documents must reference the same SDU `universityId`.

### 4.3 `categories/{categoryId}`

Defines the editorial categories used to organise stories.

Suggested initial categories: - `campus-news` - `interviews-podcasts` -
`student-opinions` - `entertainment-lifestyle` - `events-publicity` -
`student-businesses`

  Field           Type          Required Description
  --------------- ----------- ---------- ------------------------
  `name`          string             Yes Category display name
  `slug`          string             Yes Stable URL slug
  `description`   string              No Category description
  `sortOrder`     number             Yes Display order
  `status`        string             Yes `active` or `inactive`
  `createdAt`     timestamp          Yes Creation time
  `updatedAt`     timestamp          Yes Last update

Do not delete a category that is referenced by existing content.
Deactivate it or migrate references through an explicit administrative
process.

## 5. User, profile and permission collections

### 5.1 `publicProfiles/{uid}`

Stores fields safe for public profile display. The document ID must
equal the Firebase Authentication UID.

  ----------------------------------------------------------------------------------
  Field                 Type                          Required Description
  --------------------- ---------------- --------------------- ---------------------
  `uid`                 string                             Yes Firebase Auth UID

  `username`            string                             Yes Unique public
                                                               username

  `usernameLower`       string                             Yes Normalised username
                                                               for lookup

  `displayName`         string                              No Optional public
                                                               display name

  `avatarPath`          string                              No Storage path to
                                                               profile image

  `bio`                 string                              No Public biography

  `accountType`         string                             Yes `sdu_student`,
                                                               `graduate_alumnus`,
                                                               `university_staff`,
                                                               `general_community`

  `universityId`        string                              No Optional institution
                                                               association

  `campusId`            string                              No Optional campus
                                                               association

  `profileVisibility`   string                             Yes Proposed values:
                                                               `public`, `limited`

  `createdAt`           timestamp                          Yes Creation time

  `updatedAt`           timestamp                          Yes Last update
  ----------------------------------------------------------------------------------

Rules: - Never store the user's email in this collection. - Username
uniqueness must be enforced by a trusted transaction or a dedicated
username-claim collection. - Account type and campus association are
self-declared at launch. - A selected campus does not prove student
status. - Public profile visibility controls require a defined product
policy before implementation.

### 5.2 Username uniqueness

Recommended additional collection: `usernames/{usernameLower}`.

  Field         Type          Required Description
  ------------- ----------- ---------- -------------
  `uid`         string             Yes Owner UID
  `createdAt`   timestamp          Yes Claim time

Create or change username claims through a trusted transaction: 1.
Normalise the requested username. 2. Validate allowed characters and
length. 3. Check that the username claim does not exist. 4. Create the
claim and update the profile atomically. 5. Release the previous claim
only after the new claim succeeds.

The final username character rules and reserved-name list must be
defined during implementation.

### 5.3 `privateUsers/{uid}`

Stores private account data. Access is restricted to the account owner
and trusted backend operations.

  ------------------------------------------------------------------------------------
  Field                   Type                          Required Description
  ----------------------- ---------------- --------------------- ---------------------
  `uid`                   string                             Yes Firebase Auth UID

  `email`                 string                             Yes Private account email

  `emailVerified`         boolean                            Yes Authentication email
                                                                 verification state

  `accountStatus`         string                             Yes `active`,
                                                                 `suspended`,
                                                                 `pending_deletion`,
                                                                 `deleted`

  `createdAt`             timestamp                          Yes Account creation

  `updatedAt`             timestamp                          Yes Last update

  `lastLoginAt`           timestamp                           No Last recorded login

  `deletionRequestedAt`   timestamp                           No Account deletion
                                                                 request time
  ------------------------------------------------------------------------------------

Do not expose this collection through public profile queries or general
editorial screens. Editors should not need access to account email for
ordinary story review.

### 5.4 `userRoles/{uid}`

Stores trusted permissions. Do not permit clients to create or update
this collection.

  ----------------------------------------------------------------------------
  Field                Type                          Required Description
  -------------------- ---------------- --------------------- ----------------
  `uid`                string                             Yes User UID

  `roles`              array of strings                   Yes Assigned role
                                                              names

  `universityScopes`   array of strings                    No University IDs
                                                              within which
                                                              permissions
                                                              apply

  `globalAdmin`        boolean                            Yes Whether the user
                                                              has
                                                              platform-wide
                                                              admin permission

  `updatedBy`          string                             Yes Admin UID that
                                                              last changed
                                                              permissions

  `updatedAt`          timestamp                          Yes Last change
  ----------------------------------------------------------------------------

Suggested role names: - `member` - `contributor` - `correspondent` -
`editor` - `admin`

Use custom claims only where useful for authentication-time checks.
Because custom claims can become stale until token refresh, privileged
operations should also validate current role records server-side.

### 5.5 `correspondentAssignments/{assignmentId}`

  Field            Type          Required Description
  ---------------- ----------- ---------- -----------------------------
  `uid`            string             Yes Correspondent UID
  `universityId`   string             Yes Institution scope
  `campusId`       string             Yes Assigned campus
  `status`         string             Yes `active`, `paused`, `ended`
  `assignedBy`     string             Yes Admin/editor UID
  `assignedAt`     timestamp          Yes Assignment time
  `endedAt`        timestamp           No End time

A correspondent may have more than one assignment if authorised.
Validate the assignment when accepting campus-specific reports or
submissions.

## 6. Article collection

### 6.1 `articles/{articleId}`

Stores the editorial article record. Only authorised editorial
operations can publish or change protected publication fields.

  ----------------------------------------------------------------------------------
  Field                      Type                          Required Description
  -------------------------- ---------------- --------------------- ----------------
  `universityId`             string                             Yes Institution
                                                                    owning the story

  `campusId`                 string                              No Campus
                                                                    association

  `title`                    string                             Yes Published
                                                                    headline

  `slug`                     string                             Yes URL-safe article
                                                                    identifier

  `summary`                  string                             Yes Short article
                                                                    summary

  `body`                     string or                          Yes Article content
                             structured                             
                             content                                

  `categoryId`               string                             Yes Category
                                                                    document ID

  `authorUid`                string                             Yes Original
                                                                    contributor UID

  `authorUsernameSnapshot`   string                             Yes Username at
                                                                    publication time

  `editorUid`                string                              No Editor
                                                                    responsible for
                                                                    publication

  `coverImagePath`           string                              No Approved cover
                                                                    image storage
                                                                    path

  `media`                    array of objects                    No Approved
                                                                    supporting media
                                                                    references

  `status`                   string                             Yes `draft`,
                                                                    `published`,
                                                                    `archived`,
                                                                    `unpublished`

  `featured`                 boolean                            Yes Whether featured

  `pinned`                   boolean                            Yes Whether pinned

  `publishedAt`              timestamp                           No Publication time

  `scheduledAt`              timestamp                           No Optional
                                                                    scheduled time
                                                                    if feature is
                                                                    implemented

  `createdAt`                timestamp                          Yes Creation time

  `updatedAt`                timestamp                          Yes Last update

  `viewCount`                number                              No Approximate
                                                                    aggregated views

  `likeCount`                number                              No Approximate
                                                                    aggregated likes

  `commentCount`             number                              No Approximate
                                                                    aggregated
                                                                    comments
  ----------------------------------------------------------------------------------

Use stable article IDs and unique slugs within the relevant URL scope.
Decide whether slugs are globally unique or unique per university before
implementing route resolution.

### 6.2 Article media object

Each `media` item may contain:

  Field           Type     Description
  --------------- -------- ---------------------------------------
  `type`          string   `image`, `video`, `audio`, `document`
  `storagePath`   string   Storage object path
  `caption`       string   Optional media caption
  `altText`       string   Required for meaningful images
  `sortOrder`     number   Display order
  `mimeType`      string   Verified media type

Do not trust a client-supplied MIME type alone. Validate uploaded file
contents and metadata on the backend where possible.

## 7. Submission and editorial history collections

### 7.1 `submissions/{submissionId}`

A submission represents a contributor's proposed story. It is not
automatically a public article.

  ----------------------------------------------------------------------------------------
  Field                      Type                          Required Description
  -------------------------- ---------------- --------------------- ----------------------
  `universityId`             string                             Yes Institution scope

  `campusId`                 string                              No Campus association

  `authorUid`                string                             Yes Contributor UID

  `authorUsernameSnapshot`   string                             Yes Username at submission
                                                                    time

  `title`                    string                             Yes Proposed headline

  `summary`                  string                             Yes Contributor summary

  `body`                     string or                          Yes Submitted story
                             structured                             
                             content                                

  `categoryId`               string                             Yes Proposed category

  `coverImagePath`           string                              No Uploaded cover image
                                                                    path

  `media`                    array of objects                    No Supporting uploads

  `sources`                  array of objects                    No Contributor-provided
                                                                    references

  `status`                   string                             Yes Workflow status

  `assignedEditorUid`        string                              No Assigned editor

  `editorFeedback`           string                              No Latest feedback
                                                                    visible to contributor

  `rejectionReason`          string                              No Contributor-visible
                                                                    rejection reason, if
                                                                    policy requires

  `linkedArticleId`          string                              No Resulting article ID

  `createdAt`                timestamp                          Yes Draft creation

  `updatedAt`                timestamp                          Yes Last update

  `submittedAt`              timestamp                           No Latest submission time

  `reviewStartedAt`          timestamp                           No Review start

  `approvedAt`               timestamp                           No Approval time

  `publishedAt`              timestamp                           No Publication time
  ----------------------------------------------------------------------------------------

Suggested status values: - `draft` - `submitted` - `under_review` -
`revision_requested` - `approved` - `rejected` - `published`

The backend must validate every transition. For example, a contributor
cannot change a record directly from `submitted` to `published`.

### 7.2 `submissionHistory/{historyId}`

Stores a history event for a submission.

  Field            Type          Required Description
  ---------------- ----------- ---------- ---------------------------------
  `submissionId`   string             Yes Submission reference
  `universityId`   string             Yes Institution scope
  `actorUid`       string             Yes User or system actor
  `action`         string             Yes Event name
  `fromStatus`     string              No Previous status
  `toStatus`       string              No New status
  `feedback`       string              No Feedback visible to contributor
  `internalNote`   string              No Restricted editorial note
  `createdAt`      timestamp          Yes Event time

Do not expose internal editorial notes to contributors or public users.
Access to history should be scoped to the contributor for their own
submissions and authorised editorial roles.

### 7.3 Suggested workflow transitions

  Current status         Allowed next status           Actor
  ---------------------- ----------------------------- -------------------------
  `draft`                `submitted`                   Contributor
  `submitted`            `under_review`                Editor
  `under_review`         `revision_requested`          Editor
  `revision_requested`   `submitted`                   Contributor
  `under_review`         `approved`                    Editor
  `under_review`         `rejected`                    Editor
  `approved`             `published`                   Editor
  `published`            `archived` or `unpublished`   Authorised editor/admin

Any additional transition must be explicitly designed and tested.

## 8. Comment and moderation collections

### 8.1 `comments/{commentId}`

Stores the public-facing comment content and moderation state.

  Field            Type          Required Description
  ---------------- ----------- ---------- -------------------------------------------
  `articleId`      string             Yes Article being discussed
  `universityId`   string             Yes Institution scope
  `authorType`     string             Yes `registered` or `guest`
  `authorUid`      string              No Registered user UID
  `displayName`    string             Yes Public username/display name
  `body`           string             Yes Comment text
  `status`         string             Yes `pending`, `visible`, `hidden`, `removed`
  `createdAt`      timestamp          Yes Creation time
  `updatedAt`      timestamp           No Last edit time
  `editedAt`       timestamp           No Edit time, if editing is supported
  `moderatedBy`    string              No Moderator UID
  `moderatedAt`    timestamp           No Moderation time

The actual comment publication policy remains open. The schema supports
a pending state, but whether all comments or only selected classes of
comments enter moderation must be decided.

### 8.2 `guestCommentPrivate/{commentId}`

Stores private guest-comment information separately from the public
comment.

  --------------------------------------------------------------------------
  Field              Type                          Required Description
  ------------------ ---------------- --------------------- ----------------
  `commentId`        string                             Yes Matching comment
                                                            ID

  `email`            string                             Yes Guest email,
                                                            private

  `createdAt`        timestamp                          Yes Record creation

  `abuseMetadata`    map                                 No Restricted
                                                            anti-abuse
                                                            metadata

  `retentionUntil`   timestamp                           No Retention expiry
                                                            if policy is
                                                            defined
  --------------------------------------------------------------------------

This collection must not be publicly readable. Ordinary editors should
not need access to guest email addresses for routine comment moderation.
Restrict access to specifically authorised backend operations and
designated administrators where necessary.

### 8.3 `reports/{reportId}`

Stores reports about articles, comments or other supported content.

  --------------------------------------------------------------------------
  Field              Type                          Required Description
  ------------------ ---------------- --------------------- ----------------
  `targetType`       string                             Yes `article`,
                                                            `comment`,
                                                            `profile`, or
                                                            approved target
                                                            type

  `targetId`         string                             Yes Target document
                                                            ID

  `universityId`     string                             Yes Institution
                                                            scope

  `reporterUid`      string                              No Registered
                                                            reporter UID

  `reporterType`     string                             Yes `registered` or
                                                            `guest`

  `reason`           string                             Yes Selected report
                                                            reason

  `details`          string                              No Optional
                                                            explanation

  `status`           string                             Yes `open`,
                                                            `reviewing`,
                                                            `actioned`,
                                                            `dismissed`

  `assignedTo`       string                              No Moderator UID

  `createdAt`        timestamp                          Yes Report time

  `resolvedAt`       timestamp                           No Resolution time

  `resolutionNote`   string                              No Restricted
                                                            moderator note
  --------------------------------------------------------------------------

Prevent duplicate or abusive reporting through rate limits and backend
validation.

## 9. Engagement collections

### 9.1 `likes/{uid_articleId}`

Use a deterministic document ID formed from the user UID and article ID,
with a safe encoding strategy.

  Field            Type          Required Description
  ---------------- ----------- ---------- -------------------
  `uid`            string             Yes User UID
  `articleId`      string             Yes Article ID
  `universityId`   string             Yes Institution scope
  `createdAt`      timestamp          Yes Like time

A user may have only one active like per article. The backend or
transaction logic must maintain this uniqueness.

### 9.2 `bookmarks/{uid_articleId}`

  Field            Type          Required Description
  ---------------- ----------- ---------- -------------------
  `uid`            string             Yes User UID
  `articleId`      string             Yes Article ID
  `universityId`   string             Yes Institution scope
  `createdAt`      timestamp          Yes Bookmark time

Bookmarks are private to the account owner. Public users must not be
able to query another user's saved stories.

### 9.3 Counters

`viewCount`, `likeCount` and `commentCount` on article documents are
approximate aggregates for display and sorting.

Do not allow clients to directly increment trusted counters. Use backend
transactions, event processing or another controlled aggregation
approach. For high-volume view tracking, avoid writing every view
directly to the same article document; use an aggregation design that
avoids hot-document contention.

## 10. Events and student business collections

### 10.1 `events/{eventId}`

  --------------------------------------------------------------------------
  Field              Type                          Required Description
  ------------------ ---------------- --------------------- ----------------
  `universityId`     string                             Yes Institution
                                                            scope

  `campusId`         string                              No Campus
                                                            association

  `title`            string                             Yes Event title

  `slug`             string                             Yes URL identifier

  `summary`          string                             Yes Event summary

  `description`      string                              No Full event
                                                            information

  `organiserName`    string                              No Organiser
                                                            display name

  `venue`            string                              No Venue

  `startAt`          timestamp                          Yes Start time

  `endAt`            timestamp                           No End time

  `coverImagePath`   string                              No Event image

  `contactDetails`   map                                 No Approved public
                                                            contact
                                                            information

  `status`           string                             Yes `draft`,
                                                            `pending`,
                                                            `published`,
                                                            `cancelled`,
                                                            `archived`

  `createdBy`        string                             Yes Creator UID

  `approvedBy`       string                              No Approving editor
                                                            UID

  `createdAt`        timestamp                          Yes Creation time

  `updatedAt`        timestamp                          Yes Last update
  --------------------------------------------------------------------------

Whether event listings are editor-created only or can be submitted by
members is still an open product decision. If member submissions are
allowed, use a review workflow before public listing.

### 10.2 `businesses/{businessId}`

  -------------------------------------------------------------------------
  Field             Type                          Required Description
  ----------------- ---------------- --------------------- ----------------
  `universityId`    string                             Yes Institution
                                                           scope

  `campusId`        string                              No Campus
                                                           association

  `ownerUid`        string                              No Registered owner
                                                           UID, if
                                                           applicable

  `name`            string                             Yes Business name

  `slug`            string                             Yes URL identifier

  `description`     string                             Yes Public business
                                                           description

  `category`        string                              No Business
                                                           category

  `logoPath`        string                              No Logo storage
                                                           path

  `imagePaths`      array of strings                    No Approved image
                                                           paths

  `publicContact`   map                                 No Approved public
                                                           contact details

  `status`          string                             Yes `draft`,
                                                           `pending`,
                                                           `published`,
                                                           `rejected`,
                                                           `archived`

  `createdBy`       string                             Yes Creator UID

  `approvedBy`      string                              No Approving editor
                                                           UID

  `createdAt`       timestamp                          Yes Creation time

  `updatedAt`       timestamp                          Yes Last update
  -------------------------------------------------------------------------

Avoid collecting unnecessary personal contact details. Only explicitly
approved business contact fields should be public.

## 11. Notifications

### 11.1 `notifications/{notificationId}`

  ----------------------------------------------------------------------------
  Field                Type                          Required Description
  -------------------- ---------------- --------------------- ----------------
  `uid`                string                             Yes Recipient UID

  `universityId`       string                              No Institution
                                                              context

  `type`               string                             Yes Notification
                                                              type

  `title`              string                             Yes Short
                                                              notification
                                                              title

  `message`            string                             Yes Notification
                                                              body

  `targetType`         string                              No Related record
                                                              type

  `targetId`           string                              No Related record
                                                              ID

  `readAt`             timestamp                           No Read time

  `createdAt`          timestamp                          Yes Creation time

  `deliveryChannels`   array of strings                    No Channels
                                                              selected for
                                                              delivery

  `deliveryStatus`     map                                 No Delivery
                                                              results, if
                                                              external
                                                              channels are
                                                              implemented
  ----------------------------------------------------------------------------

Suggested types: - `submission_received` - `revision_requested` -
`submission_approved` - `submission_rejected` - `story_published` -
`account_activity`

Notifications should be created by trusted backend operations. A user
may update their own read state, but must not be able to create
arbitrary notifications for another user.

## 12. Editorial audit logs

### 12.1 `editorialAuditLogs/{logId}`

  Field                 Type          Required Description
  --------------------- ----------- ---------- ----------------------------
  `actorUid`            string             Yes User or service actor
  `actorRoleSnapshot`   string              No Role at time of action
  `universityId`        string              No Institution scope
  `action`              string             Yes Action identifier
  `targetType`          string             Yes Target record type
  `targetId`            string             Yes Target record ID
  `previousState`       map                 No Safe relevant prior values
  `newState`            map                 No Safe relevant new values
  `reason`              string              No Reason or editorial note
  `createdAt`           timestamp          Yes Action time

Do not copy passwords, authentication tokens, guest email addresses or
other unnecessary private information into audit logs. Ordinary clients
must not update or delete audit records.

## 13. Application configuration

### 13.1 `appConfig/{configId}`

Use this collection only for configuration that must be stored in
Firestore and can be safely controlled by administrators.

Possible records: - `publicSettings` - `contentLimits` -
`featureFlags` - `maintenanceMode`

Do not store secrets, API private keys, service-account credentials or
payment credentials in Firestore configuration documents that the client
can read.

Use environment variables or a secure secret manager for sensitive
configuration.

## 14. Storage path schema

Suggested Firebase Storage structure:

``` text
user-avatars/
  {uid}/
    {fileName}

submission-media/
  {uid}/
    {submissionId}/
      {fileName}

articles/
  {articleId}/
    {fileName}

event-media/
  {eventId}/
    {fileName}

business-media/
  {businessId}/
    {fileName}
```

Storage rules must validate: - Authentication state. - Ownership or
editorial permission. - Institution and record association where
applicable. - Allowed content types. - Maximum file size. - Upload path
and operation. - Whether the associated content is still in an
upload-eligible state.

Exact size and format limits remain to be decided. Unreviewed submission
media must not be publicly accessible by default.

## 15. Access control matrix

This is a high-level guide. The actual rules must be implemented and
tested against the final schema.

  --------------------------------------------------------------------------------------------
  Data          Public      Account owner Contributor          Editor        Admin
                visitor                                                      
  ------------- ----------- ------------- -------------------- ------------- -----------------
  Published     Read        Read          Read                 Read/manage   Read/manage
  articles                                                                   

  Unpublished   No          No, unless    No                   Read/manage   Read/manage
  articles                  explicitly                                       
                            authorised                                       

  Public        Read        Read/update   Same                 Read          Manage as
  profiles      permitted   own permitted                      permitted     authorised
                fields      fields                             fields        

  Private user  No          Read limited  Same                 No routine    Restricted
  record                    own fields                         access        operational
                                                                             access

  Own           No          No unless     Read/create/update   Read/review   Read/manage
  submissions               contributor   permitted states                   
                            permission                                       

  Other users'  No          No            No                   Read/review   Read/manage
  submissions                                                  in scope      

  Comments      Read        Read visible  Same                 Moderate in   Moderate/manage
                visible     comments                           scope         
                comments                                                     

  Guest email   No          No            No                   No routine    Restricted
  records                                                      access        backend/admin
                                                                             access

  Likes         No private  Manage own    Manage own           No ordinary   Restricted
                list                                           access        

  Bookmarks     No          Manage own    Manage own           No ordinary   Restricted
                                                               access        

  User roles    No          No            No                   No            Manage through
                                                                             trusted backend

  Audit logs    No          No            Own submission       Read relevant Read authorised
                                          history only         editorial     logs
                                                               history       
  --------------------------------------------------------------------------------------------

Security rules must be more precise than this summary. In particular,
role checks must include institution scope.

## 16. Firestore security rule requirements

### 16.1 General requirements

-   Start with deny-by-default rules.
-   Validate authentication before protected reads and writes.
-   Check that a user is acting on their own UID for private records.
-   Check role and institution scope for editorial actions.
-   Prevent clients from changing protected fields such as roles,
    publication timestamps and audit data.
-   Validate required fields, types and allowed values.
-   Prevent arbitrary extra fields where practical.
-   Ensure public article reads are limited to published records.
-   Ensure public profile reads expose only the intended fields.
-   Keep guest private data inaccessible to public clients.
-   Use trusted backend operations for publication, role changes and
    other privileged transitions.

### 16.2 Backend-only operations

The following should be backend-controlled: - Role assignment and role
changes. - Article publication and unpublishing. - Editorial status
transitions. - Moderation actions. - Audit log creation. - Username
claim creation and transfer. - Trusted counter updates. - Notification
creation. - Account deletion and retention processing. - Scheduled
publication, if implemented.

### 16.3 Emulator testing

Use the Firebase Emulator Suite to test: - Anonymous visitor access. -
Registered member access. - Contributor access to own submissions. -
Contributor denial when attempting to publish. - Editor access within
the correct institution. - Editor denial outside assigned institution
scope. - Admin role management. - Private profile and guest email
isolation. - Storage upload and read restrictions.

Never treat a hidden button or frontend route guard as proof of access
control.

## 17. Recommended indexes and query patterns

Firestore composite indexes should be created from actual query
requirements. The following are likely candidates.

  -----------------------------------------------------------------------
  Collection              Query pattern           Candidate index fields
  ----------------------- ----------------------- -----------------------
  `articles`              Latest published        `universityId`,
                          stories by institution  `status`, `publishedAt`
                                                  descending

  `articles`              Latest stories by       `universityId`,
                          campus                  `campusId`, `status`,
                                                  `publishedAt`
                                                  descending

  `articles`              Category feed           `universityId`,
                                                  `categoryId`, `status`,
                                                  `publishedAt`
                                                  descending

  `articles`              Featured stories        `universityId`,
                                                  `featured`, `status`,
                                                  `publishedAt`
                                                  descending

  `articles`              Pinned stories          `universityId`,
                                                  `pinned`, `status`,
                                                  `publishedAt`
                                                  descending

  `submissions`           Contributor's           `authorUid`,
                          submissions             `updatedAt` descending

  `submissions`           Editorial queue         `universityId`,
                                                  `status`, `submittedAt`
                                                  ascending

  `submissions`           Queue by campus         `universityId`,
                                                  `campusId`, `status`,
                                                  `submittedAt` ascending

  `comments`              Visible comments for    `articleId`, `status`,
                          article                 `createdAt` ascending

  `reports`               Open moderation reports `universityId`,
                                                  `status`, `createdAt`
                                                  ascending

  `notifications`         User notifications      `uid`, `createdAt`
                                                  descending

  `bookmarks`             User's saved stories    `uid`, `createdAt`
                                                  descending

  `events`                Published upcoming      `universityId`,
                          events                  `status`, `startAt`
                                                  ascending
  -----------------------------------------------------------------------

Firestore may prompt for additional indexes when queries are introduced.
Add index definitions to version control and deploy them with the
application.

### 17.1 Search limitation

Firestore is not a general full-text search engine. The initial schema
can support structured filters and basic lookup patterns, but full-text
search, typo tolerance and relevance ranking may require a dedicated
search service. Do not promise full-text search solely on the basis of
these indexes.

## 18. Data validation and constraints

Define shared validation schemas for frontend forms and trusted backend
operations.

Examples: - Username: normalised, unique, allowed character set and
length. - Article title: required and within configured length. -
Summary: required and within configured length. - Body: required and
within configured content limits. - Category: must reference an active
category. - Campus: if present, must belong to the selected
university. - Author: must match the authenticated UID for
contributor-created submissions. - Status: must be one of the defined
enum values. - Media: must reference an allowed storage path and
validated file. - Comment: must satisfy configured length and abuse
controls. - Dates: must be valid Firestore timestamps and follow logical
ordering.

Exact character limits, media limits and accepted content formats are
product decisions that must be finalised before enforcement.

## 19. Deletion, archival and retention

The product must decide: - Whether users can request account deletion
directly. - Whether published stories remain after an author account is
deleted. - Whether a profile is anonymised or removed. - How long
guest-comment emails are retained. - How long rejected submissions and
editorial notes are retained. - Whether reports and audit logs have a
fixed retention period. - How uploaded media is removed when no longer
needed.

Recommended design approach: - Prefer deactivation or archival for
records referenced by published content. - Avoid hard-deleting articles
that are part of editorial history without an approved retention
process. - Process account deletion through a trusted backend
workflow. - Remove or anonymise personal data according to the approved
policy. - Preserve only the minimum audit information required for
legitimate operational and accountability purposes.

Do not implement an irreversible deletion cascade until the
data-retention policy has been approved.

## 20. Example document relationships

``` mermaid
flowchart TD
    U[universities] --> C[campuses]
    U --> A[articles]
    U --> S[submissions]
    U --> E[events]
    U --> B[businesses]

    P[publicProfiles] --> S
    P --> L[likes]
    P --> BM[bookmarks]
    P --> N[notifications]

    S --> SH[submissionHistory]
    S --> A

    A --> CM[comments]
    CM --> G[guestCommentPrivate]
    A --> L
    A --> BM
    A --> R[reports]

    R --> AL[editorialAuditLogs]
    S --> AL
    A --> AL
```

The diagram illustrates logical relationships, not Firestore-enforced
foreign keys.

## 21. Implementation sequence

### Phase 1 --- Core identity and institution data

1.  Create `universities`.
2.  Create `campuses`.
3.  Create `categories`.
4.  Configure Firebase Authentication.
5.  Create `publicProfiles`, `privateUsers`, `userRoles` and username
    claims.
6.  Implement and test account privacy rules.

### Phase 2 --- Content and editorial workflow

1.  Create `submissions`.
2.  Create `submissionHistory`.
3.  Create `articles`.
4.  Implement backend status transitions.
5.  Implement article publication and audit logging.
6.  Add the required feed indexes.

### Phase 3 --- Community and moderation

1.  Create `comments`.
2.  Create `guestCommentPrivate`.
3.  Create `reports`.
4.  Implement the agreed comment publication policy.
5.  Add moderation actions and audit history.

### Phase 4 --- Engagement and additional content

1.  Create `likes` and `bookmarks`.
2.  Create `notifications`.
3.  Add `events` and `businesses` when their submission and approval
    policies are confirmed.
4.  Add counters and analytics through trusted aggregation.

### Phase 5 --- Production hardening

1.  Complete security-rule tests.
2.  Confirm data retention and deletion behaviour.
3.  Confirm file limits and Storage rules.
4.  Review indexes and query performance.
5.  Verify backups and recovery.
6.  Conduct privacy and access-control review.

## 22. Open schema decisions

  Decision                                                 Status
  -------------------------------------------------------- ----------
  Final username format and reserved words                 TBD
  Whether article slugs are global or institution-scoped   TBD
  Exact article body storage format                        TBD
  Comment immediate publication vs moderation queue        Open
  Guest-comment verification and abuse controls            Open
  Comment editing and reply/thread structure               Open
  Media file types, sizes and dimensions                   TBD
  Event listing submission permissions                     Open
  Student business listing submission permissions          Open
  Account deletion and retention policy                    Open
  Notification channels and delivery provider              Open
  Search service for full-text search                      Deferred
  Scheduled article publication in V1                      Open

## 23. Database readiness checklist

-   [ ] SDU university record created.
-   [ ] Ozoro and Orerokpe campus records created under SDU.
-   [ ] Category records created with stable IDs.
-   [ ] Public and private user data are separated.
-   [ ] Username uniqueness is transactionally enforced.
-   [ ] Role records cannot be changed by clients.
-   [ ] Correspondent assignments are explicit and scoped.
-   [ ] Article and submission records are separate.
-   [ ] Submission status transitions are backend-enforced.
-   [ ] Publication actions create audit records.
-   [ ] Guest-comment email is stored privately.
-   [ ] Likes and bookmarks have uniqueness protection.
-   [ ] Public queries return only approved public content.
-   [ ] Institution and campus references are validated.
-   [ ] Storage paths and permissions are defined.
-   [ ] Required composite indexes are deployed.
-   [ ] Security rules are tested in the Firebase Emulator Suite.
-   [ ] Retention and deletion policies are approved.
-   [ ] Backups and recovery procedures are documented.

------------------------------------------------------------------------

**End of document --- Student Voice Media Database Schema v1.0**
