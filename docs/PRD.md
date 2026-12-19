**MAKE MY**

**MARRIAGE**

Product Requirements Document

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th><p><strong>Product promise</strong></p>
<p>One shared workspace for the couple and their families to plan, coordinate and celebrate an Indian wedding.</p></th>
</tr>
</thead>
<tbody>
</tbody>
</table>

**Version** 1.0

**Date** 6 November 2026

**Status** Approved V1 scope, aligned 9 December 2026

**Demo wedding** Ashu’s Marriage

_Prepared from the product scope and decisions discussed._

# 1. Product overview

Make My Marriage is an all-in-one wedding management platform for Indian weddings. It gives the couple and their family organisers one shared place to manage wedding events, tasks, shopping, expenses, guests, invitations, vendors, photos and livestream information.

Every wedding has its own management workspace and public wedding website. Organisers sign in with their own Google accounts. Guests do not need platform accounts: they can view the website, respond through personalised invitation links and upload photos through a QR-code upload page.

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th><p><strong>Core model</strong></p>
<p>One account can participate in one active wedding and retain completed wedding history. One wedding can have multiple organisers. Wedding information belongs to the wedding workspace, not to an individual organiser.</p></th>
</tr>
</thead>
<tbody>
</tbody>
</table>

## 1.1 Product goals

- Bring wedding planning and family coordination into one shared workspace.

- Make event-level planning clear: each event can have its own guests, vendors, tasks, expenses, photos and details.

- Simplify invitations and attendance with one central guest list and event-specific RSVP.

- Give every wedding a ready-to-share public website.

- Help couples discover nearby wedding service providers.

- Let family and guests contribute to wedding memories without requiring guest accounts.

## 1.2 Out of scope for the initial product

- One account managing multiple active weddings.

- Guest accounts or guest login.

- Wedding budget planning, budget allocation or payment schedules.

- Built-in payment processing for vendors.

- A full native livestream hosting infrastructure; the initial livestream area can use an external stream link or embed.

# 2. Users, roles and access

| **User type** | **Who they are**                                 | **Access**                                                                                                                            |
| ------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Admin         | The couple (primary users)                       | Full wedding access; create/edit wedding information; invite and remove organisers; manage members and roles.                         |
| Manager       | Family members and other organisers              | Can manage wedding activities and content. Cannot invite, remove or change access for other organisers.                               |
| Guest         | Invited family/friends or public website visitor | No account. Can view the public website, RSVP through a secure invitation link, and upload photos through an authorised QR/link page. |

## 2.1 Account rules

- Organisers authenticate using their own Google accounts.

- A wedding can have multiple Admins and Managers. Both partners are Admins; family organisers are Managers.

- A Google account can be associated with only one active wedding, enforced in the database and API. Multiple accounts can belong to the same wedding.

- Managers have broad access to wedding modules; only Admins can manage wedding membership and roles.
- Admins and Managers can leave their own active wedding after confirmation. The last Admin must make another member an Admin before leaving. Leaving immediately ends workspace and history access.

# 3. Feature scope and priorities

P0 = required for the first usable release. P1 = valuable follow-on capability. P2 = later enhancement. Priorities below reflect the current product direction and can be adjusted during implementation planning.

| **Priority**         | **Major features**                                                                                                                                                                                                                                                                                                                       |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0 · Initial release | Google authentication and wedding setup; organiser management; Wedding Dashboard; event management; task planner; shopping management; expense tracker; guest management; event-wise invitations and RSVP; vendor discovery; public wedding website and themes; photo gallery and QR uploads; public landing page; Ashu’s Marriage demo. |
| P1 · Next phase      | Enhanced reminders and notifications; richer shopping workflows; vendor enquiries/favourites; album-specific sharing; external livestream link/embedding; dashboard activity feed and additional website customisation.                                                                                                                  |
| P2 · Future          | Native livestream hosting; vendor self-registration, reviews and bookings; online payments; seating plans; advanced travel/accommodation coordination; advanced wedding-day command centre.                                                                                                                                              |

# 4. Functional requirements

## 4.1 Authentication and wedding setup · P0

- Allow organisers to sign in using Google authentication.

- Allow an eligible user to create one wedding workspace.

- Allow today or a future wedding date in Asia/Kolkata during creation. Show a date-field error for past dates.
- If the signed-in account changes while onboarding is open, reject submission and ask the organiser to reload under the current account.
- Show signed-in visitors their workspace action on the homepage. Visitors with an active wedding can open Overview and other signed-in visitors can start onboarding. Keep the sample dashboard available to signed-out visitors.
- Route organisers directly to Overview after sign-in if they have an active wedding. Otherwise open onboarding.
- Resume an unfinished setup in the same browser tab within 30 minutes of the last edit after the same account signs back in, provided it has no active wedding. Clear the draft on sign-out or creation and require manual submission after restoration.
- Let active Admins and Managers edit the wedding title, partner names, date, location and description from Overview. Keep existing past dates when unchanged, and require today or later in Asia/Kolkata when changing the date. Keep the wedding URL stable.
- Offer an optional wedding title with editable suggestions.
- Capture both partners’ names, wedding date, location and description at setup, with cover image selection after upload.

- Generate a unique public wedding URL and initialise the wedding website.

- Allow the second partner to join the same wedding as an Admin through an organiser invitation.

- Prevent an organiser account from joining or creating a second wedding while already associated with an active wedding.

## 4.2 Organiser management · P0

- Admins can invite family members and organisers by email. The invite page offers account creation with Google and sign-in for existing users. Opening the link alone does not create a profile. Google sign-in uses the invited email and returns the recipient to the same invitation for explicit acceptance.

- Admins can view members, resend invitations, remove members and manage Admin/Manager access. Organiser invitation emails identify the wedding and the inviting organiser by name.

- Managers can access wedding management modules but cannot manage the organiser list or change roles.

- The system must prevent an invitation from granting access to a different wedding.
- An Admin can complete a wedding with explicit confirmation. Completion releases organisers to join or create another wedding and disables planning changes and guest uploads. Eligible former members have read-only history. Revoked members have no access.
- Existing public sharing survives completion. Admins can still unpublish the site, revoke gallery links and delete photos. Reopening and permanent wedding deletion are outside V1.

## 4.3 Wedding Dashboard · P0

The Dashboard is the central control panel shown after an organiser signs in. It should provide an at-a-glance view and shortcuts into the main modules.

- Show couple details, wedding date and countdown.

- Show total events and upcoming events.

- Show task counts by status and highlight overdue tasks.

- Show total expenses and category-wise expense summary.

- Show guest totals and RSVP status, including event-wise attendance.

- Show organiser/member overview.

- Provide quick actions to add an event, task, expense, guest or shopping item.

- Show recent wedding activity where available (P1).

## 4.4 Event management · P0

- Start with an empty event list. Offer selectable templates for Haldi, Mehendi, Sangeet, Wedding and Reception, plus custom events. Support unscheduled drafts.

- Allow Admins and Managers to create custom events, edit event details and remove events.

- Store event name, description, optional schedule for drafts, venue/location, optional cover image and public visibility.

- Give each event its own sections for assigned guests, vendors, tasks, expenses, photos and livestream information.

- Allow the same guest or vendor to be associated with more than one event.

- All events start private. Admins and Managers can toggle **Show on wedding website**. The API exposes only public, scheduled, uncancelled events on a published site. Visibility and website publication changes leave authorised invitation access and RSVP intact.

## 4.5 Task planner · P0

- Create, edit and delete wedding tasks.

- Capture task title, description, due date, status and assigned organiser.

- Optionally associate a task with an event.

- Support Pending, In Progress and Completed statuses.

- Allow organisers to view all tasks and filter by event or status.

- Provide due-date reminders and overdue indicators as a P1 enhancement.

## 4.6 Shopping management · P0

- Maintain one filterable shopping list per wedding with individual items.

- Categorise items (for example, clothing, jewellery, gifts and accessories).

- Record item notes, optional estimated price and purchase status.

- Assign shopping items to an organiser and optionally associate them with an event.

- Mark items as purchased or still pending.

## 4.7 Expense tracker · P0

- Admins and Managers can add, edit and delete private expenses with title, category, date, notes and optional private receipt or event association.
- Store total and cumulative paid amounts in integer INR paise. Default to fully paid. Enforce paid amount between zero and total, and derive outstanding and payment status.
- Show total expenses, total paid and outstanding privately. An Admin-only toggle, off by default, exposes the same paid total and paid category breakdown on a published website.
- Keep all individual records, receipts, vendor-specific amounts and notes private. Enforce permissions and visibility at the API level.
- Payment histories, schedules, reminders, budgeting and processing are outside V1.

## 4.8 Households, invitations and RSVP · P0

- Each guest record represents a household, including a household of one. Store family name, primary contact, contact details and family size.
- Organisers choose households and an attendee cap per household for each event. An invitation authorises only that event.
- Send invitations by email or share the same personalised links through WhatsApp or copy. Guests need no account.
- The contact accepts with a count up to the cap or declines. Store household-level information only. Guests can update until 24 hours before the event. Admins can override while the wedding is active.
- Report household responses and confirmed attendees separately, with per-event and wedding summaries.

## 4.9 Vendor discovery · P0

- Admins and Managers with an active wedding can search Google Places API (New) by category, city, area and vendor name. Display available details, ratings, contact data, photos and location with required attribution.
- Support saving or manually adding vendors, deduplicating per wedding, and linking a vendor to multiple events. Follow Google storage and display requirements.
- Keep credentials server-side and rate-limit requests. The demo uses isolated samples. Anonymous live search, a maintained directory, vendor accounts, bookings and payments are outside V1.

## 4.10 Public wedding website and themes · P0

- Automatically create an unpublished wedding website for every wedding.

- Allow anyone with the public wedding URL to view published website content without logging in.

- Display couple details, wedding date/location and explicitly public events. Show paid expense totals only when an Admin opts in. Authorised invitation and gallery links are shared separately. Livestream support is P1.

- Provide two or three predefined website themes (initial concepts: Elegant, Traditional and Modern).

- Allow organisers to select and switch the wedding theme. Only Admins publish or unpublish the site.

- Ensure the website works on mobile and desktop.

- Public access to the wedding website must not expose organiser-only controls or private gallery content.

## 4.11 Photo gallery and QR uploads · P0

- Use one revocable wedding-wide gallery link and QR code for authorised viewing of approved photos and guest uploads when enabled.
- Admins and Managers upload, review, approve and manage photos. Only Admins control guest uploads, link revocation and link regeneration.
- Group photos by event. Guest uploads require approval. Store media in private R2 with controlled signed access and no transformations.
- Manage couple and cover images separately as website content. Gallery photos stay off the public website. Album-specific sharing and publishing selected gallery photos are outside V1.

## 4.12 Livestream section · P1

- Provide a livestream area on the wedding website and within relevant event details.

- Allow organisers to add an external livestream URL or supported embed for an event.

- Allow website visitors to access the stream without an organiser account when the stream is made available.

- Native video hosting, recording and streaming infrastructure are future scope (P2).

## 4.13 Public landing page and demo wedding · P0

- Provide a public Make My Marriage landing page explaining the product, key features and how it works.

- Provide sign-in and a clear call to create a wedding.

- Provide an interactive demo wedding named “Ashu’s Marriage”.

- Allow visitors to explore sample events, dashboard, guests, invitations, expenses, vendors, photos and livestream experience without signing in.

- Keep demo data separate from real wedding data; demo actions must never modify a real wedding.

# 5. Key user workflows

## 5.1 Create a wedding and invite organisers

> **1.** One partner signs in with Google and creates a wedding workspace.
>
> **2.** Creator enters couple and wedding details, chooses a theme and reviews the generated website.
>
> **3.** Creator invites the partner as an Admin and family organisers as Managers.
>
> **4.** Invitees open the email, sign in with Google and join the same wedding workspace.

## 5.2 Create and manage an event

> **1.** Organiser selects a default event template or creates a custom event.
>
> **2.** Organiser enters date, time, venue, description and cover image.
>
> **3.** Organiser assigns relevant guests, vendors, tasks, expenses and photos.
>
> **4.** When published, event information appears on the public wedding website.

## 5.3 Invite a family and collect event-wise RSVP

An organiser adds a household and primary contact, selects events, sets a cap for each invitation and shares the link. The contact accepts with an attendance count or declines. Dashboard reporting distinguishes household responses from confirmed attendance.

## 5.4 Discover and attach a vendor

> **1.** Organiser searches vendors by service category and location.
>
> **2.** Organiser reviews the vendor profile and contact information.
>
> **3.** Organiser attaches the vendor to one or more events.

## 5.5 Collect and share wedding photos

An Admin enables the wedding-wide link and optionally guest uploads. Guests open the link or QR code. Organisers moderate submissions and group photos by event. Link holders can view approved photos.

# 6. Core data model and business rules

The following is a conceptual model, not a final database schema. Every wedding-owned record must be scoped to its wedding to prevent data from crossing between weddings.

| **Entity**                   | **Purpose / key relationships**                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------ |
| Wedding                      | Root workspace; stores couple details, date, location, public URL and theme.               |
| Wedding Member               | Connects a Google-authenticated user to one wedding with Admin or Manager role.            |
| Event                        | Belongs to a wedding; contains date, time, venue, details and publication state.           |
| Task / Shopping Item         | Belongs to a wedding; can optionally be associated with an event and assigned to a member. |
| Expense                      | Belongs to a wedding; has a category and may be associated with an event.                  |
| Guest / Household            | Central wedding guest collection; each record stores a household and its primary contact.  |
| Event Invitation / RSVP      | Connects one household to an event with a cap, response and attendance count.              |
| Vendor / Event Vendor        | Saved Google Place or manual vendor associated with zero or more wedding events.           |
| Photo / Gallery / Share Link | Stores uploaded media, event grouping, privacy status and generated share links.           |
| Livestream                   | External stream URL/embed associated with an event.                                        |
| Website Configuration        | Wedding theme, public content settings and URL configuration.                              |

## 6.1 Business rules

- All wedding data is owned by the Wedding entity, not by the account that created it.

- Each organiser account can belong to only one active wedding and may retain eligible completed history.

- A guest may be invited to any subset of wedding events; no event invitation is implied by being in the central guest list.

- RSVP is event-specific, with one response and an attendance count per invited household.

- A vendor may be linked to multiple events in the same wedding.

- Public website access does not imply access to private galleries, organiser data or individual expense records.

- Gallery links and RSVP links must be unguessable or otherwise protected against unauthorised modification.

# 7. Proposed application navigation

| **Area**               | **Primary screens / sections**                                                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Organiser workspace    | Dashboard; Events; Tasks; Shopping; Expenses; Guests; Invitations & RSVP; Vendor Discovery; Gallery; Livestream settings; Organisers; Wedding Settings. |
| Public wedding website | Home; Our Events; Event Details; Expense Summary (Admin opt-in); Livestream (P1).                                                                       |
| Public product website | Landing Page; Features; How It Works; Sign in / Create Wedding; Explore Demo.                                                                           |
| Demo wedding           | Ashu’s Marriage demo dashboard and sample module pages, using isolated sample data.                                                                     |

# 8. Non-functional requirements

| **Area**           | **Requirement**                                                                                                                                                                                          |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Security & privacy | Use Google OAuth for organisers; enforce role-based access; isolate all records by wedding; protect RSVP and gallery links; validate file uploads; do not expose private organiser information publicly. |
| Responsive design  | Support common mobile, tablet and desktop screen sizes. Guest invitation and RSVP journeys must be especially usable on mobile.                                                                          |
| Reliability        | Avoid data loss on guest RSVP, expense updates and photo uploads. Show clear success and error states.                                                                                                   |
| Performance        | Keep dashboard and public wedding pages responsive; enforce file size limits and use signed direct uploads without resizing.                                                                             |
| Accessibility      | Use readable contrast, keyboard-accessible controls, clear labels and meaningful error messages.                                                                                                         |
| Data management    | Provide safe deletion and retention rules for wedding data, members, invitations and uploaded media; final policy to be defined before launch.                                                           |

# 9. Initial release acceptance checklist

- Either partner can create a wedding using Google sign-in.

- The partner can join the same wedding as Admin; family organisers can join as Managers.

- Admin and Manager permissions behave as defined in this PRD.

- Organisers can create default/custom events and manage each event’s guests, vendors, tasks, expenses and photos.

- The central guest list supports family grouping and event-specific guest selection.

- A primary family contact can accept with a count or decline each event invitation. Caps and edit deadlines are enforced.

- Organisers can share public website and personalised invitation/RSVP links through WhatsApp.

- The dashboard shows useful summaries for events, tasks, expenses and guest RSVP.

- An Admin can opt into showing the paid total and category totals on the published site.

- Vendor discovery supports category and location search and event association.

- Every wedding has a public website with a selected theme and explicitly public event information.

- Organisers and guests can upload photos; guests can use QR upload without login.

- One Admin-controlled gallery link exposes approved photos only and optionally allows guest uploads.

- The landing page and Ashu’s Marriage demo are accessible without creating a real wedding.

# 10. V1 defaults

The demo uses isolated sample data, can be reset and expires after 24 hours. WhatsApp opens a prepared message using a share link. Decisions and implementation order are recorded in [DECISIONS.md](../DECISIONS.md).
