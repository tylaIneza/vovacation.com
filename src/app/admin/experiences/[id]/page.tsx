import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CalendarX } from "lucide-react";
import { getAdminExperienceById } from "@/services/admin/experience.service";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ExperienceAvailabilityManager } from "@/features/admin/components/experience-availability-manager";

export const metadata: Metadata = { title: "Experience availability" };
export const dynamic = "force-dynamic";

export default async function AdminExperienceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const experience = await getAdminExperienceById(id);
  if (!experience) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-3 gap-1.5">
          <Link href="/admin/experiences">
            <ArrowLeft className="h-4 w-4" />
            Back to experiences
          </Link>
        </Button>
        <h1 className="font-display text-2xl font-bold">{experience.title}</h1>
        <p className="text-sm text-muted-foreground">
          {experience.city.name}, {experience.city.country.name} · {experience.currency}{" "}
          {experience.pricePerPerson.toNumber()} per person · capacity {experience.maxParticipants}
        </p>
      </div>

      <div className="rounded-xl border border-border p-4">
        <h2 className="font-display text-base font-bold">Availability</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Set a date range and time slot to open up bookable capacity.
        </p>
        <div className="mt-4">
          <ExperienceAvailabilityManager
            experienceId={experience.id}
            defaultCapacity={experience.maxParticipants}
            slots={experience.availability}
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Time</TableHead>
              <TableHead>Capacity</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {experience.availability.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4}>
                  <EmptyState icon={CalendarX} title="No availability slots yet" bordered={false} className="py-10" />
                </TableCell>
              </TableRow>
            ) : (
              experience.availability.map((slot) => (
                <TableRow key={slot.id}>
                  <TableCell>{new Date(slot.date).toLocaleDateString()}</TableCell>
                  <TableCell>{slot.timeSlot}</TableCell>
                  <TableCell>{slot.maxParticipants}</TableCell>
                  <TableCell>
                    <Badge variant={slot.isBlocked ? "secondary" : "default"}>
                      {slot.isBlocked ? "Blocked" : "Open"}
                    </Badge>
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
