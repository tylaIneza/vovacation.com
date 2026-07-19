import { Badge } from "@/components/ui/badge";

const STATUS_VARIANT: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  PENDING: "bg-gold-100 text-gold-800",
  SUBMITTED: "bg-gold-100 text-gold-800",
  APPROVED: "bg-green-100 text-green-800",
  CHANGES_REQUESTED: "bg-gold-100 text-gold-800",
  REJECTED: "bg-destructive/10 text-destructive",
  SUSPENDED: "bg-destructive/10 text-destructive",
  ARCHIVED: "bg-muted text-muted-foreground",
};

export function PropertyStatusBadge({ status }: { status: string }) {
  return <Badge className={STATUS_VARIANT[status] ?? ""}>{status}</Badge>;
}
