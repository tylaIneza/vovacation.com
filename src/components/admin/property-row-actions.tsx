"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import {
  updatePropertyStatus,
  toggleFeatured,
  deleteProperty,
} from "@/actions/admin/property.actions";
import { PROPERTY_STATUS_OPTIONS } from "@/features/admin/schemas";

export function PropertyRowActions({
  propertyId,
  featured,
}: {
  propertyId: string;
  featured: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleStatus(status: (typeof PROPERTY_STATUS_OPTIONS)[number]) {
    startTransition(async () => {
      const result = await updatePropertyStatus(propertyId, status);
      if (!result.success) toast.error("Something went wrong");
      else {
        toast.success(`Marked as ${status.toLowerCase()}`);
        router.refresh();
      }
    });
  }

  function handleFeatured(value: boolean) {
    startTransition(async () => {
      await toggleFeatured(propertyId, value);
      router.refresh();
    });
  }

  function handleDelete() {
    startTransition(async () => {
      await deleteProperty(propertyId);
      toast.success("Property deleted");
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" asChild>
        <Link href={`/admin/properties/${propertyId}/review`}>Review</Link>
      </Button>
      <Switch checked={featured} onCheckedChange={handleFeatured} disabled={isPending} aria-label="Featured" />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" disabled={isPending}>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {PROPERTY_STATUS_OPTIONS.map((status) => (
            <DropdownMenuItem key={status} onSelect={() => handleStatus(status)}>
              Mark {status.toLowerCase()}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" size="sm" disabled={isPending}>
            Delete
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this property?</AlertDialogTitle>
            <AlertDialogDescription>
              It will be hidden from search and booking immediately. This can be restored from the
              database if needed.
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
