"use client";

import { SessionProvider } from "next-auth/react";

// The browser needs the session endpoint's Set-Cookie header for rolling expiry.
export function SessionRenewal() {
  return (
    <SessionProvider refetchInterval={24 * 60 * 60}>{null}</SessionProvider>
  );
}
