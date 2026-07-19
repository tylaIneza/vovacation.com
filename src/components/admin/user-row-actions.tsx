"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { updateUserRole, toggleUserActive } from "@/actions/admin/user.actions";
import type { UserRole } from "@prisma/client";

// ADMIN/SUPER_ADMIN accounts are managed exclusively via /admin/admins —
// this page only ever toggles between customer-facing roles.
const ROLE_OPTIONS: UserRole[] = ["CUSTOMER", "HOTEL_OWNER"];

export function UserRowActions({
  userId,
  role,
  active,
}: {
  userId: string;
  role: UserRole;
  active: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const isAdminAccount = role === "ADMIN" || role === "SUPER_ADMIN";

  function handleRoleChange(value: string) {
    startTransition(async () => {
      const result = await updateUserRole(userId, value as UserRole);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      router.refresh();
    });
  }

  function handleActiveChange(value: boolean) {
    startTransition(async () => {
      const result = await toggleUserActive(userId, value);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      router.refresh();
    });
  }

  if (isAdminAccount) {
    return <span className="text-xs text-muted-foreground">Managed under Admins</span>;
  }

  return (
    <div className="flex items-center justify-end gap-3">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Switch checked={active} onCheckedChange={handleActiveChange} disabled={isPending} />
        {active ? "Active" : "Deactivated"}
      </div>
      <Select value={role} onValueChange={handleRoleChange} disabled={isPending}>
        <SelectTrigger className="h-8 w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ROLE_OPTIONS.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
