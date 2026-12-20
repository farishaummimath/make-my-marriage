import { redirect } from "next/navigation";
import { cache } from "react";

import { auth, isAuthConfigured } from "@/lib/auth";
import { getLatestRevokedMembership } from "@/modules/memberships/service";

import { getActiveWedding } from "./service";

export const requireWorkspace = cache(async () => {
  const user = isAuthConfigured() ? (await auth())?.user : null;
  if (!user?.id) redirect("/login");

  const wedding = await getActiveWedding(user.id);
  if (!wedding) {
    const formerMembership = await getLatestRevokedMembership(user.id);
    redirect(formerMembership ? "/wedding-access/denied" : "/onboarding");
  }

  return { user: { ...user, id: user.id }, wedding };
});
