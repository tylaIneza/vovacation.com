import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "@/features/auth/components/register-form";
import { getCountries } from "@/services/country.service";

export const metadata: Metadata = { title: "Create your account" };

export default async function RegisterPage() {
  const countries = await getCountries();
  return (
    // RegisterForm reads ?ref= via useSearchParams (referral capture) —
    // requires a Suspense boundary or this page loses static optimization.
    <Suspense>
      <RegisterForm countries={countries} />
    </Suspense>
  );
}
