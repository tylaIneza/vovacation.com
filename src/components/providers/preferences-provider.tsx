"use client";

import { createContext, useContext, useEffect, useSyncExternalStore } from "react";

const LANGUAGE_STORAGE_KEY = "vovacation:language";
const CURRENCY_STORAGE_KEY = "vovacation:currency";

interface PreferencesContextValue {
  language: string;
  setLanguage: (code: string) => void;
  currency: string;
  setCurrency: (code: string) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

// Reads/writes localStorage as an external store via useSyncExternalStore,
// rather than a mount effect + setState — avoids the extra client-only
// render pass while staying hydration-safe (server snapshot is always the
// default, since localStorage doesn't exist there).
function createPreferenceStore(storageKey: string, defaultValue: string) {
  const listeners = new Set<() => void>();

  function getSnapshot() {
    return window.localStorage.getItem(storageKey) ?? defaultValue;
  }

  function getServerSnapshot() {
    return defaultValue;
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function set(value: string) {
    window.localStorage.setItem(storageKey, value);
    listeners.forEach((listener) => listener());
  }

  return { getSnapshot, getServerSnapshot, subscribe, set };
}

const languageStore = createPreferenceStore(LANGUAGE_STORAGE_KEY, "en");
const currencyStore = createPreferenceStore(CURRENCY_STORAGE_KEY, "USD");

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const language = useSyncExternalStore(
    languageStore.subscribe,
    languageStore.getSnapshot,
    languageStore.getServerSnapshot,
  );
  const currency = useSyncExternalStore(
    currencyStore.subscribe,
    currencyStore.getSnapshot,
    currencyStore.getServerSnapshot,
  );

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <PreferencesContext.Provider
      value={{ language, setLanguage: languageStore.set, currency, setCurrency: currencyStore.set }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used within PreferencesProvider");
  return ctx;
}
