import { randomBytes } from "node:crypto";

import NextAuth, { AuthError } from "next-auth";
import Google from "next-auth/providers/google";

import { authAdapter, ensureGoogleAccount } from "@/modules/auth/adapter";

export function isAuthConfigured() {
  return Boolean(
    process.env.AUTH_SECRET &&
    process.env.AUTH_GOOGLE_ID &&
    process.env.AUTH_GOOGLE_SECRET &&
    process.env.MONGODB_URI,
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: authAdapter,
  providers: [Google],
  pages: { signIn: "/login", error: "/login" },
  session: {
    strategy: "database",
    maxAge: 30 * 24 * 60 * 60,
    updateAge: 24 * 60 * 60,
    generateSessionToken: () => randomBytes(32).toString("base64url"),
  },
  callbacks: {
    async signIn({ account, profile, user }) {
      if (
        account?.provider !== "google" ||
        profile?.email_verified !== true ||
        !profile.email ||
        !profile.sub ||
        profile.sub !== account.providerAccountId
      )
        return false;
      return ensureGoogleAccount(account.providerAccountId, account.type, {
        email: profile.email,
        name: user.name,
        image: user.image,
      });
    },
    session({ session, user }) {
      return {
        expires: session.expires,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        },
      };
    },
  },
  logger: {
    error(error) {
      console.error(
        "Authentication request failed",
        error instanceof AuthError ? error.type : "UnexpectedError",
      );
    },
  },
});
