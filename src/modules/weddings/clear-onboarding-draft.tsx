"use client";

import { useEffect } from "react";

import { clearWeddingDraft } from "./onboarding-draft";

export function ClearOnboardingDraft({ accountId }: { accountId: string }) {
  useEffect(() => {
    clearWeddingDraft(accountId);
  }, [accountId]);

  return null;
}
