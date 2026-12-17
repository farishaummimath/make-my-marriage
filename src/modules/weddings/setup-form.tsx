"use client";

import { useActionState, useState, useSyncExternalStore } from "react";

import { saveWedding } from "./actions";
import {
  clearWeddingDraft,
  emptyWeddingDraft,
  readWeddingDraft,
  restoreWeddingDraft,
  saveWeddingDraft,
  type WeddingDraft,
} from "./onboarding-draft";

const subscribeToInitialDraft = () => () => {};
const emptyServerDraft = () => null;

const fields = [
  { name: "title", label: "Wedding title (optional)", type: "text" },
  { name: "brideName", label: "First partner’s name", type: "text" },
  { name: "groomName", label: "Second partner’s name", type: "text" },
  { name: "weddingDate", label: "Wedding date", type: "date" },
  { name: "location", label: "Wedding city or location", type: "text" },
] as const;

export function WeddingSetupForm({
  accountId,
  requestId,
}: {
  accountId: string;
  requestId: string;
}) {
  const [state, action, pending] = useActionState(saveWedding, {});
  const [edits, setEdits] = useState<WeddingDraft | null>(null);
  const storedDraft = useSyncExternalStore(
    subscribeToInitialDraft,
    readWeddingDraft,
    emptyServerDraft,
  );
  const restoredDraft = restoreWeddingDraft(storedDraft, accountId);
  const values = edits ?? restoredDraft ?? emptyWeddingDraft;

  function updateField(name: keyof WeddingDraft, value: string) {
    const next = { ...values, [name]: value };
    setEdits(next);
    if (Object.values(next).some((entry) => entry.trim())) {
      saveWeddingDraft(accountId, next);
    } else {
      clearWeddingDraft(accountId);
    }
  }

  const firstPartner = values.brideName.trim() || "Sana";
  const secondPartner = values.groomName.trim() || "Ashu";
  const couple = `${firstPartner} & ${secondPartner}`;
  const year = values.weddingDate.slice(0, 4);
  const suggestions = [
    `${couple}’s Wedding`,
    values.location.trim()
      ? `The ${values.location.trim()} Celebration`
      : "The Udaipur Celebration",
    year ? `${couple} — ${year}` : `${couple}’s Celebration`,
  ].filter((title) => title.length <= 120);

  return (
    <form action={action} className="mt-7 space-y-4">
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="onboardingAccountId" value={accountId} />
      {restoredDraft && !edits && (
        <p role="status" className="text-sm text-[#524346]">
          Draft restored. Review your details before creating your wedding.
        </p>
      )}
      {fields.map(({ name, label, type }) => {
        const error = state.fields?.[name]?.[0];
        return (
          <div key={name}>
            <label htmlFor={name} className="block text-sm font-semibold">
              {label}
            </label>
            <input
              id={name}
              name={name}
              type={type}
              value={values[name]}
              onChange={(event) => updateField(name, event.target.value)}
              required={name !== "title"}
              placeholder={
                name === "title" ? "e.g., Sana & Ashu’s Wedding" : undefined
              }
              maxLength={type === "text" ? 120 : undefined}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${name}-error` : undefined}
              className="mt-1.5 min-h-11 w-full rounded-md border border-[#ddc7cc] bg-[#fffafa] px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#521c30] aria-invalid:border-[#a12845]"
            />
            {name === "title" && (
              <div
                className="mt-2 flex flex-wrap gap-2"
                aria-label="Suggested wedding titles"
                role="group"
              >
                {suggestions.map((title, index) => (
                  <button
                    key={index}
                    type="button"
                    disabled={pending}
                    aria-pressed={values.title === title}
                    onClick={() => updateField("title", title)}
                    className="min-h-10 max-w-full rounded-full border border-[#ddc7cc] px-3 py-1 text-left text-sm break-words text-[#521c30] hover:bg-[#fff0f4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#521c30] aria-pressed:bg-[#f3dde5]"
                  >
                    {title}
                  </button>
                ))}
              </div>
            )}
            {error && (
              <p id={`${name}-error`} className="mt-1 text-sm text-[#86354e]">
                {error}
              </p>
            )}
          </div>
        );
      })}
      {state.message && (
        <p role="alert" className="text-sm text-[#86354e]">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 min-h-11 w-full rounded-md bg-[#38061b] px-5 text-sm font-semibold text-white disabled:opacity-60"
      >
        {pending ? "Creating wedding…" : "Create wedding"}
      </button>
    </form>
  );
}
