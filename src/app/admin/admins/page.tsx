import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Plus, ShieldCheck } from "lucide-react";
import { auth } from "@/lib/auth";
import { getAdminAccounts } from "@/services/admin/admin-user.service";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CreateAdminDialog } from "@/features/admin/components/create-admin-dialog";
import { CreateSuperAdminDialog } from "@/features/admin/components/create-super-admin-dialog";
import { AdminAccountRowActions } from "@/components/admin/admin-account-row-actions";

export const metadata: Metadata = { title: "Manage admins" };
export const dynamic = "force-dynamic";

export default async function AdminAccountsPage() {
  const session = await auth();
  if (session?.user?.role !== "SUPER_ADMIN") {
    redirect("/admin?forbidden=1");
  }

  const accounts = await getAdminAccounts();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Admins</h1>
          <p className="text-sm text-muted-foreground">
            Super Admin only. Regular admins only get the permissions you grant them.
          </p>
        </div>
        <div className="flex gap-2">
          <CreateAdminDialog
            trigger={
              <Button variant="outline" className="gap-2">
                <Plus className="h-4 w-4" />
                New admin
              </Button>
            }
          />
          <CreateSuperAdminDialog
            trigger={
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                New Super Admin
              </Button>
            }
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Permissions</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accounts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <EmptyState icon={ShieldCheck} title="No admin accounts found" bordered={false} className="py-10" />
                </TableCell>
              </TableRow>
            ) : (
              accounts.map((account) => (
                <TableRow key={account.id}>
                  <TableCell className="font-medium">
                    {account.firstName} {account.lastName}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{account.email}</TableCell>
                  <TableCell>
                    <Badge variant={account.role === "SUPER_ADMIN" ? "default" : "secondary"}>
                      {account.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {account.role === "SUPER_ADMIN" ? "All (implicit)" : account.permissions.length}
                  </TableCell>
                  <TableCell>
                    <Badge variant={account.deletedAt ? "secondary" : "default"}>
                      {account.deletedAt ? "Suspended" : "Active"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <AdminAccountRowActions
                      userId={account.id}
                      role={account.role}
                      active={!account.deletedAt}
                      permissions={account.permissions.map((p) => p.permission)}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
