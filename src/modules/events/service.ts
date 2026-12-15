import { Types } from "mongoose";

import { getDatabase } from "@/lib/db";

type EventRecord = {
  _id: Types.ObjectId;
  weddingId: Types.ObjectId;
  name: string;
  status: "DRAFT" | "UPCOMING" | "COMPLETED" | "CANCELLED";
  showOnWebsite: boolean;
  startDateTime?: Date;
  venue?: { name: string; address: string };
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  version: number;
};

async function getEventCollections() {
  const db = await getDatabase();
  return {
    db,
    events: db.collection<EventRecord>("events"),
    memberships: db.collection("memberships"),
    weddings: db.collection("weddings"),
  };
}

let eventIndexes: Promise<unknown> | undefined;

export async function listActiveWeddingEvents(
  accountId: string,
  weddingId: string,
  scheduledOnly = false,
) {
  const { events, memberships, weddings } = await getEventCollections();
  const member = await memberships.findOne({
    userId: new Types.ObjectId(accountId),
    weddingId: new Types.ObjectId(weddingId),
    status: "ACTIVE",
    role: { $in: ["ADMIN", "MANAGER"] },
  });
  if (!member) return [];

  const wedding = await weddings.findOne({
    _id: member.weddingId,
    type: "REAL",
    status: "ACTIVE",
  });
  if (!wedding) return [];

  const records = await events
    .find({
      weddingId: wedding._id,
      status: { $in: scheduledOnly ? ["UPCOMING"] : ["UPCOMING", "DRAFT"] },
    })
    .sort({ status: -1, startDateTime: 1, _id: 1 })
    .toArray();

  return records.map(
    ({ _id, version, name, status, startDateTime, venue }) => ({
      id: _id.toHexString(),
      version,
      name,
      status,
      startDateTime: startDateTime?.toISOString(),
      venue,
    }),
  );
}

type EventChange =
  | { kind: "draft"; name: string }
  | {
      kind: "schedule";
      eventId: string;
      version: number;
      startDateTime: Date;
      venue: { name: string; address: string };
    };

export async function saveActiveWeddingEvent(
  accountId: string,
  change: EventChange & { weddingId: string },
) {
  const { db, events, memberships, weddings } = await getEventCollections();
  const userId = new Types.ObjectId(accountId);
  const actor = {
    userId,
    weddingId: new Types.ObjectId(change.weddingId),
    status: "ACTIVE",
    role: { $in: ["ADMIN", "MANAGER"] },
  };

  if (!(await memberships.findOne(actor))) return false;

  eventIndexes ??= events
    .createIndexes([
      { key: { weddingId: 1, startDateTime: 1 } },
      { key: { weddingId: 1, status: 1 } },
    ])
    .catch((error: unknown) => {
      eventIndexes = undefined;
      throw error;
    });
  await eventIndexes;

  const now = new Date();
  const eventId =
    change.kind === "draft"
      ? new Types.ObjectId()
      : new Types.ObjectId(change.eventId);

  return db.client.withSession((session) =>
    session.withTransaction(async () => {
      const member = await memberships.findOne(actor, { session });
      if (!member) return false;
      if (
        change.kind === "schedule" &&
        !(change.startDateTime.getTime() > Date.now())
      )
        return false;

      const draft = {
        _id: eventId,
        weddingId: member.weddingId,
        status: "DRAFT",
        version: change.kind === "schedule" ? change.version : 0,
      } as const;
      if (
        change.kind === "schedule" &&
        !(await events.findOne(draft, { session }))
      )
        return false;

      // Use the same wedding document as the write lock for lifecycle changes.
      const wedding = await weddings.findOneAndUpdate(
        { _id: member.weddingId, type: "REAL", status: "ACTIVE" },
        { $inc: { version: 1 }, $set: { updatedAt: now, updatedBy: userId } },
        { session },
      );
      if (!wedding) return false;

      if (change.kind === "draft") {
        await events.insertOne(
          {
            _id: eventId,
            weddingId: wedding._id,
            name: change.name,
            status: "DRAFT",
            showOnWebsite: false,
            createdBy: userId,
            updatedBy: userId,
            createdAt: now,
            updatedAt: now,
            version: 0,
          },
          { session },
        );
        return true;
      }

      const result = await events.updateOne(
        draft,
        {
          $set: {
            status: "UPCOMING",
            startDateTime: change.startDateTime,
            venue: change.venue,
            updatedBy: userId,
            updatedAt: now,
          },
          $inc: { version: 1 },
        },
        { session },
      );
      return result.matchedCount === 1;
    }),
  );
}
