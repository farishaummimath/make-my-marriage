import "./database.mjs";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { registerHooks } from "node:module";
import { test, after } from "node:test";

import mongoose from "mongoose";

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

test(
  "database sessions store a hash, renew, expire and can be revoked",
  { skip: !process.env.MONGODB_URI },
  async () => {
    const { authAdapter } = await import("../../src/modules/auth/adapter.ts");
    const { getDatabase } = await import("../../src/lib/db.ts");
    const db = await getDatabase();
    const token = randomBytes(32).toString("base64url");
    const expiredToken = randomBytes(32).toString("base64url");
    const email = `session-test-${randomBytes(16).toString("hex")}@example.invalid`;
    const hash = (value) => createHash("sha256").update(value).digest("hex");

    try {
      const user = await authAdapter.createUser({
        id: new mongoose.Types.ObjectId().toHexString(),
        name: "Session test",
        email,
        emailVerified: new Date(),
      });
      const session = {
        sessionToken: token,
        userId: user.id,
        expires: new Date(Date.now() + 60_000),
      };
      await authAdapter.createSession(session);

      const stored = await db
        .collection("sessions")
        .findOne({ sessionTokenHash: hash(token) });
      assert.ok(stored);
      assert.equal(Object.hasOwn(stored, "sessionToken"), false);
      assert.deepEqual(
        (await authAdapter.getSessionAndUser(token))?.session,
        session,
      );

      const renewed = new Date(session.expires.getTime() + 60_000);
      assert.deepEqual(
        (
          await authAdapter.updateSession({
            sessionToken: token,
            expires: renewed,
          })
        )?.expires,
        renewed,
      );

      await authAdapter.createSession({
        ...session,
        sessionToken: expiredToken,
        expires: new Date(Date.now() - 1000),
      });
      assert.equal(await authAdapter.getSessionAndUser(expiredToken), null);
      assert.equal(
        await authAdapter.updateSession({
          sessionToken: expiredToken,
          expires: renewed,
        }),
        null,
      );

      await authAdapter.deleteSession(token);
      assert.equal(await authAdapter.getSessionAndUser(token), null);
    } finally {
      await db.collection("sessions").deleteMany({
        sessionTokenHash: { $in: [hash(token), hash(expiredToken)] },
      });
      await db.collection("users").deleteOne({ email });
    }
  },
);

test(
  "Google registration is repeatable and refuses a different identity for the same email",
  { skip: !process.env.MONGODB_URI },
  async () => {
    const { ensureGoogleAccount } =
      await import("../../src/modules/auth/adapter.ts");
    const { getDatabase } = await import("../../src/lib/db.ts");
    const db = await getDatabase();
    const id = randomBytes(16).toString("hex");
    const email = id + "@example.invalid";
    try {
      assert.equal(await ensureGoogleAccount(id, "oidc", { email }), true);
      assert.equal(await ensureGoogleAccount(id, "oidc", { email }), true);
      assert.equal(
        await ensureGoogleAccount(id + "2", "oidc", { email }),
        false,
      );
      assert.equal(await db.collection("users").countDocuments({ email }), 1);
    } finally {
      await db.collection("accounts").deleteMany({
        provider: "google",
        providerAccountId: { $in: [id, id + "2"] },
      });
      await db.collection("users").deleteOne({ email });
    }
  },
);
after(() => mongoose.disconnect());
