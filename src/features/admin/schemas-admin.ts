import { z } from "zod";

export const ALL_PERMISSIONS = [
  "MANAGE_USERS",
  "MANAGE_ADMINS",
  "MANAGE_PROPERTIES",
  "APPROVE_PROPERTIES",
  "MANAGE_BOOKINGS",
  "MANAGE_PAYMENTS",
  "MANAGE_REFUNDS",
  "MANAGE_COMMISSIONS",
  "MANAGE_PAYOUTS",
  "MANAGE_REVIEWS",
  "MANAGE_DESTINATIONS",
  "MANAGE_CONTENT",
  "MANAGE_PROMOTIONS",
  "MANAGE_DEALS",
  "MANAGE_EXPERIENCES",
  "MANAGE_SEO",
  "MANAGE_SUPPORT",
  "VIEW_ANALYTICS",
  "MANAGE_SETTINGS",
  "VIEW_AUDIT_LOGS",
] as const;

// Permissions that gate a feature actually built in this pass — shown first
// and un-greyed in the admin-creation UI. The rest exist for schema
// forward-compatibility (see prisma/schema.prisma's Permission enum comment)
// and are visibly marked "not yet available" rather than silently offered.
export const ACTIVE_PERMISSIONS: (typeof ALL_PERMISSIONS)[number][] = [
  "MANAGE_USERS",
  "MANAGE_PROPERTIES",
  "APPROVE_PROPERTIES",
  "MANAGE_BOOKINGS",
  "MANAGE_REFUNDS",
  "MANAGE_REVIEWS",
  "MANAGE_DESTINATIONS",
  "MANAGE_PROMOTIONS",
  "MANAGE_DEALS",
  "MANAGE_EXPERIENCES",
  "VIEW_ANALYTICS",
  "VIEW_AUDIT_LOGS",
];

export const createAdminSchema = z.object({
  firstName: z.string().min(1, "Enter a first name"),
  lastName: z.string().min(1, "Enter a last name"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  permissions: z.array(z.enum(ALL_PERMISSIONS)),
});

export type CreateAdminInput = z.infer<typeof createAdminSchema>;

export const createSuperAdminSchema = z.object({
  firstName: z.string().min(1, "Enter a first name"),
  lastName: z.string().min(1, "Enter a last name"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export type CreateSuperAdminInput = z.infer<typeof createSuperAdminSchema>;
