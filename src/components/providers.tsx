"use client";

import { SessionProvider } from "next-auth/react";
import { Toaster } from "@/components/ui/sonner";
import { PreferencesProvider } from "@/components/providers/preferences-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <PreferencesProvider>
        {children}
        <Toaster position="top-center" richColors />
      </PreferencesProvider>
    </SessionProvider>
  );
}
