import { createDecipheriv, randomUUID } from "node:crypto";

import { Types } from "mongoose";

import { getDatabase } from "@/lib/db";

type Id = Types.ObjectId;
type InviteDetails = { weddingTitle: string; inviterName: string };
type Job = {
  _id: Id;
  weddingId: Id;
  membershipId: Id;
  recipientEmail: string;
  inviteDetails?: InviteDetails;
  type: "MEMBER_INVITE";
  status: "PENDING" | "PROCESSING" | "SENT" | "FAILED" | "CANCELLED";
  attempts: number;
  tokenVersion: number;
  idempotencyKey: string;
  scheduledAt: Date;
  lockedUntil?: Date;
  firstAttemptAt?: Date;
  claim?: string;
  sentAt?: Date;
  providerMessageId?: string;
  lastError?: string;
};
type Member = {
  _id: Id;
  weddingId: Id;
  email: string;
  status: string;
  invitation?: {
    expiresAt: Date;
    tokenVersion: number;
    encryptedToken?: {
      ciphertext: string;
      nonce: string;
      tag: string;
      keyVersion: number;
    };
  };
};

const minute = 60_000;
const day = 24 * 60 * minute;

function settings() {
  const {
    RESEND_API_KEY,
    EMAIL_FROM,
    AUTH_URL,
    TOKEN_ENCRYPTION_KEY,
    TOKEN_ENCRYPTION_KEY_VERSION,
  } = process.env;
  if (
    !RESEND_API_KEY ||
    !EMAIL_FROM ||
    !AUTH_URL ||
    !TOKEN_ENCRYPTION_KEY ||
    !/^[a-f0-9]{64}$/i.test(TOKEN_ENCRYPTION_KEY)
  )
    return null;
  const origin = new URL(AUTH_URL);
  if (
    origin.protocol !== "https:" &&
    !(origin.protocol === "http:" && origin.hostname === "localhost")
  )
    return null;
  const quota = Number(process.env.EMAIL_DAILY_QUOTA || 80);
  const keyVersion = Number(TOKEN_ENCRYPTION_KEY_VERSION || 1);
  if (
    !Number.isSafeInteger(quota) ||
    quota < 1 ||
    !Number.isSafeInteger(keyVersion) ||
    keyVersion < 1
  )
    return null;
  return {
    apiKey: RESEND_API_KEY,
    sender: EMAIL_FROM,
    origin,
    key: Buffer.from(TOKEN_ENCRYPTION_KEY, "hex"),
    keyVersion,
    quota,
  };
}

export function renderMemberInvitation(link: URL, details?: InviteDetails) {
  const title = details?.weddingTitle.replace(/\s+/g, " ").trim();
  const inviter = details?.inviterName.replace(/\s+/g, " ").trim();
  const subject = title
    ? `You’re invited to ${title}`
    : "You’re invited to a wedding workspace";
  const introduction =
    title && inviter
      ? `${inviter} invited you to help organise ${title} on Make My Marriage.`
      : "You’ve been invited to help organise a wedding on Make My Marriage.";
  return {
    subject,
    text: `${introduction}\n\nOpen this invitation and sign in with the Google account for this email address:\n${link.href}\n\nThe invitation expires after seven days.`,
  };
}

export async function runInvitationEmailWorker(send: typeof fetch = fetch) {
  const config = settings();
  if (!config) return null;
  const db = await getDatabase();
  const jobs = db.collection<Job>("emailJobs");
  const memberships = db.collection<Member>("memberships");
  const weddings = db.collection<{ _id: Id; type: string; status: string }>(
    "weddings",
  );
  const limits = db.collection<{
    _id: string;
    key: string;
    count: number;
    expiresAt: Date;
    lease?: string;
  }>("rateLimits");
  const lease = randomUUID();
  const started = new Date();
  const leaseKey = "member-email-worker";
  try {
    await limits.updateOne(
      { _id: leaseKey, expiresAt: { $lte: started } },
      {
        $set: {
          key: leaseKey,
          expiresAt: new Date(started.getTime() + 2 * minute),
          lease,
          count: 0,
        },
      },
      { upsert: true },
    );
  } catch (error) {
    if (
      typeof error === "object" &&
      error &&
      "code" in error &&
      error.code === 11000
    )
      return { processed: 0 };
    throw error;
  }

  let processed = 0;
  try {
    while (processed < 10 && Date.now() - started.getTime() < 50_000) {
      const now = new Date();
      const claim = randomUUID();
      const job = await jobs.findOneAndUpdate(
        {
          type: "MEMBER_INVITE",
          $or: [
            { status: "PENDING", scheduledAt: { $lte: now } },
            { status: "PROCESSING", lockedUntil: { $lte: now } },
          ],
        },
        {
          $set: {
            status: "PROCESSING",
            claim,
            lockedUntil: new Date(now.getTime() + 2 * minute),
          },
        },
        {
          sort: { scheduledAt: 1, _id: 1 },
          returnDocument: "after",
        },
      );
      if (!job) break;
      processed++;
      const claimed = {
        _id: job._id,
        weddingId: job.weddingId,
        status: "PROCESSING" as const,
        claim,
      };
      const finish = (values: Partial<Job>) =>
        jobs.updateOne(claimed, {
          $set: values,
          $unset: { claim: "", lockedUntil: "" },
        });

      if (
        job.attempts >= 3 ||
        (job.firstAttemptAt &&
          now.getTime() - job.firstAttemptAt.getTime() >= 23 * 60 * minute)
      ) {
        await finish({ status: "FAILED", lastError: "manual-review" });
        continue;
      }
      const [member, wedding] = await Promise.all([
        memberships.findOne({
          _id: job.membershipId,
          weddingId: job.weddingId,
          email: job.recipientEmail,
          status: "PENDING",
          "invitation.tokenVersion": job.tokenVersion,
          "invitation.expiresAt": { $gt: now },
        }),
        weddings.findOne(
          { _id: job.weddingId, type: "REAL", status: "ACTIVE" },
          { projection: { _id: 1 } },
        ),
      ]);
      if (!member?.invitation || !wedding) {
        await finish({ status: "CANCELLED" });
        continue;
      }
      const encrypted = member.invitation.encryptedToken;
      let token: string;
      try {
        if (!encrypted || encrypted.keyVersion !== config.keyVersion)
          throw new Error();
        const decipher = createDecipheriv(
          "aes-256-gcm",
          config.key,
          Buffer.from(encrypted.nonce, "base64"),
        );
        decipher.setAAD(
          Buffer.from(`member-invite:${member._id.toHexString()}`),
        );
        decipher.setAuthTag(Buffer.from(encrypted.tag, "base64"));
        token = Buffer.concat([
          decipher.update(Buffer.from(encrypted.ciphertext, "base64")),
          decipher.final(),
        ]).toString();
      } catch {
        await finish({ status: "FAILED", lastError: "token-unavailable" });
        continue;
      }

      const quotaKey = `member-email-quota:${now.toISOString().slice(0, 10)}`;
      const midnight = new Date(
        Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00Z`) + day,
      );
      await limits.updateOne(
        { _id: quotaKey },
        { $setOnInsert: { key: quotaKey, count: 0, expiresAt: midnight } },
        { upsert: true },
      );
      const reservation = await limits.updateOne(
        { _id: quotaKey, count: { $lt: config.quota } },
        { $inc: { count: 1 } },
      );
      if (!reservation.matchedCount) {
        await finish({ status: "PENDING", scheduledAt: midnight });
        break;
      }
      const attempts = job.attempts + 1;
      const firstAttemptAt = job.firstAttemptAt ?? now;
      const attempt = await jobs.updateOne(claimed, {
        $set: { attempts, firstAttemptAt },
      });
      if (!attempt.matchedCount) continue;

      const link = new URL("/join", config.origin);
      link.hash = `token=${token}`;
      let response: Response | undefined;
      let providerId: string | undefined;
      try {
        response = await send("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${config.apiKey}`,
            "Content-Type": "application/json",
            "Idempotency-Key": job.idempotencyKey,
          },
          body: JSON.stringify({
            from: config.sender,
            to: [job.recipientEmail],
            ...renderMemberInvitation(link, job.inviteDetails),
          }),
          signal: AbortSignal.timeout(8_000),
        });
        if (response.ok) {
          const result: unknown = await response.json();
          if (
            result &&
            typeof result === "object" &&
            "id" in result &&
            typeof result.id === "string"
          )
            providerId = result.id;
        }
      } catch {
        // A timed-out request can still reach Resend. Retries use the same idempotency key.
      }

      if (providerId) {
        await finish({
          status: "SENT",
          sentAt: new Date(),
          providerMessageId: providerId,
        });
      } else if (response?.status === 429) {
        const header = response.headers.get("Retry-After");
        const seconds = Number(header);
        const delay = header
          ? /^\d+$/.test(header)
            ? seconds * 1000
            : Date.parse(header) - Date.now()
          : 0;
        await finish({
          status: "PENDING",
          attempts: job.attempts,
          scheduledAt: new Date(Date.now() + Math.max(minute, delay || 0)),
        });
        break;
      } else if (
        attempts < 3 &&
        (!response ||
          response.ok ||
          response.status >= 500 ||
          response.status === 408 ||
          response.status === 409)
      ) {
        await finish({
          status: "PENDING",
          scheduledAt: new Date(
            Date.now() + (attempts === 1 ? 5 : 15) * minute,
          ),
          lastError: "provider-retry",
        });
      } else {
        await finish({ status: "FAILED", lastError: "provider-failure" });
      }
    }
    return { processed };
  } finally {
    await limits.deleteOne({ _id: leaseKey, lease });
  }
}
