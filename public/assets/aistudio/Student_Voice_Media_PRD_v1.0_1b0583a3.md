# STUDENT VOICE MEDIA

## Product Requirements Document (PRD)

**Document version:** 1.0\
**Product:** Student Voice Media (SVM)\
**Tagline:** Your Campus. Your Stories. Your Voice.\
**Launch institution:** Southern Delta University (SDU), Delta State,
Nigeria\
**Launch campuses:** Ozoro and Orerokpe\
**Document status:** Initial V1 specification

------------------------------------------------------------------------

# 1. Product Overview

## 1.1 Introduction

Student Voice Media (SVM) is a digital campus media and student
community platform designed to connect students, graduates, university
staff and the wider community through news, conversations, interviews,
student stories and campus-related information.

The platform will initially serve Southern Delta University, covering
both Ozoro and Orerokpe campuses.

SVM will provide a central digital space where people can discover
campus stories, express opinions, discuss issues, showcase creativity,
promote student-owned businesses and participate in campus
conversations.

Unlike a traditional university news blog, Student Voice Media combines
an editorial publishing platform with community participation features.

## 1.2 Product Vision

To become a trusted digital voice for university communities by making
campus stories, student perspectives and opportunities accessible to
everyone.

## 1.3 Mission

To inform, educate and entertain while providing students with a
platform to share their experiences, express their perspectives and
contribute meaningfully to conversations about campus life.

## 1.4 Core Value Proposition

Student Voice Media gives the university community a shared platform to:

-   Stay informed about campus developments.
-   Share experiences and perspectives.
-   Discover student achievements and talents.
-   Participate in meaningful discussions.
-   Discover student businesses and services.
-   Promote campus events and initiatives.
-   Contribute stories and become part of campus media.

------------------------------------------------------------------------

# 2. Product Goals and Objectives

## 2.1 Primary Goals

1.  Establish a recognised digital media platform for Southern Delta
    University.
2.  Connect the Ozoro and Orerokpe campus communities.
3.  Encourage student participation in campus journalism and
    storytelling.
4.  Create a reliable editorial process for publishing campus-related
    information.
5.  Provide visibility for student creativity, businesses, events and
    achievements.
6.  Build a scalable product that can support other universities in the
    future.

## 2.2 Success Indicators

  Metric                     What it measures
  -------------------------- ------------------------------------
  Registered users           Community growth
  Monthly active users       Platform engagement
  Published articles         Editorial output
  Story submissions          Contributor participation
  Submission approval rate   Editorial pipeline
  Comment participation      Community interaction
  Returning visitors         Audience retention
  Campus distribution        Participation across both campuses

Specific numeric targets will be established after the initial launch
baseline is available.

------------------------------------------------------------------------

# 3. Target Audience

## 3.1 Primary Audience

Southern Delta University students from both campuses.

Their needs include:

-   Access to campus news.
-   Opportunities to express opinions.
-   Visibility for achievements and initiatives.
-   Opportunities to contribute stories.
-   Access to student-related events and businesses.
-   Interaction with other members of the university community.

## 3.2 Secondary Audience

**Graduates and alumni** - Share experiences and achievements. - Stay
connected to the university community. - Participate in discussions.

**University staff** - Share relevant developments and information. -
Participate in campus conversations.

**General community members** - Read campus stories. - Participate in
public discussions. - Discover campus events and opportunities.

------------------------------------------------------------------------

# 4. Product Model

Student Voice Media will operate as a hybrid digital campus media and
community platform.

The application will contain three connected environments:

1.  Public media website.
2.  Member and contributor experience.
3.  Editorial and administration dashboard.

All three environments will share one identity system, content database
and design language.

## 4.1 Public Media Website

The public website will allow visitors to discover and read content
without registration.

## 4.2 Member Experience

Registered users will be able to maintain profiles, submit stories, save
articles and participate in account-based interactions.

## 4.3 Editorial Management

The central SVM editorial team will manage submissions, publishing,
users, comments and platform content.

------------------------------------------------------------------------

# 5. Geographic Scope

## 5.1 Initial Launch

Southern Delta University, Delta State, Nigeria.

The initial campuses are:

-   Ozoro Campus.
-   Orerokpe Campus.

## 5.2 Connected Campus Experience

Both campuses must operate as part of one connected community.

Requirements:

-   Homepage displays stories from both campuses.
-   Users can filter content by campus.
-   Campus identity can appear on articles and public profiles.
-   Students can read, like, comment on and share stories from either
    campus.
-   The system must not isolate the two campuses into separate
    communities.

## 5.3 Future Expansion

The architecture must support additional universities and their campuses
without requiring a complete application redesign.

University and campus relationships should therefore be represented as
structured data rather than hardcoded application values.

------------------------------------------------------------------------

# 6. Content Categories

The platform will launch with six primary editorial categories.

## 6.1 Campus News

Campus updates, student activities, education issues, university
developments and relevant announcements.

## 6.2 Interviews and Podcasts

Conversations with students, campus leaders, creatives, entrepreneurs
and changemakers.

## 6.3 Student Opinions

Student perspectives on academic, social and everyday university
experiences.

## 6.4 Entertainment and Lifestyle

Student culture, fashion, music, creativity, entertainment and campus
moments.

## 6.5 Events and Publicity

Student events, associations, programmes, initiatives and activities.

## 6.6 Student Businesses

Spotlights on student-owned businesses, services, products and
entrepreneurial ideas.

Editors must be able to manage categories through the editorial
dashboard.

------------------------------------------------------------------------

# 7. User Roles and Permissions

## 7.1 Visitor

A person accessing the public website without an account.

Permissions: - View published articles. - Search and filter content. -
Share articles. - View public profiles. - Submit comments using a
username and email address. - Report inappropriate content through
available reporting mechanisms.

Restrictions: - Cannot submit articles. - Cannot maintain a registered
profile. - Cannot bookmark articles to an account.

## 7.2 Registered Member

A person with a registered SVM account.

Permissions: - Manage their profile. - Comment using their account. -
Like articles. - Bookmark articles. - Receive notifications. - Report
inappropriate content.

## 7.3 Student Contributor

A registered user who submits stories.

Permissions: - Create story drafts. - Submit articles for review. - Edit
drafts. - View submission status. - Respond to revision requests. - View
their published articles.

## 7.4 Campus Correspondent

An authorised contributor assigned to cover campus developments.

Permissions: - Submit campus reports. - Create stories and supporting
media. - Access relevant editorial instructions. - Receive feedback from
editors.

## 7.5 Editor

An authorised member of the central editorial team.

Permissions: - Review submissions. - Edit articles. - Request
revisions. - Approve or reject submissions. - Publish and schedule
articles. - Manage editorial categories. - Moderate comments.

## 7.6 Administrator

The highest platform-management role.

Permissions: - Manage users and roles. - Manage campuses and
universities. - Manage platform settings. - Assign editorial
permissions. - Manage content and moderation. - Access platform
analytics.

Role permissions must be enforced by the backend, not only by frontend
interface restrictions.

------------------------------------------------------------------------

# 8. Functional Requirements

## 8.1 Authentication and Registration

**Priority: P0 --- Launch critical**

The platform must support open registration.

Required registration fields:

-   Username.
-   Email address.
-   Password.
-   Account type.
-   Optional campus selection.
-   Acceptance of terms and privacy policy.

Account types: - SDU Student. - Graduate / Alumnus. - University
Staff. - General Community Member.

Requirements: - Unique usernames. - Email verification. - Secure login
and logout. - Password recovery. - Secure password handling. - Profile
management.

Student verification will not be required at launch. Campus and student
status are initially self-declared.

Email verification for account security must remain separate from
student verification.

## 8.2 Homepage

**Priority: P0**

The homepage must provide a feed-oriented content discovery experience.

Required components:

-   Brand header.
-   Navigation.
-   Search.
-   Campus filter.
-   Latest stories.
-   Featured or pinned stories.
-   Category navigation.
-   Popular discussions or selected community stories.
-   Interviews and podcasts.
-   Events and student business highlights.
-   Submit-a-story invitation.
-   Footer.

Default content ordering should be chronological, with an editorially
curated featured area.

Users must be able to filter stories by: - All campuses. - Ozoro. -
Orerokpe.

## 8.3 Article Management and Reading

**Priority: P0**

Every published article must support:

-   Headline.
-   Summary.
-   Article body.
-   Category.
-   Campus association where applicable.
-   Cover image.
-   Author username.
-   Publication date.
-   Reading time.
-   Supporting media where applicable.

Article pages must support: - Reading. - Sharing. - Liking. -
Bookmarking by registered users. - Commenting. - Related article
discovery.

Only published articles should be publicly accessible through normal
article discovery.

## 8.4 Story Submission

**Priority: P0**

Registered users must be able to submit stories.

Submission fields:

-   Headline.
-   Category.
-   Campus.
-   Summary.
-   Article content.
-   Cover image.
-   Supporting media.
-   Source or reference information.
-   Editorial declaration.

The submission interface must support: - Save draft. - Preview. - Submit
for review. - View submission status. - Edit drafts. - Respond to
revision requests.

A submitted story must not automatically become public.

## 8.5 Editorial Workflow

**Priority: P0**

Required submission statuses:

1.  Draft.
2.  Submitted.
3.  Under Review.
4.  Revision Requested.
5.  Approved.
6.  Rejected.
7.  Published.

Editors must be able to: - Open submissions. - Review submitted
information. - Edit content. - Request revisions. - Approve
submissions. - Reject submissions. - Publish approved articles.

The platform must retain submission history and relevant editorial
actions.

## 8.6 Comments and Discussions

**Priority: P0**

Both registered members and visitors must be able to comment.

Guest commenting requirements: - Username required. - Email required. -
Comment body required. - Email remains private. - Spam and abuse
protection. - Reporting mechanism.

Registered users comment through their account.

Moderation requirements: - Report comments. - View reported comments. -
Hide comments. - Delete inappropriate comments. - Restore comments where
appropriate. - Restrict abusive accounts.

The platform should provide clear community guidelines.

## 8.7 Search

**Priority: P0**

Search should support: - Article headlines. - Article content. - Author
usernames. - Categories.

Search results should be filterable by campus and category.

## 8.8 Likes and Bookmarks

**Priority: P1**

Registered members should be able to: - Like and unlike articles. -
Bookmark and remove bookmarks. - View saved articles.

Visitors should not be required to create an account to read or share
content.

## 8.9 Notifications

**Priority: P1**

The platform should support notifications for:

-   Submission received.
-   Revision requested.
-   Submission approved.
-   Submission rejected.
-   Article published.
-   Relevant account interactions.

Users should be able to manage notification preferences.

## 8.10 Events and Student Businesses

**Priority: P1**

The platform should support editorially managed event listings and
student business spotlights.

Initial requirements: - Event title and description. - Event date and
location. - Supporting images. - Business name and description. -
Business category. - Contact or relevant public information.

Listings should be managed by authorised editors.

------------------------------------------------------------------------

# 9. Editorial and Content Governance

Student Voice Media must maintain editorial independence and responsible
publishing standards.

The editorial team is responsible for reviewing submissions before
publication.

Editorial review should consider: - Accuracy. - Credibility of
sources. - Originality. - Relevance. - Clarity and quality. - Privacy. -
Defamation and potential harm. - Harassment and discriminatory
content. - Compliance with editorial guidelines.

The platform must provide mechanisms for: - Reporting inappropriate
content. - Handling correction requests. - Removing or updating content
when justified. - Managing user complaints.

AI tools may assist editors with grammar, headlines, summaries and
content organisation. AI must not independently verify factual claims or
publish news without human editorial approval.

------------------------------------------------------------------------

# 10. User Experience Requirements

The platform must follow these UX principles:

## 10.1 Mobile-first

The primary experience must work exceptionally well on smartphones.

## 10.2 Editorial credibility

The interface must feel like a professional media publication, not a
generic student portal.

## 10.3 Ease of discovery

Users should find recent stories, categories and campus-specific content
quickly.

## 10.4 Low-friction participation

Registration, commenting and story submission should be clear and
uncomplicated.

## 10.5 Consistency

The public website, member experience and editorial dashboard must share
a consistent design system.

## 10.6 Accessibility

The platform should support: - Readable typography. - Accessible colour
contrast. - Keyboard navigation. - Semantic headings. - Descriptive
image alternatives. - Clear error and validation messages. -
Touch-friendly controls.

------------------------------------------------------------------------

# 11. Visual Design Direction

The selected visual identity is **The Editorial Journal**.

Brand personality: - Professional. - Sophisticated. - Contemporary. -
Credible. - Youthful but not childish. - Community-driven.

## 11.1 Colour Palette

  Colour               Hex       Purpose
  -------------------- --------- ---------------------------------
  Warm Ivory           #F7F4ED   Primary background
  Charcoal             #242323   Main text and headings
  Editorial Burgundy   #702B3A   Brand accent and actions
  Stone                #E8E1D6   Secondary surfaces and dividers
  White                #FFFFFF   Cards and contrast surfaces
  Secondary Text       #706C68   Supporting text

## 11.2 Typography

**Newsreader** - Editorial headlines. - Feature titles. - Section
headings.

**Manrope** - Body text. - Navigation. - Buttons. - Forms. - Dashboard
interfaces.

## 11.3 Logo

Typography-based wordmark.

The logo should communicate an editorial media identity without relying
on generic icons.

## 11.4 Layout

-   Editorial grid structure.
-   Generous whitespace.
-   Strong headline hierarchy.
-   Photography-led storytelling.
-   Consistent navigation.
-   Responsive layouts.

------------------------------------------------------------------------

# 12. Technical Requirements

## 12.1 Recommended Technology Stack

  Layer                    Technology
  ------------------------ ------------------------------------
  Development assistance   Google AI Studio
  Frontend                 React
  Language                 TypeScript
  Styling                  Tailwind CSS
  Authentication           Firebase Authentication
  Database                 Cloud Firestore
  Media storage            Firebase Storage
  Hosting                  To be finalised
  AI assistance            Gemini, optional editorial support

## 12.2 Proposed Database Collections

-   users
-   universities
-   campuses
-   articles
-   submissions
-   categories
-   comments
-   likes
-   bookmarks
-   events
-   businesses
-   notifications
-   reports

The database must support future multi-university expansion.

## 12.3 Security Requirements

-   Backend-enforced access permissions.
-   Secure authentication.
-   Protected editorial routes.
-   Restricted administrative actions.
-   File upload validation.
-   Spam protection.
-   Input validation and sanitisation.
-   Protection against unauthorised content modification.
-   Secure handling of private email addresses.

------------------------------------------------------------------------

# 13. Non-functional Requirements

The application must:

1.  Be responsive across mobile, tablet and desktop.
2.  Perform well on slower mobile connections.
3.  Optimise uploaded images.
4.  Provide useful loading and error states.
5.  Support secure data access.
6.  Be maintainable and modular.
7.  Support future university expansion.
8.  Provide a backup and recovery strategy.
9.  Support SEO-friendly public article pages.
10. Maintain reliable publishing and moderation workflows.

------------------------------------------------------------------------

# 14. V1 Scope and Priorities

## P0 --- Required for Initial Launch

-   Public homepage.
-   Article pages.
-   Six content categories.
-   Campus filters.
-   Search.
-   Open registration and authentication.
-   Username-based profiles.
-   Story submission.
-   Editorial dashboard.
-   Editorial approval and publishing.
-   Public comments.
-   Basic comment moderation.
-   Responsive design.

## P1 --- Important Enhancements

-   Likes.
-   Bookmarks.
-   Notifications.
-   Event listings.
-   Student business directory.
-   Advanced search.
-   Editorial analytics.

## Future Scope

-   Student verification.
-   Multiple university support.
-   Advanced personalised feeds.
-   Advanced podcast infrastructure.
-   Sponsored content management.
-   Advertising and monetisation.
-   Advanced community features.

------------------------------------------------------------------------

# 15. Acceptance Criteria

The initial product can be considered ready for launch when:

1.  Visitors can access and read published stories without registering.
2.  Visitors can filter stories by campus.
3.  Users can register with a username and email.
4.  Campus selection can be skipped.
5.  Users can submit stories through their accounts.
6.  Editors can review, revise, approve and publish submissions.
7.  Unapproved submissions cannot appear as published public articles.
8.  Visitors can comment using username and email.
9.  Guest email addresses are not publicly exposed.
10. Moderators can manage reported comments.
11. Registered users can manage their profiles.
12. The application works across supported mobile and desktop screen
    sizes.
13. Backend permissions prevent unauthorised editorial and
    administrative actions.
14. Both campuses are represented in one connected community.
15. Core user journeys have been tested successfully.

------------------------------------------------------------------------

# 16. Risks and Mitigation

  -----------------------------------------------------------------------
  Risk                                Mitigation
  ----------------------------------- -----------------------------------
  Misinformation                      Editorial review and correction
                                      procedures

  Spam comments                       Rate limits, validation and
                                      moderation

  Impersonation                       Clear account identity rules and
                                      future verification

  Low student participation           Contributor onboarding and campus
                                      correspondents

  Uneven campus representation        Monitor campus participation and
                                      editorial coverage

  Poor mobile performance             Image optimisation and performance
                                      testing

  Unauthorised access                 Backend security rules and role
                                      validation

  Editorial workload                  Submission queue and clear review
                                      workflow
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 17. Open Decisions for Later

The following decisions should be confirmed during implementation
planning:

-   Final hosting and deployment arrangement.
-   Exact image and document upload limits.
-   Whether guest comments are published immediately or held for
    moderation.
-   Final editorial team structure.
-   Notification delivery channels.
-   Content retention and account deletion policies.
-   Detailed analytics requirements.
-   Future student verification process.

These items must not be silently assumed during development.

------------------------------------------------------------------------

# 18. Product Success Definition

Student Voice Media V1 will be successful when it establishes a
functional and trusted digital space where:

-   People can discover stories from both SDU campuses.
-   Students can contribute their experiences and perspectives.
-   Visitors can participate in public discussions.
-   Editors can manage and publish content responsibly.
-   The platform operates reliably across devices.
-   The product has a clear foundation for future expansion.

**Student Voice Media is not simply a website for publishing campus
news. It is a shared digital platform for campus stories, student
voices, community participation and opportunities.**

------------------------------------------------------------------------

**End of Document --- Student Voice Media PRD v1.0**
