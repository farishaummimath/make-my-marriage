import { timingSafeEqual } from "node:crypto";

import { runInvitationEmailWorker } from "@/modules/email/member-worker";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  const secret = process.env.CRON_SECRET;
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (
    !secret ||
    actual.length !== expected.length ||
    !timingSafeEqual(actual, expected)
  ) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers });
  }
  try {
    const result = await runInvitationEmailWorker();
    if (!result)
      return Response.json(
        { error: "Email delivery is not configured" },
        { status: 503, headers },
      );
    return Response.json(result, { headers });
  } catch {
    return Response.json(
      { error: "Email worker failed" },
      { status: 500, headers },
    );
  }
}
