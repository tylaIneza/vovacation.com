import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Trash2 } from "lucide-react";
import { getDeletedProperties } from "@/services/admin/property.service";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DeletedPropertyRowActions } from "@/components/admin/deleted-property-row-actions";

export const metadata: Metadata = { title: "Deleted properties" };
export const dynamic = "force-dynamic";

export default async function DeletedPropertiesPage() {
  const properties = await getDeletedProperties();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Deleted properties</h1>
          <p className="text-sm text-muted-foreground">
            {properties.length} archived — restore one, or permanently delete it if it has no bookings.
          </p>
        </div>
        <Button variant="outline" asChild className="gap-2">
          <Link href="/admin/properties">
            <ArrowLeft className="h-4 w-4" />
            Back to properties
          </Link>
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Property</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Bookings</TableHead>
              <TableHead>Deleted</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {properties.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <EmptyState icon={Trash2} title="No deleted properties" bordered={false} className="py-10" />
                </TableCell>
              </TableRow>
            ) : (
              properties.map((property) => (
                <TableRow key={property.id}>
                  <TableCell className="font-medium">{property.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {property.owner.firstName} {property.owner.lastName}
                    {property.owner.role === "HOTEL_OWNER" ? (
                      <span className="ml-1 text-xs">(Partner)</span>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {property.city.name}, {property.country.name}
                  </TableCell>
                  <TableCell>{property._count.bookings}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {property.deletedAt?.toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <DeletedPropertyRowActions propertyId={property.id} />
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
