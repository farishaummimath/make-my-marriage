"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

import { memberCommand, objectId } from "./input";
import { manageMember } from "./service";

const messages = {
  unavailable: "This action is no longer available.",
  "last-admin": "The last Admin cannot be removed or changed to Manager.",
  "already-member": "This email already belongs to a member.",
  duplicate:
    "This email already has a pending invitation. Use Resend invitation.",
  "email-unconfigured":
    "Invitations are unavailable until invitation encryption is configured.",
  queued: "Invitation queued.",
  saved: "Changes saved.",
};

export async function submitMemberAction(
  accountId: string,
  weddingId: string,
  _previous: { message: string; ok: boolean },
  data: FormData,
) {
  const user = (await auth())?.user;
  if (!user || user.id !== accountId || !objectId.safeParse(weddingId).success)
    return {
      message: "Your account changed. Reload this page and try again.",
      ok: false,
    };

  const command = memberCommand.safeParse(Object.fromEntries(data));
  if (!command.success) {
    return {
      message:
        command.error.issues[0]?.path[0] === "email"
          ? "Enter a valid email address."
          : "Check your selection and try again.",
      ok: false,
    };
  }
  let result: Awaited<ReturnType<typeof manageMember>>;
  try {
    result = await manageMember(user.id, weddingId, command.data);
  } catch {
    return {
      message: "The action could not be completed. Please try again.",
      ok: false,
    };
  }
  if (command.data.operation === "leave") {
    if (result === "saved") {
      revalidatePath("/", "layout");
      redirect("/wedding-access/left");
    }
    return {
      message:
        result === "last-admin"
          ? "The last Admin can’t leave. Make another member an Admin first."
          : messages[result],
      ok: false,
    };
  }
  const ok = result === "queued" || result === "saved";
  if (ok) revalidatePath("/members");
  return { message: messages[result], ok };
}
