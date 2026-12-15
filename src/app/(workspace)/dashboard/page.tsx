import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth, isAuthConfigured } from "@/lib/auth";
import {
  EventDateBadge,
  EventScheduleDetails,
} from "@/modules/events/schedule-details";
import { listActiveWeddingEvents } from "@/modules/events/service";
import { getActiveWedding } from "@/modules/weddings/service";

const weddingDateFormat = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "long",
  timeZone: "Asia/Kolkata",
});
const weddingCalendarFormat = new Intl.DateTimeFormat("sv-SE", {
  dateStyle: "short",
  timeZone: "Asia/Kolkata",
});

export default async function Dashboard() {
  await connection();
  const user = isAuthConfigured() ? (await auth())?.user : null;
  if (!user?.id) redirect("/login");

  const wedding = await getActiveWedding(user.id);
  if (!wedding) redirect("/onboarding");

  const events = await listActiveWeddingEvents(user.id, wedding.id);
  const now = new Date();
  const date = new Date(`${wedding.weddingDate}T00:00:00Z`);
  const today = new Date(`${weddingCalendarFormat.format(now)}T00:00:00Z`);
  const daysToWedding = (date.getTime() - today.getTime()) / 86_400_000;
  const scheduled = events.filter(
    (event) =>
      event.status === "UPCOMING" &&
      event.startDateTime &&
      Date.parse(event.startDateTime) > now.getTime(),
  );
  const metrics = [
    { label: "Total events", value: events.length },
    { label: "Upcoming events", value: scheduled.length },
    {
      label: "Event drafts",
      value: events.filter((event) => event.status === "DRAFT").length,
    },
  ];

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8 sm:py-9">
      <section
        aria-labelledby="wedding-title"
        className="rounded-2xl border border-[#eddfe4] bg-linear-to-br from-white via-white to-[#f8e9e5] p-5 sm:p-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#775c68]">
              Wedding workspace
            </p>
            <h1
              id="wedding-title"
              className="mt-2 font-serif text-4xl leading-tight tracking-tight wrap-break-word text-[#4c1c31] sm:text-6xl"
            >
              {wedding.brideName} &amp; {wedding.groomName}
            </h1>
            <p className="mt-3 text-sm leading-relaxed wrap-break-word text-[#66595e] sm:text-base">
              {wedding.location} ·{" "}
              <time dateTime={wedding.weddingDate}>
                {weddingDateFormat.format(date)}
              </time>
            </p>
            <span className="mt-4 inline-block rounded-full bg-[#f4e5d0] px-3 py-1 text-xs font-semibold text-[#624724]">
              {wedding.role === "ADMIN" ? "Admin" : "Manager"}
            </span>
          </div>
          {daysToWedding >= 0 && (
            <div className="min-w-27 rounded-xl border border-[#eedce4] bg-[#fbecf1] px-4 py-3 text-center text-[#4c1c31]">
              {daysToWedding === 0 ? (
                <p className="font-semibold">Wedding day</p>
              ) : (
                <>
                  <p className="font-serif text-4xl leading-none tabular-nums">
                    {daysToWedding}
                  </p>
                  <p className="mt-1 text-xs font-semibold">
                    {daysToWedding === 1 ? "Day to wedding" : "Days to wedding"}
                  </p>
                </>
              )}
            </div>
          )}
        </div>
        <div className="mt-6 border-t border-[#eadce0] pt-5">
          <Link
            href="/events#add-event"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#4c1c31] px-4 text-sm font-semibold text-white hover:bg-[#632842]"
          >
            <span aria-hidden="true">+</span> Add event
          </Link>
        </div>
      </section>

      <dl className="grid grid-cols-3 gap-2.5 sm:gap-4">
        {metrics.map(({ label, value }) => (
          <div
            key={label}
            className="rounded-xl border border-[#eddfe4] bg-white p-3 sm:p-5"
          >
            <dt className="text-xs leading-tight font-semibold text-[#66595e] sm:text-sm">
              {label}
            </dt>
            <dd className="mt-2 font-serif text-3xl text-[#4c1c31] sm:text-4xl">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <section
        aria-labelledby="events-heading"
        className="rounded-2xl border border-[#eddfe4] bg-white p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="events-heading"
            className="font-serif text-3xl tracking-tight"
          >
            Upcoming events
          </h2>
          <Link
            href="/events"
            className="text-sm font-semibold text-[#73334e] hover:underline"
          >
            View all events <span aria-hidden="true">→</span>
          </Link>
        </div>
        {scheduled.length === 0 ? (
          <p className="mt-5 rounded-xl bg-[#fcf5f8] p-4 text-sm text-[#66595e]">
            No upcoming events.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#f0e5e9]">
            {scheduled.slice(0, 5).map(
              (event) =>
                event.startDateTime && (
                  <li key={event.id} className="flex gap-4 py-4">
                    <EventDateBadge instant={event.startDateTime} />
                    <div className="min-w-0">
                      <p className="font-serif text-xl wrap-break-word">
                        {event.name}
                      </p>
                      <EventScheduleDetails
                        instant={event.startDateTime}
                        venue={event.venue}
                      />
                    </div>
                  </li>
                ),
            )}
          </ul>
        )}
      </section>
    </main>
  );
}
