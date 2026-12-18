import "./database.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import { after, test } from "node:test";

import mongoose from "mongoose";

import { weddingSetupInput } from "../../src/modules/weddings/input.ts";

registerHooks({
  resolve(specifier, context, nextResolve) {
    return nextResolve(
      specifier === "@/lib/db"
        ? new URL("../../src/lib/db.ts", import.meta.url).href
        : specifier === "./input" &&
            context.parentURL?.endsWith("/weddings/service.ts")
          ? new URL("./input.ts", context.parentURL).href
          : specifier,
      context,
    );
  },
});

after(async () => {
  await mongoose.disconnect();
});

const details = {
  brideName: "  Asha  ",
  groomName: "Dev",
  weddingDate: "2028-02-29",
  location: "  Kochi  ",
  requestId: randomUUID(),
};

test("wedding setup validates calendar dates and nonblank names and location", () => {
  const input = weddingSetupInput.parse(details);
  assert.equal(input.brideName, "Asha");
  assert.equal(input.location, "Kochi");
  for (const invalid of [
    { brideName: " " },
    { groomName: "x".repeat(121) },
    { weddingDate: "2027-02-29" },
    { weddingDate: "2028-02-29T00:00:00Z" },
    { location: "" },
  ]) {
    assert.equal(
      weddingSetupInput.safeParse({ ...details, ...invalid }).success,
      false,
    );
  }
});

test("wedding setup rejects dates before today in India", (context) => {
  context.mock.timers.enable({
    apis: ["Date"],
    now: new Date("2026-12-15T18:30:00Z"),
  });
  const result = weddingSetupInput.safeParse({
    ...details,
    weddingDate: "2026-12-15",
  });
  assert.equal(result.success, false);
  assert.deepEqual(
    result.error.issues.map(({ path, message }) => ({ path, message })),
    [
      {
        path: ["weddingDate"],
        message: "Choose today or a future wedding date.",
      },
    ],
  );
  for (const weddingDate of ["2026-12-16", "2026-12-17"]) {
    assert.equal(
      weddingSetupInput.safeParse({ ...details, weddingDate }).success,
      true,
    );
  }
});

test(
  "concurrent onboarding creates one wedding and one active Admin membership",
  {
    skip: !process.env.MONGODB_URI,
  },
  async () => {
    const { getDatabase } = await import("../../src/lib/db.ts");
    const { createWedding, getActiveWedding } =
      await import("../../src/modules/weddings/service.ts");
    const db = await getDatabase();
    const userId = new mongoose.Types.ObjectId();
    const account = {
      id: userId.toHexString(),
      email: `onboarding-${userId}@example.invalid`,
    };
    const weddings = db.collection("weddings");
    const memberships = db.collection("memberships");

    try {
      assert.equal(db.databaseName, "make_my_marriage_test");
      const first = weddingSetupInput.parse({
        ...details,
        title: "  Our Celebration  ",
      });
      const second = {
        ...first,
        requestId: randomUUID(),
        location: "Thrissur",
      };
      const results = await Promise.all([
        createWedding(account, first),
        createWedding(account, second),
      ]);
      assert.deepEqual(results.toSorted(), ["active-wedding", "saved"]);
      const savedInput = results[0] === "saved" ? first : second;

      assert.equal(await createWedding(account, savedInput), "saved");
      assert.equal(
        (await getActiveWedding(account.id)).title,
        "Our Celebration",
      );
      assert.equal(
        await createWedding(account, { ...savedInput, title: "Other title" }),
        "request-conflict",
      );
      assert.equal(
        await createWedding(account, { ...savedInput, location: "Changed" }),
        "request-conflict",
      );
      assert.equal(await weddings.countDocuments({ createdBy: userId }), 1);
      assert.equal(
        await memberships.countDocuments({
          userId,
          status: "ACTIVE",
          role: "ADMIN",
        }),
        1,
      );
      assert.equal(
        (await weddings.findOne({ createdBy: userId })).website.isPublished,
        false,
      );
      assert.equal(
        (await getActiveWedding(account.id)).location,
        savedInput.location,
      );
      assert.equal(
        await getActiveWedding(new mongoose.Types.ObjectId().toHexString()),
        null,
      );
    } finally {
      if (db.databaseName === "make_my_marriage_test") {
        await memberships.deleteMany({ userId });
        await weddings.deleteMany({ createdBy: userId });
      }
    }
  },
);

test(
  "wedding edits enforce membership, retain historical dates and preserve the slug",
  {
    skip: !process.env.MONGODB_URI,
  },
  async () => {
    const { getDatabase } = await import("../../src/lib/db.ts");
    const { updateWeddingDetails } =
      await import("../../src/modules/weddings/service.ts");
    const db = await getDatabase();
    assert.equal(db.databaseName, "make_my_marriage_test");
    const weddingId = new mongoose.Types.ObjectId();
    const managerId = new mongoose.Types.ObjectId();
    const strangerId = new mongoose.Types.ObjectId();
    const weddings = db.collection("weddings");
    const memberships = db.collection("memberships");
    const oldDate = "2020-01-01";
    const input = {
      weddingId: weddingId.toHexString(),
      version: 0,
      title: "Updated title",
      brideName: "First",
      groomName: "Second",
      weddingDate: oldDate,
      location: "Kochi",
      description: "Updated details",
    };

    try {
      await weddings.insertOne({
        _id: weddingId,
        type: "REAL",
        status: "ACTIVE",
        weddingDate: oldDate,
        slug: `edit-test-${weddingId}`,
        bride: { name: "First", photoId: "keep" },
        groom: { name: "Second" },
        website: { title: "Original title" },
      });
      await memberships.insertOne({
        weddingId,
        userId: managerId,
        role: "MANAGER",
        status: "ACTIVE",
        email: `edit-test-${managerId}@example.invalid`,
      });
      assert.equal(
        await updateWeddingDetails(strangerId.toHexString(), input),
        "unavailable",
      );
      assert.equal(
        await updateWeddingDetails(managerId.toHexString(), {
          ...input,
          weddingDate: "2020-01-02",
        }),
        "past-date",
      );
      assert.equal(
        await updateWeddingDetails(managerId.toHexString(), input),
        "saved",
      );
      assert.equal(
        await updateWeddingDetails(managerId.toHexString(), input),
        "stale",
      );
      assert.equal(
        await updateWeddingDetails(managerId.toHexString(), {
          ...input,
          version: 1,
          weddingDate: details.weddingDate,
        }),
        "saved",
      );
      const saved = await weddings.findOne({ _id: weddingId });
      assert.equal(saved.weddingDate, details.weddingDate);
      assert.equal(saved.slug, `edit-test-${weddingId}`);
      assert.equal(saved.bride.photoId, "keep");
      assert.equal(saved.website.title, input.title);
      assert.equal(saved.description, input.description);
    } finally {
      await memberships.deleteMany({ weddingId });
      await weddings.deleteOne({ _id: weddingId });
    }
  },
);
