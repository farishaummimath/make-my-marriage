import { z } from "zod";

export const memberRole = z.enum(["ADMIN", "MANAGER"]);
export const objectId = z.string().regex(/^[a-f0-9]{24}$/);
export const inviteToken = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

export const memberCommand = z.discriminatedUnion("operation", [
  z.object({ operation: z.literal("leave"), confirmation: z.literal("yes") }),
  z.object({
    operation: z.literal("invite"),
    email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
    role: memberRole,
  }),
  z.object({ operation: z.literal("resend"), memberId: objectId }),
  z.object({ operation: z.literal("revoke"), memberId: objectId }),
  z.object({
    operation: z.literal("role"),
    memberId: objectId,
    role: memberRole,
  }),
]);

export type MemberCommand = z.infer<typeof memberCommand>;
