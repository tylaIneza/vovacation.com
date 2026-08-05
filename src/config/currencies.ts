// Fully dynamic — no hardcoded currency list. The browser's ICU data is the
// source of truth for which ISO 4217 codes exist and what they're called.
const FALLBACK_CURRENCY_CODES = ["USD", "EUR", "GBP", "RWF", "ZAR"];

export function getAllCurrencyCodes(): string[] {
  try {
    return Intl.supportedValuesOf("currency");
  } catch {
    return FALLBACK_CURRENCY_CODES;
  }
}

// Shown as a "Popular" group above the full alphabetical list.
export const POPULAR_CURRENCY_CODES = [
  "USD", "EUR", "GBP", "RWF", "ZAR", "KES", "UGX", "TZS", "NGN", "JPY",
  "CNY", "INR", "AUD", "CAD", "CHF",
];

const englishCurrencyNames = new Intl.DisplayNames(["en"], { type: "currency" });

/** English name of a currency, e.g. "RWF" -> "Rwandan Franc". */
export function getCurrencyName(code: string): string {
  try {
    return englishCurrencyNames.of(code) ?? code;
  } catch {
    return code;
  }
}

/** Symbol of a currency, e.g. "USD" -> "$". Falls back to the code itself. */
export function getCurrencySymbol(code: string): string {
  try {
    const part = new Intl.NumberFormat("en", { style: "currency", currency: code })
      .formatToParts(1)
      .find((p) => p.type === "currency");
    return part?.value ?? code;
  } catch {
    return code;
  }
}
