import "./database.mjs";
import assert from "node:assert/strict";
import { createDecipheriv, randomBytes, randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import { after, test } from "node:test";

import mongoose from "mongoose";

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

after(() => mongoose.disconnect());

test(
  "organiser invitations rotate, enforce tenant and account scope, and protect the last Admin",
  {
    skip: !process.env.TEST_MONGODB_URI && "TEST_MONGODB_URI is required",
  },
  async (context) => {
    const { createWedding, getActiveWedding } =
      await import("../../src/modules/weddings/service.ts");
    const {
      acceptInvitation,
      getLatestRevokedMembership,
      inspectInvitation,
      listMembers,
      manageMember,
    } = await import("../../src/modules/memberships/service.ts");
    const { getDatabase } = await import("../../src/lib/db.ts");
    const db = await getDatabase();
    const key = randomBytes(32);
    process.env.TOKEN_ENCRYPTION_KEY = key.toString("hex");

    const account = () => ({
      id: new mongoose.Types.ObjectId().toHexString(),
      email: `${randomUUID()}@example.test`,
    });
    const [admin, recipient, outsider] = [account(), account(), account()];
    const weddingIds = [];
    const adminUserId = new mongoose.Types.ObjectId(admin.id);
    context.after(async () => {
      await db
        .collection("emailJobs")
        .deleteMany({ weddingId: { $in: weddingIds } });
      await db
        .collection("memberships")
        .deleteMany({ weddingId: { $in: weddingIds } });
      await db.collection("weddings").deleteMany({ _id: { $in: weddingIds } });
      await db.collection("users").deleteOne({ _id: adminUserId });
    });

    await db.collection("users").insertOne({
      _id: adminUserId,
      email: admin.email,
      name: "Priya Shah",
    });
    for (const owner of [admin, outsider]) {
      assert.equal(
        await createWedding(owner, {
          title: "Alex & Jo’s Wedding",
          brideName: "Alex",
          groomName: "Jo",
          weddingDate: "2099-01-01",
          location: "Kochi",
          requestId: randomUUID(),
        }),
        "saved",
      );
      weddingIds.push(
        new mongoose.Types.ObjectId((await getActiveWedding(owner.id)).id),
      );
    }
    const id = weddingIds[0].toHexString();
    const invite = {
      operation: "invite",
      email: recipient.email,
      role: "ADMIN",
    };
    assert.equal(await listMembers(outsider.id, id), null);
    assert.equal(await manageMember(outsider.id, id, invite), "unavailable");
    assert.equal(await manageMember(admin.id, id, invite), "queued");
    assert.equal(await manageMember(admin.id, id, invite), "duplicate");

    async function currentInvite() {
      const row = await db
        .collection("memberships")
        .findOne({ weddingId: weddingIds[0], email: recipient.email });
      const { ciphertext, nonce, tag } = row.invitation.encryptedToken;
      const decipher = createDecipheriv(
        "aes-256-gcm",
        key,
        Buffer.from(nonce, "base64"),
      );
      decipher.setAAD(Buffer.from(`member-invite:${row._id.toHexString()}`));
      decipher.setAuthTag(Buffer.from(tag, "base64"));
      const token = Buffer.concat([
        decipher.update(Buffer.from(ciphertext, "base64")),
        decipher.final(),
      ]).toString();
      return { token, memberId: row._id.toHexString() };
    }

    const first = await currentInvite();
    const signedOutInvitation = await inspectInvitation(first.token);
    assert.equal(signedOutInvitation.status, "sign-in");
    assert.equal(signedOutInvitation.email, recipient.email);
    assert.equal(
      await db.collection("users").findOne({ email: recipient.email }),
      null,
    );
    const { runInvitationEmailWorker } =
      await import("../../src/modules/email/member-worker.ts");
    process.env.RESEND_API_KEY = "mock-key";
    process.env.EMAIL_FROM = "invites@example.test";
    process.env.AUTH_URL = "http://localhost:3000";
    let providerCalls = 0;
    const send = async (url, request) => {
      const body = JSON.parse(request.body);
      assert.equal(url, "https://api.resend.com/emails");
      assert.deepEqual(body.to, [recipient.email]);
      assert.equal(body.subject, "You’re invited to Alex & Jo’s Wedding");
      assert.ok(
        body.text.startsWith(
          "Priya Shah invited you to help organise Alex & Jo’s Wedding on Make My Marriage.",
        ),
      );
      assert.ok(!body.text.includes(admin.email));
      assert.ok(
        body.text.includes(`http://localhost:3000/join#token=${first.token}`),
      );
      assert.match(request.headers["Idempotency-Key"], /^member-invite:/);
      providerCalls++;
      return Response.json({ id: "mock-email" });
    };
    await runInvitationEmailWorker(send);
    await runInvitationEmailWorker(send);
    assert.equal(providerCalls, 1);
    assert.equal(
      (await listMembers(admin.id, id)).find(
        (member) => member.id === first.memberId,
      ).delivery,
      "SENT",
    );
    assert.equal(
      await manageMember(admin.id, id, {
        operation: "resend",
        memberId: first.memberId,
      }),
      "queued",
    );
    assert.equal((await inspectInvitation(first.token)).status, "unavailable");
    const { token, memberId } = await currentInvite();
    assert.equal((await inspectInvitation(token, outsider)).status, "mismatch");
    assert.equal(await acceptInvitation(token, outsider), false);
    assert.equal(await acceptInvitation(token, recipient), true);
    assert.equal(
      (await inspectInvitation(token, recipient)).status,
      "already-member",
    );
    assert.equal((await inspectInvitation(token)).status, "used");
    const team = await listMembers(admin.id, id);
    const ownerId = team.find((member) => member.email === admin.email).id;
    const results = await Promise.all([
      manageMember(admin.id, id, {
        operation: "role",
        role: "MANAGER",
        memberId,
      }),
      manageMember(recipient.id, id, {
        operation: "role",
        role: "MANAGER",
        memberId: ownerId,
      }),
    ]);
    assert.equal(results.filter((result) => result === "saved").length, 1);
    const activeAdmin = results[0] === "saved" ? admin : recipient;
    const roster = await listMembers(activeAdmin.id, id);
    const admins = roster.filter((member) => member.role === "ADMIN");
    assert.equal(admins.length, 1);
    assert.equal(
      await manageMember(activeAdmin.id, id, {
        operation: "revoke",
        memberId: admins[0].id,
      }),
      "last-admin",
    );
    const leave = { operation: "leave", confirmation: "yes" };
    assert.equal(await manageMember(activeAdmin.id, id, leave), "last-admin");
    const manager = activeAdmin.id === admin.id ? recipient : admin;
    assert.equal(await getLatestRevokedMembership(manager.id), null);
    assert.equal(await manageMember(manager.id, id, leave), "saved");
    assert.equal(await getActiveWedding(manager.id), null);
    assert.deepEqual(await getLatestRevokedMembership(manager.id), {
      left: true,
    });
    assert.equal(await getLatestRevokedMembership(activeAdmin.id), null);
    assert.equal(await manageMember(manager.id, id, leave), "unavailable");
    const former = await db.collection("memberships").findOne({
      weddingId: weddingIds[0],
      userId: new mongoose.Types.ObjectId(manager.id),
    });
    assert.equal(former.status, "REVOKED");
    assert.ok(former.endedAt instanceof Date);
  },
);
