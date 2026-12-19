const origin = new URL(process.env.AUTH_URL ?? "http://localhost:3000");
if (origin.protocol !== "http:" || origin.hostname !== "localhost") {
  throw new Error("Run this command against the local preview.");
}

const secret = process.env.CRON_SECRET;
if (!secret) throw new Error("Set CRON_SECRET in .env.local first.");

const response = await fetch(new URL("/api/v1/internal/jobs/email", origin), {
  headers: { Authorization: `Bearer ${secret}` },
  redirect: "error",
  signal: AbortSignal.timeout(65_000),
});
const result = await response.json();
if (!response.ok) throw new Error(result.error ?? "Email worker failed.");
console.log(`Processed ${result.processed} invitation email jobs.`);
