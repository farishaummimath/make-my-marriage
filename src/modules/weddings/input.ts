import { z } from "zod";

const name = z.string().trim().min(1, "Enter a name.").max(120);

const indiaCalendarDate = new Intl.DateTimeFormat("sv-SE", {
  dateStyle: "short",
  timeZone: "Asia/Kolkata",
});

export const weddingSetupInput = z.object({
  title: z.string().trim().max(120, "Use 120 characters or fewer.").optional(),
  brideName: name,
  groomName: name,
  weddingDate: z.iso
    .date("Enter a valid wedding date.")
    .refine(
      (date) => date >= indiaCalendarDate.format(new Date()),
      "Choose today or a future wedding date.",
    ),
  location: z.string().trim().min(1, "Enter the wedding location.").max(120),
  requestId: z.uuid(),
});

export type WeddingSetupInput = z.infer<typeof weddingSetupInput>;
