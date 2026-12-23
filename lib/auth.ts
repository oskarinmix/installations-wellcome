import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { prisma } from "@/lib/prisma";
import { CLIENT_IP_HEADER } from "@/lib/rate-limit";

export const MIN_PASSWORD_LENGTH = 10;

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    // Accounts are created only through admin invitations (see lib/actions/users.ts).
    // This also rejects a raw POST /api/auth/sign-up/email.
    disableSignUp: true,
    minPasswordLength: MIN_PASSWORD_LENGTH,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      // disableImplicitSignUp alone can be bypassed with `requestSignUp: true`;
      // disableSignUp blocks Google sign-up entirely. Only existing users can sign in.
      disableImplicitSignUp: true,
      disableSignUp: true,
    },
  },
  account: {
    // Never auto-link a Google identity onto an existing email account.
    // Users who already linked Google keep working; others sign in with password.
    accountLinking: { enabled: false },
  },
  user: {
    additionalFields: {
      // Declared only so better-auth knows it exists and refuses it as client input.
      role: { type: "string", input: false, required: false, defaultValue: "agent" },
    },
  },
  // Rate limits must key on an IP the client cannot forge. better-auth reads the
  // leftmost entry of these headers, so point it at a header the trusted proxy
  // overwrites (CLIENT_IP_HEADER, e.g. x-real-ip). Unset keeps better-auth's default
  // (x-forwarded-for), which a client can spoof unless the proxy replaces it.
  ...(CLIENT_IP_HEADER
    ? { advanced: { ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] } } }
    : {}),
  rateLimit: {
    enabled: true,
    // In-memory store: per server instance, reset on restart.
    storage: "memory",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-in/social": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 3 },
    },
  },
  databaseHooks: {
    user: {
      create: {
        // Defense in depth: no better-auth path may create a user without a valid,
        // pending invitation. The activation action creates users directly via Prisma.
        before: async (user) => {
          const email = String(user.email ?? "").trim().toLowerCase();
          const invitation = email
            ? await prisma.invitation.findFirst({
                where: {
                  email,
                  acceptedAt: null,
                  revokedAt: null,
                  expiresAt: { gt: new Date() },
                },
                select: { id: true },
              })
            : null;
          if (!invitation) {
            throw new APIError("FORBIDDEN", { message: "El registro está deshabilitado." });
          }
          return { data: { ...user, role: "agent" } };
        },
      },
    },
    session: {
      create: {
        // Block sign-in for deactivated users.
        before: async (session) => {
          const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { disabledAt: true },
          });
          if (!user || user.disabledAt) {
            throw new APIError("FORBIDDEN", { message: "Credenciales inválidas." });
          }
          return { data: session };
        },
      },
    },
  },
});
