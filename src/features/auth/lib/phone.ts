import { CALLING_CODES } from "./calling-codes";

interface CountryLike {
  id: string;
  code: string;
}

/**
 * When the user picks a country, pre-fill the phone field with that
 * country's dial code so they only have to type their local number.
 * Returns null if there's no known code, or if the phone field already
 * holds something more than a previous auto-filled code (never clobber
 * digits the user typed themselves).
 */
export function prefillCallingCode(
  countryId: string,
  countries: CountryLike[],
  currentPhone: string | undefined,
): string | null {
  const country = countries.find((c) => c.id === countryId);
  const code = country ? CALLING_CODES[country.code] : undefined;
  if (!code) return null;

  const trimmed = currentPhone?.trim() ?? "";
  if (trimmed && !/^\+\d+$/.test(trimmed)) return null;

  return `${code} `;
}
