// Canonical list of BCP-47 language codes the switcher offers. Only the
// codes are hardcoded here — display names are resolved at runtime via
// Intl.DisplayNames (getLanguageName/getLanguageNativeName below), so the
// labels stay accurate across locales without a maintained translation table.
export const LANGUAGE_CODES = [
  "en", "fr", "rw", "sw", "es", "pt", "de", "it", "nl", "ru",
  "zh", "ja", "ko", "ar", "he", "hi", "bn", "ur", "fa", "tr",
  "pl", "uk", "cs", "sk", "hu", "ro", "bg", "el", "sv", "no",
  "da", "fi", "et", "lv", "lt", "sl", "hr", "sr", "bs", "mk",
  "sq", "is", "ga", "cy", "eu", "ca", "gl", "af", "am", "ha",
  "ig", "yo", "zu", "xh", "so", "ny", "sn", "st", "tn", "ts",
  "ve", "mg", "ln", "wo", "ff", "ta", "te", "kn", "ml", "mr",
  "gu", "pa", "or", "as", "ne", "si", "my", "km", "lo", "th",
  "vi", "id", "ms", "tl", "jv", "su", "mn", "kk", "uz", "tg",
  "ky", "az", "ka", "hy",
] as const;

export type LanguageCode = (typeof LANGUAGE_CODES)[number];

// Shown as a "Popular" group above the full alphabetical list.
export const POPULAR_LANGUAGE_CODES: LanguageCode[] = [
  "en", "fr", "rw", "sw", "es", "pt", "ar", "zh", "hi", "de",
];

const englishDisplayNames = new Intl.DisplayNames(["en"], { type: "language" });

/** English name of a language, e.g. "fr" -> "French". */
export function getLanguageName(code: string): string {
  try {
    return englishDisplayNames.of(code) ?? code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}

/** Name of a language written in itself, e.g. "fr" -> "Français". */
export function getLanguageNativeName(code: string): string {
  try {
    return new Intl.DisplayNames([code], { type: "language" }).of(code) ?? getLanguageName(code);
  } catch {
    return getLanguageName(code);
  }
}
