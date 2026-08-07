import type { Adapter, AdapterUser } from "@auth/core/adapters";
import { PrismaAdapter } from "@auth/prisma-adapter";
import type { PrismaClient, UserRole } from "@prisma/client";
import { generateReferralCode } from "@/services/referral.service";

// @auth/prisma-adapter assumes a canonical User { name, email, image,
// emailVerified } shape. Our schema stores firstName/lastName/avatar
// instead (per the DB spec), so every method that reads or writes a User
// needs to translate between the two shapes.

interface DbUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatar: string | null;
  emailVerified: Date | null;
  role: UserRole;
}

function toAdapterUser(user: DbUser): AdapterUser {
  return {
    id: user.id,
    name: `${user.firstName} ${user.lastName}`.trim(),
    email: user.email,
    image: user.avatar,
    emailVerified: user.emailVerified,
    role: user.role,
  };
}

function splitName(name?: string | null, email?: string) {
  const source = (name ?? email?.split("@")[0] ?? "Member").trim();
  const [firstName, ...rest] = source.split(/\s+/);
  return { firstName: firstName || "Member", lastName: rest.join(" ") };
}

export function createPrismaAdapter(prisma: PrismaClient): Adapter {
  const base = PrismaAdapter(prisma);

  return {
    ...base,
    async createUser(data) {
      const { firstName, lastName } = splitName(data.name, data.email);
      const user = await prisma.user.create({
        data: {
          firstName,
          lastName,
          email: data.email,
          avatar: data.image ?? undefined,
          emailVerified: data.emailVerified ?? undefined,
          referralCode: generateReferralCode(),
        },
      });
      return toAdapterUser(user);
    },
    async getUser(id) {
      const user = await prisma.user.findUnique({ where: { id } });
      return user ? toAdapterUser(user) : null;
    },
    async getUserByEmail(email) {
      const user = await prisma.user.findUnique({ where: { email } });
      return user ? toAdapterUser(user) : null;
    },
    async getUserByAccount(providerAccountId) {
      const account = await prisma.account.findUnique({
        where: { provider_providerAccountId: providerAccountId },
        include: { user: true },
      });
      return account ? toAdapterUser(account.user) : null;
    },
    async updateUser({ id, ...data }) {
      const nameParts = data.name ? splitName(data.name) : undefined;
      const user = await prisma.user.update({
        where: { id },
        data: {
          ...(nameParts ?? {}),
          ...(data.email !== undefined ? { email: data.email } : {}),
          ...(data.image !== undefined ? { avatar: data.image } : {}),
          ...(data.emailVerified !== undefined ? { emailVerified: data.emailVerified } : {}),
        },
      });
      return toAdapterUser(user);
    },
    async getSessionAndUser(sessionToken) {
      const result = await prisma.session.findUnique({
        where: { sessionToken },
        include: { user: true },
      });
      if (!result) return null;
      const { user, ...session } = result;
      return { session, user: toAdapterUser(user) };
    },
  };
}
