import { z } from "zod";

const name = z.string().trim().min(1, "Enter a name.").max(120);

export const weddingSetupInput = z.object({
  brideName: name,
  groomName: name,
  weddingDate: z.iso.date("Enter a valid wedding date."),
  location: z.string().trim().min(1, "Enter the wedding location.").max(120),
  requestId: z.uuid(),
});

export type WeddingSetupInput = z.infer<typeof weddingSetupInput>;
