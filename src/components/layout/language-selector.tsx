"use client";

import { useState } from "react";
import { Globe } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

// Visual language switcher — full i18n routing is a later phase.
type Language = (typeof siteConfig.languages)[number];

export function LanguageSelector({ transparent = false }: { transparent?: boolean }) {
  const [language, setLanguage] = useState<Language>(siteConfig.languages[0]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn("gap-1.5 px-2", transparent && "text-white hover:bg-white/10 hover:text-white")}
        >
          <Globe className="h-4 w-4" />
          {language.code.toUpperCase()}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {siteConfig.languages.map((option) => (
          <DropdownMenuItem key={option.code} onSelect={() => setLanguage(option)}>
            {option.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
