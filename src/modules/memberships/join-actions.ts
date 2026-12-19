"use server";

import { AuthError } from "next-auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { auth, isAuthConfigured, signIn, signOut } from "@/lib/auth";

import { inviteToken } from "./input";
import { acceptInvitation, inspectInvitation } from "./service";

const cookieName = "mmm-pending-invite";

export async function rememberInvitation(value: string) {
  const token = inviteToken.safeParse(value);
  if (!token.success) return false;
  (await cookies()).set(cookieName, token.data, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/join",
    maxAge: 1800,
  });
  return true;
}

async function readToken() {
  const token = inviteToken.safeParse((await cookies()).get(cookieName)?.value);
  return token.success ? token.data : null;
}

export async function getJoinView() {
  const token = await readToken();
  if (!token) return null;
  const user = isAuthConfigured() ? (await auth())?.user : null;
  const account =
    user?.id && user.email ? { id: user.id, email: user.email } : undefined;
  return { invitation: await inspectInvitation(token, account), account };
}

export async function signInForInvitation(switchAccount: boolean) {
  if (!isAuthConfigured() || !(await readToken())) redirect("/join");
  try {
    // Start the OAuth callback without the previous Auth.js session.
    // The invitation cookie is separate and survives the account switch.
    if (switchAccount) await signOut({ redirect: false });
    await signIn(
      "google",
      { redirectTo: "/join" },
      { prompt: "select_account" },
    );
  } catch (error) {
    if (error instanceof AuthError) redirect("/join?error=signin");
    throw error;
  }
}

export async function finishInvitation(accountId: string) {
  const jar = await cookies();
  const user = isAuthConfigured() ? (await auth())?.user : null;
  const token = await readToken();
  if (!token || !user?.id || !user.email || user.id !== accountId)
    redirect("/join?error=account");
  if (!(await acceptInvitation(token, { id: user.id, email: user.email })))
    redirect("/join?error=accept");
  jar.set(cookieName, "", { path: "/join", maxAge: 0 });
  redirect("/dashboard");
}

export async function dismissInvitation() {
  (await cookies()).set(cookieName, "", { path: "/join", maxAge: 0 });
  redirect("/dashboard");
}
