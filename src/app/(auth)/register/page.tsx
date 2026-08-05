import type { Metadata } from "next";
import { RegisterForm } from "@/features/auth/components/register-form";
import { getCountries } from "@/services/country.service";

export const metadata: Metadata = { title: "Create your account" };

export default async function RegisterPage() {
  const countries = await getCountries();
  return <RegisterForm countries={countries} />;
}
