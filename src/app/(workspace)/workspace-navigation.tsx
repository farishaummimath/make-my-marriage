"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { logout } from "@/modules/auth/actions";

const destinations = [
  { href: "/dashboard", label: "Overview" },
  { href: "/events", label: "Events" },
] as const;

export function WorkspaceNavigation() {
  const pathname = usePathname();
  const onboarding = pathname === "/onboarding";
  const links = onboarding
    ? [{ href: "/welcome", label: "Welcome" }]
    : destinations;
  return (
    <nav
      aria-label="Workspace"
      className="grid grid-cols-3 gap-1 lg:flex lg:flex-1 lg:flex-col"
    >
      {links.map(({ href, label }) => {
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
      <form action={logout} className="lg:mt-auto">
        <button
          type="submit"
          className="min-h-11 w-full rounded-lg px-2.5 text-sm font-semibold hover:bg-[#f7e5ec] lg:px-4 lg:text-left lg:hover:bg-[#632842]"
        >
          Log out
        </button>
      </form>
    </nav>
  );
}
