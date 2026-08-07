"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { updateAdminPermissions } from "@/actions/admin/admin-management.actions";
import { ALL_PERMISSIONS, ACTIVE_PERMISSIONS } from "@/features/admin/schemas-admin";
import type { Permission } from "@prisma/client";

const PERMISSION_LABELS: Record<string, string> = {
  MANAGE_USERS: "Manage users",
  MANAGE_ADMINS: "Manage admins",
  MANAGE_PROPERTIES: "Manage properties",
  APPROVE_PROPERTIES: "Approve properties",
  MANAGE_BOOKINGS: "Manage bookings",
  MANAGE_PAYMENTS: "Manage payments",
  MANAGE_REFUNDS: "Process refunds",
  MANAGE_COMMISSIONS: "Manage commissions",
  MANAGE_PAYOUTS: "Manage payouts",
  MANAGE_REVIEWS: "Moderate reviews",
  MANAGE_DESTINATIONS: "Manage destinations",
  MANAGE_CONTENT: "Manage content",
  MANAGE_PROMOTIONS: "Manage promotions",
  MANAGE_DEALS: "Manage deals",
  MANAGE_EXPERIENCES: "Manage experiences",
  MANAGE_SEO: "Manage SEO",
  MANAGE_SUPPORT: "Manage support",
  VIEW_ANALYTICS: "View analytics",
  MANAGE_SETTINGS: "Manage settings",
  VIEW_AUDIT_LOGS: "View audit logs",
};

interface EditAdminPermissionsDialogProps {
  userId: string;
  currentPermissions: Permission[];
  trigger: React.ReactNode;
}

export function EditAdminPermissionsDialog({
  userId,
  currentPermissions,
  trigger,
}: EditAdminPermissionsDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selected, setSelected] = useState<Permission[]>(currentPermissions);

  async function handleSave() {
    setSubmitting(true);
    const result = await updateAdminPermissions(userId, selected);
    setSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Permissions updated");
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit permissions</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border border-border p-3">
          {ALL_PERMISSIONS.map((permission) => {
            const isActive = (ACTIVE_PERMISSIONS as string[]).includes(permission);
            const checked = selected.includes(permission);
            return (
              <label
                key={permission}
                className={`flex items-center gap-2 text-sm ${isActive ? "" : "text-muted-foreground"}`}
              >
                <Checkbox
                  checked={checked}
                  disabled={!isActive}
                  onCheckedChange={(next) => {
                    setSelected((prev) =>
                      next ? [...prev, permission] : prev.filter((p) => p !== permission),
                    );
                  }}
                />
                {PERMISSION_LABELS[permission] ?? permission}
                {!isActive ? " (not yet available)" : ""}
              </label>
            );
          })}
        </div>
        <DialogFooter>
          <Button onClick={handleSave} className="gap-2" disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {submitting ? "Saving…" : "Save permissions"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
