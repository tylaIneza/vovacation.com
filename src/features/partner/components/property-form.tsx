"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LocationPicker } from "@/components/property/location-picker";
import { CityCombobox } from "@/components/property/city-combobox";
import { prefillCallingCode } from "@/features/auth/lib/phone";
import { reverseGeocodeLocation } from "@/actions/geocode.actions";
import { createDraftProperty, updateMyProperty } from "@/actions/partner/property.actions";
import { propertySchema, PROPERTY_TYPE_OPTIONS, type PropertyInput } from "@/features/admin/schemas";
import type { getCountriesWithCities } from "@/services/admin/property.service";

interface PartnerPropertyFormProps {
  countries: Awaited<ReturnType<typeof getCountriesWithCities>>;
  propertyId?: string;
  defaultValues?: Partial<PropertyInput>;
}

export function PartnerPropertyForm({ countries: initialCountries, propertyId, defaultValues }: PartnerPropertyFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [countries, setCountries] = useState(initialCountries);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PropertyInput>({
    resolver: zodResolver(propertySchema),
    defaultValues: {
      propertyType: "HOTEL",
      ...defaultValues,
    },
  });

  const selectedCountryId = watch("countryId");
  const cities = countries.find((c) => c.id === selectedCountryId)?.cities ?? [];
  const selectedCity = cities.find((c) => c.id === watch("cityId"));
  const fallbackCenter =
    selectedCity?.latitude != null && selectedCity?.longitude != null
      ? { lat: selectedCity.latitude, lng: selectedCity.longitude }
      : null;
  const latitude = watch("latitude");
  const longitude = watch("longitude");

  async function handleLocate(lat: number, lng: number) {
    const result = await reverseGeocodeLocation(lat, lng);
    if (!result.success) {
      toast.error(result.error);
      return;
    }

    setValue("countryId", result.countryId, { shouldValidate: true, shouldDirty: true });
    const prefill = prefillCallingCode(result.countryId, countries, watch("phone"));
    if (prefill) setValue("phone", prefill, { shouldValidate: true, shouldDirty: true });

    if (result.city) {
      const city = result.city;
      setCountries((prev) =>
        prev.map((country) =>
          country.id === result.countryId
            ? {
                ...country,
                cities: country.cities.some((c) => c.id === city.id)
                  ? country.cities
                  : [...country.cities, city].sort((a, b) => a.name.localeCompare(b.name)),
              }
            : country,
        ),
      );
      setValue("cityId", city.id, { shouldValidate: true, shouldDirty: true });
      toast.success(`Set to ${city.name}, ${result.countryName}`);
    } else {
      toast.message(`Detected ${result.countryName} — select a city`);
    }
  }

  async function onSubmit(values: PropertyInput) {
    setSubmitting(true);
    const result = propertyId
      ? await updateMyProperty(propertyId, values)
      : await createDraftProperty(values);
    setSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success(propertyId ? "Property updated" : "Property created");
    if (!propertyId && "propertyId" in result) {
      router.push(`/partner/dashboard/properties/${result.propertyId}`);
    } else {
      router.refresh();
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="name">Name</Label>
          <Input id="name" {...register("name")} />
          {errors.name ? <p className="text-sm text-destructive">{errors.name.message}</p> : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="slug">URL slug</Label>
          <Input id="slug" {...register("slug")} placeholder="my-guest-house" />
          {errors.slug ? <p className="text-sm text-destructive">{errors.slug.message}</p> : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" rows={4} {...register("description")} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label>Property type</Label>
          <Controller
            control={control}
            name="propertyType"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PROPERTY_TYPE_OPTIONS.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Country</Label>
          <Controller
            control={control}
            name="countryId"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  const prefill = prefillCallingCode(value, countries, watch("phone"));
                  if (prefill) setValue("phone", prefill, { shouldValidate: true, shouldDirty: true });
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((country) => (
                    <SelectItem key={country.id} value={country.id}>
                      {country.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.countryId ? (
            <p className="text-sm text-destructive">{errors.countryId.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label>City</Label>
          <Controller
            control={control}
            name="cityId"
            render={({ field }) => (
              <CityCombobox
                cities={cities}
                countryId={selectedCountryId}
                value={field.value}
                onChange={field.onChange}
                onCityCreated={(city) => {
                  setCountries((prev) =>
                    prev.map((country) =>
                      country.id === selectedCountryId
                        ? { ...country, cities: [...country.cities, city].sort((a, b) => a.name.localeCompare(b.name)) }
                        : country,
                    ),
                  );
                }}
                error={errors.cityId?.message}
              />
            )}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="address">Address</Label>
          <Input id="address" {...register("address")} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="starRating">Star rating</Label>
          <Input
            id="starRating"
            type="number"
            min={0}
            max={5}
            {...register("starRating", { setValueAs: (v) => (v === "" ? undefined : Number(v)) })}
          />
        </div>
      </div>

      <LocationPicker
        latitude={latitude}
        longitude={longitude}
        onChange={(lat, lng) => {
          setValue("latitude", lat, { shouldValidate: true, shouldDirty: true });
          setValue("longitude", lng, { shouldValidate: true, shouldDirty: true });
        }}
        onLocate={handleLocate}
        fallbackCenter={fallbackCenter}
        latitudeError={errors.latitude?.message}
        longitudeError={errors.longitude?.message}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" {...register("phone")} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" {...register("email")} />
          {errors.email ? <p className="text-sm text-destructive">{errors.email.message}</p> : null}
        </div>
      </div>

      <Button type="submit" className="gap-2" disabled={submitting}>
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {submitting ? "Saving…" : propertyId ? "Save changes" : "Create property"}
      </Button>
    </form>
  );
}
