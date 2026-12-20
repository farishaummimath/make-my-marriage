# Make My Marriage V1 system design

Approved baseline updated 9 December 2026. Launch target is approximately 100 weddings. Confirm domain ownership and configuration before launch.

## Architecture

A single Next.js App Router modular monolith serves the public site, authenticated organiser workspace, guest link pages and isolated demo. Use Node.js 24 LTS, npm, React, strict TypeScript, Tailwind CSS, Zod and versioned REST Route Handlers. Add shadcn/ui components where useful. Vercel Hobby is for initial development. Defer production scheduler selection and any Pro purchase until scheduled jobs are needed.

MongoDB Atlas and Mongoose implement the 15 collections in [Database Design](Database_Design.md). Keep business logic in feature modules. Server Components and handlers use the same authorised domain services. Use explicit DTOs and shared infrastructure for database connections, auth, errors, tokens, rate limits and providers. No Redis, separate backend, dedicated application cache or image-processing pipeline.

## Access and lifecycle

- Auth.js v5 beta is approved with an exact version pin and compatibility verification. Google sign-in requires a verified email. Use MongoDB database sessions with hashed tokens and secure HttpOnly cookies. Verify creation, lookup, renewal, expiry and revocation before protected features.
- Admins manage membership, publication, gallery sharing and completion. Managers handle planning and moderation. Guard actor, role, wedding scope and lifecycle in every private operation. Wedding-owned records and references are scoped by wedding ID.
- Organisers can confirm Leave wedding from Wedding Settings. The operation revokes only their own active membership, preserves their Google session and shows a Post-Leave screen with a link to onboarding. Former members with no active wedding who revisit a private workspace route see Access Denied. Serialize it with other membership writes to protect the last Admin.
- One active wedding per Google account is enforced by the API and a partial unique index. Admin completion requires explicit confirmation and releases active memberships. Eligible members retain read-only history. Revoked members lose access. Guest uploads and planning writes stop. Existing sharing stays in effect, with Admin unpublishing, gallery revocation and photo deletion retained. Reopening and permanent wedding deletion are outside V1.
- Guests use scoped RSVP and gallery capabilities without accounts. Route groups provide layouts. Authorisation is enforced in services and APIs.

## Route map

| Surface   | Routes                                                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Public    | / and /w/[slug]                                                                                                                            |
| Auth      | /login and /join for organiser invitation acceptance                                                                                       |
| Workspace | /onboarding, /dashboard, /history, and feature pages for events, guests, tasks, shopping, expenses, vendors, gallery, website and settings |
| Guest     | /rsvp and /g, with tokens in URL fragments                                                                                                 |
| Demo      | /demo, with separate demo session and actor                                                                                                |
| API       | /api/auth/[...nextauth] and /api/v1. The [API Design](API_Design.md) defines the contracts.                                                |

## Product boundaries

- A new wedding starts with an empty event list and selectable templates. Organisers can save unscheduled drafts. Admins and Managers control **Show on wedding website**, off by default. A scheduled, uncancelled event appears only when explicitly public and the site is published. Visibility and unpublishing leave authorised invitations and RSVP intact.
- A guest record represents one household and primary contact. Household invitations are event-specific, with an organiser-set cap. The contact accepts with a count or declines. Edits close 24 hours before the event. Admins can override while active. Report household responses and confirmed attendees separately.
- Every wedding's website starts unpublished. Public output uses an allowlist. An Admin-only toggle, off by default, exposes actual paid totals and category breakdown from the private expense aggregation. Private expense management is available to both roles. Each expense tracks total and cumulative paid, defaulting to fully paid, with derived outstanding amount and payment status. Keep individual expenses, receipts, vendor amounts and notes private. External YouTube livestream support is P1.
- One revocable wedding-wide gallery link and QR code grants viewing of approved photos. Admins control link sharing, rotation and guest uploads. Both organiser roles upload and moderate. Group photos by event. Gallery media stays outside the public website. Couple and cover images are separate assets. Use private R2, short-lived presigned PUT/GET, verification before finalisation and a final key that the upload URL cannot overwrite. No album-specific sharing or transformations.
- Live Google Places API (New) search is limited to active-wedding Admins and Managers. Support category, city, area and name search, permitted details and attribution, saved and manual vendors, per-wedding deduplication and multi-event association. Keep credentials server-side and rate-limit requests. Demo vendors are isolated samples. No anonymous search, curated directory, vendor accounts, bookings or payments.
- Ashu’s Marriage uses an isolated wedding and demo actor, expires after 24 hours and can be reset. Simulate external side effects. Real emails, live Places calls, uploads and public publishing are disabled for the demo.

## Operations

- Store invite jobs in MongoDB and process bounded batches via an authenticated scheduler. Use Resend and React Email, atomic claims, bounded retries, configurable quotas and idempotency. Provider acceptance is the V1 status. Delivery webhooks are deferred. Cleanup handles expired demos, incomplete uploads and photo deletion retries.
- Use MongoDB-backed rate limits, origin validation for mutations, private no-store responses, secure capability handling and signed media access. Log request IDs and sanitised error codes without tokens or guest PII.
- Separate development and production databases, buckets and secrets. Keep external providers behind small integration modules. Verify backup and restore, OAuth callbacks, rate limits, uploads, scheduler and quotas before launch.
- Build in this order: scaffold and UI foundation, homepage and login UI, authentication, onboarding and dashboard, then the planning and guest features. Verify with lint, types, build, focused unit tests, replica-set integration tests and Playwright for user flows.
