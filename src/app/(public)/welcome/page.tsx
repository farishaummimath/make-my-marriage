import { SessionRenewal } from "@/modules/auth/session-renewal";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth, isAuthConfigured } from "@/lib/auth";
import { SignOutForm } from "@/modules/auth/sign-out-form";
import { OnboardingDraftRoute } from "@/modules/weddings/onboarding-draft-route";
import { getActiveWedding } from "@/modules/weddings/service";

export const metadata: Metadata = { title: "Welcome | Make My Marriage" };

export default async function Welcome() {
  await connection();
  if (!isAuthConfigured()) redirect("/login");
  const session = await auth();
  if (!session?.user?.id || !session.user.email) redirect("/login");
  const wedding = await getActiveWedding(session.user.id);

  return (
    <main className="grid min-h-svh place-items-center bg-[#fcf6f6] px-5 py-12 text-[#432031]">
      <SessionRenewal />
      <OnboardingDraftRoute
        accountId={session.user.id}
        hasActiveWedding={Boolean(wedding)}
      />
      <section className="w-full max-w-md rounded-xl bg-white p-8 shadow-[0_12px_36px_#4c1c3110]">
        <Link href="/" className="text-sm font-semibold hover:underline">
          Make My Marriage
        </Link>
        <h1 className="mt-6 font-serif text-4xl tracking-tight">
          {session.user.name ? `Welcome, ${session.user.name}` : "Welcome"}
        </h1>
        <p className="mt-3 break-all text-sm text-[#66595e]">
          Signed in as {session.user.email}
        </p>
        <Link
          href={wedding ? "/dashboard" : "/onboarding"}
          className="mt-6 inline-flex min-h-11 items-center rounded-md border border-[#ddc7cc] px-5 text-sm font-semibold hover:bg-[#fcf6f6]"
        >
          {wedding ? "Open your dashboard" : "Create your wedding"}
        </Link>
        <SignOutForm>
          <button
            type="submit"
            className="mt-7 min-h-11 rounded-md bg-[#4c1c31] px-5 text-sm font-semibold text-white hover:bg-[#632842]"
          >
            Log out
          </button>
        </SignOutForm>
      </section>
    </main>
  );
}
