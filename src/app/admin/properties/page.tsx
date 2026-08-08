import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Plus, Trash2 } from "lucide-react";
import { getAdminProperties } from "@/services/admin/property.service";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PropertyStatusBadge } from "@/components/admin/property-status-badge";
import { PropertyRowActions } from "@/components/admin/property-row-actions";

export const metadata: Metadata = { title: "Manage properties" };
export const dynamic = "force-dynamic";

interface PropertiesPageProps {
  searchParams: Promise<{ status?: string; search?: string }>;
}

const STATUS_FILTERS = [
  "ALL",
  "DRAFT",
  "SUBMITTED",
  "APPROVED",
  "CHANGES_REQUESTED",
  "REJECTED",
  "SUSPENDED",
  "ARCHIVED",
];

export default async function AdminPropertiesPage({ searchParams }: PropertiesPageProps) {
  const params = await searchParams;
  const properties = await getAdminProperties({
    status: params.status && params.status !== "ALL" ? params.status : undefined,
    search: params.search,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Properties</h1>
          <p className="text-sm text-muted-foreground">{properties.length} total</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild className="gap-2">
            <Link href="/admin/properties/deleted">
              <Trash2 className="h-4 w-4" />
              Deleted properties
            </Link>
          </Button>
          <Button asChild className="gap-2">
            <Link href="/admin/properties/new">
              <Plus className="h-4 w-4" />
              New property
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((status) => (
          <Link
            key={status}
            href={status === "ALL" ? "/admin/properties" : `/admin/properties?status=${status}`}
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              (params.status ?? "ALL") === status
                ? "border-primary bg-primary-50 text-primary-700"
                : "border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            {status}
          </Link>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Property</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Rooms</TableHead>
              <TableHead>Bookings</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {properties.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8}>
                  <EmptyState icon={Building2} title="No properties found" bordered={false} className="py-10" />
                </TableCell>
              </TableRow>
            ) : (
              properties.map((property) => (
                <TableRow key={property.id}>
                  <TableCell>
                    <Link
                      href={`/admin/properties/${property.id}`}
                      className="font-medium hover:underline"
                    >
                      {property.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {property.owner.firstName} {property.owner.lastName}
                    {property.owner.role === "HOTEL_OWNER" ? (
                      <span className="ml-1 text-xs">(Partner)</span>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {property.city.name}, {property.country.name}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{property.propertyType}</TableCell>
                  <TableCell>{property._count.rooms}</TableCell>
                  <TableCell>{property._count.bookings}</TableCell>
                  <TableCell>
                    <PropertyStatusBadge status={property.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <PropertyRowActions
                      propertyId={property.id}
                      featured={property.featured}
                      status={property.status}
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
