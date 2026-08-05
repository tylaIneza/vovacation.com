import type { Metadata } from "next";
import Link from "next/link";
import { MailCheck, XCircle } from "lucide-react";
import { verifyEmailToken } from "@/actions/auth.actions";

export const metadata: Metadata = { title: "Verify your email" };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="font-display text-xl font-bold">Verify your email</h1>
        <p className="text-sm text-muted-foreground">
          We&apos;ve sent a verification link to your inbox. Click it to activate your account.
        </p>
        <Link href="/login" className="inline-block text-sm text-primary hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  const result = await verifyEmailToken(token);

  if (!result.success) {
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <XCircle className="h-6 w-6" />
        </div>
        <h1 className="font-display text-xl font-bold">Verification link invalid</h1>
        <p className="text-sm text-muted-foreground">{result.error}</p>
        <Link href="/login" className="inline-block text-sm text-primary hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary">
        <MailCheck className="h-6 w-6" />
      </div>
      <h1 className="font-display text-xl font-bold">Email verified</h1>
      <p className="text-sm text-muted-foreground">
        Your email has been verified. You can now sign in and use your account.
      </p>
      <Link href="/login" className="inline-block text-sm text-primary hover:underline">
        Sign in
      </Link>
    </div>
  );
}
