"use client";

import { useActionState, useRef, type ReactNode } from "react";

import { submitMemberAction } from "./actions";

const button =
  "min-h-11 rounded-lg border border-[#eadce0] px-3 py-2 text-sm font-semibold text-[#521c30] hover:bg-[#f9eaf0] disabled:opacity-50";
const primary =
  "min-h-11 rounded-lg bg-[#521c30] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6b2d46] disabled:opacity-50";

type Props = { accountId: string; weddingId: string };

function RoleSelect({ role = "MANAGER" }: { role?: "ADMIN" | "MANAGER" }) {
  return (
    <select
      name="role"
      defaultValue={role}
      className="min-h-11 rounded-lg border border-[#eadce0] bg-white px-3"
    >
      <option value="MANAGER">Manager</option>
      <option value="ADMIN">Admin</option>
    </select>
  );
}

function Feedback({ state }: { state: { message: string; ok: boolean } }) {
  return state.message ? (
    <p
      role={state.ok ? "status" : "alert"}
      className={state.ok ? "text-sm" : "text-sm text-red-800"}
    >
      {state.message}
    </p>
  ) : null;
}

export function LeaveWeddingForm({ accountId, weddingId }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState(
    submitMemberAction.bind(null, accountId, weddingId),
    { message: "", ok: false },
  );

  return (
    <>
      <button
        type="button"
        className={button}
        onClick={() => dialog.current?.showModal()}
      >
        Leave wedding
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="leave-wedding-title"
        aria-describedby="leave-wedding-description"
        onCancel={(event) => {
          if (pending) event.preventDefault();
        }}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-[#432031] shadow-xl backdrop:bg-black/35"
      >
        <form action={action} className="space-y-4">
          <input type="hidden" name="operation" value="leave" />
          <h2 id="leave-wedding-title" className="font-serif text-3xl">
            Leave this wedding?
          </h2>
          <p id="leave-wedding-description" className="text-sm">
            You’ll lose access to this wedding. An Admin will need to invite you
            again if you want to rejoin.
          </p>
          <Feedback state={state} />
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              className={button}
              disabled={pending}
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button
              type="submit"
              name="confirmation"
              value="yes"
              className={primary}
              disabled={pending}
            >
              {pending ? "Leaving…" : "Confirm leave"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export function InviteMemberForm({ accountId, weddingId }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState(
    submitMemberAction.bind(null, accountId, weddingId),
    { message: "", ok: false },
  );
  return (
    <>
      <button
        className={primary}
        type="button"
        onClick={() => dialog.current?.showModal()}
      >
        Invite member
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="invite-title"
        className="fixed inset-x-0 top-auto bottom-0 m-0 w-full max-w-none rounded-t-2xl bg-white p-6 text-[#432031] shadow-xl backdrop:bg-black/35 sm:inset-0 sm:m-auto sm:max-w-md sm:rounded-2xl"
      >
        <form action={action} className="grid gap-4">
          <input type="hidden" name="operation" value="invite" />
          <h2 id="invite-title" className="font-serif text-3xl">
            Invite member
          </h2>
          <p className="text-sm">
            Use the email address they sign in to Google with.
          </p>
          <label className="grid gap-2 text-sm font-semibold">
            Email
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              className="min-h-11 rounded-lg border border-[#eadce0] px-3"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Role
            <RoleSelect />
          </label>
          <Feedback state={state} />
          <div className="flex justify-end gap-2">
            <button
              className={button}
              type="button"
              onClick={() => dialog.current?.close()}
            >
              {state.ok ? "Close" : "Cancel"}
            </button>
            <button className={primary} disabled={pending}>
              {pending ? "Queuing…" : "Send invitation"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export function MemberControls({
  accountId,
  weddingId,
  memberId,
  role,
  invitation,
}: Props & {
  memberId: string;
  role: "ADMIN" | "MANAGER";
  invitation: boolean;
}) {
  const [state, action, pending] = useActionState(
    submitMemberAction.bind(null, accountId, weddingId),
    { message: "", ok: false },
  );
  const control = (
    operation: string,
    children: ReactNode,
    confirmation?: string,
  ) => (
    <button
      className={button}
      name="operation"
      value={operation}
      disabled={pending}
      onClick={(event) => {
        if (confirmation && !window.confirm(confirmation))
          event.preventDefault();
      }}
    >
      {children}
    </button>
  );
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="memberId" value={memberId} />
      <div className="flex flex-wrap gap-2">
        {invitation ? (
          control(
            "resend",
            "Resend invitation",
            "Send a new invitation? The previous link will stop working.",
          )
        ) : (
          <>
            <label className="flex items-center gap-2 text-sm">
              <span className="sr-only">New role</span>
              <RoleSelect role={role} />
            </label>
            {control("role", "Change role")}
          </>
        )}
        {control(
          "revoke",
          invitation ? "Revoke invitation" : "Remove access",
          invitation
            ? "Revoke this invitation?"
            : "Remove this member’s access?",
        )}
      </div>
      <Feedback state={state} />
    </form>
  );
}
