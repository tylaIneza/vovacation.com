import type { Metadata } from "next";
import { format } from "date-fns";
import { Percent, Plus } from "lucide-react";
import { getAdminCoupons } from "@/services/admin/coupon.service";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CouponFormDialog } from "@/features/admin/components/coupon-form-dialog";
import { CouponRowActions } from "@/components/admin/coupon-row-actions";

export const metadata: Metadata = { title: "Discount codes" };
export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  const coupons = await getAdminCoupons();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Discount codes</h1>
          <p className="text-sm text-muted-foreground">Discount codes for checkout.</p>
        </div>
        <CouponFormDialog
          trigger={
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              New code
            </Button>
          }
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Discount</TableHead>
              <TableHead>Expires</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {coupons.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5}>
                  <EmptyState icon={Percent} title="No codes yet" bordered={false} className="py-10" />
                </TableCell>
              </TableRow>
            ) : (
              coupons.map((coupon) => (
                <TableRow key={coupon.id}>
                  <TableCell className="font-mono font-medium">{coupon.code}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {coupon.discountType === "PERCENTAGE"
                      ? `${coupon.value.toNumber()}%`
                      : `$${coupon.value.toNumber()}`}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {coupon.expiryDate ? format(coupon.expiryDate, "MMM d, yyyy") : "No expiry"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={coupon.active ? "default" : "secondary"}>
                      {coupon.active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <CouponRowActions
                      coupon={{
                        ...coupon,
                        value: coupon.value.toNumber(),
                        minSpend: coupon.minSpend ? coupon.minSpend.toNumber() : null,
                        maxDiscount: coupon.maxDiscount ? coupon.maxDiscount.toNumber() : null,
                      }}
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
