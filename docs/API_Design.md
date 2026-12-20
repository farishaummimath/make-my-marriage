# Make My Marriage — V1 API Design

Version 1.0 | Approved baseline updated 9 December 2026

## 1. Scope and architecture

REST JSON APIs using Next.js App Router Route Handlers, TypeScript, Zod, Mongoose and MongoDB Atlas. Auth.js Google OAuth with database sessions; Cloudflare R2 private media; Resend email queue. Modular monolith on Vercel, no Redis. Supports approximately 100 weddings. Based on the approved 15-collection database design. Confirmed product decisions and implementation defaults are recorded in [DECISIONS.md](../DECISIONS.md). Integration contracts still require verification.

## 2. API contract

Base `/api/v1`; Auth.js remains at `/api/auth/[...nextauth]`. All paths below are relative to `/api/v1` unless stated. `W` denotes `/weddings/{weddingId}`. IDs are 24-character ObjectId strings; dates are ISO 8601 UTC instants, except weddingDate which is YYYY-MM-DD in wedding timezone (Asia/Kolkata). Money is integer INR paise. JSON camelCase. Never expose MongoDB internals, hashes, OAuth credentials, or storage keys in public DTOs.

Success: `{"success":true,"data":{}}`. Lists: `{"success":true,"data":[],"meta":{"page":1,"limit":20,"total":0,"totalPages":0}}`. Errors: `{"success":false,"error":{"code":"VALIDATION_ERROR","message":"Invalid input","details":[{"field":"name","message":"Required"}]},"requestId":"..."}`.

GET 200; POST create 201; queued work 202; PATCH/action 200; DELETE 204 (no body). Errors: 400 malformed input, 401 missing session, 403 insufficient permission, 404 missing or cross-tenant resource, 409 conflict, 410 expired link, 413 oversized payload, 415 unsupported media, 422 semantic validation, 429 rate limit with Retry-After, 500 generic server error, 503 temporary dependency failure. Include X-Request-Id. Do not leak internal exceptions.

Pagination defaults page=1, limit=20, max=100; deterministic sorting with ID tie-breaker. Allowlisted sort/filter fields only. Search q max 100 characters, escaped literal search. Reject unknown write fields; PATCH changes supplied fields only; null clears explicitly nullable fields. IDs, role, weddingId, audit fields and derived totals cannot be mass-assigned. Text trimmed, plain text by default, names max 120, descriptions/notes max 2000. Lists use bounded arrays (bulk operations max 100). Private/token responses use Cache-Control: no-store.

## 3. Authorization and lifecycle

A = active Admin; M = active Manager; R = active or completed member of the requested wedding; U = Google-authenticated user; P = public; T = scoped capability token; D = isolated demo; I = authenticated internal worker. A/M have full operational permissions except membership management, publishing, gallery sharing controls and wedding completion, which are Admin-only. Every tenant query includes weddingId and resource ID; referenced records must belong to the same wedding. Never trust role or tenant claims supplied by browser. Completed weddings are read-only for former active members; revoked members cannot read. Admin may still unpublish, revoke gallery access and delete photos for privacy after completion. Public expense visibility and other planning settings are read-only after completion. No reopening or permanent wedding deletion in V1; account/data erasure requests handled through a controlled support process. Completion cancels pending invites/jobs and disables guest uploads. Public site and approved gallery remain available if enabled.

## 4. Authentication

| Method   | Path                   | Access  | Contract                                                               |
| -------- | ---------------------- | ------- | ---------------------------------------------------------------------- |
| GET/POST | /api/auth/* (absolute) | Auth.js | Google sign-in, callback, session, sign-out; framework-native response |
| GET      | /me                    | U       | User id, name, email, image, activeWedding {id,role} or null           |

Use a pinned Auth.js v5 beta after compatibility verification. Google verified email only; no passwords or separate OTP. Database session expires after 30 days, refreshed at most daily. Secure HttpOnly SameSite=Lax cookie; custom adapter hashes high-entropy session tokens with SHA-256 and implements all lookup/update/delete operations consistently. Auth.js handles OAuth state/PKCE and its own CSRF. Application mutations validate same-origin Origin/Host, including token and demo routes; no wildcard CORS. Logout revokes current session. Membership checked on every request, not cached in session.

## 5. Weddings and dashboard

| Method | Path        | Access | Contract                                                                                           |
| ------ | ----------- | ------ | -------------------------------------------------------------------------------------------------- |
| POST   | /weddings   | U      | bride{name}, groom{name}, weddingDate, location, title?, description?; returns id,slug,status,role |
| GET    | /weddings   | U      | Own active/completed memberships and wedding summaries                                             |
| GET    | W           | R      | Wedding details, settings, role                                                                    |
| PATCH  | W           | A/M    | title, partner names and photo IDs, location, description, weddingDate; slug remains stable        |
| GET    | W/dashboard | R      | Event, guest, task, shopping, vendor and expense summaries                                         |
| PATCH  | W/settings  | A      | rsvpEnabled; cutoff fixed at 24 hours                                                              |
| POST   | W/complete  | A      | confirm: true; returns completed status and timestamp                                              |

The optional title seeds website configuration and the organiser overview. Blank or omitted titles default to the joined partner names. The active Admin or Manager can edit wedding details from Overview. Keep an unchanged historical date and require today or later in Asia/Kolkata when changing it. For creation, validate weddingDate against today in Asia/Kolkata and return a weddingDate field error for past dates. Create the wedding, unpublished website configuration and creator Admin membership in one transaction. Start with no events. Offer Haldi, Mehendi, Sangeet, Wedding and Reception as selectable templates. Gallery sharing and public expenses start disabled. Keep a stable slug with a collision suffix. A unique partial active membership index enforces one active wedding under concurrency and conflicts return 409. Completion releases active memberships, revokes pending organiser invitations, disables uploads and cancels unsent jobs. Serialize membership mutations against completion using a wedding document write in the transaction. Dashboard returns household totals and response counts separately from confirmed attendees, per-event invitation/attendance counts, upcoming events, organiser counts, overdue task counts, shopping/vendor summaries, expense summaries and days to wedding. Derive these values and keep per-event attendance distinct from unique wedding attendance.

## 6. Memberships

| Method | Path                         | Access | Contract                                                          |
| ------ | ---------------------------- | ------ | ----------------------------------------------------------------- |
| GET    | W/memberships                | R      | Team list, filter status/role                                     |
| POST   | W/memberships/invite         | A      | email, role ADMIN or MANAGER; pending membership and queued email |
| POST   | W/memberships/{id}/resend    | A      | Rotate token, queue new email                                     |
| PATCH  | W/memberships/{id}           | A      | role; active members only                                         |
| DELETE | W/memberships/{id}           | A      | Revoke membership, retain history                                 |
| POST   | W/memberships/leave          | A/M    | Explicit confirmation; revoke the caller’s active membership      |
| POST   | /member-invitations/validate | T      | token; minimal wedding name and validity                          |
| POST   | /member-invitations/accept   | U+T    | token; returns weddingId, role                                    |

Invitation expires in 7 days; single-use; email normalized and matched to verified Google identity. Accept atomically checks token, active wedding, membership and unique active user index. Duplicate pending/active returns 409; resend rotates previous token and cancels stale jobs. Last active Admin cannot be removed or demoted; serialize changes with wedding write to prevent concurrent removal. Revocation immediately removes access. Reinviting revoked/expired members reuses membership record; historical audit timestamps retained, not full role history. Never return invitation tokens in lists. The /join landing page reads the fragment, posts the token and retains it in a short-lived HttpOnly cookie scoped to an opaque invitation reference. Google OAuth receives the invited email as a login hint and returns to that reference. Opening an invitation neither creates an account nor accepts membership. Switch account ends the previous Make My Marriage session before starting Google OAuth and preserves the pending invitation cookie across the callback. Clear the invitation cookie on acceptance or expiry. Confirmed self-service leave scopes the write to the signed-in organiser, shares the wedding membership lock, returns 409 for the last Admin and immediately revokes access. The web flow uses a server action and redirects to the Post-Leave screen. A former member with no active wedding who opens a workspace route sees Access Denied.

## 7. Events

| Method | Path          | Access | Contract                                                                                |
| ------ | ------------- | ------ | --------------------------------------------------------------------------------------- |
| GET    | W/events      | R      | Filter status; sorted by date, drafts last                                              |
| POST   | W/events      | A/M    | name, description?, startDateTime?, endDateTime?, venue?, coverImageId?, showOnWebsite? |
| GET    | W/events/{id} | R      | Event details and RSVP summary                                                          |
| PATCH  | W/events/{id} | A/M    | Editable event fields including showOnWebsite; schedule or complete                     |
| DELETE | W/events/{id} | A/M    | Cancel event, retain references                                                         |

Statuses DRAFT, UPCOMING, COMPLETED, CANCELLED (DRAFT added to database enum). Draft creation and scheduling must match the wedding selected when the form loaded. Scheduling requires the current draft version and a future start. Dashboard upcoming events exclude elapsed starts without automatically marking them completed. Scheduled events require start; end >= start. Drafts cannot be invited to or shown publicly. All events start private, including when started from a template. Admins and Managers can change showOnWebsite after creation. Public event visibility also requires a scheduled, uncancelled event and a published site. Visibility and website publication changes leave existing invitations and RSVP access intact. Venue {name,address,latitude?,longitude?,googlePlaceId?}; validate coordinates. P1 livestream support uses an HTTPS YouTube allowlist; render sanitized embed, never arbitrary HTML. Cancellation revokes event invitations and cancels queued jobs. Date changes update invitation expiry/cutoff; existing RSVP retained, no automatic email. Completed/cancelled events reject new invitations. Effective event end is endDateTime or start + 6 hours if unspecified.

## 8. Guests

| Method | Path          | Access | Contract                                                                    |
| ------ | ------------- | ------ | --------------------------------------------------------------------------- |
| GET    | W/guests      | R      | q,side,page,limit                                                           |
| POST   | W/guests      | A/M    | name,contactPersonName,email?,phone?,familySize?,relationship?,side?,notes? |
| GET    | W/guests/{id} | R      | Guest and event invitation summaries                                        |
| PATCH  | W/guests/{id} | A/M    | Editable guest fields                                                       |
| DELETE | W/guests/{id} | A/M    | Soft delete and revoke invitations                                          |
| POST   | W/guests/bulk | A/M    | guests[] max 100; atomic creation                                           |

One record per household, including a household of one. Store family name, primary contact, contact details and family size 1–100. No individual attendee names. Side defaults BOTH. Contact optional; shared contact allowed. Phone normalized to E.164 where supplied. Changing family size does not silently alter existing event caps; reject reduction below any active cap until organiser adjusts invitations. Deletion cancels unsent emails. No guest login.

## 9. Event invitations and RSVP

| Method | Path                                     | Access | Contract                                                             |
| ------ | ---------------------------------------- | ------ | -------------------------------------------------------------------- |
| GET    | W/events/{eventId}/invitations           | R      | Filter RSVP response; paginated                                      |
| POST   | W/events/{eventId}/invitations           | A/M    | guests:[{guestId,maxGuests}] max 100; returns invitation IDs         |
| PATCH  | W/events/{eventId}/invitations/{id}      | A/M    | maxGuests; cannot lower below accepted count                         |
| DELETE | W/events/{eventId}/invitations/{id}      | A/M    | Revoke invitation                                                    |
| POST   | W/events/{eventId}/invitations/{id}/link | A/M    | Return existing valid share URL; rotate only if explicitly requested |
| POST   | W/events/{eventId}/invitations/send      | A/M    | invitationIds[], Idempotency-Key; queue emails, per-item outcome     |
| PATCH  | W/events/{eventId}/invitations/{id}/rsvp | A      | response, attendingCount; manual override                            |
| POST   | /public/rsvp/details                     | T      | token; event details, current response, editable flag                |
| POST   | /public/rsvp/respond                     | T      | token,response,attendingCount; returns saved RSVP                    |

One invitation per event and guest; repeated create returns existing active invitation without resetting RSVP. Revoked invitation can be reissued with new token and reset RSVP. Each event invitation has maxGuests between 1 and the household familySize. ACCEPTED requires count 1..maxGuests; DECLINED count 0; PENDING reserved for organiser reset. Guest edits on active weddings until 24 hours before event start; token expires at effective event end. Admin may override after cutoff while wedding active. Public response excludes private guest contact and notes; do not display explicit cap, but provide canIncrement/canDecrement and validate server-side. Guest link reusable until expiry/revocation. WhatsApp share uses client-generated wa.me link; no WhatsApp API. Email optional; missing email reported as skipped, manual sharing remains available. Email queue does not imply delivery. Link rotation cancels stale queued jobs. Token passed in POST body, never logged. The /rsvp frontend link uses a URL fragment and removes it after reading; retain token in memory only.

## 10. Tasks

| Method | Path                            | Access | Contract                                                                |
| ------ | ------------------------------- | ------ | ----------------------------------------------------------------------- |
| GET    | W/tasks                         | R      | status,priority,eventId,assignedTo,dueBefore,q                          |
| POST   | W/tasks                         | A/M    | title,description?,eventId?,assignedTo[],priority?,dueDate?,checklist[] |
| GET    | W/tasks/{id}                    | R      | Full task                                                               |
| PATCH  | W/tasks/{id}                    | A/M    | Editable fields including status                                        |
| DELETE | W/tasks/{id}                    | A/M    | Soft delete                                                             |
| POST   | W/tasks/{id}/restore            | A/M    | Restore soft-deleted task                                               |
| POST   | W/tasks/{id}/checklist          | A/M    | title; returns checklist item                                           |
| PATCH  | W/tasks/{id}/checklist/{itemId} | A/M    | title?,isCompleted?                                                     |
| DELETE | W/tasks/{id}/checklist/{itemId} | A/M    | Remove checklist item                                                   |

TODO default, IN_PROGRESS, COMPLETED; priority MEDIUM default. Assignees are active wedding user IDs; max 20. Checklist max 100. Completion stamps completedAt/By; reopening clears them. Checklist completion independent of task status. Overdue derived from dueDate and status. Soft-deleted tasks excluded by default; includeDeleted=true for restore view. Restore removes revoked assignees and returns warning. Use atomic nested updates for checklist.

## 11. Shopping

| Method | Path                  | Access | Contract                                                                               |
| ------ | --------------------- | ------ | -------------------------------------------------------------------------------------- |
| GET    | W/shopping-items      | R      | status,eventId,category,assignedTo,q                                                   |
| POST   | W/shopping-items      | A/M    | name,category?,quantity?,unit?,estimatedCost?,actualCost?,eventId?,assignedTo[],notes? |
| GET    | W/shopping-items/{id} | R      | Item                                                                                   |
| PATCH  | W/shopping-items/{id} | A/M    | Editable fields, status PENDING/PURCHASED                                              |
| DELETE | W/shopping-items/{id} | A/M    | Soft delete                                                                            |

One filterable shopping list per wedding. Quantity positive, default 1; costs nonnegative paise. PURCHASED stamps purchasedAt/By; reverting clears them. No automatic expense creation; avoid double counting. Shopping cost is separate from expense totals.

## 12. Expenses

| Method | Path               | Access | Contract                                                                                 |
| ------ | ------------------ | ------ | ---------------------------------------------------------------------------------------- |
| GET    | W/expenses         | R      | category,eventId,dateFrom,dateTo,q                                                       |
| POST   | W/expenses         | A/M    | title,category,amount,paidAmount?,paymentDate?,eventId?,receiptId?,notes?                |
| GET    | W/expenses/{id}    | R      | Expense details with derived outstanding and UNPAID, PARTIALLY_PAID or FULLY_PAID status |
| PATCH  | W/expenses/{id}    | A/M    | Editable fields                                                                          |
| DELETE | W/expenses/{id}    | A/M    | Soft delete                                                                              |
| GET    | W/expenses/summary | R      | totalAmount,totalSpent,totalUnpaid,categoryBreakdown                                     |

Retain amount and paidAmount; default paidAmount=amount; 0 <= paidAmount <= amount. Derive payment status and outstanding. A zero-value expense is fully paid. Public totalSpent=sum paidAmount; category breakdown uses paidAmount. No payment history, schedules, reminders, budgeting or processing. Receipt access private via media endpoint; receiptId maps to verified R2 object reference. Use integer safe bounds and aggregation. Public website exposes only total spent and category totals when enabled.

## 13. Vendors

| Method | Path                       | Access | Contract                                                                               |
| ------ | -------------------------- | ------ | -------------------------------------------------------------------------------------- |
| GET    | W/vendors/search           | A/M    | q?,category?,city?,area?,lat?,lng?,radius?,pageToken?; Google Places search            |
| GET    | W/vendors/places/{placeId} | A/M    | Live permitted place details                                                           |
| GET    | W/vendors                  | R      | category,status,eventId,q                                                              |
| POST   | W/vendors                  | A/M    | googlePlaceId? or manual name,category,phone?,address?,eventIds[],agreedAmount?,notes? |
| GET    | W/vendors/{id}             | R      | Saved vendor and optional live details                                                 |
| PATCH  | W/vendors/{id}             | A/M    | eventIds,category,status,agreedAmount,notes; manual contact fields                     |
| DELETE | W/vendors/{id}             | A/M    | Soft delete                                                                            |

Google Places API (New) live discovery requires an active-wedding Admin or Manager. Search by vendor name, category, city or area. Use a server-side key, field masks and rate limits. Display available ratings, details, contact, photos and location with attribution. Persist Place ID and organiser-entered data; retrieve Google-derived name/contact/rating/photos/location live unless applicable terms explicitly permit storage. No scraping or persistent Google photo copies. Status SHORTLISTED default, CONFIRMED, CANCELLED. Multiple event IDs allowed, empty means wedding-wide. Deduplicate live saved records per wedding by Place ID and manual records by a normalised name and location/contact key. No anonymous live search, maintained directory, vendor accounts, bookings or payments. The demo uses sample vendors.

## 14. Media and gallery

| Method | Path                             | Access | Contract                                                                                |
| ------ | -------------------------------- | ------ | --------------------------------------------------------------------------------------- |
| POST   | W/media/uploads                  | A/M    | purpose, files[{fileName,mimeType,fileSize}] ; returns uploadId, signed PUT URL, expiry |
| POST   | W/media/uploads/complete         | A/M    | uploadIds[]; verify and return media IDs                                                |
| GET    | W/media/{id}/url                 | R      | Short-lived signed read URL after purpose/ownership check                               |
| GET    | W/photos                         | R      | eventId,approvalStatus,page,limit                                                       |
| PATCH  | W/photos/{id}/approval           | A/M    | APPROVED or REJECTED                                                                    |
| DELETE | W/photos/{id}                    | A/M    | Hide immediately, remove R2 object asynchronously                                       |
| POST   | W/gallery/share                  | A      | Enable and return existing/new link                                                     |
| POST   | W/gallery/rotate                 | A      | Replace token and return link                                                           |
| PATCH  | W/gallery/settings               | A      | isSharingEnabled,isUploadEnabled                                                        |
| POST   | /public/gallery/details          | T      | token; approved photos, pagination, uploadAllowed                                       |
| POST   | /public/gallery/uploads          | T      | token,files[],guestName?,eventId?                                                       |
| POST   | /public/gallery/uploads/complete | T      | token,uploadIds[]                                                                       |

One wedding-wide link/QR for view and upload; no guest account. Private R2, direct signed PUT, 10 MB/photo, 20 files/batch; JPEG/PNG/WebP only; no image transformations. Upload URL 5 minutes, read URL 5 minutes. Verify actual object size, content signature and expected key before publishing; reject/delete invalid files. Finalise verified content under a key that the PUT permission cannot overwrite. Use the photos collection for media metadata with purpose GALLERY/RECEIPT/BRIDE/GROOM/COVER/EVENT_COVER, uploadStatus PENDING/READY/DELETING, uploadExpiresAt, uploader scope and optional gallery approval. These fields extend the existing collection. Receipts accept PDF additionally, served attachment; public website assets must be READY and explicitly selected. Organiser gallery uploads auto-approved; guest uploads pending until approved. Rejected images retained until Admin deletes; cleanup incomplete uploads after 24h. Gallery URL /g passes the token via a fragment and POST. It shows only approved READY gallery images. Website couple and cover photos use separate purposes. Gallery photos are excluded from the public website. Guest upload completion rechecks token, wedding status and upload setting. Revocation blocks new signed URLs immediately; already issued URLs expire within 5 minutes. CDN must not bypass private authorization; no public bucket. Delete uses tombstone and retryable cleanup, remove metadata after object deletion. Completed Admin retains privacy deletion and sharing revocation rights.

## 15. Public wedding website

| Method | Path                         | Access | Contract                                                                           |
| ------ | ---------------------------- | ------ | ---------------------------------------------------------------------------------- |
| GET    | W/website                    | R      | Full configuration and preview DTO                                                 |
| PATCH  | W/website                    | A/M    | title,description,coverImageId,coupleStory,theme,sections (excluding showExpenses) |
| PATCH  | W/website/expense-visibility | A      | showExpenses; defaults to false                                                    |
| POST   | W/website/publish            | A      | Publish validated website                                                          |
| POST   | W/website/unpublish          | A      | Disable public access                                                              |
| GET    | /public/weddings/{slug}      | P      | Published allowlisted website DTO                                                  |

Website auto-created unpublished; stable `/w/{slug}`. Public DTO: couple names/photos/story, selected theme, explicitly public scheduled uncancelled events, wedding location, P1 livestream and Admin-enabled paid expense summary. Use the same paid aggregation as the private tracker. Exclude gallery photos and upload capabilities. Public website link is not authentication. No guest list, RSVP details, contacts, private notes, receipts or membership info. Default showExpenses=false. Public responses no-store so unpublish takes effect promptly. Unpublished/missing slug 404. Theme allowlist, no user HTML/scripts.

## 16. Demo

| Method | Path        | Access | Contract                                                                   |
| ------ | ----------- | ------ | -------------------------------------------------------------------------- |
| POST   | /demo       | P      | Create isolated sample wedding; set HttpOnly demo cookie; return weddingId |
| GET    | /demo       | D      | Current demo metadata                                                      |
| POST   | /demo/reset | D      | Replace sample data atomically; rotate demo token                          |
| DELETE | /demo       | D      | Revoke demo session and schedule cleanup                                   |

Demo uses same operational handlers through a restricted demo actor, never real membership. Sample actor IDs are demo-only, no real Google user required; audit fields allow demo actor or null. Demo expires 24 hours after creation; no extension. No real emails, external vendor calls, public publishing or shareable guest links; simulate outcomes and use sample media. Demo uploads disabled to limit abuse. All demo queries require matching demo wedding and token; real session cannot grant access. Cleanup deletes child records and R2 objects before parent, retry on failure. No TTL on wedding parent. Demo cannot convert into real wedding.

## 17. Email queue and internal workers

| Method | Path                   | Access | Contract                                                     |
| ------ | ---------------------- | ------ | ------------------------------------------------------------ |
| GET    | W/email-jobs           | R      | Delivery queue status, type, reference, attempts; no secrets |
| GET    | /internal/jobs/email   | I      | Claim and process due jobs                                   |
| GET    | /internal/jobs/cleanup | I      | Expired demo, incomplete uploads, deletion retries           |

Internal GET supports Vercel Cron invocation; require Authorization Bearer CRON_SECRET, no caching, no public invocation. Email worker every 5 minutes, max 10 jobs/run, initial quota 80/day configurable, UTC quota window aligned to provider. Use Vercel Hobby for initial development. Decide production scheduler and any plan upgrade when jobs are needed. Verify cadence and plan support before launch. Atomic claims with 2-minute lease, bounded execution, recover expired locks. Global worker lease and atomic quota reservation in rateLimits prevent concurrent oversending. Max 3 attempts, retry after 5 and 15 minutes, respect provider Retry-After; quota deferral does not consume attempt. Permanent errors fail immediately. Revalidate membership/invitation token version, expiry, recipient and wedding state before send. Use stable provider idempotency key per job; ambiguous delivery after provider deduplication window requires manual review rather than blind resend. SENT means provider accepted, not delivered. No delivery webhook in V1. Cleanup hourly. Never send demo emails.

## 18. Token storage and security

Generate 32 random bytes base64url; store SHA-256 lookup hash. For share links and queued email retrieval, additionally store AES-256-GCM encrypted token with nonce, tag and key version in the relevant membership/eventInvitation/wedding gallery record. Bind ciphertext to record ID and purpose using authenticated associated data. Encryption key in server secret manager, never MongoDB. Rotate token increments version; jobs store tokenVersion and recipient snapshot; no plaintext token in jobs or logs. Single-use membership token ciphertext removed on acceptance. RSVP/gallery token ciphertext retained until revocation/expiry. Demo and session tokens hash-only. Use constant-time comparison where comparing secrets. Referrer-Policy: no-referrer on token pages; no third-party analytics there. Validate origin, sanitize output, CSP, HTTPS, secure cookies. Never accept arbitrary remote URLs for server fetches. Log request ID, route template, status, duration and sanitized error code only.

## 19. Rate limiting and consistency

MongoDB atomic fixed-window counters, hashed keys, explicit window expiry checks plus TTL. Initial defaults: authenticated 120/min/user, public 60/min/IP, RSVP writes 10/min/token and 30/min/IP, upload initiation 5/min/token or user and 20/min/IP, email enqueue 5/min/admin or manager and 100 recipients/hour/wedding, vendor search 20/min/user, demo create 3/hour/IP. Apply both IP and token/user limits where specified. Trusted platform IP headers only. Return 429 Retry-After. Limits configurable; fail closed for sensitive mutations when limiter unavailable.

Transactions for wedding creation/completion, membership transitions, bulk guest creation, invitation creation and enqueue. External R2/Resend calls outside MongoDB transactions; use retryable state transitions. Idempotency-Key required for email enqueue and wedding creation; store operation key and request hash with existing wedding/email job records, reject same key with different payload. For other create requests, client disables duplicate submission and unique indexes enforce natural keys where applicable. Optimistic concurrency on mutable records via version field and If-Match for PATCH/DELETE; return 409 on stale version. Server increments version on writes. No separate idempotency or audit collection in V1.

## 20. Required database alignment (still 15 collections)

Add DRAFT event status, optional startDateTime and showOnWebsite default false; media purpose/upload lifecycle fields in photos; encrypted token fields and tokenVersion in memberships, eventInvitations and weddings.gallery; emailJobs tokenVersion and request/batch idempotency metadata; wedding creation idempotency metadata; version fields on mutable resources; optional demo audit actor; soft-delete fields on guests, shoppingItems, expenses and eventVendors; rateLimits lease/quota support. Add unique partial wedding creation key scoped to creator, and unique email job key per batch+invitation. Store weddingDate as a local YYYY-MM-DD calendar date and derive the initial slug from it. Keep existing 15 collections, update schema before implementation. Receipt and website media references use photos IDs rather than accepting arbitrary object keys.

## 21. Implementation structure

`app/api/v1/.../route.ts` thin handlers; `src/modules/{auth,weddings,memberships,events,guests,invitations,tasks,shopping,expenses,vendors,media,website,demo,email}` contains schemas, services, repositories and DTO mappers. Shared `src/lib/{db,auth,authorization,errors,rate-limit,tokens,storage,logger}`. Handler order: request ID → authentication/capability → rate limit → Zod validation → tenant/role checks → service → DTO/error mapping. Server components may call same services directly with identical authorization, not bypass them. Node.js runtime for Mongoose. Separate dev/prod databases, buckets and secrets. Structured console logs in Vercel. Daily database backup and periodic restore test; enable appropriate Atlas backup tier before production.

## 22. Acceptance tests and rollout

Unit: Zod boundaries, RSVP cutoff/timezone, token expiry and rotation, money aggregation, role rules, DTO redaction. Integration: MongoDB replica-set transactions, duplicate active wedding race, last-admin race, cross-tenant ID attempts, stale version, soft deletion, cancelled events, email retry/lease recovery, upload verification and cleanup. E2E Playwright: Google test-auth flow, onboarding, organiser invite/accept, family RSVP, tasks/shopping/expenses, gallery approval/revocation, publish/unpublish, completed history and demo isolation. Mock Google Places/Resend/R2 in CI; test actual provider sandbox before production. Verify custom Auth.js adapter, cron plan, Places storage terms and R2 signed URL behavior against deployed versions. No claim of passing tests yet.

Implementation order: scaffold and UI foundation → homepage and login UI → authentication → onboarding and dashboard → events, households, RSVP and invitations → planning → media, website and demo → launch verification. Add the email worker when invitations need delivery. Out of scope: payments, budgets, vendor booking, guest accounts, native mobile app, Redis, image processing, multiple simultaneous active weddings, WhatsApp Business API, full audit trail.

## 23. Endpoint inventory

**0 endpoint entries**, counting the Auth.js wildcard once.
