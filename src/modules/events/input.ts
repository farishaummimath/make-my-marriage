import { z } from "zod";

export const eventTemplates = [
  "Haldi",
  "Mehendi",
  "Sangeet",
  "Wedding",
  "Reception",
] as const;

export const weddingIdInput = z.string().regex(/^[a-f0-9]{24}$/i);
export const draftInput = z
  .object({
    template: z.union([z.enum(eventTemplates), z.literal("")]),
    name: z.string().trim().max(120),
  })
  .refine(
    ({ name, template }) => Boolean(name || template),
    "Enter an event name or choose a template.",
  )
  .transform(({ name, template }) => ({ name: name || template }));

export const scheduleInput = z
  .object({
    eventId: weddingIdInput,
    version: z
      .string()
      .regex(/^\d+$/)
      .transform(Number)
      .pipe(z.int().nonnegative()),
    date: z.iso.date(),
    time: z.iso.time({ precision: -1 }),
    venueName: z.string().trim().min(1).max(120),
    venueAddress: z.string().trim().min(1).max(300),
  })
  .transform(({ eventId, version, date, time, venueName, venueAddress }) => ({
    eventId,
    version,
    startDateTime: new Date(`${date}T${time}:00+05:30`),
    venue: { name: venueName, address: venueAddress },
  }));
