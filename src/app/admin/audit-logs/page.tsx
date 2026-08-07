import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { ScrollText } from "lucide-react";
import { requirePermission, UnauthorizedError } from "@/lib/authorization";
import { getAuditLogs } from "@/services/admin/audit-log.service";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Audit logs" };
export const dynamic = "force-dynamic";

interface AuditLogsPageProps {
  searchParams: Promise<{ actorId?: string; action?: string; page?: string }>;
}

export default async function AuditLogsPage({ searchParams }: AuditLogsPageProps) {
  const params = await searchParams;

  try {
    await requirePermission("VIEW_AUDIT_LOGS");
  } catch (error) {
    redirect(error instanceof UnauthorizedError ? "/login?callbackUrl=/admin/audit-logs" : "/admin?forbidden=1");
  }

  const { logs, total, page, pageSize } = await getAuditLogs({
    actorId: params.actorId,
    action: params.action,
    page: params.page ? Number(params.page) : 1,
  });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Audit logs</h1>
        <p className="text-sm text-muted-foreground">
          Append-only record of sensitive admin actions. {total} entries.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Result</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>IP</TableHead>
              <TableHead>Request ID</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <EmptyState icon={ScrollText} title="No audit log entries yet" bordered={false} className="py-10" />
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {format(log.createdAt, "MMM d, yyyy HH:mm")}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {/* Nullable since a failed login against an email with
                        no matching account has no valid actor — see the
                        AuditResult enum's doc comment in schema.prisma. */}
                    {log.admin ? `${log.admin.firstName} ${log.admin.lastName}` : "—"}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{log.action}</TableCell>
                  <TableCell>
                    <Badge variant={log.result === "FAILURE" ? "destructive" : "secondary"}>{log.result}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {log.entityType ? `${log.entityType}${log.entityId ? ` #${log.entityId.slice(0, 8)}` : ""}` : "—"}
                  </TableCell>
                  <TableCell className="max-w-md text-muted-foreground">{log.description ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{log.ipAddress ?? "—"}</TableCell>
                  <TableCell className="max-w-[8rem] truncate font-mono text-xs text-muted-foreground" title={log.requestId ?? undefined}>
                    {log.requestId ?? "—"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 ? (
        <p className="text-center text-sm text-muted-foreground">
          Page {page} of {totalPages}
        </p>
      ) : null}
    </div>
  );
}
