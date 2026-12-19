import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth, isAuthConfigured } from "@/lib/auth";
import { InviteMemberForm, MemberControls } from "@/modules/memberships/forms";
import { listMembers } from "@/modules/memberships/service";
import { getActiveWedding } from "@/modules/weddings/service";

const expiryDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});
const panel = "rounded-2xl border border-[#eddfe4] bg-white p-5 sm:p-7";

export default async function MembersPage() {
  await connection();
  const user = isAuthConfigured() ? (await auth())?.user : null;
  if (!user?.id) redirect("/login");
  const wedding = await getActiveWedding(user.id);
  if (!wedding) redirect("/onboarding");
  if (wedding.role !== "ADMIN") redirect("/dashboard");

  const members = await listMembers(user.id, wedding.id);
  if (!members) redirect("/dashboard");
  const active = members.filter((member) => member.status === "ACTIVE");
  const invitations = members.filter((member) => member.status !== "ACTIVE");
  const adminCount = active.filter((member) => member.role === "ADMIN").length;
  const scope = { accountId: user.id, weddingId: wedding.id };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8 sm:py-9">
      <header className={panel}>
        <p className="text-xs font-semibold tracking-widest uppercase">
          Workspace access
        </p>
        <h1 className="mt-2 font-serif text-4xl text-[#4c1c31] sm:text-5xl">
          Members &amp; Collaborators
        </h1>
        <p className="mt-3 text-sm text-[#66595e]">
          Manage who can access {wedding.title}.
        </p>
      </header>
      <section aria-labelledby="current-members" className={panel}>
        <h2 id="current-members" className="font-serif text-3xl">
          Current members{" "}
          <span className="align-middle font-sans text-sm">
            {active.length}
          </span>
        </h2>
        <ul className="mt-3 divide-y divide-[#f0e5e9]">
          {active.map((member) => (
            <li
              key={member.id}
              className="grid gap-3 py-4 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center"
            >
              <div className="min-w-0">
                <p className="font-semibold wrap-break-word">
                  {member.name || member.email}
                </p>
                {member.name && (
                  <p className="text-sm wrap-break-word">{member.email}</p>
                )}
                <p className="mt-1 text-sm text-[#66595e]">
                  {member.role === "ADMIN" ? "Admin" : "Manager"} · Active
                </p>
              </div>
              {member.role === "ADMIN" && adminCount === 1 ? (
                <p className="text-sm text-[#66595e]">
                  The last Admin cannot be removed or changed to Manager.
                </p>
              ) : (
                <MemberControls
                  {...scope}
                  memberId={member.id}
                  role={member.role}
                  invitation={false}
                />
              )}
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="pending-invitations" className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="pending-invitations" className="font-serif text-3xl">
            Pending invitations{" "}
            <span className="align-middle font-sans text-sm">
              {invitations.length}
            </span>
          </h2>
          <InviteMemberForm {...scope} />
        </div>
        <p className="mt-3 text-sm text-[#66595e]">
          Invitations expire in seven days. Resending replaces the previous
          link.
        </p>
        {invitations.length === 0 ? (
          <p className="mt-4 rounded-xl bg-[#fcf5f8] p-4 text-sm">
            No pending invitations.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#f0e5e9]">
            {invitations.map((member) => {
              const expired = member.status === "EXPIRED";
              return (
                <li
                  key={member.id}
                  className="grid gap-3 py-4 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center"
                >
                  <div className="min-w-0">
                    <p className="font-semibold wrap-break-word">
                      {member.email}
                    </p>
                    <p className="mt-1 text-sm text-[#66595e]">
                      {member.role === "ADMIN" ? "Admin" : "Manager"} ·{" "}
                      {expired
                        ? "Expired"
                        : member.delivery === "FAILED"
                          ? "Send failed"
                          : member.delivery === "SENT"
                            ? "Sent"
                            : "Queued"}
                    </p>
                    {member.expiresAt && (
                      <p className="text-xs text-[#66595e]">
                        {expired ? "Expired" : "Expires"}{" "}
                        {expiryDate.format(new Date(member.expiresAt))} IST
                      </p>
                    )}
                  </div>
                  <MemberControls
                    {...scope}
                    memberId={member.id}
                    role={member.role}
                    invitation
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
