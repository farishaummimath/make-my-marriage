"use client";

import { useActionState } from "react";

import { createEventDraft, scheduleEvent } from "./actions";
import { eventTemplates } from "./input";

const fieldClass =
  "mt-1.5 min-h-11 w-full rounded-md border border-[#ddc7cc] bg-white px-3 text-base";
const buttonClass =
  "min-h-11 rounded-md bg-[#4c1c31] px-4 text-sm font-semibold text-white disabled:opacity-60";

export function EventDraftForm({ weddingId }: { weddingId: string }) {
  const [state, action, pending] = useActionState(createEventDraft, {});
  return (
    <form action={action} className="mt-4 grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="weddingId" value={weddingId} />
      <label className="text-sm font-semibold">
        Template
        <select name="template" className={fieldClass}>
          <option value="">Custom event</option>
          {eventTemplates.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <label className="text-sm font-semibold">
        Event name
        <input name="name" maxLength={120} className={fieldClass} />
      </label>
      {state.message && (
        <p role="alert" className="text-sm text-[#86354e] sm:col-span-2">
          {state.message}
        </p>
      )}
      <button
        disabled={pending}
        className={`${buttonClass} justify-self-start`}
      >
        {pending ? "Saving…" : "Save draft"}
      </button>
    </form>
  );
}

export function ScheduleEventForm({
  eventId,
  weddingId,
  version,
}: {
  eventId: string;
  weddingId: string;
  version: number;
}) {
  const [state, action, pending] = useActionState(scheduleEvent, {});
  return (
    <details className="mt-3">
      <summary className="w-fit cursor-pointer text-sm font-semibold">
        Schedule event
      </summary>
      <form action={action} className="mt-4 grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="weddingId" value={weddingId} />
        <input type="hidden" name="version" value={version} />
        <input type="hidden" name="eventId" value={eventId} />
        <label className="text-sm font-semibold">
          Date
          <input name="date" type="date" required className={fieldClass} />
        </label>
        <label className="text-sm font-semibold">
          Time (IST)
          <input name="time" type="time" required className={fieldClass} />
        </label>
        <label className="text-sm font-semibold">
          Venue name
          <input
            name="venueName"
            required
            maxLength={120}
            className={fieldClass}
          />
        </label>
        <label className="text-sm font-semibold">
          Venue address
          <input
            name="venueAddress"
            required
            maxLength={300}
            className={fieldClass}
          />
        </label>
        {state.message && (
          <p role="alert" className="text-sm text-[#86354e] sm:col-span-2">
            {state.message}
          </p>
        )}
        <button
          disabled={pending}
          className={`${buttonClass} justify-self-start`}
        >
          {pending ? "Saving…" : "Schedule"}
        </button>
      </form>
    </details>
  );
}
