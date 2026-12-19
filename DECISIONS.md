# Make My Marriage V1 decisions

Approved on 9 December 2026. The four design documents describe the corresponding requirements, schema and contracts.

## Product

- **Leave wedding.** An organiser can leave their active wedding after explicit confirmation. The last Admin must first make another member an Admin. Leaving revokes their membership and history access while keeping their Google session.

- **Households and RSVP.** Each guest record represents a household, including households of one. Store family name, primary contact, contact details and family size. Each event invitation has an organiser-set cap up to that size. The contact accepts with a count or declines without signing in. Guest edits close 24 hours before the event. Admins can override while the wedding is active. Report household responses and confirmed attendees separately.
- **Wedding creation date.** New weddings require today or a future date in Asia/Kolkata. Existing weddings retain their recorded dates.
- **Post-sign-in destination.** Open Overview for the active wedding, or onboarding if the account has no active wedding.
- **Onboarding draft.** Keep an unfinished form in the current browser tab for 30 minutes after the last edit. Restore it only for the same signed-in account without an active wedding. Clear it on explicit sign-out or successful creation. Restoration requires manual submission.
- **Wedding lifecycle.** A Google account can have one active wedding, enforced by the database and API. Admin completion requires explicit confirmation and releases organisers to create or join another wedding. Eligible members have a simple read-only history view. Revoked members have no access. Completion stops planning writes and guest uploads. Existing website and gallery sharing continue, and Admins can unpublish, revoke links and delete photos. Reopening and permanent wedding deletion are outside V1.
- **Events.** New weddings start with an empty event list and selectable templates. Organisers can save unscheduled drafts. All events start private. Admins and Managers can toggle **Show on wedding website**. The API exposes an event only when it is public, scheduled, uncancelled and on a published site. Visibility changes and unpublishing leave authorised invitation access and RSVP intact.
- **Gallery.** One revocable wedding-wide link and QR code grants access to approved photos and allows uploads when an Admin enables them. Admins and Managers manage and moderate photos. Only Admins control guest uploads and link revocation or rotation. Photos can be grouped by event. Couple and cover photos are separate website assets. Private R2, signed access, and no image transformations. No public gallery publication or album-specific links.
- **Vendors.** Live Google Places API (New) search is limited to Admins and Managers in an active wedding. Search by category, city, area or name. Display available details, ratings, contacts, locations and photos with required attribution. Support saved and manual vendors, wedding-level deduplication and multi-event associations. Use server-only credentials, rate limits and permitted storage. Demo search uses samples only. No anonymous search, curated directory, vendor accounts, booking or payments.
- **Expenses.** Store total and cumulative paid amounts in integer INR paise. Default to fully paid and enforce zero through total. Derive outstanding and Unpaid, Partially Paid or Fully Paid. Admins and Managers manage private expenses. Public paid totals and category breakdown use the private summary aggregation and require Admin opt-in on a published site. Individual details, receipts, vendor amounts and notes stay private. No payment history, schedules, reminders, budgeting or payment processing.
- **Other defaults.** One filterable shopping list per wedding. External YouTube livestream support is P1. Ashu’s Marriage expires after 24 hours and simulates external side effects. Resend status reports provider acceptance, with delivery webhooks deferred.

## Architecture and delivery

- Single Next.js App Router modular monolith on Node.js 24 LTS, using npm, React 19, strict TypeScript, Tailwind CSS, Zod and versioned REST endpoints under /api/v1. Use feature modules and explicit public DTOs.
- MongoDB Atlas and Mongoose with 15 collections. Enforce tenant scope, actor permissions and lifecycle in shared server services. Use transactions for multi-record invariants and MongoDB for jobs and rate limits.
- Auth.js v5 beta is approved with an exact pin after compatibility verification. Google OAuth and hashed database sessions are required. Verify session creation, renewal, expiry and revocation before protected features.
- Use Vercel Hobby during initial development. Decide the production scheduler and any Pro purchase when scheduled jobs are needed.
- Sequence work as scaffold and UI foundation, homepage and login UI, authentication, onboarding and dashboard, then feature modules and release verification. Add dependencies as their use arrives.
