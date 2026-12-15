import { randomUUID } from "node:crypto";

import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth, isAuthConfigured } from "@/lib/auth";
import { getActiveWedding } from "@/modules/weddings/service";
import { WeddingSetupForm } from "@/modules/weddings/setup-form";

export default async function Onboarding() {
  await connection();
  const user = isAuthConfigured() ? (await auth())?.user : null;
  if (!user?.id) redirect("/login");
  if (await getActiveWedding(user.id)) redirect("/dashboard");

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-9">
      <section className="max-w-2xl overflow-hidden rounded-2xl border border-[#eddfe4] bg-white">
        <div className="border-b border-[#eddfe4] bg-linear-to-br from-white to-[#f8e9e5] p-5 sm:p-8">
          <h1 className="font-serif text-4xl tracking-tight text-[#4c1c31] sm:text-5xl">
            Create your wedding
          </h1>
          <p className="mt-3 text-sm text-[#66595e]">
            Add the details for your shared wedding workspace.
          </p>
        </div>
        <div className="px-5 pb-6 sm:px-8 sm:pb-8">
          <WeddingSetupForm requestId={randomUUID()} />
        </div>
      </section>
    </main>
  );
}
