"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createDeal, updateDeal } from "@/actions/admin/deal.actions";
import { dealSchema, type DealInput } from "@/features/admin/schemas-content";

const CATEGORY_OPTIONS: { value: DealInput["category"]; label: string }[] = [
  { value: "WEEKEND", label: "Weekend getaway" },
  { value: "LUXURY", label: "Luxury escape" },
  { value: "LAST_MINUTE", label: "Last-minute deal" },
  { value: "SEASONAL", label: "Seasonal" },
];

interface DealFormDialogProps {
  properties: { id: string; name: string }[];
  dealId?: string;
  defaultValues?: Partial<DealInput>;
  trigger: React.ReactNode;
}

const EMPTY_DEFAULTS: DealInput = {
  propertyId: "",
  title: "",
  slug: "",
  description: "",
  image: "",
  category: "WEEKEND",
  discountPct: undefined,
  startDate: "",
  endDate: "",
  featured: false,
  active: true,
};

export function DealFormDialog({ properties, dealId, defaultValues, trigger }: DealFormDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<DealInput>({
    resolver: zodResolver(dealSchema),
    defaultValues: { ...EMPTY_DEFAULTS, ...defaultValues },
  });

  async function onSubmit(values: DealInput) {
    setSubmitting(true);
    const result = dealId ? await updateDeal(dealId, values) : await createDeal(values);
    setSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(dealId ? "Deal updated" : "Deal created");
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{dealId ? "Edit deal" : "New deal"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Property</Label>
            <Controller
              control={control}
              name="propertyId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select property" />
                  </SelectTrigger>
                  <SelectContent>
                    {properties.map((property) => (
                      <SelectItem key={property.id} value={property.id}>
                        {property.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.propertyId ? <p className="text-sm text-destructive">{errors.propertyId.message}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="deal-title">Title</Label>
            <Input id="deal-title" {...register("title")} />
            {errors.title ? <p className="text-sm text-destructive">{errors.title.message}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="deal-slug">URL slug</Label>
            <Input id="deal-slug" {...register("slug")} />
            {errors.slug ? <p className="text-sm text-destructive">{errors.slug.message}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="deal-description">Description</Label>
            <Textarea id="deal-description" rows={3} {...register("description")} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="deal-image">Image URL</Label>
            <Input id="deal-image" {...register("image")} placeholder="https://..." />
            {errors.image ? <p className="text-sm text-destructive">{errors.image.message}</p> : null}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORY_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deal-discount">Discount % (optional)</Label>
              <Input
                id="deal-discount"
                type="number"
                min={0}
                max={100}
                {...register("discountPct", { valueAsNumber: true })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="deal-start">Start date (optional)</Label>
              <Input id="deal-start" type="date" {...register("startDate")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deal-end">End date (optional)</Label>
              <Input id="deal-end" type="date" {...register("endDate")} />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="deal-featured">Featured on homepage</Label>
            <Controller
              control={control}
              name="featured"
              render={({ field }) => (
                <Switch id="deal-featured" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="deal-active">Active</Label>
            <Controller
              control={control}
              name="active"
              render={({ field }) => (
                <Switch id="deal-active" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>

          <DialogFooter>
            <Button type="submit" className="gap-2" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {submitting ? "Saving…" : dealId ? "Save changes" : "Create deal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
