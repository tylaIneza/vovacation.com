"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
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
import { DestinationFormDialog } from "@/features/admin/components/destination-form-dialog";
import { deleteDestination } from "@/actions/admin/destination.actions";
import type { getCountriesWithCities } from "@/services/admin/property.service";
import type { AdminDestination } from "@/services/admin/destination.service";

export function DestinationRowActions({
  destination,
  countries,
}: {
  destination: AdminDestination;
  countries: Awaited<ReturnType<typeof getCountriesWithCities>>;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      await deleteDestination(destination.id);
      toast.success("Destination deleted");
      router.refresh();
    });
  }

  return (
    <div className="flex justify-end gap-2">
      <DestinationFormDialog
        countries={countries}
        destinationId={destination.id}
        defaultValues={{
          cityId: destination.cityId,
          title: destination.title,
          slug: destination.slug,
          description: destination.description ?? "",
          image: destination.image ?? "",
          featured: destination.featured,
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
            <AlertDialogTitle>Delete this destination?</AlertDialogTitle>
            <AlertDialogDescription>
              It will be removed from the homepage immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
