import type { Metadata } from "next";
import { MapPin, Plus } from "lucide-react";
import { getAdminDestinations } from "@/services/admin/destination.service";
import { getCountriesWithCities } from "@/services/admin/property.service";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DestinationFormDialog } from "@/features/admin/components/destination-form-dialog";
import { DestinationRowActions } from "@/components/admin/destination-row-actions";

export const metadata: Metadata = { title: "Manage destinations" };
export const dynamic = "force-dynamic";

export default async function AdminDestinationsPage() {
  const [destinations, countries] = await Promise.all([
    getAdminDestinations(),
    getCountriesWithCities(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Destinations</h1>
          <p className="text-sm text-muted-foreground">Curated homepage destination cards.</p>
        </div>
        <DestinationFormDialog
          countries={countries}
          trigger={
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              New destination
            </Button>
          }
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Featured</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {destinations.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4}>
                  <EmptyState icon={MapPin} title="No destinations yet" bordered={false} className="py-10" />
                </TableCell>
              </TableRow>
            ) : (
              destinations.map((destination) => (
                <TableRow key={destination.id}>
                  <TableCell className="font-medium">{destination.title}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {destination.city.name}, {destination.city.country.name}
                  </TableCell>
                  <TableCell>
                    {destination.featured ? <Badge>Featured</Badge> : <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell>
                    <DestinationRowActions destination={destination} countries={countries} />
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
