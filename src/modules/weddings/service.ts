import { createHash, randomBytes } from "node:crypto";

import { Types } from "mongoose";

import { getDatabase } from "@/lib/db";

import {
  isTodayOrFutureWeddingDate,
  type WeddingEditInput,
  type WeddingSetupInput,
} from "./input";

type Wedding = {
  _id: Types.ObjectId;
  type: "REAL";
  bride: { name: string };
  groom: { name: string };
  weddingDate: string;
  website?: { title?: string };
  location: string;
  description?: string;
  version?: number;
  slug: string;
  status: "ACTIVE" | "COMPLETED";
  createdBy: Types.ObjectId;
  creationKey: string;
  creationHash: string;
};

type Membership = {
  weddingId: Types.ObjectId;
  userId: Types.ObjectId;
  email: string;
  role: "ADMIN" | "MANAGER";
  status: "ACTIVE" | "COMPLETED" | "REVOKED";
};

async function openCollections() {
  const db = await getDatabase();
  return {
    db,
    weddings: db.collection<Wedding>("weddings"),
    memberships: db.collection<Membership>("memberships"),
  };
}

async function ensureIndexes() {
  const { weddings, memberships } = await openCollections();
  await Promise.all([
    weddings.createIndex({ slug: 1 }, { unique: true }),
    weddings.createIndex(
      { createdBy: 1, creationKey: 1 },
      {
        unique: true,
        partialFilterExpression: { creationKey: { $type: "string" } },
      },
    ),
    memberships.createIndex(
      { userId: 1 },
      {
        unique: true,
        partialFilterExpression: {
          status: "ACTIVE",
          userId: { $type: "objectId" },
        },
      },
    ),
    memberships.createIndex({ weddingId: 1, email: 1 }, { unique: true }),
    memberships.createIndex(
      { weddingId: 1, userId: 1 },
      {
        unique: true,
        partialFilterExpression: { userId: { $type: "objectId" } },
      },
    ),
  ]);
}

let indexes: Promise<void> | undefined;

export async function getActiveWedding(accountId: string) {
  const { memberships, weddings } = await openCollections();
  const member = await memberships.findOne({
    userId: new Types.ObjectId(accountId),
    status: "ACTIVE",
  });
  if (!member) return null;

  const wedding = await weddings.findOne({
    _id: member.weddingId,
    type: "REAL",
    status: "ACTIVE",
  });
  if (!wedding) return null;

  return {
    id: wedding._id.toHexString(),
    title:
      wedding.website?.title || `${wedding.bride.name} & ${wedding.groom.name}`,
    brideName: wedding.bride.name,
    groomName: wedding.groom.name,
    weddingDate: wedding.weddingDate,
    location: wedding.location,
    description: wedding.description ?? "",
    version: wedding.version ?? 0,
    role: member.role,
  };
}

export async function updateWeddingDetails(
  accountId: string,
  {
    weddingId,
    version,
    brideName,
    groomName,
    weddingDate,
    location,
    description,
    title,
  }: WeddingEditInput,
) {
  const { db, memberships, weddings } = await openCollections();
  const scope = {
    _id: new Types.ObjectId(weddingId),
    type: "REAL",
    status: "ACTIVE",
  } as const;

  return db.client.withSession((session) =>
    session.withTransaction(async () => {
      const member = await memberships.findOne(
        {
          weddingId: scope._id,
          userId: new Types.ObjectId(accountId),
          status: "ACTIVE",
          role: { $in: ["ADMIN", "MANAGER"] },
        },
        { session },
      );
      if (!member) return "unavailable";

      const wedding = await weddings.findOne(scope, { session });
      if (!wedding) return "unavailable";
      if ((wedding.version ?? 0) !== version) return "stale";
      if (
        weddingDate !== wedding.weddingDate &&
        !isTodayOrFutureWeddingDate(weddingDate)
      )
        return "past-date";

      await weddings.updateOne(
        scope,
        {
          $set: {
            "bride.name": brideName,
            "groom.name": groomName,
            "website.title": title || `${brideName} & ${groomName}`,
            weddingDate,
            location,
            description,
            updatedAt: new Date(),
          },
          $inc: { version: 1 },
        },
        { session },
      );
      return "saved";
    }),
  );
}

export async function createWedding(
  account: { id: string; email: string },
  {
    title,
    brideName,
    groomName,
    location,
    weddingDate,
    requestId,
  }: WeddingSetupInput,
) {
  indexes ??= ensureIndexes().catch((error: unknown) => {
    indexes = undefined;
    throw error;
  });
  await indexes;

  const { db, weddings, memberships } = await openCollections();
  const userId = new Types.ObjectId(account.id);
  const weddingId = new Types.ObjectId();
  const email = account.email.trim().toLowerCase();
  const creationHash = createHash("sha256")
    .update(
      JSON.stringify([
        brideName,
        groomName,
        weddingDate,
        location,
        ...(title ? [title] : []),
      ]),
    )
    .digest("hex");
  const creationQuery = { createdBy: userId, creationKey: requestId };
  const activeQuery = { userId, status: "ACTIVE" } as const;
  const slugNames = `${brideName}-${groomName}`
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 100)
    .replace(/^-|-$/g, "");
  const baseSlug = `${slugNames || "wedding"}-${weddingDate.replaceAll("-", "")}`;
  const now = new Date();

  for (let attempt = 0; attempt < 3; attempt++) {
    const slug =
      attempt === 0
        ? baseSlug
        : `${baseSlug}-${randomBytes(4).toString("hex")}`;

    try {
      return await db.client.withSession((session) =>
        session.withTransaction(async () => {
          const prior = await weddings.findOne(creationQuery, { session });
          if (prior)
            return prior.creationHash === creationHash
              ? "saved"
              : "request-conflict";
          if (await memberships.findOne(activeQuery, { session }))
            return "active-wedding";

          const wedding = {
            _id: weddingId,
            type: "REAL",
            bride: { name: brideName },
            groom: { name: groomName },
            location,
            weddingDate,
            slug,
            timezone: "Asia/Kolkata",
            currency: "INR",
            status: "ACTIVE",
            website: {
              title: title || `${brideName} & ${groomName}`,
              theme: "elegant",
              isPublished: false,
              sections: {
                showCoupleStory: false,
                showEvents: true,
                showExpenses: false,
              },
            },
            gallery: {
              tokenVersion: 0,
              isSharingEnabled: false,
              isUploadEnabled: false,
            },
            settings: { rsvpEnabled: true, rsvpCutoffHours: 24 },
            createdBy: userId,
            creationKey: requestId,
            creationHash,
            createdAt: now,
            updatedAt: now,
            version: 0,
          } as const;

          const membership = {
            weddingId,
            userId,
            email,
            role: "ADMIN",
            status: "ACTIVE",
            joinedAt: now,
            createdAt: now,
            updatedAt: now,
            version: 0,
          } as const;

          await weddings.insertOne(wedding, { session });
          await memberships.insertOne(membership, { session });
          return "saved";
        }),
      );
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === 11000))
        throw error;

      const prior = await weddings.findOne(creationQuery);
      if (prior)
        return prior.creationHash === creationHash
          ? "saved"
          : "request-conflict";
      if (await memberships.findOne(activeQuery)) return "active-wedding";
      if (!(await weddings.findOne({ slug }))) throw error;
    }
  }

  throw new Error("Could not allocate a unique wedding slug");
}
