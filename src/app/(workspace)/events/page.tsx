import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth, isAuthConfigured } from "@/lib/auth";
import { EventDraftForm, ScheduleEventForm } from "@/modules/events/forms";
import {
  EventDateBadge,
  EventScheduleDetails,
} from "@/modules/events/schedule-details";
import { listActiveWeddingEvents } from "@/modules/events/service";
import { getActiveWedding } from "@/modules/weddings/service";

export default async function Events() {
  await connection();
  const user = isAuthConfigured() ? (await auth())?.user : null;
  if (!user?.id) redirect("/login");
  const wedding = await getActiveWedding(user.id);
  if (!wedding) redirect("/onboarding");

  const events = await listActiveWeddingEvents(user.id, wedding.id);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8 sm:py-9">
      <header className="rounded-2xl border border-[#eddfe4] bg-linear-to-br from-white via-white to-[#f8e9e5] p-5 sm:p-8">
        <h1 className="font-serif text-4xl tracking-tight text-[#4c1c31] sm:text-5xl">
          Events
        </h1>
      </header>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section
          id="add-event"
          aria-labelledby="add-event-title"
          className="scroll-mt-22 rounded-2xl border border-[#eddfe4] bg-white p-5 sm:p-7 xl:order-2"
        >
          <h2 id="add-event-title" className="font-serif text-2xl">
            Add an event
          </h2>
          <EventDraftForm weddingId={wedding.id} />
        </section>

        <section
          aria-labelledby="event-list-title"
          className="min-w-0 rounded-2xl border border-[#eddfe4] bg-white p-5 sm:p-7"
        >
          <h2
            id="event-list-title"
            className="font-serif text-3xl tracking-tight"
          >
            Wedding schedule
          </h2>
          {events.length === 0 ? (
            <p className="mt-5 rounded-xl bg-[#fcf5f8] p-4 text-sm text-[#66595e]">
              Your wedding has no events yet.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#f0e5e9]">
              {events.map((event) => (
                <li key={event.id} className="py-4">
                  <div className="flex items-start gap-3">
                    {event.startDateTime && (
                      <EventDateBadge instant={event.startDateTime} />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-serif text-xl wrap-break-word">
                          {event.name}
                        </h3>
                        <span className="rounded-full bg-[#f9eaf0] px-2.5 py-1 text-xs font-semibold">
                          {event.status === "DRAFT" ? "Draft" : "Scheduled"}
                        </span>
                      </div>
                      {event.startDateTime && (
                        <EventScheduleDetails
                          instant={event.startDateTime}
                          venue={event.venue}
                        />
                      )}
                    </div>
                  </div>
                  {event.status === "DRAFT" && (
                    <ScheduleEventForm
                      weddingId={wedding.id}
                      version={event.version}
                      eventId={event.id}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
