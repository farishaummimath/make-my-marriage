import mongoose from "mongoose";

let connection: Promise<typeof mongoose> | undefined;

export async function getDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MongoDB is not configured");

  connection ??= mongoose
    .connect(uri, { serverSelectionTimeoutMS: 5000 })
    .catch((error: unknown) => {
      connection = undefined;
      throw error;
    });

  const { db } = (await connection).connection;
  if (!db) throw new Error("MongoDB connection is unavailable");
  return db;
}
