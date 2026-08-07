"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Loader2, Lock, Mail, MailCheck, Phone, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { AuthField } from "@/features/auth/components/auth-field";
import { AuthPasswordField } from "@/features/auth/components/auth-password-field";
import { CountryCombobox } from "@/features/auth/components/country-combobox";
import { prefillCallingCode } from "@/features/auth/lib/phone";
import { registerUser } from "@/actions/auth.actions";
import { registerSchema, type RegisterInput } from "@/features/auth/schemas";
import type { getCountries } from "@/services/country.service";

interface RegisterFormProps {
  countries: Awaited<ReturnType<typeof getCountries>>;
}

export function RegisterForm({ countries }: RegisterFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);
  const searchParams = useSearchParams();
  const referralCode = searchParams.get("ref");

  const {
    register,
    handleSubmit,
    control,
    watch,
    getValues,
    setValue,
    formState: { errors, isValid },
  } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema), mode: "onChange" });

  // A referral link (e.g. /register?ref=VOVAXXXXXXXX from a friend's
  // dashboard) sets this once on mount — there's no visible field for it,
  // referredById can only ever be set at signup (see registerUser), so
  // there's nothing for the user to edit here even if they wanted to.
  useEffect(() => {
    if (referralCode) setValue("referralCode", referralCode);
  }, [referralCode, setValue]);

  const password = watch("password");
  const confirmPassword = watch("confirmPassword");
  const email = watch("email");

  async function onSubmit(values: RegisterInput) {
    setSubmitting(true);
    const result = await registerUser(values);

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
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="space-y-4 text-center"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="font-display text-xl font-bold">Check your email</h1>
        <p className="text-sm text-muted-foreground">
          We&apos;ve sent a verification link to your inbox. Click it to activate your account, then sign in.
        </p>
        <Link href="/login" className="inline-block text-sm font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">Create your account</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Join VOVACATION and start planning your next trip.
        </p>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <AuthField
            id="firstName"
            label="First name"
            icon={User}
            autoComplete="given-name"
            error={errors.firstName?.message}
            {...register("firstName")}
          />
          <AuthField
            id="lastName"
            label="Last name"
            icon={User}
            autoComplete="family-name"
            error={errors.lastName?.message}
            {...register("lastName")}
          />
        </div>

        <AuthField
          id="email"
          label="Email"
          icon={Mail}
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          success={!errors.email && !!email}
          {...register("email")}
        />

        <AuthPasswordField
          id="password"
          label="Password"
          icon={Lock}
          autoComplete="new-password"
          error={errors.password?.message}
          strengthValue={password ?? ""}
          {...register("password")}
        />

        <AuthField
          id="confirmPassword"
          label="Confirm password"
          icon={Lock}
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          success={!errors.confirmPassword && !!confirmPassword && confirmPassword === password}
          {...register("confirmPassword")}
        />

        <Controller
          control={control}
          name="countryId"
          render={({ field }) => (
            <CountryCombobox
              id="countryId"
              countries={countries}
              value={field.value}
              onChange={(value) => {
                field.onChange(value);
                const prefill = prefillCallingCode(value, countries, getValues("phone"));
                if (prefill) setValue("phone", prefill, { shouldValidate: true, shouldDirty: true });
              }}
              error={errors.countryId?.message}
            />
          )}
        />
        <AuthField
          id="phone"
          label="Phone (optional)"
          icon={Phone}
          type="tel"
          autoComplete="tel"
          error={errors.phone?.message}
          {...register("phone")}
        />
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
          <label htmlFor="acceptTerms" className="text-sm leading-snug text-muted-foreground">
            I agree to the{" "}
            <Link href="/legal/terms" className="font-medium text-primary hover:underline" target="_blank">
              Terms of Service
            </Link>
          </label>
        </div>
        {errors.acceptTerms ? (
          <p className="pl-1 text-xs text-destructive">{errors.acceptTerms.message}</p>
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
          <label htmlFor="acceptPrivacy" className="text-sm leading-snug text-muted-foreground">
            I agree to the{" "}
            <Link href="/legal/privacy" className="font-medium text-primary hover:underline" target="_blank">
              Privacy Policy
            </Link>
          </label>
        </div>
        {errors.acceptPrivacy ? (
          <p className="pl-1 text-xs text-destructive">{errors.acceptPrivacy.message}</p>
        ) : null}
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={submitting || !isValid}
        className="h-12 w-full rounded-2xl bg-gradient-to-r from-primary-600 to-primary-500 text-base font-semibold shadow-lg shadow-primary-600/20 transition-all hover:from-primary-700 hover:to-primary-600 hover:shadow-xl hover:shadow-primary-600/25 active:scale-[0.99]"
      >
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {submitting ? "Creating account…" : "Create Account"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
