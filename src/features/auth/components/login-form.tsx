"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn, getSession } from "next-auth/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema, type LoginInput } from "@/features/auth/schemas";

export function LoginForm() {
  const searchParams = useSearchParams();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginInput) {
    setSubmitting(true);
    const result = await signIn("credentials", { ...values, redirect: false });
    setSubmitting(false);

    if (result?.error) {
      toast.error("Incorrect email or password");
      return;
    }

    // A full page navigation, not router.push(), is deliberate here: right
    // after signIn() resolves, a client-side router.push() to a
    // middleware-protected route can race with React's pending state update
    // (setSubmitting) and get silently dropped — the same class of bug as
    // the router.refresh() race this replaced. A hard navigation always
    // picks up the fresh session cookie on the next request with no router
    // timing to race against.
    const callbackUrl = searchParams.get("callbackUrl");
    if (callbackUrl) {
      window.location.assign(callbackUrl);
      return;
    }

    // signIn(..., { redirect: false }) doesn't return the session, only a
    // pass/fail — fetch it to read the authenticated role and land each
    // role on its own dashboard instead of the customer-facing homepage.
    const session = await getSession();
    const role = session?.user?.role;
    const destination =
      role === "SUPER_ADMIN" || role === "ADMIN"
        ? "/admin"
        : role === "HOTEL_OWNER"
          ? "/partner/dashboard"
          : "/";
    window.location.assign(destination);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div>
        <h1 className="font-display text-xl font-bold">Welcome back</h1>
        <p className="mt-1 text-sm text-muted-foreground">Sign in to manage your bookings.</p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" {...register("email")} />
        {errors.email ? <p className="text-sm text-destructive">{errors.email.message}</p> : null}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Password</Label>
          <Link href="/forgot-password" className="text-sm text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <Input id="password" type="password" autoComplete="current-password" {...register("password")} />
        {errors.password ? (
          <p className="text-sm text-destructive">{errors.password.message}</p>
        ) : null}
      </div>

      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? "Signing in…" : "Sign in"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        New to VOVACATION?{" "}
        <Link href="/register" className="text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
