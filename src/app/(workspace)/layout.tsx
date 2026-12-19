import { SessionRenewal } from "@/modules/auth/session-renewal";
import type { ReactNode } from "react";

import Image from "next/image";
import Link from "next/link";

import { auth, isAuthConfigured } from "@/lib/auth";
import { SignedInAccount } from "@/modules/auth/signed-in-account";
import { getActiveWedding } from "@/modules/weddings/service";

import { WorkspaceNavigation } from "./workspace-navigation";

export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = isAuthConfigured() ? (await auth())?.user : null;
  const wedding = user?.id ? await getActiveWedding(user.id) : null;
  return (
    <div className="min-h-svh bg-[#fcf6f7] text-[#432031] lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <SessionRenewal />
      <header className="sticky top-0 z-10 border-b border-[#eadce0] bg-[#fffafa] lg:flex lg:h-svh lg:flex-col lg:border-0 lg:bg-[#4c1c31] lg:text-[#fff5f0]">
        <Link
          href="/dashboard"
          className="flex items-center gap-3 px-5 py-3 sm:px-8 lg:mx-5 lg:border-b lg:border-white/15 lg:px-0 lg:py-7"
        >
          <Image
            src="/brand/make-my-marriage-emblem.png"
            alt=""
            width={40}
            height={40}
            className="shrink-0"
          />
          <span className="min-w-0">
            <span className="block font-serif text-xl leading-tight">
              Make My Marriage
            </span>
            <span className="mt-1 hidden text-xs leading-tight text-[#f2d9e2] lg:block">
              Wedding Suite
            </span>
          </span>
        </Link>
        {user?.id && user.email && (
          <div className="border-t border-[#eadce0] px-5 py-2 sm:px-8 lg:mx-5 lg:mt-3 lg:rounded-lg lg:border lg:border-white/15 lg:bg-white/5 lg:px-3 lg:py-3">
            <SignedInAccount name={user.name} email={user.email} />
          </div>
        )}
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#eadce0] bg-[#fffafa] px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:static lg:flex lg:flex-1 lg:border-0 lg:bg-transparent lg:p-4">
          <WorkspaceNavigation showMembers={wedding?.role === "ADMIN"} />
        </div>
      </header>
      <div className="min-w-0 pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">
        {children}
      </div>
    </div>
  );
}
