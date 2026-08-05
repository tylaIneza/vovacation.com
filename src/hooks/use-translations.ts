"use client";

import { useEffect, useState } from "react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { loadMessages, enMessages, type Messages } from "@/lib/i18n";

/** Reads the selected language from PreferencesProvider and returns its
 * message dictionary, defaulting to English until the language-specific
 * chunk loads (and permanently, if that language has no translations yet). */
export function useTranslations(): Messages {
  const { language } = usePreferences();
  const [messages, setMessages] = useState<Messages>(enMessages);

  useEffect(() => {
    let cancelled = false;
    loadMessages(language).then((loaded) => {
      if (!cancelled) setMessages(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [language]);

  return messages;
}
