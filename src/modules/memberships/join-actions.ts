"use server";

import { randomUUID } from "node:crypto";

import { AuthError } from "next-auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { auth, isAuthConfigured, signIn, signOut } from "@/lib/auth";

import { inviteToken } from "./input";
import { acceptInvitation, inspectInvitation } from "./service";

const referenceSchema = z.uuid();
const cookiePrefix = "mmm-pending-invite-";

export async function rememberInvitation(value: string) {
  const token = inviteToken.safeParse(value);
  if (!token.success) return null;
  const reference = randomUUID();
  (await cookies()).set(cookiePrefix + reference, token.data, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/join",
    maxAge: 1800,
  });
  return reference;
}

async function readInvitation(value: unknown) {
  const reference = referenceSchema.safeParse(value);
  if (!reference.success) return null;
  const name = cookiePrefix + reference.data;
  const token = inviteToken.safeParse((await cookies()).get(name)?.value);
  if (!token.success) return null;
  return {
    token: token.data,
    name,
    reference: reference.data,
    url: `/join?invite=${reference.data}`,
  };
}

export async function getJoinView(reference: unknown) {
  const pending = await readInvitation(reference);
  if (!pending) return null;
  const user = isAuthConfigured() ? (await auth())?.user : null;
  const account =
    user?.id && user.email ? { id: user.id, email: user.email } : undefined;
  const invitation = await inspectInvitation(pending.token, account);
  return {
    invitation:
      invitation.status === "sign-in"
        ? {
            status: invitation.status,
            title: invitation.title,
            role: invitation.role,
          }
        : invitation,
    account,
    reference: pending.reference,
  };
}

export async function signInForInvitation(
  reference: string,
  switchAccount: boolean,
) {
  if (!isAuthConfigured()) redirect("/join");
  const pending = await readInvitation(reference);
  if (!pending) redirect("/join");
  const invitation = await inspectInvitation(pending.token);
  if (invitation.status !== "sign-in") redirect(pending.url);
  try {
    // Start the OAuth callback without the previous Auth.js session.
    // The invitation cookie is separate and survives the account switch.
    if (switchAccount) await signOut({ redirect: false });
    await signIn(
      "google",
      { redirectTo: pending.url },
      switchAccount
        ? { login_hint: invitation.email, prompt: "select_account" }
        : { login_hint: invitation.email },
    );
  } catch (error) {
    if (error instanceof AuthError) redirect(`${pending.url}&error=signin`);
    throw error;
  }
}

export async function finishInvitation(reference: string, accountId: string) {
  const jar = await cookies();
  const user = isAuthConfigured() ? (await auth())?.user : null;
  const pending = await readInvitation(reference);
  if (!pending) redirect("/join");
  if (!user?.id || !user.email || user.id !== accountId)
    redirect(`${pending.url}&error=account`);
  if (
    !(await acceptInvitation(pending.token, { id: user.id, email: user.email }))
  )
    redirect(`${pending.url}&error=accept`);
  jar.set(pending.name, "", { path: "/join", maxAge: 0 });
  redirect("/dashboard");
}

export async function dismissInvitation(reference: string) {
  const pending = await readInvitation(reference);
  if (pending)
    (await cookies()).set(pending.name, "", { path: "/join", maxAge: 0 });
  redirect("/dashboard");
}
