"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { auth, isAuthConfigured } from "@/lib/auth";

import { weddingSetupInput } from "./input";
import { createWedding } from "./service";

export type SetupState = {
  fields?: Partial<
    Record<
      "title" | "brideName" | "groomName" | "weddingDate" | "location",
      string[]
    >
  >;
  message?: string;
};

export async function saveWedding(
  _state: SetupState,
  form: FormData,
): Promise<SetupState> {
  const user = isAuthConfigured() ? (await auth())?.user : null;
  if (!user?.id || !user.email) redirect("/login");

  if (form.get("onboardingAccountId") !== user.id) {
    return {
      message:
        "Your signed-in account changed. Reload this page before creating a wedding.",
    };
  }

  const input = weddingSetupInput.safeParse({
    title: form.get("title") ?? undefined,
    brideName: form.get("brideName"),
    groomName: form.get("groomName"),
    weddingDate: form.get("weddingDate"),
    location: form.get("location"),
    requestId: form.get("requestId"),
  });
  if (!input.success) {
    const { fieldErrors } = z.flattenError(input.error);
    return {
      fields: fieldErrors,
      message: "Check the wedding details and try again.",
    };
  }

  try {
    const result = await createWedding(
      { id: user.id, email: user.email },
      input.data,
    );
    if (result === "request-conflict") {
      return {
        message:
          "This form has already been submitted. Reload the page to continue.",
      };
    }
  } catch {
    console.error("Wedding onboarding could not save");
    return { message: "We couldn’t save your wedding. Please try again." };
  }

  redirect("/dashboard");
}
