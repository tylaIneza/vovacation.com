"use client";

import { useState } from "react";
import { Globe } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { usePreferences } from "@/components/providers/preferences-provider";
import {
  LANGUAGE_CODES,
  POPULAR_LANGUAGE_CODES,
  getLanguageName,
  getLanguageNativeName,
} from "@/config/languages";
import { cn } from "@/lib/utils";

const OTHER_LANGUAGE_CODES = LANGUAGE_CODES.filter(
  (code) => !POPULAR_LANGUAGE_CODES.includes(code),
);

export function LanguageSelector({ transparent = false }: { transparent?: boolean }) {
  const { language, setLanguage } = usePreferences();
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "gap-1.5 px-2 font-bold",
            transparent &&
              "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] hover:bg-white/10 hover:text-white",
          )}
        >
          <Globe className="h-4 w-4" />
          {language.toUpperCase()}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0">
        <Command>
          <CommandInput placeholder="Search languages..." />
          <CommandList>
            <CommandEmpty>No languages found.</CommandEmpty>
            <CommandGroup heading="Popular">
              {POPULAR_LANGUAGE_CODES.map((code) => (
                <CommandItem
                  key={code}
                  value={`${code} ${getLanguageName(code)} ${getLanguageNativeName(code)}`}
                  data-checked={code === language}
                  onSelect={() => {
                    setLanguage(code);
                    setOpen(false);
                  }}
                >
                  <span>{getLanguageNativeName(code)}</span>
                  <span className="ml-2 text-xs text-muted-foreground">{getLanguageName(code)}</span>
                  <span className="ml-auto text-xs uppercase text-muted-foreground">{code}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="All languages">
              {OTHER_LANGUAGE_CODES.map((code) => (
                <CommandItem
                  key={code}
                  value={`${code} ${getLanguageName(code)} ${getLanguageNativeName(code)}`}
                  data-checked={code === language}
                  onSelect={() => {
                    setLanguage(code);
                    setOpen(false);
                  }}
                >
                  <span>{getLanguageNativeName(code)}</span>
                  <span className="ml-2 text-xs text-muted-foreground">{getLanguageName(code)}</span>
                  <span className="ml-auto text-xs uppercase text-muted-foreground">{code}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
