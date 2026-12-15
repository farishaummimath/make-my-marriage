"use client";

import { useActionState, useState } from "react";

import { saveWedding } from "./actions";

const fields = [
  { name: "brideName", label: "Bride’s name", type: "text" },
  { name: "groomName", label: "Groom’s name", type: "text" },
  { name: "weddingDate", label: "Wedding date", type: "date" },
  { name: "location", label: "Location", type: "text" },
] as const;

export function WeddingSetupForm({ requestId }: { requestId: string }) {
  const [state, action, pending] = useActionState(saveWedding, {});
  const [values, setValues] = useState({
    brideName: "",
    groomName: "",
    weddingDate: "",
    location: "",
  });

  return (
    <form action={action} className="mt-7 space-y-4">
      <input type="hidden" name="requestId" value={requestId} />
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
              onChange={(event) =>
                setValues({ ...values, [name]: event.target.value })
              }
              required
              maxLength={type === "text" ? 120 : undefined}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${name}-error` : undefined}
              className="mt-1.5 min-h-11 w-full rounded-md border border-[#ddc7cc] bg-white px-3 text-base"
            />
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
        className="mt-2 min-h-11 rounded-md bg-[#4c1c31] px-5 text-sm font-semibold text-white disabled:opacity-60"
      >
        {pending ? "Creating wedding…" : "Create wedding"}
      </button>
    </form>
  );
}
