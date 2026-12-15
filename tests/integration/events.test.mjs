import "./database.mjs";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

import mongoose from "mongoose";

import { draftInput, scheduleInput } from "../../src/modules/events/input.ts";

registerHooks({
  resolve(specifier, context, nextResolve) {
    return nextResolve(
      specifier === "@/lib/db"
        ? new URL("../../src/lib/db.ts", import.meta.url).href
        : specifier,
      context,
    );
  },
});

test("templates and custom names validate; IST scheduling stores UTC", () => {
  assert.deepEqual(draftInput.parse({ template: "Haldi", name: "" }), {
    name: "Haldi",
  });
  assert.equal(
    draftInput.safeParse({ template: "", name: " " }).success,
    false,
  );
  const fields = {
    version: "0",
    eventId: "0123456789abcdef01234567",
    date: "2027-01-01",
    time: "00:15",
    venueName: "Courtyard",
    venueAddress: "Kochi",
  };
  assert.equal(
    scheduleInput.parse(fields).startDateTime.toISOString(),
    "2026-12-31T18:45:00.000Z",
  );
  assert.equal(
    scheduleInput.safeParse({ ...fields, date: "2027-02-29" }).success,
    false,
  );
});

test(
  "event drafts stay private and only active organisers in the owning wedding can schedule them",
  {
    skip: !process.env.MONGODB_URI,
  },
  async () => {
    const { getDatabase } = await import("../../src/lib/db.ts");
    const { listActiveWeddingEvents, saveActiveWeddingEvent } =
      await import("../../src/modules/events/service.ts");
    const db = await getDatabase();
    const ids = Array.from({ length: 2 }, () => ({
      userId: new mongoose.Types.ObjectId(),
      weddingId: new mongoose.Types.ObjectId(),
    }));
    const weddingIds = ids.map(({ weddingId }) => weddingId);
    const [first, second] = weddingIds.map(String);
    const weddings = db.collection("weddings");
    const members = db.collection("memberships");
    const events = db.collection("events");
    const [owner, other] = ids.map(({ userId }) => userId.toHexString());

    try {
      assert.equal(db.databaseName, "make_my_marriage_test");
      await weddings.insertMany(
        weddingIds.map((_id) => ({
          _id,
          type: "REAL",
          status: "ACTIVE",
          slug: `event-test-${_id}`,
          version: 0,
        })),
      );
      await members.insertMany(
        ids.map(({ userId, weddingId }) => ({
          userId,
          weddingId,
          role: "ADMIN",
          status: "ACTIVE",
          email: `events-${userId}@example.invalid`,
        })),
      );

      assert.equal(
        await saveActiveWeddingEvent(owner, {
          kind: "draft",
          weddingId: first,
          name: "Mehendi",
        }),
        true,
      );
      assert.equal(
        await saveActiveWeddingEvent(owner, {
          kind: "draft",
          name: "Stale",
          weddingId: second,
        }),
        false,
      );
      assert.deepEqual(await listActiveWeddingEvents(owner, second), []);
      const [draft] = await listActiveWeddingEvents(owner, first);
      assert.equal(draft.status, "DRAFT");
      assert.equal(
        (await events.findOne({ weddingId: weddingIds[0] })).showOnWebsite,
        false,
      );
      assert.deepEqual(await listActiveWeddingEvents(other, second), []);
      assert.deepEqual(await listActiveWeddingEvents(owner, first, true), []);

      const schedule = {
        kind: "schedule",
        weddingId: first,
        version: draft.version,
        eventId: draft.id,
        startDateTime: new Date(Date.now() + 86400000),
        venue: { name: "Courtyard", address: "Kochi" },
      };
      assert.equal(
        await saveActiveWeddingEvent(other, { ...schedule, weddingId: second }),
        false,
      );
      assert.equal(
        await saveActiveWeddingEvent(owner, { ...schedule, version: 1 }),
        false,
      );
      assert.equal(
        await saveActiveWeddingEvent(owner, {
          ...schedule,
          startDateTime: new Date(0),
        }),
        false,
      );
      assert.deepEqual(
        (
          await Promise.all([
            saveActiveWeddingEvent(owner, schedule),
            saveActiveWeddingEvent(owner, schedule),
          ])
        ).toSorted(),
        [false, true],
      );
      assert.equal(
        (await listActiveWeddingEvents(owner, first, true))[0].startDateTime,
        schedule.startDateTime.toISOString(),
      );
      assert.equal(
        (await events.findOne({ weddingId: weddingIds[0] })).showOnWebsite,
        false,
      );

      await weddings.updateOne(
        { _id: weddingIds[0] },
        { $set: { status: "COMPLETED" } },
      );
      assert.equal(
        await saveActiveWeddingEvent(owner, {
          kind: "draft",
          weddingId: first,
          name: "Reception",
        }),
        false,
      );
    } finally {
      try {
        if (db.databaseName === "make_my_marriage_test") {
          await events.deleteMany({ weddingId: { $in: weddingIds } });
          await members.deleteMany({ weddingId: { $in: weddingIds } });
          await weddings.deleteMany({ _id: { $in: weddingIds } });
        }
      } finally {
        await mongoose.disconnect();
      }
    }
  },
);
