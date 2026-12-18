import { z } from "zod";

const name = z.string().trim().min(1, "Enter a name.").max(120);

const indiaCalendarDate = new Intl.DateTimeFormat("sv-SE", {
  dateStyle: "short",
  timeZone: "Asia/Kolkata",
});

export function isTodayOrFutureWeddingDate(date: string) {
  return date >= indiaCalendarDate.format(new Date());
}

const weddingDetailsInput = z.object({
  title: z.string().trim().max(120, "Use 120 characters or fewer.").optional(),
  brideName: name,
  groomName: name,
  weddingDate: z.iso.date("Enter a valid wedding date."),
  location: z.string().trim().min(1, "Enter the wedding location.").max(120),
});

export const weddingSetupInput = weddingDetailsInput.extend({
  weddingDate: weddingDetailsInput.shape.weddingDate.refine(
    isTodayOrFutureWeddingDate,
    "Choose today or a future wedding date.",
  ),
  requestId: z.uuid(),
});

export const weddingEditInput = weddingDetailsInput.extend({
  description: z.string().trim().max(2000, "Use 2,000 characters or fewer."),
  weddingId: z.string().regex(/^[a-f0-9]{24}$/i),
  version: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.int().nonnegative()),
});

export type WeddingEditInput = z.infer<typeof weddingEditInput>;
export type WeddingSetupInput = z.infer<typeof weddingSetupInput>;
