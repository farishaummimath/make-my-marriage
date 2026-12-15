import mongoose from "mongoose";

if (!process.env.MONGODB_URI) {
  try {
    process.loadEnvFile(".env.local");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error("Set MONGODB_URI in .env.local or your local environment.");
  process.exitCode = 1;
} else {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    await mongoose.connection.db.command({ ping: 1 });
    console.log("MongoDB connection verified.");
  } catch {
    console.error(
      "Could not connect to MongoDB. Check the development URI, database user, and Atlas network access.",
    );
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
