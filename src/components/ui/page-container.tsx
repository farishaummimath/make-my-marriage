import type { ReactNode } from "react";

export function PageContainer({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-16">{children}</main>
  );
}
