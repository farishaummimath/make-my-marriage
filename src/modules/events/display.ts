const eventTime = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

export function formatEventTime(instant: string) {
  return eventTime.format(new Date(instant));
}
