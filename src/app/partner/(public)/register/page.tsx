import type { Metadata } from "next";
import Link from "next/link";
import { LogoIcon } from "@/components/brand/logo-icon";
import { PartnerRegisterForm } from "@/features/auth/components/partner-register-form";
import { getCountries } from "@/services/country.service";

export const metadata: Metadata = { title: "Register your property" };

export default async function PartnerRegisterPage() {
  const countries = await getCountries();
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex justify-center">
          <LogoIcon className="h-10 w-10" />
        </Link>
        <div className="rounded-2xl border border-border bg-card p-8 shadow-sm">
          <PartnerRegisterForm countries={countries} />
        </div>
      </div>
    </div>
  );
}
