"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";

import { isAuthConfigured, signIn, signOut } from "@/lib/auth";

export async function continueWithGoogle() {
  if (!isAuthConfigured()) redirect("/login");

  try {
    await signIn(
      "google",
      { redirectTo: "/welcome" },
      { prompt: "select_account" },
    );
  } catch (error) {
    if (error instanceof AuthError) redirect("/login?error=SignIn");
    throw error;
  }
}

export async function logout() {
  if (!isAuthConfigured()) redirect("/");
  await signOut({ redirectTo: "/" });
}
