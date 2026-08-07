"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cloudinary } from "@/lib/cloudinary";
import { hashPassword, verifyPassword } from "@/lib/password";
import { validateImageBuffer } from "@/lib/image-validation";
import { recordAuditLog } from "@/lib/audit-log";
import {
  updateProfileSchema,
  changePasswordSchema,
  type UpdateProfileInput,
  type ChangePasswordInput,
} from "@/features/profile/schemas";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

export async function updateProfile(input: UpdateProfileInput) {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };

  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const before = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { firstName: true, lastName: true, phone: true },
  });

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      phone: parsed.data.phone || null,
    },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: "PROFILE_UPDATED",
    entityType: "User",
    entityId: session.user.id,
    previousValue: before ?? undefined,
    newValue: { firstName: parsed.data.firstName, lastName: parsed.data.lastName, phone: parsed.data.phone || null },
  });

  return { success: true as const };
}

export async function changePassword(input: ChangePasswordInput) {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user?.passwordHash) {
    return {
      success: false as const,
      error: "This account signs in with Google and has no password to change",
    };
  }

  const isValid = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
  if (!isValid) {
    await recordAuditLog({
      actorId: user.id,
      action: "PASSWORD_CHANGE",
      entityType: "User",
      entityId: user.id,
      description: "Rejected — current password did not match",
      result: "FAILURE",
    });
    return { success: false as const, error: "Current password is incorrect" };
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

  // Never log the hash itself, before or after — this is intentionally a
  // bare event with no previousValue/newValue.
  await recordAuditLog({ actorId: user.id, action: "PASSWORD_CHANGE", entityType: "User", entityId: user.id });

  return { success: true as const };
}

export async function uploadAvatar(formData: FormData) {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };

  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    return { success: false as const, error: "Image uploads aren't configured yet" };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { success: false as const, error: "No file provided" };
  }
  if (!file.type.startsWith("image/")) {
    return { success: false as const, error: "Please upload an image file" };
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return { success: false as const, error: "Image must be under 5MB" };
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  const validation = await validateImageBuffer(buffer);
  if (!validation.valid) return { success: false as const, error: validation.error };

  const dataUri = `data:${file.type};base64,${buffer.toString("base64")}`;

  try {
    const result = await cloudinary.uploader.upload(dataUri, {
      folder: "vovacation/avatars",
      public_id: session.user.id,
      overwrite: true,
      transformation: [{ width: 256, height: 256, crop: "fill", gravity: "face" }],
    });

    await prisma.user.update({
      where: { id: session.user.id },
      data: { avatar: result.secure_url },
    });

    await recordAuditLog({
      actorId: session.user.id,
      action: "PROFILE_AVATAR_CHANGED",
      entityType: "User",
      entityId: session.user.id,
    });

    return { success: true as const, url: result.secure_url };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed";
    return { success: false as const, error: message };
  }
}
