import { createCipheriv, createHash, randomBytes } from "node:crypto";

import { Types } from "mongoose";

import { getDatabase } from "@/lib/db";

import type { MemberCommand } from "./input";

type Id = Types.ObjectId;
type Role = "ADMIN" | "MANAGER";
type Account = { id: string; email: string };
type Invite = {
  tokenHash?: string;
  encryptedToken?: {
    ciphertext: string;
    nonce: string;
    tag: string;
    keyVersion: number;
  };
  tokenVersion: number;
  invitedBy: Id;
  invitedAt: Date;
  expiresAt: Date;
  acceptedAt?: Date;
};
type Member = {
  _id: Id;
  weddingId: Id;
  userId?: Id;
  email: string;
  role: Role;
  status: "PENDING" | "EXPIRED" | "ACTIVE" | "REVOKED" | "COMPLETED";
  invitation?: Invite;
  joinedAt?: Date;
  endedAt?: Date;
  endedReason?: "LEFT";
};

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

async function collections() {
  const db = await getDatabase();
  return {
    db,
    members: db.collection<Member>("memberships"),
    weddings: db.collection<{
      _id: Id;
      status: string;
      type: string;
      membershipRevision?: number;
      bride: { name: string };
      groom: { name: string };
      website?: { title?: string };
    }>("weddings"),
    users: db.collection<{ _id: Id; name?: string }>("users"),
    jobs: db.collection("emailJobs"),
  };
}

function activeWedding(id: Id) {
  return { _id: id, status: "ACTIVE", type: "REAL" };
}

function admin(weddingId: Id, accountId: string) {
  return {
    weddingId,
    userId: new Types.ObjectId(accountId),
    role: "ADMIN",
    status: "ACTIVE",
  } as const;
}

export async function listMembers(accountId: string, id: string) {
  const { members, weddings, users, jobs } = await collections();
  const weddingId = new Types.ObjectId(id);
  if (
    !(await members.findOne(admin(weddingId, accountId))) ||
    !(await weddings.findOne(activeWedding(weddingId)))
  )
    return null;
  const team = await members
    .find(
      { weddingId, status: { $in: ["ACTIVE", "PENDING", "EXPIRED"] } },
      {
        projection: {
          email: 1,
          role: 1,
          status: 1,
          userId: 1,
          "invitation.expiresAt": 1,
          "invitation.tokenVersion": 1,
        },
      },
    )
    .sort({ email: 1 })
    .toArray();
  const ids = team.flatMap((row) =>
    row.userId && row.status === "ACTIVE" ? [row.userId] : [],
  );
  const names = await users
    .find({ _id: { $in: ids } }, { projection: { name: 1 } })
    .toArray();
  const delivery = await jobs
    .find(
      {
        weddingId,
        type: "MEMBER_INVITE",
        membershipId: {
          $in: team.filter((row) => row.invitation).map((row) => row._id),
        },
        status: { $in: ["FAILED", "SENT"] },
      },
      {
        projection: { membershipId: 1, tokenVersion: 1, status: 1 },
      },
    )
    .toArray();
  const now = new Date();
  return team.map((row) => ({
    id: row._id.toHexString(),
    name: names.find((user) => user._id.equals(row.userId))?.name,
    email: row.email,
    role: row.role,
    status:
      row.status === "PENDING" &&
      row.invitation &&
      row.invitation.expiresAt <= now
        ? "EXPIRED"
        : row.status,
    expiresAt: row.invitation?.expiresAt.toISOString(),
    delivery: delivery.find(
      (job) =>
        row._id.equals(job.membershipId) &&
        job.tokenVersion === row.invitation?.tokenVersion,
    )?.status as "FAILED" | "SENT" | undefined,
  }));
}

let inviteIndexes: Promise<unknown> | undefined;

export async function getLatestRevokedMembership(accountId: string) {
  const { members } = await collections();
  const membership = await members.findOne(
    { userId: new Types.ObjectId(accountId), status: "REVOKED" },
    { sort: { endedAt: -1, _id: -1 }, projection: { endedReason: 1 } },
  );
  return membership ? { left: membership.endedReason === "LEFT" } : null;
}

export async function hasOtherActiveAdmin(accountId: string, id: string) {
  const { members } = await collections();
  return Boolean(
    await members.findOne({
      ...admin(new Types.ObjectId(id), accountId),
      userId: { $ne: new Types.ObjectId(accountId) },
    }),
  );
}

export async function manageMember(
  accountId: string,
  id: string,
  command: MemberCommand,
): Promise<
  | "unavailable"
  | "last-admin"
  | "already-member"
  | "duplicate"
  | "email-unconfigured"
  | "queued"
  | "saved"
> {
  const { db, members, weddings, users, jobs } = await collections();
  const weddingId = new Types.ObjectId(id);
  const actor =
    command.operation === "leave"
      ? ({
          weddingId,
          userId: new Types.ObjectId(accountId),
          status: "ACTIVE",
        } as const)
      : admin(weddingId, accountId);
  if (!(await members.findOne(actor))) return "unavailable";
  if (command.operation === "invite" || command.operation === "resend") {
    inviteIndexes ??= Promise.all([
      members.createIndex(
        { "invitation.tokenHash": 1 },
        {
          unique: true,
          partialFilterExpression: {
            "invitation.tokenHash": { $type: "string" },
          },
        },
      ),
      jobs.createIndex({ idempotencyKey: 1 }, { unique: true }),
    ]).catch((error: unknown) => {
      inviteIndexes = undefined;
      throw error;
    });
    await inviteIndexes;
  }

  return db.client.withSession((session) =>
    session.withTransaction(async () => {
      const options = { session };
      const activeActor = await members.findOne(actor, options);
      if (!activeActor) return "unavailable";
      // Serialize membership writes for this wedding, including acceptance and last-Admin checks.
      const lock = await weddings.updateOne(
        activeWedding(weddingId),
        { $inc: { membershipRevision: 1 } },
        options,
      );
      if (!lock.matchedCount) return "unavailable";
      const now = new Date();
      const target =
        command.operation === "leave"
          ? activeActor
          : await members.findOne(
              command.operation === "invite"
                ? { weddingId, email: command.email }
                : { weddingId, _id: new Types.ObjectId(command.memberId) },
              options,
            );

      if (
        command.operation === "role" ||
        command.operation === "revoke" ||
        command.operation === "leave"
      ) {
        if (
          !target ||
          (command.operation === "role"
            ? target.status !== "ACTIVE"
            : !["ACTIVE", "PENDING", "EXPIRED"].includes(target.status))
        )
          return "unavailable";
        if (
          target.status === "ACTIVE" &&
          target.role === "ADMIN" &&
          (command.operation !== "role" || command.role === "MANAGER") &&
          (await members.countDocuments(
            { weddingId, role: "ADMIN", status: "ACTIVE" },
            options,
          )) === 1
        )
          return "last-admin";

        const scope = { _id: target._id, weddingId };
        if (command.operation === "role") {
          await members.updateOne(
            scope,
            { $set: { role: command.role } },
            options,
          );
        } else {
          await members.updateOne(
            scope,
            {
              $set: {
                status: "REVOKED",
                endedAt: now,
                ...(command.operation === "leave"
                  ? { endedReason: "LEFT" as const }
                  : {}),
              },
              $unset: {
                "invitation.encryptedToken": "",
                ...(command.operation === "revoke"
                  ? { endedReason: "" as const }
                  : {}),
              },
            },
            options,
          );
          await jobs.updateMany(
            {
              weddingId,
              membershipId: target._id,
              status: { $in: ["PENDING", "PROCESSING"] },
            },
            { $set: { status: "CANCELLED" } },
            options,
          );
        }
        return "saved";
      }

      if (command.operation === "invite") {
        if (target?.status === "ACTIVE" || target?.status === "COMPLETED")
          return "already-member";
        if (
          target?.status === "PENDING" &&
          target.invitation &&
          target.invitation.expiresAt > now
        )
          return "duplicate";
      } else if (!target || !["PENDING", "EXPIRED"].includes(target.status))
        return "unavailable";

      const secret = process.env.TOKEN_ENCRYPTION_KEY;
      const keyVersion = Number(process.env.TOKEN_ENCRYPTION_KEY_VERSION || 1);
      if (
        !secret ||
        !/^[a-f0-9]{64}$/i.test(secret) ||
        !Number.isSafeInteger(keyVersion) ||
        keyVersion < 1
      )
        return "email-unconfigured";
      const wedding = await weddings.findOne(activeWedding(weddingId), {
        session,
        projection: { website: 1, bride: 1, groom: 1 },
      });
      if (!wedding) return "unavailable";
      const inviter = await users.findOne(
        { _id: new Types.ObjectId(accountId) },
        { session, projection: { name: 1 } },
      );
      const inviteDetails = {
        weddingTitle:
          wedding.website?.title?.trim() ||
          `${wedding.bride.name} & ${wedding.groom.name}`,
        inviterName:
          inviter?.name?.trim().slice(0, 120) || "A wedding organiser",
      };
      const membershipId = target?._id ?? new Types.ObjectId();
      const token = randomBytes(32).toString("base64url");
      const nonce = randomBytes(12);
      const cipher = createCipheriv(
        "aes-256-gcm",
        Buffer.from(secret, "hex"),
        nonce,
      );
      cipher.setAAD(Buffer.from(`member-invite:${membershipId.toHexString()}`));
      const ciphertext = Buffer.concat([
        cipher.update(token, "utf8"),
        cipher.final(),
      ]);
      const tokenVersion = (target?.invitation?.tokenVersion ?? 0) + 1;
      const invitation = {
        tokenHash: hashToken(token),
        tokenVersion,
        invitedBy: new Types.ObjectId(accountId),
        invitedAt: now,
        expiresAt: new Date(now.getTime() + 7 * 86400000),
        encryptedToken: {
          ciphertext: ciphertext.toString("base64"),
          nonce: nonce.toString("base64"),
          tag: cipher.getAuthTag().toString("base64"),
          keyVersion,
        },
      };
      const email =
        command.operation === "invite" ? command.email : target!.email;
      const role = command.operation === "invite" ? command.role : target!.role;
      await members.updateOne(
        { _id: membershipId, weddingId },
        { $set: { email, role, status: "PENDING", invitation } },
        { ...options, upsert: true },
      );
      await jobs.updateMany(
        { weddingId, membershipId, status: { $in: ["PENDING", "PROCESSING"] } },
        { $set: { status: "CANCELLED" } },
        options,
      );
      await jobs.insertOne(
        {
          weddingId,
          membershipId,
          type: "MEMBER_INVITE",
          recipientEmail: email,
          inviteDetails,
          status: "PENDING",
          attempts: 0,
          scheduledAt: now,
          tokenVersion,
          idempotencyKey: `member-invite:${membershipId.toHexString()}:${tokenVersion}`,
        },
        options,
      );
      return "queued";
    }),
  );
}

export async function inspectInvitation(token: string, account?: Account) {
  const { members, weddings } = await collections();
  const member = await members.findOne({
    "invitation.tokenHash": hashToken(token),
  });
  if (!member?.invitation) return { status: "unavailable" } as const;
  const userId = account && new Types.ObjectId(account.id);
  if (member.status === "ACTIVE" && userId && member.userId?.equals(userId))
    return { status: "already-member" } as const;
  if (member.invitation.acceptedAt) return { status: "used" } as const;
  if (member.status !== "PENDING" || member.invitation.expiresAt <= new Date())
    return { status: "unavailable" } as const;
  const wedding = await weddings.findOne(activeWedding(member.weddingId));
  if (!wedding) return { status: "unavailable" } as const;
  const details = {
    title:
      wedding.website?.title || `${wedding.bride.name} & ${wedding.groom.name}`,
    role: member.role,
  };
  if (!account)
    return { status: "sign-in", ...details, email: member.email } as const;
  if (account.email.trim().toLowerCase() !== member.email)
    return { status: "mismatch", ...details, email: member.email } as const;
  if (
    await members.findOne({
      userId,
      weddingId: { $ne: member.weddingId },
      status: "ACTIVE",
    })
  )
    return { status: "other-wedding" } as const;
  return { status: "ready", ...details } as const;
}

export async function acceptInvitation(token: string, account: Account) {
  const { db, members, weddings, jobs } = await collections();
  const tokenHash = hashToken(token);
  const userId = new Types.ObjectId(account.id);
  try {
    return await db.client.withSession((session) =>
      session.withTransaction(async () => {
        const options = { session };
        const member = await members.findOne(
          { "invitation.tokenHash": tokenHash },
          options,
        );
        if (!member?.invitation) return false;
        const locked = await weddings.updateOne(
          activeWedding(member.weddingId),
          { $inc: { membershipRevision: 1 } },
          options,
        );
        if (!locked.matchedCount) return false;
        const accountMembership = await members.findOne(
          { userId, status: "ACTIVE" },
          options,
        );
        if (accountMembership?.weddingId.equals(member.weddingId)) return true;
        const now = new Date();
        if (
          accountMembership ||
          member.status !== "PENDING" ||
          member.invitation.expiresAt <= now ||
          member.email !== account.email.trim().toLowerCase()
        )
          return false;
        await members.updateOne(
          { _id: member._id, weddingId: member.weddingId },
          {
            $set: {
              userId,
              status: "ACTIVE",
              joinedAt: now,
              "invitation.acceptedAt": now,
            },
            $unset: {
              endedAt: "",
              endedReason: "",
              "invitation.encryptedToken": "",
            },
          },
          options,
        );
        await jobs.updateMany(
          {
            weddingId: member.weddingId,
            membershipId: member._id,
            status: { $in: ["PENDING", "PROCESSING"] },
          },
          { $set: { status: "CANCELLED" } },
          options,
        );
        return true;
      }),
    );
  } catch (error) {
    if (
      typeof error === "object" &&
      error &&
      "code" in error &&
      error.code === 11000
    )
      return false;
    throw error;
  }
}
