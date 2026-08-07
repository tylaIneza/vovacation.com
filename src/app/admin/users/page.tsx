import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import { Users } from "lucide-react";
import { getAdminUsers } from "@/services/admin/user.service";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { UserRowActions } from "@/components/admin/user-row-actions";

export const metadata: Metadata = { title: "Manage users" };
export const dynamic = "force-dynamic";

const ROLE_FILTERS = ["ALL", "CUSTOMER", "HOTEL_OWNER", "ADMIN"];

interface AdminUsersPageProps {
  searchParams: Promise<{ role?: string }>;
}

export default async function AdminUsersPage({ searchParams }: AdminUsersPageProps) {
  const params = await searchParams;
  const users = await getAdminUsers({
    role: params.role && params.role !== "ALL" ? params.role : undefined,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Users</h1>
        <p className="text-sm text-muted-foreground">{users.length} shown (latest 100)</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {ROLE_FILTERS.map((role) => (
          <Link
            key={role}
            href={role === "ALL" ? "/admin/users" : `/admin/users?role=${role}`}
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              (params.role ?? "ALL") === role
                ? "border-primary bg-primary-50 text-primary-700"
                : "border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            {role}
          </Link>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead>Bookings</TableHead>
              <TableHead>Properties</TableHead>
              <TableHead className="text-right">Role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <EmptyState icon={Users} title="No users found" bordered={false} className="py-10" />
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">
                    {user.firstName} {user.lastName}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{user.email}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {format(user.createdAt, "MMM d, yyyy")}
                  </TableCell>
                  <TableCell>{user._count.bookings}</TableCell>
                  <TableCell>{user._count.propertiesOwned}</TableCell>
                  <TableCell>
                    <UserRowActions userId={user.id} role={user.role} active={!user.deletedAt} />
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
