"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { EditAdminPermissionsDialog } from "@/features/admin/components/edit-admin-permissions-dialog";
import { suspendAdmin, reactivateAdmin } from "@/actions/admin/admin-management.actions";
import type { Permission, UserRole } from "@prisma/client";

interface AdminAccountRowActionsProps {
  userId: string;
  role: UserRole;
  active: boolean;
  permissions: Permission[];
}

export function AdminAccountRowActions({ userId, role, active, permissions }: AdminAccountRowActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleSuspend() {
    startTransition(async () => {
      const result = await suspendAdmin(userId);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Admin suspended");
      router.refresh();
    });
  }

  function handleReactivate() {
    startTransition(async () => {
      await reactivateAdmin(userId);
      toast.success("Admin reactivated");
      router.refresh();
    });
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <Button variant="outline" size="sm" asChild>
        <Link href={`/admin/audit-logs?actorId=${userId}`}>View activity</Link>
      </Button>

      {role === "ADMIN" ? (
        <EditAdminPermissionsDialog
          userId={userId}
          currentPermissions={permissions}
          trigger={
            <Button variant="outline" size="sm">
              Permissions
            </Button>
          }
        />
      ) : null}

      {active ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" disabled={isPending}>
              Suspend
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Suspend this account?</AlertDialogTitle>
              <AlertDialogDescription>
                They&apos;ll immediately lose access to the admin panel.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleSuspend}>Suspend</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : (
        <Button variant="outline" size="sm" disabled={isPending} onClick={handleReactivate}>
          Reactivate
        </Button>
      )}
    </div>
  );
}
