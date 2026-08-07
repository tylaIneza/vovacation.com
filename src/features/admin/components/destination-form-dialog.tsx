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
import { createDestination, updateDestination } from "@/actions/admin/destination.actions";
import { destinationSchema, type DestinationInput } from "@/features/admin/schemas-content";
import type { getCountriesWithCities } from "@/services/admin/property.service";

interface DestinationFormDialogProps {
  countries: Awaited<ReturnType<typeof getCountriesWithCities>>;
  destinationId?: string;
  defaultValues?: Partial<DestinationInput>;
  trigger: React.ReactNode;
}

const EMPTY_DEFAULTS: DestinationInput = {
  cityId: "",
  title: "",
  slug: "",
  description: "",
  image: "",
  featured: false,
};

export function DestinationFormDialog({
  countries,
  destinationId,
  defaultValues,
  trigger,
}: DestinationFormDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<DestinationInput>({
    resolver: zodResolver(destinationSchema),
    defaultValues: { ...EMPTY_DEFAULTS, ...defaultValues },
  });

  const allCities = countries.flatMap((country) =>
    country.cities.map((city) => ({ id: city.id, label: `${city.name}, ${country.name}` })),
  );

  async function onSubmit(values: DestinationInput) {
    setSubmitting(true);
    const result = destinationId
      ? await updateDestination(destinationId, values)
      : await createDestination(values);
    setSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(destinationId ? "Destination updated" : "Destination created");
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{destinationId ? "Edit destination" : "New destination"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>City</Label>
            <Controller
              control={control}
              name="cityId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select city" />
                  </SelectTrigger>
                  <SelectContent>
                    {allCities.map((city) => (
                      <SelectItem key={city.id} value={city.id}>
                        {city.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.cityId ? <p className="text-sm text-destructive">{errors.cityId.message}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dest-title">Title</Label>
            <Input id="dest-title" {...register("title")} />
            {errors.title ? <p className="text-sm text-destructive">{errors.title.message}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dest-slug">URL slug</Label>
            <Input id="dest-slug" {...register("slug")} />
            {errors.slug ? <p className="text-sm text-destructive">{errors.slug.message}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dest-description">Description</Label>
            <Textarea id="dest-description" rows={3} {...register("description")} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dest-image">Image URL</Label>
            <Input id="dest-image" {...register("image")} placeholder="https://..." />
            {errors.image ? <p className="text-sm text-destructive">{errors.image.message}</p> : null}
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="dest-featured">Featured on homepage</Label>
            <Controller
              control={control}
              name="featured"
              render={({ field }) => (
                <Switch id="dest-featured" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>

          <DialogFooter>
            <Button type="submit" className="gap-2" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {submitting ? "Saving…" : destinationId ? "Save changes" : "Create destination"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
