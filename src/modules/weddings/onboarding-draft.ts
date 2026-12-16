const draftKey = "mmm-onboarding-draft";
const draftLifetime = 30 * 60 * 1000;

export const emptyWeddingDraft = {
  title: "",
  brideName: "",
  groomName: "",
  weddingDate: "",
  location: "",
};

export type WeddingDraft = typeof emptyWeddingDraft;

export function readWeddingDraft() {
  try {
    return sessionStorage.getItem(draftKey);
  } catch {
    return null;
  }
}

export function restoreWeddingDraft(raw: string | null, accountId: string) {
  if (!raw) return null;
  try {
    const draft = JSON.parse(raw);
    if (
      draft?.accountId !== accountId ||
      typeof draft.expiresAt !== "number" ||
      draft.expiresAt <= Date.now() ||
      !Object.keys(emptyWeddingDraft).every(
        (field) => typeof draft.values?.[field] === "string",
      )
    ) {
      return null;
    }
    return draft.values as WeddingDraft;
  } catch {
    return null;
  }
}

export function saveWeddingDraft(accountId: string, values: WeddingDraft) {
  try {
    sessionStorage.setItem(
      draftKey,
      JSON.stringify({
        accountId,
        values,
        expiresAt: Date.now() + draftLifetime,
      }),
    );
  } catch {
    // The form still works when browser storage is unavailable.
  }
}

export function clearWeddingDraft(accountId?: string) {
  try {
    const raw = readWeddingDraft();
    if (!accountId || (raw && JSON.parse(raw)?.accountId === accountId)) {
      sessionStorage.removeItem(draftKey);
    }
  } catch {
    // Browser storage is optional.
  }
}
