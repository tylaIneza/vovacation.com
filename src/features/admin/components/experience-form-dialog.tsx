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
import { createExperience, updateExperience } from "@/actions/admin/experience.actions";
import { experienceSchema, type ExperienceInput } from "@/features/admin/schemas-experiences";
import type { getCountriesWithCities } from "@/services/admin/property.service";

const CATEGORY_OPTIONS: { value: ExperienceInput["category"]; label: string }[] = [
  { value: "CITY_TOUR", label: "City tour" },
  { value: "COOKING_CLASS", label: "Cooking class" },
  { value: "ADVENTURE", label: "Adventure" },
  { value: "CULTURAL", label: "Cultural" },
  { value: "WILDLIFE", label: "Wildlife" },
  { value: "WELLNESS", label: "Wellness" },
];

interface ExperienceFormDialogProps {
  countries: Awaited<ReturnType<typeof getCountriesWithCities>>;
  experienceId?: string;
  defaultValues?: Partial<ExperienceInput>;
  trigger: React.ReactNode;
  onSaved?: () => void;
}

const EMPTY_DEFAULTS: ExperienceInput = {
  cityId: "",
  title: "",
  slug: "",
  description: "",
  category: "CITY_TOUR",
  pricePerPerson: 0,
  currency: "USD",
  durationMinutes: undefined,
  maxParticipants: 10,
  image: "",
  featured: false,
  active: true,
};

export function ExperienceFormDialog({
  countries,
  experienceId,
  defaultValues,
  trigger,
  onSaved,
}: ExperienceFormDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ExperienceInput>({
    resolver: zodResolver(experienceSchema),
    defaultValues: { ...EMPTY_DEFAULTS, ...defaultValues },
  });

  const allCities = countries.flatMap((country) =>
    country.cities.map((city) => ({ id: city.id, label: `${city.name}, ${country.name}` })),
  );

  async function onSubmit(values: ExperienceInput) {
    setSubmitting(true);
    const result = experienceId ? await updateExperience(experienceId, values) : await createExperience(values);
    setSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(experienceId ? "Experience updated" : "Experience created");
    setOpen(false);
    onSaved?.();
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{experienceId ? "Edit experience" : "New experience"}</DialogTitle>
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
            <Label htmlFor="exp-title">Title</Label>
            <Input id="exp-title" {...register("title")} />
            {errors.title ? <p className="text-sm text-destructive">{errors.title.message}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-slug">URL slug</Label>
            <Input id="exp-slug" {...register("slug")} />
            {errors.slug ? <p className="text-sm text-destructive">{errors.slug.message}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-description">Description</Label>
            <Textarea id="exp-description" rows={3} {...register("description")} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-image">Image URL</Label>
            <Input id="exp-image" {...register("image")} placeholder="https://..." />
            {errors.image ? <p className="text-sm text-destructive">{errors.image.message}</p> : null}
          </div>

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

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="exp-price">Price per person</Label>
              <Input
                id="exp-price"
                type="number"
                min={0}
                step="0.01"
                {...register("pricePerPerson", { valueAsNumber: true })}
              />
              {errors.pricePerPerson ? (
                <p className="text-sm text-destructive">{errors.pricePerPerson.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp-currency">Currency</Label>
              <Input id="exp-currency" {...register("currency")} placeholder="USD" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="exp-duration">Duration (minutes, optional)</Label>
              <Input
                id="exp-duration"
                type="number"
                min={1}
                {...register("durationMinutes", { valueAsNumber: true })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp-capacity">Max participants</Label>
              <Input
                id="exp-capacity"
                type="number"
                min={1}
                {...register("maxParticipants", { valueAsNumber: true })}
              />
              {errors.maxParticipants ? (
                <p className="text-sm text-destructive">{errors.maxParticipants.message}</p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="exp-featured">Featured</Label>
            <Controller
              control={control}
              name="featured"
              render={({ field }) => (
                <Switch id="exp-featured" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="exp-active">Active</Label>
            <Controller
              control={control}
              name="active"
              render={({ field }) => (
                <Switch id="exp-active" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>

          <DialogFooter>
            <Button type="submit" className="gap-2" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {submitting ? "Saving…" : experienceId ? "Save changes" : "Create experience"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
