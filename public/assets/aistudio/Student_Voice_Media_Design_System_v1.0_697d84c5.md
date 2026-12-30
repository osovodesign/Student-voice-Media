# STUDENT VOICE MEDIA

## Design System

**Document version:** 1.0\
**Product:** Student Voice Media (SVM)\
**Related document:** Product Requirements Document (PRD) v1.0\
**Visual direction:** The Editorial Journal\
**Logo approach:** Typography-based wordmark\
**Brand communication:** Professional, relatable and balanced\
**Status:** Initial V1 design specification

------------------------------------------------------------------------

# 1. Purpose

This document defines the visual and interaction foundations for Student
Voice Media.

It is intended to guide the design and implementation of the public
website, member experience and editorial dashboard. It establishes
consistent rules for colour, typography, spacing, layout, components,
imagery, accessibility and responsive behaviour.

The design system must support a credible editorial identity while
remaining approachable to students and the wider university community.

All product interfaces should use this system unless a documented
product requirement justifies an exception.

# 2. Brand Foundation

## 2.1 Brand Positioning

Student Voice Media is a digital campus media and student community
platform connecting the Southern Delta University community across Ozoro
and Orerokpe.

The brand should feel like a contemporary independent publication:
informed, confident, open and connected to student life.

## 2.2 Brand Promise

A shared platform where campus stories are discovered, student
perspectives are heard and community opportunities are brought into
view.

## 2.3 Brand Personality

-   **Credible:** communicates responsibly and professionally.
-   **Editorial:** values strong writing, hierarchy and thoughtful
    presentation.
-   **Accessible:** welcoming to students, graduates, staff and the
    wider community.
-   **Contemporary:** current and digitally fluent without chasing
    short-lived trends.
-   **Community-minded:** gives visibility to different voices and both
    campuses.

## 2.4 Brand Voice

Use clear, human and confident language.

The tone should be: - Professional without sounding institutional. -
Youthful without relying on slang. - Informative without being stiff. -
Engaging without exaggeration. - Neutral and fair when reporting news or
discussing sensitive issues.

Avoid clickbait, sensational claims, unnecessary jargon and language
that presents unverified information as fact.

## 2.5 Brand Tagline

**Your Campus. Your Stories. Your Voice.**

Use the tagline in brand introductions, selected promotional materials
and suitable homepage or footer placements. It does not need to appear
in every interface.

# 3. Visual Direction

## 3.1 The Editorial Journal

The selected visual direction is an editorial-led design inspired by
high-quality digital publications and contemporary magazines.

The interface should combine: - Strong typographic headlines. -
Structured editorial grids. - Generous whitespace. - Restrained colour
accents. - High-quality documentary and campus photography. - Clear
separation between stories and interface controls.

The public website should feel like a publication. The member and
editorial dashboard should retain the same visual identity while
prioritising usability and task completion.

## 3.2 Design Principles

1.  **Content leads:** stories and photography should receive more
    attention than decorative interface elements.
2.  **Hierarchy creates clarity:** users should understand what is
    important at a glance.
3.  **Whitespace is intentional:** use space to separate ideas and
    improve reading.
4.  **Consistency builds trust:** repeated actions and components should
    behave predictably.
5.  **Colour has a purpose:** use brand accents selectively.
6.  **Mobile is a first-class experience:** do not treat mobile as a
    compressed desktop layout.
7.  **Accessibility is foundational:** readable content and usable
    controls are requirements, not enhancements.

# 4. Colour System

## 4.1 Core Brand Palette

  -----------------------------------------------------------------------
  Token                   Hex                     Primary use
  ----------------------- ----------------------- -----------------------
  Warm Ivory              `#F7F4ED`               Main editorial page
                                                  background

  Charcoal                `#242323`               Primary text and strong
                                                  headings

  Editorial Burgundy      `#702B3A`               Brand accent, primary
                                                  actions and selected
                                                  states

  Stone                   `#E8E1D6`               Subtle surfaces,
                                                  borders and dividers

  White                   `#FFFFFF`               Cards, form surfaces
                                                  and contrast areas

  Secondary Text          `#706C68`               Supporting text and
                                                  metadata
  -----------------------------------------------------------------------

## 4.2 Semantic Colours

  Token         Hex         Meaning
  ------------- ----------- -------------------------------------------------
  Success       `#28734D`   Successful actions and published confirmation
  Warning       `#B7791F`   Pending or attention-required states
  Error         `#B33A3A`   Errors, destructive actions and rejected states
  Information   `#315C83`   Informational notices

Semantic colours must be paired with clear text or icons. Never
communicate a status using colour alone.

## 4.3 Colour Usage Rules

-   Use Warm Ivory as the primary background for editorial pages.
-   Use Charcoal for headlines and body text.
-   Use Burgundy for important actions, links and selected interface
    states.
-   Use Stone for quiet surfaces and separators.
-   Use White for cards and form surfaces where separation is needed.
-   Use Secondary Text for metadata, timestamps and supporting
    information.
-   Avoid large areas of Burgundy unless the design specifically calls
    for a brand feature.
-   Do not introduce additional accent colours casually.

## 4.4 Suggested Design Tokens

``` css
:root {
  --color-bg: #F7F4ED;
  --color-surface: #FFFFFF;
  --color-surface-muted: #E8E1D6;

  --color-text: #242323;
  --color-text-secondary: #706C68;

  --color-brand: #702B3A;
  --color-brand-hover: #59222E;

  --color-success: #28734D;
  --color-warning: #B7791F;
  --color-error: #B33A3A;
  --color-info: #315C83;

  --color-border: #DED8CE;
}
```

# 5. Typography System

## 5.1 Typeface Selection

### Newsreader

Use for editorial expression: - Main article headlines. - Featured story
headlines. - Editorial section headings. - Selected pull quotes.

### Manrope

Use for interface and reading utility: - Body text. - Navigation. -
Buttons. - Form labels and inputs. - Metadata. - Dashboard interfaces. -
Tables and status labels.

Use no more than these two primary font families in V1.

## 5.2 Type Scale

  Style          Desktop size   Mobile size   Suggested line height
  ------------ -------------- ------------- -----------------------
  Display                56px          40px                    1.08
  H1                     44px          34px                    1.12
  H2                     34px          28px                    1.18
  H3                     26px          23px                    1.25
  H4                     20px          19px                     1.3
  Body Large             18px          17px                    1.65
  Body                   16px          16px                    1.65
  Body Small             14px          14px                     1.5
  Caption                12px          12px                    1.45

These values are starting tokens. Final sizes should be checked against
actual screens and accessibility requirements.

## 5.3 Typography Rules

-   Use Newsreader for prominent editorial headlines, not for every
    label.
-   Use Manrope for long-form interface text and controls.
-   Keep body copy comfortable to read.
-   Avoid long lines in article content.
-   Use sentence case for most labels and headings.
-   Use bold weights sparingly to create hierarchy.
-   Do not use very small text for essential information.

## 5.4 Article Reading Width

For article body content: - Target a reading width of approximately
640--720px on desktop. - Use a comfortable line height around 1.65. -
Separate paragraphs clearly. - Keep captions visually subordinate to the
article body. - Ensure images do not exceed the content container
without an intentional full-bleed treatment.

# 6. Spacing and Layout

## 6.1 Spacing Scale

Use a consistent 4px base spacing system.

  Token          Value Typical use
  ------------ ------- ----------------------------
  `space-1`        4px Icon and label gaps
  `space-2`        8px Tight component spacing
  `space-3`       12px Compact internal spacing
  `space-4`       16px Standard component spacing
  `space-5`       20px Form and card spacing
  `space-6`       24px Content grouping
  `space-8`       32px Section subdivisions
  `space-10`      40px Larger content gaps
  `space-12`      48px Section spacing
  `space-16`      64px Major section spacing
  `space-20`      80px Large editorial separation

## 6.2 Content Width

-   Maximum desktop content width: approximately 1200px.
-   Article reading column: approximately 640--720px.
-   Dashboard content should use available width while maintaining
    readable tables and forms.
-   Mobile content should use consistent side padding of approximately
    18--20px.

## 6.3 Grid

Use a responsive grid system:

  Viewport   Grid
  ---------- ------------
  Desktop    12 columns
  Tablet     8 columns
  Mobile     4 columns

Use the grid to create editorial rhythm, not to force every section into
identical card layouts.

## 6.4 Breakpoints

Suggested breakpoints:

``` css
/* Mobile first */
@media (min-width: 640px) { /* small tablet / large phone */ }
@media (min-width: 768px) { /* tablet */ }
@media (min-width: 1024px) { /* laptop */ }
@media (min-width: 1280px) { /* large desktop */ }
```

Components should adapt naturally between breakpoints. Avoid relying on
fixed widths that cause horizontal overflow.

# 7. Logo and Wordmark

## 7.1 Logo Approach

The selected logo direction is a typography-based wordmark.

The primary wordmark should read:

**STUDENT VOICE MEDIA**

The identity should feel editorial, confident and recognisable without
depending on generic microphone, newspaper, graduation-cap or
speech-bubble symbols.

## 7.2 Wordmark Variants

Prepare: - Primary horizontal wordmark. - Compact wordmark for narrow
headers. - Single-colour dark version. - Reversed white version for dark
backgrounds. - Small-size typographic mark for constrained placements,
subject to legibility testing.

## 7.3 Clear Space and Minimum Size

-   Preserve clear space around the wordmark.
-   Do not stretch, skew or distort it.
-   Do not add unapproved outlines, shadows or gradients.
-   Confirm minimum sizes through real-device testing.
-   Do not place the wordmark over busy photography without a suitable
    contrast surface.

The final logo artwork and exact font treatment must be approved
separately.

# 8. Imagery and Media Direction

## 8.1 Photography Style

Use authentic, documentary-style imagery that reflects real campus life.

Preferred subjects: - Students in learning environments. - Campus
activities and gatherings. - Interviews and conversations. - Student
businesses and creative work. - Events and campus developments. -
Portraits of contributors and interviewees.

## 8.2 Image Treatment

-   Prefer authentic and relevant images over generic stock photography.
-   Use consistent image crops within repeated components.
-   Avoid excessive filters and decorative overlays.
-   Maintain adequate contrast when text is placed over images.
-   Use descriptive alternative text for meaningful images.
-   Provide captions and attribution where required.

## 8.3 Editorial Integrity

Do not present illustrative or AI-generated imagery as documentary
evidence of a real campus event or person.

When authentic photography is unavailable, use clearly illustrative
artwork or neutral placeholders until verified imagery is available.

## 8.4 Media Performance

-   Optimise images for the display size.
-   Use responsive image delivery where supported.
-   Lazy-load below-the-fold images.
-   Reserve image dimensions to reduce layout shifts.
-   Validate file types and upload sizes.
-   Provide useful upload progress and failure states.

# 9. Iconography

Use a consistent, simple line-icon style.

Icon requirements: - Consistent stroke weight. - Clear meaning. -
Consistent sizing. - Accessible labels for icon-only controls. - No
decorative icon overload.

Icons should support navigation and actions, not replace clear text
where the meaning may be ambiguous.

# 10. Component Standards

## 10.1 Buttons

Button hierarchy:

**Primary** - Burgundy background. - White text. - Used for the main
action in a section or form.

**Secondary** - Transparent or light surface. - Charcoal text. - Border
where necessary.

**Tertiary** - Text-only action. - Used for low-emphasis actions.

**Destructive** - Error colour. - Used for irreversible or harmful
actions. - Must include confirmation when appropriate.

Button rules: - Use clear action labels. - Provide hover, focus, active
and disabled states. - Prevent accidental double submission. - Show
loading feedback during asynchronous actions. - Ensure touch targets are
comfortably usable.

## 10.2 Text Inputs

Inputs should include: - Persistent label. - Optional helper text. -
Clear validation feedback. - Visible focus state. - Appropriate input
type. - Required or optional indication.

Do not rely on placeholder text as the only label.

## 10.3 Textareas and Editors

Long-form content inputs should: - Provide enough initial writing
space. - Preserve user input during validation errors. - Clearly
communicate any content limits. - Support draft saving where
applicable. - Avoid unnecessary visual distractions.

## 10.4 Cards

Cards should be used when grouping content improves scanning.

Article cards should support: - Image. - Category. - Campus label when
applicable. - Headline. - Short summary where appropriate. - Author
username. - Publication date.

Avoid making every homepage section a grid of identical cards. Mix
editorial feature layouts, horizontal story rows and compact lists.

## 10.5 Badges and Status Labels

Use status labels for: - Draft. - Submitted. - Under Review. - Revision
Requested. - Approved. - Rejected. - Published.

Labels must include readable text. Colour is supplementary.

## 10.6 Navigation

Public navigation should prioritise: - Home. - Campus News. -
Opinions. - Interviews. - Lifestyle. - Events. - Student Businesses.

Search, sign-in and story submission should remain easy to locate.

On mobile, use a compact header and accessible menu. Avoid overcrowding
the header.

## 10.7 Dialogs and Confirmations

Use dialogs for: - Confirming destructive actions. - Important editorial
decisions. - Confirming account-sensitive changes.

Do not use dialogs for ordinary informational messages that can be shown
inline.

## 10.8 Notifications and Feedback

Provide clear feedback for: - Successful actions. - Validation errors. -
Network failures. - Loading states. - Empty results. - Permission
restrictions.

Messages should explain what happened and, where possible, what the user
can do next.

# 11. Editorial Components

## 11.1 Article Feed Item

Each feed item should clearly communicate: - Story headline. -
Category. - Campus, where relevant. - Author. - Publication date. -
Short summary or image where appropriate.

## 11.2 Featured Story

A featured story may use a larger image and headline treatment.

Use editorial curation rather than automatically treating the newest
article as the lead feature.

## 11.3 Article Header

The article header should contain: - Category. - Campus label, where
relevant. - Headline. - Summary. - Author identity. - Publication
date. - Reading time.

## 11.4 Article Body

Support: - Paragraphs. - Subheadings. - Lists. - Quotations. - Images
and captions. - Embedded media where supported.

Maintain a clear reading rhythm and avoid intrusive interface elements.

## 11.5 Campus Filter

Provide three clear options: - All campuses. - Ozoro. - Orerokpe.

The selected state must be visually and programmatically identifiable.
Filtering must not imply that the campuses are separate communities.

# 12. Member and Contributor Interface

The member experience should use the same brand palette and typography
as the public website.

Prioritise: - Clear account navigation. - Simple profile management. - A
prominent story-submission action. - Readable submission statuses. -
Accessible editorial feedback. - Useful empty states.

The contributor dashboard should not resemble a generic analytics-heavy
business dashboard. Its primary purpose is to help contributors manage
their stories.

# 13. Editorial Dashboard Interface

The editorial dashboard should prioritise operational clarity.

Use: - A consistent sidebar or compact navigation. - Clear submission
queues. - Readable tables and lists. - Strong status labels. - Search
and filtering. - Clear review actions. - Confirmation for destructive
actions.

Prioritise pending editorial work and moderation tasks over decorative
charts.

The dashboard must visually distinguish: - Editorial actions. -
Administrative actions. - Destructive actions. - Read-only information.

# 14. Interaction States

Every interactive component must define its states.

## 14.1 Standard States

-   Default.
-   Hover.
-   Focus.
-   Active or pressed.
-   Disabled.
-   Loading.
-   Success.
-   Error.

## 14.2 Forms

Forms must: - Validate required fields. - Explain errors beside the
relevant field. - Preserve entered information when possible. - Prevent
invalid submission. - Provide clear submission confirmation. -
Communicate upload progress and upload failures.

## 14.3 Empty States

Empty states should explain why there is no content and provide a
relevant next action.

Examples: - No stories in this category yet. - You have not submitted
any stories. - No saved articles yet. - No comments have been posted. -
No submissions require review.

## 14.4 Loading States

Use skeletons or clear loading indicators for content retrieval. Avoid
large blank areas that make the interface appear broken.

# 15. Accessibility Standards

The design system should target WCAG 2.2 AA as the accessibility goal.

Requirements: - Sufficient text and interface contrast. -
Keyboard-accessible navigation and controls. - Visible keyboard focus. -
Semantic HTML structure. - Correct heading hierarchy. - Labels for form
controls. - Helpful validation messages. - Alternative text for
meaningful images. - Captions or transcripts for relevant audio and
video. - Touch targets suitable for mobile interaction. - No information
conveyed by colour alone. - Respect reduced-motion preferences.

Accessibility must be checked during implementation and tested on actual
screens.

# 16. Responsive Behaviour

## 16.1 Mobile

-   Prioritise the story feed and reading experience.
-   Use compact navigation.
-   Stack multi-column layouts.
-   Keep controls easy to tap.
-   Avoid horizontal scrolling except where explicitly intended.
-   Ensure forms remain usable with mobile keyboards.

## 16.2 Tablet

-   Use intermediate grid layouts.
-   Preserve readable story widths.
-   Adapt navigation without crowding.
-   Use available space for editorial layouts where appropriate.

## 16.3 Desktop

-   Use the full editorial grid.
-   Keep article reading columns constrained.
-   Use wider layouts for feeds and dashboards.
-   Maintain consistent alignment and whitespace.

# 17. Motion and Animation

Motion should be subtle and functional.

Acceptable uses: - Menu transitions. - Button feedback. - Loading
indicators. - Small state transitions. - Expand and collapse
interactions.

Avoid: - Excessive parallax. - Constantly moving elements. - Long
decorative transitions. - Animations that interfere with reading. -
Motion that ignores reduced-motion preferences.

# 18. Content and Microcopy Standards

Use concise, direct and human language.

Examples:

  -----------------------------------------------------------------------
  Context                             Preferred copy
  ----------------------------------- -----------------------------------
  Main submission CTA                 Submit a story

  Empty submission list               You haven't submitted a story yet.

  Submission confirmation             Your story has been submitted for
                                      editorial review.

  Revision request                    The editorial team has requested a
                                      few changes.

  Published status                    Your story is now published.

  Search placeholder                  Search stories, topics and
                                      people...

  Comment prompt                      Join the conversation
  -----------------------------------------------------------------------

Avoid vague messages such as "Something went wrong" when a more useful
explanation is available.

# 19. Design Tokens and Implementation Guidance

The design system should be implemented as reusable tokens and
components rather than duplicated styling.

Suggested token groups:

-   Colour.
-   Typography.
-   Spacing.
-   Layout.
-   Border.
-   Radius.
-   Shadow.
-   Breakpoints.
-   Motion.
-   Component states.

Example CSS foundation:

``` css
:root {
  /* Colour */
  --color-bg: #F7F4ED;
  --color-surface: #FFFFFF;
  --color-surface-muted: #E8E1D6;
  --color-text: #242323;
  --color-text-secondary: #706C68;
  --color-brand: #702B3A;
  --color-brand-hover: #59222E;
  --color-border: #DED8CE;

  /* Typography */
  --font-editorial: "Newsreader", Georgia, serif;
  --font-interface: "Manrope", Arial, sans-serif;

  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;
  --space-16: 64px;
  --space-20: 80px;

  /* Shape */
  --radius-sm: 5px;
  --radius-md: 8px;
  --radius-lg: 10px;
}
```

Implementation requirements: - Use shared components for repeated
interface patterns. - Avoid one-off styling when an existing token or
component applies. - Keep component variants intentional and limited. -
Maintain consistent responsive behaviour. - Document approved
exceptions.

# 20. Design Quality Checklist

Before approving a screen, verify:

## Brand

-   Does it reflect the Editorial Journal direction?
-   Is the wordmark used correctly?
-   Are brand colours applied consistently?
-   Does the interface feel professional and approachable?

## Typography

-   Is the headline hierarchy clear?
-   Is body text readable?
-   Are the two selected typefaces used appropriately?
-   Is article reading width comfortable?

## Layout

-   Is the page visually balanced?
-   Is whitespace used intentionally?
-   Does the grid adapt properly?
-   Is the most important content easy to find?

## Interaction

-   Are actions clearly labelled?
-   Are loading, disabled and error states defined?
-   Do forms provide useful feedback?
-   Are destructive actions protected?

## Accessibility

-   Is contrast sufficient?
-   Can controls be used by keyboard?
-   Are form fields labelled?
-   Are images appropriately described?

## Responsive behaviour

-   Does the screen work on mobile?
-   Is there any unintended horizontal overflow?
-   Are touch controls comfortable?
-   Does the content remain easy to scan?

# 21. Design System Governance

This document is the initial design-system reference for Student Voice
Media V1.

Any proposed changes to core brand colours, typography, component
behaviour or layout standards should be reviewed for consistency across
the public website, member experience and editorial dashboard.

The design system should evolve as the product is tested, but changes
should be intentional and documented.

------------------------------------------------------------------------

**End of Document --- Student Voice Media Design System v1.0**
