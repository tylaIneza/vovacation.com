import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Building2 } from "lucide-react";
import { auth } from "@/lib/auth";
import { getMyProperties } from "@/services/partner/property.service";
import { PropertyStatusBadge } from "@/components/admin/property-status-badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "My properties" };
export const dynamic = "force-dynamic";

export default async function MyPropertiesPage() {
  const session = await auth();
  const properties = await getMyProperties(session!.user.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">My properties</h1>
          <p className="text-sm text-muted-foreground">{properties.length} properties</p>
        </div>
        <Button asChild>
          <Link href="/partner/dashboard/properties/new">Add property</Link>
        </Button>
      </div>

      {properties.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No properties yet"
          description="Add your first property to start accepting bookings."
          action={{ label: "Add property", href: "/partner/dashboard/properties/new" }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {properties.map((property) => (
            <Link
              key={property.id}
              href={`/partner/dashboard/properties/${property.id}`}
              className="overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-sm"
            >
              <div className="relative aspect-video bg-muted">
                {property.images[0] ? (
                  <Image
                    src={property.images[0].url}
                    alt={property.name}
                    fill
                    className="object-cover"
                  />
                ) : null}
              </div>
              <div className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display text-sm font-bold">{property.name}</p>
                  <PropertyStatusBadge status={property.status} />
                </div>
                <p className="text-xs text-muted-foreground">
                  {property.city.name}, {property.country.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {property._count.rooms} room{property._count.rooms === 1 ? "" : "s"} ·{" "}
                  {property._count.bookings} booking{property._count.bookings === 1 ? "" : "s"}
                </p>
                {property.status === "CHANGES_REQUESTED" || property.status === "REJECTED" ? (
                  <p className="text-xs text-destructive">Action needed — see details</p>
                ) : null}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
