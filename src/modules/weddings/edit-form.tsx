"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { editWedding } from "./actions";

const fields = [
  { name: "title", label: "Wedding title (optional)", type: "text" },
  { name: "brideName", label: "First partner’s name", type: "text" },
  { name: "groomName", label: "Second partner’s name", type: "text" },
  { name: "weddingDate", label: "Wedding date", type: "date" },
  { name: "location", label: "Wedding city or location", type: "text" },
  { name: "description", label: "Description (optional)", type: "textarea" },
] as const;

type Field = (typeof fields)[number]["name"];

const inputClass =
  "mt-1.5 min-h-11 w-full rounded-md border border-[#ddc7cc] bg-[#fffafa] px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#521c30] aria-invalid:border-[#a12845]";

export function WeddingEditForm({
  accountId,
  wedding,
}: {
  accountId: string;
  wedding: Record<Field, string> & { id: string; version: number };
}) {
  const [state, action, pending] = useActionState(editWedding, {});
  const [values, setValues] = useState<Record<Field, string>>(wedding);

  return (
    <form action={action} className="mt-7">
      <input type="hidden" name="accountId" value={accountId} />
      <input type="hidden" name="weddingId" value={wedding.id} />
      <input type="hidden" name="version" value={wedding.version} />
      <div className="grid gap-5 sm:grid-cols-2">
        {fields.map(({ name, label, type }) => {
          const error = state.fields?.[name]?.[0];
          const props = {
            id: name,
            name,
            value: values[name],
            "aria-invalid": Boolean(error),
            "aria-describedby": error ? `${name}-error` : undefined,
            className: inputClass,
          };
          return (
            <div
              key={name}
              className={
                name === "title" || name === "description"
                  ? "sm:col-span-2"
                  : undefined
              }
            >
              <label htmlFor={name} className="block text-sm font-semibold">
                {label}
              </label>
              {type === "textarea" ? (
                <textarea
                  {...props}
                  rows={4}
                  maxLength={2000}
                  onChange={(event) =>
                    setValues({ ...values, [name]: event.target.value })
                  }
                />
              ) : (
                <input
                  {...props}
                  type={type}
                  required={name !== "title"}
                  maxLength={type === "text" ? 120 : undefined}
                  onChange={(event) =>
                    setValues({ ...values, [name]: event.target.value })
                  }
                />
              )}
              {error && (
                <p
                  id={`${name}-error`}
                  role="alert"
                  className="mt-1 text-sm text-[#86354e]"
                >
                  {error}
                </p>
              )}
            </div>
          );
        })}
      </div>
      {state.message && (
        <p role="alert" className="mt-4 text-sm text-[#86354e]">
          {state.message}
        </p>
      )}
      <div className="mt-7 flex flex-wrap gap-3 border-t border-[#eadce0] pt-5">
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-md bg-[#521c30] px-5 text-sm font-semibold text-white hover:bg-[#38061b] disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
        <Link
          href="/dashboard"
          className="inline-flex min-h-11 items-center rounded-md border border-[#ddc7cc] px-5 text-sm font-semibold text-[#521c30] hover:bg-[#fff0f4]"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
