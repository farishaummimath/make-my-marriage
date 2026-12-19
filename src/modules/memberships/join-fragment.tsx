"use client";

import { useEffect, useState } from "react";

import { rememberInvitation } from "./join-actions";

export function JoinFragment({ missing }: { missing: boolean }) {
  const [error, setError] = useState(false);

  useEffect(() => {
    const fragment = window.location.hash.slice(1);
    if (!fragment) return;
    const token = new URLSearchParams(fragment).get("token") ?? fragment;
    window.history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search,
    );
    void rememberInvitation(token)
      .then((reference) => {
        if (reference) window.location.replace(`/join?invite=${reference}`);
        else setError(true);
      })
      .catch(() => setError(true));
  }, []);

  if (error)
    return (
      <p role="alert">
        This invitation link is invalid. Ask the Admin for a fresh link.
      </p>
    );
  return missing ? (
    <p>
      Open your invitation link to continue. If it no longer works, ask the
      Admin for a fresh link.
    </p>
  ) : null;
}
