const events = [
  {
    name: "Welcome Dinner",
    day: "Friday",
    time: "6:30 pm",
    venue: "Garden courtyard",
  },
  {
    name: "Morning Celebration",
    day: "Saturday",
    time: "11:00 am",
    venue: "Grand lawn",
  },
  {
    name: "Main Ceremony",
    day: "Sunday",
    time: "4:15 pm",
    venue: "Lakeside pavilion",
  },
];

const households = [
  { name: "Kapoor household", attending: 4 },
  { name: "Menon household", attending: null },
];

const trackedExpenses = 480000;
const paidExpenses = 320000;

const expenses = [
  { label: "Tracked expenses", amount: trackedExpenses },
  { label: "Paid", amount: paidExpenses },
  { label: "Outstanding", amount: trackedExpenses - paidExpenses },
];

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const dashboardMetrics = [
  { label: "Scheduled events", value: events.length },
  {
    label: "Ceremony attendees",
    value: households.reduce(
      (count, { attending }) => count + (attending ?? 0),
      0,
    ),
  },
  { label: "Tracked expenses", value: rupees.format(trackedExpenses) },
];

export function DashboardPreview() {
  return (
    <section
      id="dashboard-preview"
      aria-labelledby="dashboard-preview-title"
      className="scroll-mt-6 overflow-hidden rounded-xl border border-[#eee3e8] bg-white shadow-[0_20px_60px_#4c1c3115]"
    >
      <div className="flex flex-wrap items-center justify-between gap-5 px-4 pt-5 sm:px-6 sm:pt-6">
        <div className="flex items-center gap-3.5">
          <span
            aria-hidden="true"
            className="grid size-12 shrink-0 place-items-center rounded-lg bg-[#f5e4ec] font-serif text-lg text-[#4c1c31]"
          >
            AM
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2
                id="dashboard-preview-title"
                className="font-serif text-2xl leading-tight"
              >
                Ashu’s Marriage
              </h2>
              <span className="rounded bg-[#f5e4ec] px-2 py-0.5 text-xs font-medium">
                Dashboard preview
              </span>
            </div>
            <p className="mt-1 text-sm text-[#66595e]">Three days in Udaipur</p>
          </div>
        </div>
        <dl className="flex w-full flex-wrap gap-x-4 gap-y-2 rounded-md bg-[#fbf0f5] px-3 py-2.5 sm:w-auto sm:gap-x-5">
          {dashboardMetrics.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-xs text-[#66595e]">{label}</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid gap-3 p-4 sm:p-6 md:grid-cols-3">
        <section className="rounded-lg bg-[#fbf3f6] p-4">
          <h3 className="font-serif text-2xl">Events</h3>
          <ol className="mt-4 space-y-2.5">
            {events.map(({ name, day, time, venue }) => (
              <li key={name} className="rounded-md bg-white p-3">
                <p className="text-xs font-medium text-[#66595e]">
                  {day} · {time}
                </p>
                <p className="mt-1 text-sm font-semibold">{name}</p>
                <p className="mt-0.5 text-xs text-[#66595e]">{venue}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-lg bg-[#fbf3f6] p-4">
          <h3 className="font-serif text-2xl">Household RSVPs</h3>
          <p className="mt-1 text-xs text-[#66595e]">Wedding ceremony</p>
          <ul className="mt-4 space-y-2.5">
            {households.map(({ name, attending }) => (
              <li key={name} className="rounded-md bg-white p-3 text-sm">
                <p className="font-semibold">{name}</p>
                <p className="mt-2 inline-flex rounded bg-[#edf1eb] px-2 py-1 text-xs font-medium text-[#3e5847]">
                  {attending === null
                    ? "Awaiting reply"
                    : `${attending} attending`}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-lg bg-[#fbf3f6] p-4">
          <h3 className="font-serif text-2xl">Expenses</h3>
          <div className="mt-4 rounded-md bg-white p-3">
            <p className="text-xs font-medium text-[#66595e]">
              Share of expenses paid
            </p>
            <progress
              aria-label="Share of expenses paid"
              value={paidExpenses}
              max={trackedExpenses}
              className="mt-2 block h-2 w-full accent-[#73334e]"
            />
          </div>
          <dl className="mt-2.5 divide-y divide-[#eee3e8] rounded-md bg-white px-3 text-sm">
            {expenses.map(({ label, amount }) => (
              <div
                key={label}
                className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-3"
              >
                <dt className="text-[#66595e]">{label}</dt>
                <dd className="font-semibold tabular-nums">
                  {rupees.format(amount)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </section>
  );
}
