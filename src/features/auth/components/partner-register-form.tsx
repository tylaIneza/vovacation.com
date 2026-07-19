"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { registerPartner } from "@/actions/auth.actions";
import { partnerRegisterSchema, type PartnerRegisterInput } from "@/features/auth/schemas";
import type { getCountries } from "@/services/country.service";

interface PartnerRegisterFormProps {
  countries: Awaited<ReturnType<typeof getCountries>>;
}

export function PartnerRegisterForm({ countries }: PartnerRegisterFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<PartnerRegisterInput>({ resolver: zodResolver(partnerRegisterSchema) });

  async function onSubmit(values: PartnerRegisterInput) {
    setSubmitting(true);
    const result = await registerPartner(values);

    if (!result.success) {
      setSubmitting(false);
      toast.error(result.error);
      return;
    }

    await signIn("credentials", {
      email: values.email,
      password: values.password,
      redirect: false,
    });
    setSubmitting(false);
    setRegistered(true);
  }

  if (registered) {
    return (
      <div className="space-y-4 text-center">
        <h1 className="font-display text-xl font-bold">Check your email</h1>
        <p className="text-sm text-muted-foreground">
          We&apos;ve sent a verification link to your inbox. Click it to activate your partner
          account, then continue to onboarding.
        </p>
        <Link href="/partner/onboarding" className="inline-block text-sm text-primary hover:underline">
          Continue to onboarding
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div>
        <h1 className="font-display text-xl font-bold">Become a VOVACATION partner</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          List your property and start welcoming guests from around the world.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="firstName">First name</Label>
          <Input id="firstName" autoComplete="given-name" {...register("firstName")} />
          {errors.firstName ? (
            <p className="text-sm text-destructive">{errors.firstName.message}</p>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lastName">Last name</Label>
          <Input id="lastName" autoComplete="family-name" {...register("lastName")} />
          {errors.lastName ? (
            <p className="text-sm text-destructive">{errors.lastName.message}</p>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="businessName">Business name (optional)</Label>
        <Input id="businessName" {...register("businessName")} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="email">Business email</Label>
        <Input id="email" type="email" autoComplete="email" {...register("email")} />
        {errors.email ? <p className="text-sm text-destructive">{errors.email.message}</p> : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="phone">Phone number</Label>
        <Input id="phone" type="tel" autoComplete="tel" {...register("phone")} />
        {errors.phone ? <p className="text-sm text-destructive">{errors.phone.message}</p> : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="countryId">Country</Label>
        <Controller
          control={control}
          name="countryId"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="countryId">
                <SelectValue placeholder="Select your country" />
              </SelectTrigger>
              <SelectContent>
                {countries.map((country) => (
                  <SelectItem key={country.id} value={country.id}>
                    {country.flag ? `${country.flag} ` : ""}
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
        <Label htmlFor="password">Password</Label>
        <Input id="password" type="password" autoComplete="new-password" {...register("password")} />
        {errors.password ? (
          <p className="text-sm text-destructive">{errors.password.message}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="confirmPassword">Confirm password</Label>
        <Input
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          {...register("confirmPassword")}
        />
        {errors.confirmPassword ? (
          <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <div className="flex items-start gap-2">
          <Controller
            control={control}
            name="acceptTerms"
            render={({ field }) => (
              <Checkbox
                id="acceptTerms"
                checked={field.value === true}
                onCheckedChange={(checked) => field.onChange(checked === true)}
              />
            )}
          />
          <Label htmlFor="acceptTerms" className="text-sm font-normal leading-snug">
            I accept the{" "}
            <Link href="/legal/terms" className="text-primary hover:underline" target="_blank">
              Terms of Service
            </Link>
          </Label>
        </div>
        {errors.acceptTerms ? (
          <p className="text-sm text-destructive">{errors.acceptTerms.message}</p>
        ) : null}

        <div className="flex items-start gap-2">
          <Controller
            control={control}
            name="acceptPrivacy"
            render={({ field }) => (
              <Checkbox
                id="acceptPrivacy"
                checked={field.value === true}
                onCheckedChange={(checked) => field.onChange(checked === true)}
              />
            )}
          />
          <Label htmlFor="acceptPrivacy" className="text-sm font-normal leading-snug">
            I accept the{" "}
            <Link href="/legal/privacy" className="text-primary hover:underline" target="_blank">
              Privacy Policy
            </Link>
          </Label>
        </div>
        {errors.acceptPrivacy ? (
          <p className="text-sm text-destructive">{errors.acceptPrivacy.message}</p>
        ) : null}
      </div>

      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? "Creating partner account…" : "Create partner account"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Already a partner?{" "}
        <Link href="/login" className="text-primary hover:underline">
          Sign in
        </Link>
      </p>

      <p className="text-center text-sm text-muted-foreground">
        Looking to book a stay instead?{" "}
        <Link href="/register" className="text-primary hover:underline">
          Create a traveler account
        </Link>
      </p>
    </form>
  );
}
