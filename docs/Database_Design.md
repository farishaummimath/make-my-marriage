# Make My Marriage — V1 Database Design

Version 1.0 | Approved baseline updated 9 December 2026 | 15 collections

## Architecture

MongoDB Atlas, Mongoose, shared database and wedding-scoped collections; Auth.js Google OAuth with database sessions; private Cloudflare R2; Resend and React Email; MongoDB rate limiting; no Redis. Initial scale: 100 weddings. See [API Design](API_Design.md) for contract details. Vercel Hobby for initial development. Production scheduling is deferred until jobs are needed.

## Consolidation

Families merge into guests; RSVPs into eventInvitations; memberInvites into memberships; demoSessions into weddings. Accounts and shopping remain separate.

## Schema conventions

ObjectId identifiers; UTC instants and local YYYY-MM-DD wedding dates; INR amounts in integer paise. `?` means optional. Application-owned models have `_id`, `createdAt`, `updatedAt`. Wedding-owned models have `weddingId`. Audit fields where applicable: `createdBy`, `updatedBy?`. Soft deletion fields: `isDeleted=false`, `deletedAt?`, `deletedBy?` (tasks, guests, shopping items, expenses and vendors). Schemas below are design notation, not executable Mongoose code.

## 1. users

```typescript
{ name: String, email: String, emailVerified?: Date, image?: String }
```

Unique email; normalize trim/lowercase in adapter. Google only; no passwords. Create the verified Google identity and user in one transaction. Never link by email alone.

## 2. accounts

```typescript
{ userId: ObjectId, provider: String, providerAccountId: String,
  type: String, access_token?: String, refresh_token?: String,
  expires_at?: Number, token_type?: String, scope?: String, id_token?: String }
```

Unique (provider, providerAccountId); index userId. Retain only necessary OAuth credentials.

## 3. sessions

```typescript
{ userId: ObjectId, sessionTokenHash: String, expires: Date }
```

Unique sessionTokenHash; userId index; TTL expires. SHA-256 hashed high-entropy token; original in Secure HttpOnly cookie (SameSite Lax). Custom Auth.js adapter requires validation. 30-day expiry with renewal at most daily. Multiple devices and revocation supported.

## 4. weddings

```typescript
{
  type: "REAL" | "DEMO",
  bride: { name: String, photoId?: ObjectId, description?: String },
  groom: { name: String, photoId?: ObjectId, description?: String },
  weddingDate: String, slug: String, location: String, description?: String,
  timezone: String = "Asia/Kolkata", currency: String = "INR",
  status: "ACTIVE" | "COMPLETED", completedAt?: Date,
  website: {
    title: String, description?: String, coverImageId?: ObjectId,
    coupleStory?: String, theme: String,
    isPublished: Boolean = false, publishedAt?: Date,
    sections: { showCoupleStory: Boolean, showEvents: Boolean,
      showExpenses: Boolean, showLivestream?: Boolean }
  },
  gallery: { shareTokenHash?: String, encryptedToken?: EncryptedToken, tokenVersion: Number, isSharingEnabled: Boolean,
    isUploadEnabled: Boolean, tokenRotatedAt?: Date },
  settings: { rsvpEnabled: Boolean = true, rsvpCutoffHours: Number = 24 },
  demo?: { tokenHash: String, expiresAt: Date, lastActiveAt: Date },
  createdBy?: ObjectId, updatedBy?: ObjectId
}
```

Unique slug; partial unique gallery.shareTokenHash and demo.tokenHash; index (type, demo.expiresAt). Real weddings require creator. Website auto-created unpublished. Admin publishes or unpublishes. Public expense visibility defaults to false and is Admin-only. URL `/w/bride-groom-YYYYMMDD`, collision suffix, stable on date change. Demo metadata only for DEMO.

## 5. memberships

```typescript
{
  weddingId: ObjectId, userId?: ObjectId, email: String,
  role: "ADMIN" | "MANAGER",
  status: "PENDING" | "ACTIVE" | "EXPIRED" | "REVOKED" | "COMPLETED",
  invitation?: { tokenHash?: String, encryptedToken?: EncryptedToken, tokenVersion: Number, invitedBy: ObjectId,
    invitedAt: Date, expiresAt: Date, acceptedAt?: Date },
  joinedAt?: Date, endedAt?: Date, endedReason?: "LEFT"
}
```

Unique (weddingId,email); partial unique (weddingId,userId) for existing user IDs; partial unique invitation.tokenHash; index (weddingId,status); partial unique userId where status ACTIVE. One active wedding per organiser; retain history. Admin alone manages other organisers’ membership. Self-service leave changes the actor’s active membership to REVOKED and sets endedAt and endedReason LEFT under the same wedding lock as other membership mutations. Pending invite requires matching verified Google email, single-use token and a seven-day expiry check. Reissue expired invite in same record. No TTL on membership. Creator directly receives active Admin membership.

## 6. events

```typescript
{ weddingId: ObjectId, name: String, description?: String,
  startDateTime?: Date, endDateTime?: Date, coverImageId?: ObjectId, showOnWebsite: Boolean = false,
  venue?: { name: String, address: String, latitude?: Number,
    longitude?: Number, googlePlaceId?: String },
  livestreamUrl?: String, status: "DRAFT" | "UPCOMING" | "COMPLETED" | "CANCELLED" }
```

Audit fields. Index (weddingId,startDateTime), (weddingId,status). Selectable templates for Haldi, Mehendi, Sangeet, Wedding and Reception with no pre-created events. Drafts can omit start. Admins and Managers manage visibility. The public DTO requires an explicitly public, scheduled, uncancelled event on a published website. Visibility is independent of invitation access. External livestream is P1.

## 7. guests

```typescript
{ weddingId: ObjectId, name: String,
  contactPersonName: String, email?: String, phone?: String,
  familySize: Number = 1, relationship?: String,
  side: "BRIDE" | "GROOM" | "BOTH", notes?: String }
```

Audit and soft deletion fields. Index (weddingId,isDeleted,side), (weddingId,email). One record per household, including households of one. Store family name, primary contact, optional shared contact details and positive integer family size. No individual attendee names or guest login.

## 8. eventInvitations

```typescript
{ weddingId: ObjectId, eventId: ObjectId, guestId: ObjectId,
  maxGuests: Number, tokenHash: String, encryptedToken: EncryptedToken, tokenVersion: Number, expiresAt: Date,
  status: "ACTIVE" | "REVOKED", sentAt?: Date,
  rsvp: { response: "PENDING" | "ACCEPTED" | "DECLINED",
    attendingCount: Number = 0, respondedAt?: Date, updatedBy?: ObjectId } }
```

Audit fields. Unique (weddingId,eventId,guestId), unique tokenHash; index (weddingId,eventId,rsvp.response). Organiser sets the cap per event up to family size. Report household responses and confirmed attendees separately. Accept with count 1..maxGuests; pending/declined count 0. Plus/minus stepper without explicit maximum text. Same link via email, WhatsApp or copy. Editable until 24 hours before event; token expires after event; Admin override while the wedding is active. Atomic RSVP update.

## 9. tasks

```typescript
{ weddingId: ObjectId, eventId?: ObjectId, title: String, description?: String,
  assignedTo: ObjectId[] = [], priority: "LOW" | "MEDIUM" | "HIGH",
  status: "TODO" | "IN_PROGRESS" | "COMPLETED", dueDate?: Date,
  checklist: [{ _id: ObjectId, title: String, isCompleted: Boolean = false }],
  completedAt?: Date, completedBy?: ObjectId }
```

Audit and confirmed soft deletion fields. Defaults MEDIUM, TODO, empty checklist. Index weddingId+isDeleted with each of status, assignedTo, eventId, dueDate. Multiple assignees; checklist progress and overdue derived; task completion separate.

## 10. shoppingItems

```typescript
{ weddingId: ObjectId, eventId?: ObjectId, name: String, category?: String,
  quantity: Number = 1, unit?: String, estimatedCost?: Number,
  actualCost?: Number, assignedTo: ObjectId[], status: "PENDING" | "PURCHASED",
  purchasedAt?: Date, purchasedBy?: ObjectId, notes?: String }
```

Audit and soft deletion fields. Index weddingId+isDeleted with status, assignedTo, eventId, category. Independent of tasks and expenses; no automatic expense creation.

## 11. expenses

```typescript
{ weddingId: ObjectId, eventId?: ObjectId, title: String, category: String,
  amount: Number, paidAmount: Number, paymentDate?: Date,
  receiptId?: ObjectId, notes?: String }
```

Audit and soft deletion fields. Index weddingId+isDeleted with category and eventId. Integer paise; 0 <= paidAmount <= amount. Default paidAmount to amount. Both organiser roles manage expenses. Derive outstanding and payment status from the two amounts. Use one aggregation for private and public summaries. Public paid total and categories require an Admin-only opt-in on a published website, off by default. Keep individual expenses, receipts, vendor amounts and notes private. No payment history, schedules, reminders, budgeting or processing.

## 12. eventVendors

```typescript
{ weddingId: ObjectId, eventIds: ObjectId[], googlePlaceId?: String,
  name?: String, category: String, phone?: String, address?: String, manualDedupKey?: String,
  agreedAmount?: Number, status: "SHORTLISTED" | "CONFIRMED" | "CANCELLED",
  notes?: String }
```

Audit and soft deletion fields. Index weddingId+isDeleted with eventIds, category, status. Empty eventIds means wedding-level vendor. Unique partial indexes on (weddingId,googlePlaceId) and (weddingId,manualDedupKey) for active saved records. Normalise manual name and location/contact for deduplication. Persist Place IDs and organiser-entered data, and retrieve permitted Google details live with attribution. Search is limited to active-wedding Admins and Managers. Demo vendors are samples. No directory, vendor accounts, bookings or payments.

## 13. photos

```typescript
{ weddingId: ObjectId, eventId?: ObjectId, objectKey: String, stagingKey?: String,
  fileName: String, mimeType: String, fileSize: Number,
  purpose: "GALLERY" | "RECEIPT" | "BRIDE" | "GROOM" | "COVER" | "EVENT_COVER",
  uploadStatus: "PENDING" | "READY" | "DELETING", uploadExpiresAt?: Date,
  uploadedByType: "ORGANISER" | "GUEST", uploadedBy?: ObjectId,
  guestName?: String, approvalStatus?: "PENDING" | "APPROVED" | "REJECTED",
  approvedBy?: ObjectId, approvedAt?: Date }
```

Use an immutable final object key distinct from the presigned staging key. Unique objectKey; indexes (weddingId,approvalStatus), (weddingId,eventId). Private R2, signed access, 10 MB per photo, 20 per batch. Guest approval required; organiser gallery uploads auto-approved. Optional guest name, no email or login. One revocable wedding-wide link and QR code for viewing approved photos and optional uploads. Admins control the link and upload setting. Both organiser roles manage and moderate photos. Event grouping is supported. Website assets are separate. Use private signed delivery. No transformations, album-specific links or public gallery publication.

## 14. emailJobs

```typescript
{ weddingId: ObjectId, type: "MEMBER_INVITE" | "EVENT_INVITE",
  membershipId?: ObjectId, eventInvitationId?: ObjectId, recipientEmail: String,
  inviteDetails?: { weddingTitle: String, inviterName: String },
  status: "PENDING" | "PROCESSING" | "SENT" | "FAILED" | "CANCELLED",
  attempts: Number = 0, scheduledAt: Date, lockedUntil?: Date,
  sentAt?: Date, providerMessageId?: String, lastError?: String,
  idempotencyKey: String, tokenVersion: Number, requestHash?: String, batchKey?: String }
```

Unique idempotencyKey; indexes (status,scheduledAt), (status,lockedUntil), (weddingId,status). Exactly one reference based on type. New member invitation jobs store the wedding title and inviting organiser’s display name when queued so retries keep the same message. Atomic claim and lock recovery. Proposed 10 emails per 5 minutes, 80/day, configurable. Three attempts total; retries after 5 and 15 minutes. Rate-limit delays do not consume attempts. Stop on permanent failure, expiry, revocation or cancelled/completed event. Manual resend new job. SENT means provider accepted, not delivered. No real demo emails. Decrypt the current versioned token only after revalidating the recipient and resource state.

## 15. rateLimits

```typescript
{ key: String, count: Number, expiresAt: Date }
```

Unique key; TTL expiresAt. Atomic counters; handle expired counters independently of TTL. Per-IP public, per-user authenticated, stricter RSVP/upload/email limits. HTTP 429 and Retry-After.

## Relationships / ER diagram

```mermaid
erDiagram
 users ||--o{ accounts : has
 users ||--o{ sessions : has
 users o|--o{ memberships : joins
 weddings ||--o{ memberships : contains
 weddings ||--o{ events : contains
 weddings ||--o{ guests : contains
 weddings ||--o{ eventInvitations : contains
 guests ||--o{ eventInvitations : receives
 events ||--o{ eventInvitations : has
 weddings ||--o{ tasks : contains
 weddings ||--o{ shoppingItems : contains
 weddings ||--o{ expenses : contains
 weddings ||--o{ eventVendors : contains
 weddings ||--o{ photos : contains
 weddings ||--o{ emailJobs : contains
 events }o--o{ eventVendors : associated
 events o|--o{ tasks : groups
 events o|--o{ shoppingItems : groups
 events o|--o{ expenses : groups
 events o|--o{ photos : groups
 memberships o|--o{ emailJobs : generates
 eventInvitations o|--o{ emailJobs : generates
```

rateLimits is independent. Tasks and shopping reference multiple organisers. Embedded models: bride, groom, website, gallery, settings and demo in weddings; invitation in memberships; venue in events; RSVP in eventInvitations; checklist in tasks. Keep unbounded data separate.

## Data integrity and security

Validate authentication, membership, role, status and tenant ownership for every private operation. All references must belong to the same wedding. Validate conditional fields, positive integer guest counts, positive quantities, nonnegative monetary values, event date ordering, file size and allowed status transitions. Use transactions for wedding creation with admin membership, invitation acceptance, wedding completion and releasing memberships, and invitation/job creation. Use atomic updates for RSVP, checklist, counters and locks. External email and storage require retry-safe handling. High-entropy tokens hashed with SHA-256; original tokens cannot be recovered from hashes. Store AES-256-GCM ciphertext, nonce, tag and key version for reusable or queued invite and gallery tokens. Keep keys server-side, bind ciphertext to record ID and purpose, and clear retired ciphertext. Do not log secrets or PII. Validate expiration independently of TTL. Public access limited to published website and token-authorised guest resources.

## Deletion and demo isolation

Use soft deletion for tasks, guests, shopping, expenses and vendors. Only tasks have a V1 restore flow. Exclude deleted records from listings and aggregates. Retain memberships, RSVP and email history. Hide photos immediately via a deletion state and retry R2 cleanup before removing metadata. Rejected media remains private until removed. Remove expired incomplete uploads after 24 hours. Sessions and rate limits use TTL. Ashu's Marriage demo has isolated weddingId and token, no login, simulated external side effects. Demo access expires after 24 hours. Scheduled cleanup: disable expired demo access, remove child records and storage objects, then remove parent; retry safely and never delete REAL weddings. No TTL on wedding parent because TTL does not cascade.

## Lifecycle and implementation verification

- Completion moves active memberships to completed, revokes pending invites, cancels unsent jobs and disables guest uploads. Only Admins can complete after explicit confirmation. Eligible completed members have read-only history. Revoked members have no access. Admins retain unpublish, link revocation and photo deletion. Existing public sharing continues. No reopening or permanent wedding deletion.
- Add a version field to mutable records, wedding creation idempotency metadata scoped to the creator, demo audit actor support, and lease and quota state in rateLimits. Use partial unique indexes for wedding creation keys and email batch plus invitation keys.
- Verify the custom Auth.js session adapter, Google Places retention rules, private media finalisation, provider quotas and backups before launch. Decide production scheduler when jobs are needed.

## Out of scope

Redis, vendor booking and payments, guest authentication, image processing, budgeting and individual attendee tracking.
