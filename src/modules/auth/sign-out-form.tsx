"use client";

import type { ReactNode } from "react";

import { clearWeddingDraft } from "@/modules/weddings/onboarding-draft";

import { logout } from "./actions";

export function SignOutForm({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <form
      action={logout}
      onSubmit={() => clearWeddingDraft()}
      className={className}
    >
      {children}
    </form>
  );
}
