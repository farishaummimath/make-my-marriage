"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth, isAuthConfigured } from "@/lib/auth";

import { draftInput, scheduleInput, weddingIdInput } from "./input";
import { saveActiveWeddingEvent } from "./service";

type State = { message?: string };

async function save(
  change: Parameters<typeof saveActiveWeddingEvent>[1],
): Promise<State> {
  const user = isAuthConfigured() ? (await auth())?.user : null;
  if (!user?.id) redirect("/login");

  try {
    if (!(await saveActiveWeddingEvent(user.id, change))) {
      return {
        message:
          "Check that the start time is in the future and reload Events to confirm the wedding and draft are current.",
      };
    }
  } catch {
    console.error("Could not save wedding event");
    return { message: "The event couldn’t be saved. Please try again." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/events");
  redirect("/events");
}

export async function createEventDraft(
  _state: State,
  form: FormData,
): Promise<State> {
  const weddingId = weddingIdInput.safeParse(form.get("weddingId"));
  if (!weddingId.success) return { message: "Reload Events and try again." };
  const input = draftInput.safeParse({
    name: form.get("name"),
    template: form.get("template"),
  });
  if (!input.success)
    return {
      message:
        "Enter an event name of up to 120 characters or choose a template.",
    };
  return save({ kind: "draft", weddingId: weddingId.data, ...input.data });
}

export async function scheduleEvent(
  _state: State,
  form: FormData,
): Promise<State> {
  const weddingId = weddingIdInput.safeParse(form.get("weddingId"));
  if (!weddingId.success) return { message: "Reload Events and try again." };
  const input = scheduleInput.safeParse({
    version: form.get("version"),
    eventId: form.get("eventId"),
    date: form.get("date"),
    time: form.get("time"),
    venueName: form.get("venueName"),
    venueAddress: form.get("venueAddress"),
  });
  if (!input.success)
    return { message: "Enter a valid date, time, venue name and address." };
  return save({ kind: "schedule", weddingId: weddingId.data, ...input.data });
}
