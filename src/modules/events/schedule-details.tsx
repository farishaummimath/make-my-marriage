import { formatEventTime } from "./display";

const eventDay = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  timeZone: "Asia/Kolkata",
});
const eventMonth = new Intl.DateTimeFormat("en-IN", {
  month: "short",
  timeZone: "Asia/Kolkata",
});

export function EventDateBadge({ instant }: { instant: string }) {
  const date = new Date(instant);
  return (
    <time
      dateTime={instant}
      aria-hidden="true"
      className="flex size-13 shrink-0 flex-col items-center justify-center rounded-lg bg-[#f8e5ed] text-[#4c1c31] sm:size-15"
    >
      <span className="text-xs font-semibold uppercase">
        {eventMonth.format(date)}
      </span>
      <span className="font-serif text-2xl leading-none">
        {eventDay.format(date)}
      </span>
    </time>
  );
}

export function EventScheduleDetails({
  instant,
  venue,
}: {
  instant: string;
  venue?: { name: string; address: string };
}) {
  return (
    <p className="mt-1 text-sm leading-relaxed text-[#66595e]">
      <time dateTime={instant}>{formatEventTime(instant)} IST</time>
      {venue && (
        <span className="block wrap-break-word">
          {venue.name} · {venue.address}
        </span>
      )}
    </p>
  );
}
