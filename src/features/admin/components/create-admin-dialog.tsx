"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { createAdmin } from "@/actions/admin/admin-management.actions";
import {
  createAdminSchema,
  ALL_PERMISSIONS,
  ACTIVE_PERMISSIONS,
  type CreateAdminInput,
} from "@/features/admin/schemas-admin";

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

export function CreateAdminDialog({ trigger }: { trigger: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateAdminInput>({
    resolver: zodResolver(createAdminSchema),
    defaultValues: { firstName: "", lastName: "", email: "", password: "", permissions: [] },
  });

  const selectedPermissions = watch("permissions");
  const allActiveSelected = ACTIVE_PERMISSIONS.every((p) => selectedPermissions.includes(p));

  async function onSubmit(values: CreateAdminInput) {
    setSubmitting(true);
    const result = await createAdmin(values);
    setSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Admin created");
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New admin</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-firstName">First name</Label>
              <Input id="admin-firstName" {...register("firstName")} />
              {errors.firstName ? (
                <p className="text-sm text-destructive">{errors.firstName.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-lastName">Last name</Label>
              <Input id="admin-lastName" {...register("lastName")} />
              {errors.lastName ? (
                <p className="text-sm text-destructive">{errors.lastName.message}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-email">Email</Label>
            <Input id="admin-email" type="email" {...register("email")} />
            {errors.email ? <p className="text-sm text-destructive">{errors.email.message}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-password">Temporary password</Label>
            <Input id="admin-password" type="password" {...register("password")} />
            {errors.password ? (
              <p className="text-sm text-destructive">{errors.password.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label>Permissions</Label>
              <button
                type="button"
                onClick={() =>
                  setValue("permissions", allActiveSelected ? [] : [...ACTIVE_PERMISSIONS], {
                    shouldDirty: true,
                  })
                }
                className="text-sm text-primary hover:underline"
              >
                {allActiveSelected ? "Clear all" : "Select all"}
              </button>
            </div>
            <Controller
              control={control}
              name="permissions"
              render={({ field }) => (
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border border-border p-3">
                  {ALL_PERMISSIONS.map((permission) => {
                    const isActive = (ACTIVE_PERMISSIONS as string[]).includes(permission);
                    const checked = field.value.includes(permission);
                    return (
                      <label
                        key={permission}
                        className={`flex items-center gap-2 text-sm ${isActive ? "" : "text-muted-foreground"}`}
                      >
                        <Checkbox
                          checked={checked}
                          disabled={!isActive}
                          onCheckedChange={(next) => {
                            field.onChange(
                              next
                                ? [...field.value, permission]
                                : field.value.filter((p) => p !== permission),
                            );
                          }}
                        />
                        {PERMISSION_LABELS[permission] ?? permission}
                        {!isActive ? " (not yet available)" : ""}
                      </label>
                    );
                  })}
                </div>
              )}
            />
          </div>

          <DialogFooter>
            <Button type="submit" className="gap-2" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {submitting ? "Creating…" : "Create admin"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
