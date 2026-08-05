"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ExperienceFormDialog } from "@/features/admin/components/experience-form-dialog";
import { deleteExperience } from "@/actions/admin/experience.actions";
import type { getCountriesWithCities } from "@/services/admin/property.service";
import type { AdminExperience } from "@/services/admin/experience.service";

// Prisma's Decimal isn't a plain object, so it can't cross the
// Server -> Client Component boundary — the caller converts it to a number.
type SerializableExperience = Omit<AdminExperience, "pricePerPerson"> & { pricePerPerson: number };

export function ExperienceRowActions({
  experience,
  countries,
}: {
  experience: SerializableExperience;
  countries: Awaited<ReturnType<typeof getCountriesWithCities>>;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      await deleteExperience(experience.id);
      toast.success("Experience removed");
      router.refresh();
    });
  }

  return (
    <div className="flex justify-end gap-2">
      <Button variant="outline" size="sm" asChild>
        <Link href={`/admin/experiences/${experience.id}`}>Availability</Link>
      </Button>
      <ExperienceFormDialog
        countries={countries}
        experienceId={experience.id}
        defaultValues={{
          cityId: experience.cityId,
          title: experience.title,
          slug: experience.slug,
          description: experience.description ?? "",
          category: experience.category,
          pricePerPerson: experience.pricePerPerson,
          currency: experience.currency,
          durationMinutes: experience.durationMinutes ?? undefined,
          maxParticipants: experience.maxParticipants,
          image: experience.image ?? "",
          featured: experience.featured,
          active: experience.active,
        }}
        trigger={
          <Button variant="outline" size="sm">
            Edit
          </Button>
        }
      />
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" size="sm" disabled={isPending}>
            Delete
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this experience?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the experience from public listings. Past bookings are kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
