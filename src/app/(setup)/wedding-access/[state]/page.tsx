import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { auth, isAuthConfigured } from "@/lib/auth";
import { getLatestRevokedMembership } from "@/modules/memberships/service";
import { getActiveWedding } from "@/modules/weddings/service";

export const dynamic = "force-dynamic";

const primaryLink =
  "inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-[#521c30] px-6 py-3 text-sm font-semibold text-white hover:bg-[#38061b] sm:w-auto sm:min-w-55";

export default async function WeddingAccess({
  params,
}: {
  params: Promise<{ state: string }>;
}) {
  const { state } = await params;
  if (state !== "left" && state !== "denied") notFound();

  const user = isAuthConfigured() ? (await auth())?.user : null;
  if (!user?.id) redirect("/login");
  if (await getActiveWedding(user.id)) redirect("/dashboard");
  const membership = await getLatestRevokedMembership(user.id);
  if (!membership) redirect("/onboarding");
  if (state === "left" && !membership.left) redirect("/wedding-access/denied");

  const left = state === "left";

  return (
    <main className="grid min-h-svh place-items-center bg-[#fff8f8] px-5 py-10 text-[#38061b] sm:px-8">
      <div className="w-full max-w-97.5 sm:max-w-130">
        <section
          aria-labelledby="access-heading"
          className="rounded-xl border border-[#e7d7dc] bg-white px-6 py-10 text-center shadow-[0_16px_44px_rgba(56,6,27,0.07)] sm:px-10 sm:py-12"
        >
          <Image
            src="/brand/make-my-marriage-emblem.png"
            alt="Make My Marriage"
            width={96}
            height={96}
            className="mx-auto mb-6 size-24 object-contain sm:size-20"
          />
          <p
            className={`mx-auto mb-4 hidden w-fit rounded px-3 py-1 text-xs font-semibold tracking-wider uppercase sm:block ${left ? "bg-[#f5dfc3] text-[#534530]" : "bg-[#fff0f4] text-[#521c30]"}`}
          >
            {left ? "Membership ended" : "Workspace unavailable"}
          </p>
          <h1
            id="access-heading"
            className="font-serif text-4xl leading-tight tracking-tight"
          >
            {left
              ? "You have left the wedding workspace"
              : "You no longer have access to this workspace"}
          </h1>
          <p className="mx-auto mt-3 max-w-100 text-sm leading-relaxed text-[#524346]">
            {left
              ? "You can create a new wedding workspace or return to the home page."
              : "An Admin may have removed your access, or the private workspace link may no longer be available."}
          </p>
          <div className="mt-8 flex flex-col items-center gap-3">
            {left && (
              <Link href="/onboarding" className={primaryLink}>
                Create a New Wedding
              </Link>
            )}
            <Link
              href="/"
              className={
                left
                  ? "inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold text-[#524346] hover:bg-[#fff0f4] hover:text-[#38061b]"
                  : primaryLink
              }
            >
              Return to Home
            </Link>
          </div>
        </section>
        <p className="mt-6 hidden text-center text-sm text-[#66595e] sm:block">
          Make My Marriage
        </p>
      </div>
    </main>
  );
}
