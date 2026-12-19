import { randomUUID } from "node:crypto";

import Image from "next/image";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth, isAuthConfigured } from "@/lib/auth";
import { SignOutForm } from "@/modules/auth/sign-out-form";
import { SessionRenewal } from "@/modules/auth/session-renewal";
import { SignedInAccount } from "@/modules/auth/signed-in-account";
import { getActiveWedding } from "@/modules/weddings/service";
import { WeddingSetupForm } from "@/modules/weddings/setup-form";

export default async function Onboarding({
  searchParams,
}: {
  searchParams: Promise<{ left?: string }>;
}) {
  await connection();
  const user = isAuthConfigured() ? (await auth())?.user : null;
  if (!user?.id) redirect("/login");
  if (await getActiveWedding(user.id)) redirect("/dashboard");

  return (
    <div className="min-h-svh bg-[#fff8f8] text-[#24181e]">
      <SessionRenewal />
      <header className="border-b border-[#eadce0]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3 sm:px-8">
          <div className="flex items-center gap-2 font-serif text-xl text-[#38061b]">
            <Image
              src="/brand/make-my-marriage-emblem.png"
              alt=""
              width={36}
              height={36}
            />
            Make My Marriage
          </div>
          {user.email && (
            <div className="order-last w-full border-t border-[#eadce0] pt-2 sm:order-none sm:ml-auto sm:w-auto sm:max-w-64 sm:border-0 sm:pt-0 sm:text-right">
              <SignedInAccount name={user.name} email={user.email} />
            </div>
          )}
          <SignOutForm>
            <button className="min-h-11 px-2 text-sm font-semibold text-[#521c30] hover:underline">
              Log out
            </button>
          </SignOutForm>
        </div>
      </header>
      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-7 sm:px-8 lg:grid-cols-2 lg:py-14">
        <section className="min-w-0 rounded-xl border border-[#eadce0] bg-white p-5 sm:p-9 lg:p-12">
          <h1 className="font-serif text-4xl tracking-tight text-[#38061b] sm:text-5xl">
            Set up your wedding
          </h1>
          {(await searchParams).left === "1" && (
            <p
              role="status"
              className="mt-3 text-sm font-semibold text-[#521c30]"
            >
              You’ve left the wedding.
            </p>
          )}
          <p className="mt-3 text-sm text-[#524346]">
            Enter your wedding details to create your shared planning workspace.
          </p>
          <WeddingSetupForm
            key={user.id}
            accountId={user.id}
            requestId={randomUUID()}
          />
          <p className="mt-4 text-center text-sm text-[#524346]">
            Your wedding workspace starts private.
          </p>
        </section>
        <figure className="relative hidden overflow-hidden rounded-xl lg:block">
          <Image
            src="/images/wedding-courtyard.webp"
            alt=""
            fill
            sizes="(min-width: 1024px) 50vw, 1px"
            className="object-cover object-center"
          />
          <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#24181e] to-transparent px-8 pt-16 pb-8 font-serif text-2xl text-white">
            Crafted for multi-day celebrations
          </figcaption>
        </figure>
      </main>
    </div>
  );
}
