import { DashboardPreview } from "@/modules/landing/dashboard-preview";
import Image from "next/image";
import Link from "next/link";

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

export default function Home() {
  return (
    <div className="min-h-svh bg-[#fcfaf8] text-[#432031]">
      <header className="border-b border-[#eae1dc] bg-[#f7f2eb]">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-10"
        >
          <Link
            href="/"
            className="flex items-center gap-3 font-serif text-xl sm:text-2xl"
          >
            <Image
              src="/brand/make-my-marriage-emblem.png"
              alt=""
              width={36}
              height={36}
            />
            Make My Marriage
          </Link>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium">
            <a href="#features" className="hover:underline">
              Features
            </a>
            <a href="#how-it-works" className="hover:underline">
              How it works
            </a>
            <a href="#dashboard-preview" className="hover:underline">
              Dashboard
            </a>
            <Link
              href="/login"
              className="inline-flex min-h-10 items-center rounded-md bg-[#4c1c31] px-4 font-semibold text-white hover:bg-[#632842]"
            >
              Sign in
            </Link>
          </div>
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
          <a
            href="#dashboard-preview"
            className="mt-8 inline-flex min-h-12 items-center gap-3 rounded-md bg-[#4c1c31] px-6 text-sm font-semibold text-white hover:bg-[#632842]"
          >
            Explore the dashboard <span aria-hidden="true">↓</span>
          </a>
        </section>

        <DashboardPreview />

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
        <a
          href="#dashboard-preview"
          className="mt-7 inline-flex min-h-12 items-center rounded-md bg-[#fff6ee] px-6 text-sm font-semibold text-[#4c1c31] hover:bg-white"
        >
          Explore the dashboard
        </a>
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
            <a href="#dashboard-preview" className="hover:underline">
              Dashboard
            </a>
            <a href="#faq" className="hover:underline">
              FAQ
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
