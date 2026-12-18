import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth, isAuthConfigured } from "@/lib/auth";
import { getActiveWedding } from "@/modules/weddings/service";

export default async function Welcome() {
  await connection();
  const user = isAuthConfigured() ? (await auth())?.user : null;
  if (!user?.id || !user.email) redirect("/login");

  const wedding = await getActiveWedding(user.id);
  redirect(wedding ? "/dashboard" : "/onboarding");
}
