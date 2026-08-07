import type { Metadata } from "next";
import { Compass, Plus } from "lucide-react";
import { getAdminExperiences } from "@/services/admin/experience.service";
import { getCountriesWithCities } from "@/services/admin/property.service";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExperienceFormDialog } from "@/features/admin/components/experience-form-dialog";
import { ExperienceRowActions } from "@/components/admin/experience-row-actions";

export const metadata: Metadata = { title: "Manage experiences" };
export const dynamic = "force-dynamic";

const CATEGORY_LABELS: Record<string, string> = {
  CITY_TOUR: "City tour",
  COOKING_CLASS: "Cooking class",
  ADVENTURE: "Adventure",
  CULTURAL: "Cultural",
  WILDLIFE: "Wildlife",
  WELLNESS: "Wellness",
};

export default async function AdminExperiencesPage() {
  const [experiences, countries] = await Promise.all([getAdminExperiences(), getCountriesWithCities()]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Experiences</h1>
          <p className="text-sm text-muted-foreground">Bookable activities and tours.</p>
        </div>
        <ExperienceFormDialog
          countries={countries}
          trigger={
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              New experience
            </Button>
          }
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>City</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Capacity</TableHead>
              <TableHead>Bookings</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {experiences.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8}>
                  <EmptyState icon={Compass} title="No experiences yet" bordered={false} className="py-10" />
                </TableCell>
              </TableRow>
            ) : (
              experiences.map((experience) => (
                <TableRow key={experience.id}>
                  <TableCell className="font-medium">
                    {experience.title}
                    {experience.featured ? <Badge className="ml-2">Featured</Badge> : null}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {experience.city.name}, {experience.city.country.name}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{CATEGORY_LABELS[experience.category]}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {experience.currency} {experience.pricePerPerson.toNumber()}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{experience.maxParticipants}</TableCell>
                  <TableCell className="text-muted-foreground">{experience._count.bookings}</TableCell>
                  <TableCell>
                    <Badge variant={experience.active ? "default" : "secondary"}>
                      {experience.active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <ExperienceRowActions
                      experience={{ ...experience, pricePerPerson: experience.pricePerPerson.toNumber() }}
                      countries={countries}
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
