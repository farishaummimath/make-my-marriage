import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth, isAuthConfigured } from "@/lib/auth";
import { WeddingEditForm } from "@/modules/weddings/edit-form";
import { getActiveWedding } from "@/modules/weddings/service";

export default async function EditWeddingDetails() {
  await connection();
  const user = isAuthConfigured() ? (await auth())?.user : null;
  if (!user?.id) redirect("/login");

  const wedding = await getActiveWedding(user.id);
  if (!wedding) redirect("/onboarding");

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-9">
      <Link
        href="/dashboard"
        className="inline-flex min-h-11 items-center text-sm font-semibold text-[#521c30] hover:underline"
      >
        <span aria-hidden="true">←&nbsp;</span> Overview
      </Link>
      <section className="mt-3 rounded-xl border border-[#eadce0] bg-white p-5 sm:p-9">
        <h1 className="font-serif text-4xl tracking-tight text-[#38061b] sm:text-5xl">
          Edit wedding details
        </h1>
        <WeddingEditForm
          key={`${user.id}:${wedding.id}:${wedding.version}`}
          accountId={user.id}
          wedding={wedding}
        />
      </section>
    </main>
  );
}
