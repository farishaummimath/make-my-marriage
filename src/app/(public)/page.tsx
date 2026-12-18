import Image from "next/image";
import Link from "next/link";

import { auth, isAuthConfigured } from "@/lib/auth";
import { SignOutForm } from "@/modules/auth/sign-out-form";
import { DashboardPreview } from "@/modules/landing/dashboard-preview";
import { getActiveWedding } from "@/modules/weddings/service";

const features = [
  {
    title: "Event schedules",
    description:
      "Plan your welcome dinner, wedding ceremony, reception and any celebrations that matter to you, with dates, venues and details for each event.",
  },
  {
    title: "Household RSVPs",
    description:
      "Share an invitation for each event. One person can confirm attendance for their household without an account.",
  },
  {
    title: "Tasks and shopping",
    description:
      "Assign tasks and shopping items to family organisers and see what’s still to do.",
  },
  {
    title: "Expense tracking",
    description:
      "Record expenses in rupees and see the total, what’s paid and what’s outstanding.",
  },
  {
    title: "Vendor discovery",
    description:
      "Find local vendors, save the ones you’re considering and link them to wedding events.",
  },
  {
    title: "Wedding website and photo sharing",
    description:
      "Publish the wedding details you choose. Use a separate private link or QR code for approved photos and optional guest uploads.",
  },
];

const steps = [
  {
    title: "Create your workspace",
    description:
      "Sign in with Google, add your wedding details and start your event schedule.",
  },
  {
    title: "Invite family organisers",
    description:
      "Give family organisers access to help with events, tasks, shopping and expenses.",
  },
  {
    title: "Share with guests",
    description:
      "Publish your wedding website and send households their event invitations and RSVP links.",
  },
];

const questions = [
  {
    question: "Can our families plan the wedding together?",
    answer:
      "Yes. The couple can invite family organisers to help manage events, tasks and shopping in a shared workspace.",
  },
  {
    question: "Do guests need an account to RSVP?",
    answer:
      "Guests can respond directly from their event invitation link. One person can reply for the whole household.",
  },
  {
    question: "How can guests share their photos?",
    answer:
      "An organiser can enable uploads through a private gallery link or QR code. Guest photos appear in the gallery after approval.",
  },
];

export default async function Home() {
  const user = isAuthConfigured() ? (await auth())?.user : null;
  const signedIn = Boolean(user?.id && user.email);
  const wedding = user?.id && signedIn ? await getActiveWedding(user.id) : null;
  const nextStep = wedding
    ? { href: "/dashboard", label: "Open your dashboard" }
    : { href: "/onboarding", label: "Create your wedding" };
  const displayName = user?.name?.trim();
  const mainLink = signedIn
    ? nextStep
    : { href: "#dashboard-preview", label: "Explore the dashboard" };

  return (
    <div className="min-h-svh bg-[#fcfaf8] text-[#432031]">
      <header className="border-b border-[#eae1dc] bg-[#f7f2eb]">
        <nav
          aria-label="Main navigation"
          className={
            signedIn
              ? "mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 px-4 py-3 sm:gap-x-5 sm:px-8 lg:grid-cols-[1fr_auto_1fr] lg:py-4"
              : "mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-10"
          }
        >
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2 font-serif text-lg leading-tight sm:gap-3 sm:text-2xl"
          >
            <Image
              src="/brand/make-my-marriage-emblem.png"
              alt=""
              width={36}
              height={36}
              className="size-8 shrink-0 sm:size-9"
            />
            <span>Make My Marriage</span>
          </Link>
          <div
            className={
              signedIn
                ? "col-span-2 row-start-2 flex items-center gap-5 border-t border-[#eae1dc] pt-2 text-sm text-[#66595e] lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:border-0 lg:pt-0"
                : "flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium"
            }
          >
            <a
              href="#features"
              className="inline-flex min-h-9 items-center hover:text-[#521c30] hover:underline"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="inline-flex min-h-9 items-center hover:text-[#521c30] hover:underline"
            >
              How it works
            </a>
            {!signedIn && (
              <>
                <a href="#dashboard-preview" className="hover:underline">
                  Dashboard preview
                </a>
                <Link
                  href="/login"
                  className="inline-flex min-h-10 items-center rounded-md bg-[#4c1c31] px-4 font-semibold text-white hover:bg-[#632842]"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
          {signedIn && (
            <div className="col-start-2 row-start-1 flex min-w-0 items-center justify-end gap-1.5 sm:gap-3 lg:col-start-3">
              <Link
                href={nextStep.href}
                aria-label={nextStep.label}
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-md bg-[#4c1c31] px-3 text-sm font-semibold text-white hover:bg-[#632842] sm:px-4"
              >
                {wedding ? "Dashboard" : "Set up wedding"}
              </Link>
              <details className="group relative min-w-0">
                <summary className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center gap-2 rounded-md border border-transparent px-1.5 text-sm text-[#521c30] hover:border-[#eae1dc] hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#521c30] sm:justify-start sm:px-2 [&::-webkit-details-marker]:hidden">
                  <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-[#eadde1] font-semibold"
                  >
                    {displayName
                      ? Array.from(displayName)[0]?.toLocaleUpperCase()
                      : "•"}
                  </span>
                  <span className="sr-only">Account menu</span>
                  {displayName && (
                    <span className="hidden max-w-28 truncate font-medium xl:inline">
                      {displayName}
                    </span>
                  )}
                  <span
                    aria-hidden="true"
                    className="hidden size-2 shrink-0 -translate-y-0.5 rotate-45 border-r border-b border-current group-open:translate-y-0.5 group-open:rotate-225 sm:block"
                  />
                </summary>
                <div className="absolute right-0 z-20 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-lg border border-[#eae1dc] bg-white p-2 shadow-lg">
                  <div className="border-b border-[#eae1dc] px-3 py-2">
                    <p className="text-sm font-semibold wrap-break-word text-[#432031]">
                      {displayName ? `Welcome, ${displayName}` : "Your account"}
                    </p>
                    <p className="mt-1 text-sm break-all text-[#66595e]">
                      {user?.email}
                    </p>
                  </div>
                  <SignOutForm>
                    <button
                      type="submit"
                      className="mt-1 min-h-11 w-full rounded-md px-3 text-left text-sm font-semibold text-[#521c30] hover:bg-[#fff0f4] focus-visible:outline-2 focus-visible:outline-[#521c30]"
                    >
                      Sign out
                    </button>
                  </SignOutForm>
                </div>
              </details>
            </div>
          )}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-16 sm:px-10 sm:pb-24">
        <section
          aria-labelledby="hero-title"
          className="py-16 text-center sm:py-24"
        >
          <h1
            id="hero-title"
            className="mx-auto max-w-3xl font-serif text-[clamp(2.9rem,7vw,5.25rem)] leading-[1.02] tracking-[-0.045em] text-[#4c1c31]"
          >
            Your wedding. <em>Beautifully orchestrated.</em>
          </h1>
          <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-[#66595e] sm:text-lg">
            One shared workspace for couples and families planning a multi-day
            Indian wedding.
          </p>
          <Link
            href={mainLink.href}
            className="mt-8 inline-flex min-h-12 items-center gap-3 rounded-md bg-[#4c1c31] px-6 text-sm font-semibold text-white hover:bg-[#632842]"
          >
            {mainLink.label}
            {!signedIn && <span aria-hidden="true">↓</span>}
          </Link>
        </section>

        {!signedIn && <DashboardPreview />}

        <section
          id="features"
          aria-labelledby="features-title"
          className="scroll-mt-6 pt-20 sm:pt-28"
        >
          <h2
            id="features-title"
            className="text-center font-serif text-4xl tracking-tight sm:text-5xl"
          >
            Every detail, beautifully organised.
          </h2>
          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ title, description }) => (
              <article
                key={title}
                className="rounded-lg border border-[#eee3e8] bg-white p-6"
              >
                <h3 className="font-serif text-2xl">{title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[#66595e]">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="guests-title"
          className="mt-16 grid items-center gap-8 overflow-hidden rounded-2xl bg-[#f9eef2] p-5 sm:mt-24 sm:p-8 md:grid-cols-2 md:gap-12"
        >
          <div className="px-1 py-3 sm:px-4">
            <h2
              id="guests-title"
              className="font-serif text-4xl leading-tight tracking-tight sm:text-5xl"
            >
              Make it easy for guests to join in.
            </h2>
            <p className="mt-4 max-w-md leading-relaxed text-[#66595e]">
              Share the celebration details on your wedding website. Guests can
              RSVP for their household through a personalised event link and
              share photos through a private gallery when uploads are enabled.
            </p>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#ead6ca]">
            <Image
              src="/images/wedding-courtyard.webp"
              alt="A wedding couple smiling beneath marigold garlands"
              fill
              sizes="(min-width: 1152px) 480px, (min-width: 768px) 44vw, 88vw"
              className="object-cover object-[center_43%]"
            />
          </div>
        </section>

        <section
          id="how-it-works"
          aria-labelledby="steps-title"
          className="mt-16 scroll-mt-6 rounded-xl bg-[#f9eef2] px-5 py-12 sm:mt-24 sm:px-8"
        >
          <h2
            id="steps-title"
            className="text-center font-serif text-4xl tracking-tight sm:text-5xl"
          >
            From saying yes to saying I do.
          </h2>
          <ol className="mt-9 grid gap-4 md:grid-cols-3">
            {steps.map(({ title, description }, index) => (
              <li
                key={title}
                className="rounded-lg border border-[#eee3e8] bg-white p-6"
              >
                <span
                  aria-hidden="true"
                  className="font-serif text-3xl text-[#8b5367]"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 font-serif text-2xl">{title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[#66595e]">
                  {description}
                </p>
              </li>
            ))}
          </ol>
        </section>
        <section
          id="faq"
          aria-labelledby="faq-title"
          className="mx-auto mt-16 max-w-2xl scroll-mt-6 sm:mt-24"
        >
          <h2
            id="faq-title"
            className="text-center font-serif text-4xl tracking-tight sm:text-5xl"
          >
            Common questions
          </h2>
          <div className="mt-8 space-y-3">
            {questions.map(({ question, answer }) => (
              <details
                key={question}
                className="rounded-lg border border-[#eee3e8] bg-white px-5"
              >
                <summary className="cursor-pointer py-4 text-sm font-semibold">
                  {question}
                </summary>
                <p className="pb-5 text-sm leading-relaxed text-[#66595e]">
                  {answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <section
        aria-labelledby="closing-title"
        className="bg-[#4c1c31] px-5 py-16 text-center text-[#fff6ee] sm:py-24"
      >
        <h2
          id="closing-title"
          className="mx-auto max-w-xl font-serif text-4xl leading-tight tracking-tight sm:text-6xl"
        >
          Every beautiful beginning starts somewhere.
        </h2>
        <Link
          href={mainLink.href}
          className="mt-7 inline-flex min-h-12 items-center rounded-md bg-[#fff6ee] px-6 text-sm font-semibold text-[#4c1c31] hover:bg-white"
        >
          {mainLink.label}
        </Link>
      </section>

      <footer className="border-t border-[#eae1dc] bg-[#f7f2eb]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-5 py-8 sm:px-10">
          <Link href="/" className="flex items-center gap-3 font-serif text-xl">
            <Image
              src="/brand/make-my-marriage-emblem.png"
              alt=""
              width={36}
              height={36}
            />
            Make My Marriage
          </Link>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium"
          >
            <a href="#features" className="hover:underline">
              Features
            </a>
            <a href="#how-it-works" className="hover:underline">
              How it works
            </a>
            <Link href={mainLink.href} className="hover:underline">
              {signedIn ? nextStep.label : "Dashboard preview"}
            </Link>
            <a href="#faq" className="hover:underline">
              FAQ
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
