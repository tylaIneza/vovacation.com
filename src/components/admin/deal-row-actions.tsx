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
import { DealFormDialog } from "@/features/admin/components/deal-form-dialog";
import { deleteDeal } from "@/actions/admin/deal.actions";
import type { AdminDeal } from "@/services/admin/deal.service";

export function DealRowActions({
  deal,
  properties,
}: {
  deal: AdminDeal;
  properties: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      await deleteDeal(deal.id);
      toast.success("Deal deleted");
      router.refresh();
    });
  }

  return (
    <div className="flex justify-end gap-2">
      <DealFormDialog
        properties={properties}
        dealId={deal.id}
        defaultValues={{
          propertyId: deal.propertyId,
          title: deal.title,
          slug: deal.slug,
          description: deal.description ?? "",
          image: deal.image ?? "",
          category: deal.category,
          discountPct: deal.discountPct ?? undefined,
          startDate: deal.startDate ? deal.startDate.toISOString().slice(0, 10) : "",
          endDate: deal.endDate ? deal.endDate.toISOString().slice(0, 10) : "",
          featured: deal.featured,
          active: deal.active,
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
            <AlertDialogTitle>Delete this deal?</AlertDialogTitle>
            <AlertDialogDescription>
              It will be removed from the homepage and the deals page immediately.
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
