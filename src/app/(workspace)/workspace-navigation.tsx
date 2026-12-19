"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { SignOutForm } from "@/modules/auth/sign-out-form";

const destinations = [
  { href: "/dashboard", label: "Overview" },
  { href: "/events", label: "Events" },
] as const;

export function WorkspaceNavigation({ showMembers }: { showMembers: boolean }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Workspace"
      className={`grid gap-1 lg:flex lg:flex-1 lg:flex-col ${showMembers ? "grid-cols-4" : "grid-cols-3"}`}
    >
      {(showMembers
        ? [...destinations, { href: "/members", label: "Members" }]
        : destinations
      ).map(({ href, label }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className="grid min-h-11 place-items-center rounded-lg px-2.5 text-sm font-semibold hover:bg-[#f7e5ec] aria-[current=page]:bg-[#4c1c31] aria-[current=page]:text-white lg:justify-items-start lg:px-4 lg:hover:bg-[#632842] lg:aria-[current=page]:bg-[#351021]"
          >
            {label}
          </Link>
        );
      })}
      <SignOutForm className="lg:mt-auto">
        <button
          type="submit"
          className="min-h-11 w-full rounded-lg px-2.5 text-sm font-semibold hover:bg-[#f7e5ec] lg:px-4 lg:text-left lg:hover:bg-[#632842]"
        >
          Log out
        </button>
      </SignOutForm>
    </nav>
  );
}
