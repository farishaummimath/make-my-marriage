"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import {
  clearWeddingDraft,
  readWeddingDraft,
  restoreWeddingDraft,
} from "./onboarding-draft";

export function OnboardingDraftRoute({
  accountId,
  hasActiveWedding,
}: {
  accountId: string;
  hasActiveWedding: boolean;
}) {
  const router = useRouter();

  useEffect(() => {
    if (hasActiveWedding) {
      clearWeddingDraft(accountId);
    } else if (restoreWeddingDraft(readWeddingDraft(), accountId)) {
      router.replace("/onboarding");
    }
  }, [accountId, hasActiveWedding, router]);

  return null;
}
