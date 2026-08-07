import NextAuth from "next-auth";
import type { Provider } from "@auth/core/providers";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { loginSchema } from "@/features/auth/schemas";
import { createPrismaAdapter } from "@/lib/next-auth-adapter";
import { isLoginLocked, recordFailedLogin, resetLoginAttempts } from "@/lib/login-rate-limit";
import { recordAuditLog } from "@/lib/audit-log";
import { logger } from "@/lib/logger";

const providers: Provider[] = [
  Credentials({
    name: "Credentials",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(rawCredentials) {
      const parsed = loginSchema.safeParse(rawCredentials);
      if (!parsed.success) {
        console.error("[auth] rejected: invalid credentials shape", parsed.error.issues);
        return null;
      }

      if (await isLoginLocked(parsed.data.email)) {
        console.error(`[auth] rejected: ${parsed.data.email} is temporarily locked out after repeated failures`);
        logger.warn("auth.login_failed", { reason: "locked_out" });
        await recordAuditLog({
          action: "FAILED_LOGIN",
          entityType: "User",
          description: `Login attempt for ${parsed.data.email} rejected — account temporarily locked out`,
          result: "FAILURE",
        });
        return null;
      }

      let user;
      try {
        user = await prisma.user.findUnique({
          where: { email: parsed.data.email },
        });
      } catch (error) {
        // A thrown error here surfaces to the client as the same generic
        // "CredentialsSignin" as a wrong password — log the real cause so
        // DB connection/schema issues aren't mistaken for bad credentials.
        console.error("[auth] database lookup failed during sign-in:", error);
        return null;
      }

      if (!user) {
        console.error(`[auth] rejected: no user found for ${parsed.data.email}`);
        return null;
      }
      if (!user.passwordHash) {
        console.error(`[auth] rejected: ${parsed.data.email} has no passwordHash (OAuth-only account?)`);
        return null;
      }

      let isValid: boolean;
      try {
        isValid = await verifyPassword(parsed.data.password, user.passwordHash);
      } catch (error) {
        // bcrypt.compare throws (rather than returning false) if the stored
        // hash isn't a well-formed bcrypt hash — e.g. truncated by a DB
        // column length, or written by something other than hashPassword().
        console.error(
          `[auth] bcrypt.compare threw for ${parsed.data.email} — stored hash looks malformed:`,
          `hash="${user.passwordHash}" (length ${user.passwordHash.length})`,
          error,
        );
        return null;
      }
      if (!isValid) {
        console.error(`[auth] rejected: password mismatch for ${parsed.data.email}`);
        logger.warn("auth.login_failed", { userId: user.id, reason: "password_mismatch" });
        await recordFailedLogin(parsed.data.email);
        await recordAuditLog({
          actorId: user.id,
          action: "FAILED_LOGIN",
          entityType: "User",
          entityId: user.id,
          description: `Failed login attempt for ${user.email}`,
          result: "FAILURE",
        });
        return null;
      }

      await resetLoginAttempts(parsed.data.email);

      return {
        id: user.id,
        name: `${user.firstName} ${user.lastName}`.trim(),
        email: user.email,
        image: user.avatar,
        role: user.role,
      };
    },
  }),
];

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Auth.js only auto-trusts the request Host header on hosting providers it
  // recognizes (e.g. Vercel). This app runs self-hosted (Docker/standalone —
  // see Dockerfile), which it doesn't recognize, so every session/callback
  // request was throwing UntrustedHost in production regardless of
  // NEXTAUTH_URL. NEXTAUTH_URL is still required (used to build absolute
  // callback/redirect URLs); this only stops the Host-header check from
  // rejecting requests that don't hit a platform Auth.js can auto-detect.
  trustHost: true,
  adapter: createPrismaAdapter(prisma),
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers,
  callbacks: {
    // Credentials sign-in already rejects deleted/anonymized accounts
    // (their passwordHash is nulled out on deletion — see
    // requestAccountDeletion in privacy.actions.ts). OAuth providers don't
    // go through that check at all, so without this a Google-linked
    // account could keep signing in straight through a "deleted" account.
    async signIn({ user }) {
      if (!user.id) return true;
      const existing = await prisma.user.findUnique({ where: { id: user.id }, select: { deletedAt: true } });
      return !existing?.deletedAt;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "SUPER_ADMIN" | "ADMIN" | "HOTEL_OWNER" | "CUSTOMER";
      }
      return session;
    },
  },
  events: {
    async signIn({ user }) {
      if (!user.id) return;
      logger.info("auth.login_succeeded", { userId: user.id });
      await recordAuditLog({ actorId: user.id, action: "LOGIN", entityType: "User", entityId: user.id });
    },
    async signOut(message) {
      const userId = "token" in message ? message.token?.id : undefined;
      if (typeof userId !== "string") return;
      logger.info("auth.logout", { userId });
      await recordAuditLog({ actorId: userId, action: "LOGOUT", entityType: "User", entityId: userId });
    },
  },
});
