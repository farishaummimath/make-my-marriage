import type { Metadata } from "next";
import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth, isAuthConfigured } from "@/lib/auth";
import { continueWithGoogle } from "@/modules/auth/actions";

export const metadata: Metadata = {
  title: "Sign in | Make My Marriage",
};

export default async function Login({ searchParams }: PageProps<"/login">) {
  if (
    (process.env.NODE_ENV === "development" ||
      process.env.AUTH_URL === "http://localhost:3000") &&
    (await headers()).get("host") === "127.0.0.1:3000"
  ) {
    redirect("http://localhost:3000/login");
  }

  const configured = isAuthConfigured();
  const { error } = await searchParams;
  if (configured && (await auth())?.user) redirect("/welcome");

  return (
    <main className="grid min-h-svh gap-5 bg-[#fcf6f6] p-5 text-[#432031] md:grid-cols-[1.08fr_0.92fr] md:gap-0 md:p-0">
      <Link
        href="/"
        className="w-fit text-sm font-semibold hover:underline md:hidden"
      >
        <span aria-hidden="true">← </span>Back to homepage
      </Link>

      <div className="relative isolate overflow-hidden rounded-xl bg-[radial-gradient(ellipse_at_top_left,#623341,#45162a_64%)] px-6 py-9 text-center text-[#fff7f3] md:order-2 md:flex md:flex-col md:justify-center md:rounded-none md:px-12 md:py-16 md:text-left lg:px-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -bottom-36 -z-10 size-105 rounded-t-full border border-[#f7d9bc22]"
        />
        <div className="flex items-center justify-center gap-3 md:justify-start">
          <Image
            src="/brand/make-my-marriage-emblem.png"
            alt=""
            width={48}
            height={48}
          />
          <p className="font-serif text-lg tracking-wide md:text-2xl">
            Make My Marriage
          </p>
        </div>
        <p className="mt-5 font-serif text-4xl leading-tight tracking-tight md:mt-12 md:text-5xl lg:text-7xl">
          A beautiful beginning to your{" "}
          <em className="text-[#f6d9b8]">forever.</em>
        </p>
        <p className="mt-5 max-w-md text-sm leading-relaxed text-[#f0d7df] md:text-base">
          Plan your ceremonies, coordinate with family and share the celebration
          in one wedding workspace.
        </p>
      </div>

      <div className="flex flex-col md:px-10 md:py-8 lg:px-16">
        <Link
          href="/"
          className="hidden w-fit text-sm font-semibold hover:underline md:inline-flex md:gap-2"
        >
          <span aria-hidden="true">←</span> Back to homepage
        </Link>
        <div className="grid flex-1 place-items-center md:py-12">
          <section
            aria-labelledby="sign-in-title"
            className="relative w-full max-w-lg overflow-hidden rounded-xl bg-white px-5 py-8 shadow-[0_12px_36px_#4c1c3110] sm:px-9 sm:py-10"
          >
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-[#eed9bb] via-[#8b5a69] to-[#eed9bb]"
            />
            <h1
              id="sign-in-title"
              className="font-serif text-3xl tracking-tight sm:text-4xl"
            >
              Enter your celebration space
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#66595e] sm:text-base">
              Sign in with your Google account to access your private wedding
              workspace.
            </p>
            <form action={continueWithGoogle}>
              <button
                type="submit"
                disabled={!configured}
                aria-describedby={configured ? undefined : "sign-in-status"}
                className="mt-7 min-h-12 w-full rounded-md border border-[#e8dade] bg-[#fbf5f6] px-5 text-sm font-semibold enabled:hover:bg-[#f5e4ec] disabled:cursor-not-allowed disabled:text-[#66595e]"
              >
                Continue with Google
              </button>
            </form>
            {!configured && (
              <p id="sign-in-status" className="mt-3 text-sm text-[#66595e]">
                Google sign-in is unavailable until setup is complete.
              </p>
            )}
            {configured && error && (
              <p role="alert" className="mt-3 text-sm text-[#86354e]">
                Google sign-in couldn’t be completed. Please try again.
              </p>
            )}
            <div className="mt-7 flex items-center gap-3 text-xs font-medium text-[#66595e] before:h-px before:flex-1 before:bg-[#eee3e8] after:h-px after:flex-1 after:bg-[#eee3e8]">
              Or explore first
            </div>
            <Link
              href="/#dashboard-preview"
              className="mx-auto mt-5 flex min-h-11 w-fit items-center gap-2 text-center text-sm font-semibold hover:underline"
            >
              Explore Ashu’s Marriage <span aria-hidden="true">→</span>
            </Link>
          </section>
        </div>
      </div>
    </main>
  );
}
