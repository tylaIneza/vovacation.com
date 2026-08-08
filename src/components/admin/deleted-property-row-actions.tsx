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
import { restoreProperty, deletePropertyPermanently } from "@/actions/admin/property.actions";

export function DeletedPropertyRowActions({ propertyId }: { propertyId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleRestore() {
    startTransition(async () => {
      const result = await restoreProperty(propertyId);
      if (!result.success) toast.error(result.error);
      else {
        toast.success("Property restored");
        router.refresh();
      }
    });
  }

  function handlePermanentDelete() {
    startTransition(async () => {
      const result = await deletePropertyPermanently(propertyId);
      if (!result.success) toast.error(result.error);
      else {
        toast.success("Property permanently deleted");
        router.refresh();
      }
    });
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <Button variant="outline" size="sm" disabled={isPending} onClick={handleRestore}>
        Restore
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="destructive" size="sm" disabled={isPending}>
            Delete permanently
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Permanently delete this property?</AlertDialogTitle>
            <AlertDialogDescription>
              This can&apos;t be undone — the property, its rooms, images, amenities, and any deals will
              be removed entirely. If it has any bookings, this will be refused instead, to protect that
              payment and review history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handlePermanentDelete}>Delete permanently</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
