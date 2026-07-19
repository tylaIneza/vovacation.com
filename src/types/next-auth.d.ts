import type { DefaultSession } from "next-auth";

export type AppRole = "SUPER_ADMIN" | "ADMIN" | "HOTEL_OWNER" | "CUSTOMER";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: AppRole;
    } & DefaultSession["user"];
  }

  interface User {
    role: AppRole;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: AppRole;
  }
}
