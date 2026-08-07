import type { Metadata } from "next";
import { format } from "date-fns";
import { Plus, Tag } from "lucide-react";
import { getAdminDeals } from "@/services/admin/deal.service";
import { getPropertyOptions } from "@/services/admin/property.service";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DealFormDialog } from "@/features/admin/components/deal-form-dialog";
import { DealRowActions } from "@/components/admin/deal-row-actions";

export const metadata: Metadata = { title: "Manage deals" };
export const dynamic = "force-dynamic";

const CATEGORY_LABELS: Record<string, string> = {
  WEEKEND: "Weekend getaway",
  LUXURY: "Luxury escape",
  LAST_MINUTE: "Last-minute deal",
  SEASONAL: "Seasonal",
};

export default async function AdminDealsPage() {
  const [deals, properties] = await Promise.all([getAdminDeals(), getPropertyOptions()]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Deals</h1>
          <p className="text-sm text-muted-foreground">Merchandised promotions tied to a property.</p>
        </div>
        <DealFormDialog
          properties={properties}
          trigger={
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              New deal
            </Button>
          }
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Property</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Dates</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {deals.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <EmptyState icon={Tag} title="No deals yet" bordered={false} className="py-10" />
                </TableCell>
              </TableRow>
            ) : (
              deals.map((deal) => (
                <TableRow key={deal.id}>
                  <TableCell className="font-medium">
                    {deal.title}
                    {deal.featured ? <Badge className="ml-2">Featured</Badge> : null}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{deal.property.name}</TableCell>
                  <TableCell className="text-muted-foreground">{CATEGORY_LABELS[deal.category]}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {deal.startDate && deal.endDate
                      ? `${format(deal.startDate, "MMM d")} – ${format(deal.endDate, "MMM d, yyyy")}`
                      : "No date limit"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={deal.active ? "default" : "secondary"}>
                      {deal.active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DealRowActions deal={deal} properties={properties} />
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
