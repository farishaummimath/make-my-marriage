import Link from "next/link";
import { connection } from "next/server";

import {
  dismissInvitation,
  finishInvitation,
  getJoinView,
  signInForInvitation,
} from "@/modules/memberships/join-actions";
import { JoinFragment } from "@/modules/memberships/join-fragment";

const primary =
  "min-h-11 w-full rounded-lg bg-[#521c30] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6b2d46]";

const outcomes = {
  unavailable: [
    "Invitation unavailable",
    "This link may have expired or been revoked. Ask the wedding Admin for a fresh invitation.",
  ],
  used: [
    "Invitation already used",
    "This invitation has already been accepted. If you need access, contact the wedding Admin.",
  ],
  "already-member": [
    "You’re already a member",
    "You can open the wedding from Overview.",
  ],
  "other-wedding": [
    "You already have an active wedding",
    "Leave your current wedding or have an Admin complete it before this account can join another wedding.",
  ],
} as const;

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; invite?: string }>;
}) {
  await connection();
  const { error, invite: reference } = await searchParams;
  const view = await getJoinView(reference);
  const invite = view?.invitation;
  return (
    <main className="grid min-h-svh place-items-center bg-[#fff8f8] px-4 py-8 text-[#432031]">
      <section className="w-full max-w-lg space-y-5 rounded-2xl border border-[#eddfe4] bg-white p-6 text-center sm:p-10">
        <Link href="/" className="font-serif text-xl">
          Make My Marriage
        </Link>
        {!view || !invite ? (
          <>
            <h1 className="font-serif text-4xl">Workspace invitation</h1>
            {reference && (
              <p>Reopen the original invitation link to continue.</p>
            )}
          </>
        ) : "title" in invite ? (
          <>
            <h1 className="font-serif text-4xl">
              You’re invited to {invite.title}
            </h1>
            <p>
              You’ve been invited to join as{" "}
              {invite.role === "ADMIN" ? "an Admin" : "a Manager"}.
            </p>
            {invite.status === "sign-in" && (
              <>
                <p className="text-sm">
                  Opening the invitation doesn’t create an account. Use the
                  Google account that received the invitation. If you’re new,
                  we’ll create your profile after Google verifies your email.
                  You’ll then return here to accept the invitation.
                </p>
                <form
                  action={signInForInvitation.bind(null, view.reference, false)}
                  className="space-y-2"
                >
                  <button className={primary}>
                    Create account with Google
                  </button>
                  <button className="min-h-11 text-sm font-semibold underline">
                    Already have an account? Sign in
                  </button>
                </form>
              </>
            )}
            {invite.status === "mismatch" && (
              <p className="text-sm">
                Switch to <strong>{invite.email}</strong> to accept this
                invitation.
              </p>
            )}
            {invite.status === "ready" && view.account && (
              <>
                <p className="text-sm">Signed in as {view.account.email}</p>
                <form
                  action={finishInvitation.bind(
                    null,
                    view.reference,
                    view.account.id,
                  )}
                >
                  <button className={primary}>Accept invitation</button>
                </form>
              </>
            )}
            {invite.status !== "sign-in" && (
              <form
                action={signInForInvitation.bind(null, view.reference, true)}
              >
                <button className="min-h-11 text-sm font-semibold underline">
                  Switch account
                </button>
              </form>
            )}
          </>
        ) : (
          <>
            <h1 className="font-serif text-4xl">
              {outcomes[invite.status][0]}
            </h1>
            <p>{outcomes[invite.status][1]}</p>
            {invite.status === "already-member" && (
              <form action={dismissInvitation.bind(null, view.reference)}>
                <button className={primary}>Go to Overview</button>
              </form>
            )}
          </>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-800">
            {error === "signin"
              ? "Google sign-in couldn’t be completed. Please try again."
              : error === "account"
                ? "Your account changed. Check the signed-in account before accepting."
                : "This invitation could not be accepted. Check its status and try again."}
          </p>
        )}
        <JoinFragment missing={!reference && !invite} />
      </section>
    </main>
  );
}
