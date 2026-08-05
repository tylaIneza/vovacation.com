"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn, getSession } from "next-auth/react";
import { toast } from "sonner";
import { Loader2, Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { AuthField } from "@/features/auth/components/auth-field";
import { AuthPasswordField } from "@/features/auth/components/auth-password-field";
import { loginSchema, type LoginInput } from "@/features/auth/schemas";
import { useTranslations } from "@/hooks/use-translations";

export function LoginForm() {
  const t = useTranslations();
  const searchParams = useSearchParams();
  const [submitting, setSubmitting] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema), mode: "onChange" });

  async function onSubmit(values: LoginInput) {
    setSubmitting(true);
    const result = await signIn("credentials", { ...values, redirect: false });
    setSubmitting(false);

    if (result?.error) {
      toast.error(t.auth.login.incorrectCredentialsToast);
      return;
    }

    // A full page navigation, not router.push(), is deliberate here: right
    // after signIn() resolves, a client-side router.push() to a
    // middleware-protected route can race with React's pending state update
    // (setSubmitting) and get silently dropped — the same class of bug as
    // the router.refresh() race this replaced. A hard navigation always
    // picks up the fresh session cookie on the next request with no router
    // timing to race against.
    // Only ever navigate to a same-app relative path here. callbackUrl comes
    // straight from the URL query string, so treat it as attacker-controlled
    // input — an absolute/protocol-relative value (e.g.
    // ?callbackUrl=https://evil.example/phish) must never reach
    // window.location.assign(), or a crafted login link becomes a post-login
    // open redirect to a phishing page.
    const callbackUrl = searchParams.get("callbackUrl");
    if (callbackUrl && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")) {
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
        <h1 className="font-display text-2xl font-bold">{t.auth.login.title}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">{t.auth.login.subtitle}</p>
      </div>

      <div className="space-y-4">
        <AuthField
          id="email"
          label={t.auth.login.emailLabel}
          icon={Mail}
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register("email")}
        />

        <AuthPasswordField
          id="password"
          label={t.auth.login.passwordLabel}
          icon={Lock}
          autoComplete="current-password"
          error={errors.password?.message}
          {...register("password")}
        />
      </div>

      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <Checkbox checked={rememberMe} onCheckedChange={(checked) => setRememberMe(checked === true)} />
          Remember me
        </label>
        <Link href="/forgot-password" className="text-sm font-medium text-primary hover:underline">
          {t.auth.login.forgotPassword}
        </Link>
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={submitting || !isValid}
        className="h-12 w-full rounded-2xl bg-gradient-to-r from-primary-600 to-primary-500 text-base font-semibold shadow-lg shadow-primary-600/20 transition-all hover:from-primary-700 hover:to-primary-600 hover:shadow-xl hover:shadow-primary-600/25 active:scale-[0.99]"
      >
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {submitting ? t.auth.login.signingIn : t.auth.login.signIn}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        {t.auth.login.noAccount}{" "}
        <Link href="/register" className="font-medium text-primary hover:underline">
          {t.auth.login.createAccount}
        </Link>
      </p>
    </form>
  );
}
