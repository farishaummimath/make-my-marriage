import { createHash } from "node:crypto";

import { Types } from "mongoose";
import type { Adapter, AdapterSession, AdapterUser } from "next-auth/adapters";

import { getDatabase } from "@/lib/db";

type UserRecord = Omit<AdapterUser, "id"> & { _id: Types.ObjectId };
type AccountRecord = {
  userId: Types.ObjectId;
  provider: string;
  providerAccountId: string;
  type: string;
};
type SessionRecord = {
  userId: Types.ObjectId;
  sessionTokenHash: string;
  expires: Date;
};

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function toUser({ _id, ...user }: UserRecord): AdapterUser {
  return { ...user, id: _id.toHexString() };
}

function toSession(
  { userId, expires }: SessionRecord,
  sessionToken: string,
): AdapterSession {
  return { userId: userId.toHexString(), expires, sessionToken };
}

async function openCollections() {
  const database = await getDatabase();
  const users = database.collection<UserRecord>("users");
  const accounts = database.collection<AccountRecord>("accounts");
  const sessions = database.collection<SessionRecord>("sessions");

  await Promise.all([
    users.createIndex({ email: 1 }, { unique: true }),
    accounts.createIndex(
      { provider: 1, providerAccountId: 1 },
      { unique: true },
    ),
    accounts.createIndex({ userId: 1 }),
    sessions.createIndex({ sessionTokenHash: 1 }, { unique: true }),
    sessions.createIndex({ userId: 1 }),
    sessions.createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
  ]);

  return { users, accounts, sessions };
}

let collections: ReturnType<typeof openCollections> | undefined;

function getCollections() {
  collections ??= openCollections().catch((error: unknown) => {
    collections = undefined;
    throw error;
  });
  return collections;
}

export const authAdapter: Adapter = {
  async createUser({ name, email, emailVerified, image }) {
    const { users } = await getCollections();
    const user = {
      _id: new Types.ObjectId(),
      name,
      email: email.trim().toLowerCase(),
      emailVerified,
      image,
    };
    await users.insertOne(user);
    return toUser(user);
  },
  async getUser(id) {
    const { users } = await getCollections();
    const user = await users.findOne({ _id: new Types.ObjectId(id) });
    return user && toUser(user);
  },
  async getUserByEmail(email) {
    const { users } = await getCollections();
    const user = await users.findOne({ email: email.trim().toLowerCase() });
    return user && toUser(user);
  },
  async getUserByAccount({ provider, providerAccountId }) {
    const { users, accounts } = await getCollections();
    const account = await accounts.findOne({ provider, providerAccountId });
    if (!account) return null;

    const user = await users.findOne({ _id: account.userId });
    return user && toUser(user);
  },
  async updateUser({ id, name, email, emailVerified, image }) {
    const { users } = await getCollections();
    const user = await users.findOneAndUpdate(
      { _id: new Types.ObjectId(id) },
      {
        $set: {
          ...(name !== undefined && { name }),
          ...(email !== undefined && { email: email.trim().toLowerCase() }),
          ...(emailVerified !== undefined && { emailVerified }),
          ...(image !== undefined && { image }),
        },
      },
      { returnDocument: "after" },
    );
    if (!user) throw new Error("Auth user not found");
    return toUser(user);
  },
  async linkAccount({ provider, providerAccountId, type, userId }) {
    const { accounts } = await getCollections();
    await accounts.insertOne({
      provider,
      providerAccountId,
      type,
      userId: new Types.ObjectId(userId),
    });
  },
  async createSession({ sessionToken, userId, expires }) {
    const { sessions } = await getCollections();
    const record = {
      userId: new Types.ObjectId(userId),
      sessionTokenHash: tokenHash(sessionToken),
      expires,
    };
    await sessions.insertOne(record);
    return toSession(record, sessionToken);
  },
  async getSessionAndUser(sessionToken) {
    const { sessions, users } = await getCollections();
    const session = await sessions.findOne({
      sessionTokenHash: tokenHash(sessionToken),
      expires: { $gt: new Date() },
    });
    if (!session) return null;

    const user = await users.findOne({ _id: session.userId });
    return (
      user && { user: toUser(user), session: toSession(session, sessionToken) }
    );
  },
  async updateSession({ sessionToken, expires }) {
    const { sessions } = await getCollections();
    const session = await sessions.findOneAndUpdate(
      {
        sessionTokenHash: tokenHash(sessionToken),
        expires: { $gt: new Date() },
      },
      { $max: { expires: expires ?? new Date(0) } },
      { returnDocument: "after" },
    );
    return session && toSession(session, sessionToken);
  },
  async deleteSession(sessionToken) {
    const { sessions } = await getCollections();
    await sessions.deleteOne({ sessionTokenHash: tokenHash(sessionToken) });
  },
};

// Auth.js looks up the account again after signIn. Commit both records before
// that lookup so an interrupted first login cannot reserve an unlinked email.
export async function ensureGoogleAccount(
  providerAccountId: string,
  type: string,
  profile: { email: string; name?: string | null; image?: string | null },
) {
  const { users, accounts } = await getCollections();
  const db = await getDatabase();
  const identity = { provider: "google", providerAccountId };
  const email = profile.email.trim().toLowerCase();
  try {
    return await db.client.withSession((session) =>
      session.withTransaction(async () => {
        const account = await accounts.findOne(identity, { session });
        if (account)
          return Boolean(
            await users.findOne({ _id: account.userId }, { session }),
          );
        if (await users.findOne({ email }, { session })) return false;
        const userId = new Types.ObjectId();
        await users.insertOne(
          {
            _id: userId,
            email,
            name: profile.name,
            image: profile.image,
            emailVerified: new Date(),
          },
          { session },
        );
        await accounts.insertOne({ ...identity, userId, type }, { session });
        return true;
      }),
    );
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === 11000))
      throw error;
    return Boolean(await accounts.findOne(identity));
  }
}
