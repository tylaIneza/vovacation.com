"use client";

import { useMemo, useState } from "react";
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
  POPULAR_CURRENCY_CODES,
  getAllCurrencyCodes,
  getCurrencyName,
  getCurrencySymbol,
} from "@/config/currencies";
import { cn } from "@/lib/utils";

export function CurrencySelector({ transparent = false }: { transparent?: boolean }) {
  const { currency, setCurrency } = usePreferences();
  const [open, setOpen] = useState(false);

  const otherCurrencyCodes = useMemo(() => {
    const all = getAllCurrencyCodes();
    return all.filter((code) => !POPULAR_CURRENCY_CODES.includes(code)).sort();
  }, []);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "px-2 font-bold",
            transparent &&
              "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] hover:bg-white/10 hover:text-white",
          )}
        >
          {currency}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0">
        <Command>
          <CommandInput placeholder="Search currencies..." />
          <CommandList>
            <CommandEmpty>No currencies found.</CommandEmpty>
            <CommandGroup heading="Popular">
              {POPULAR_CURRENCY_CODES.map((code) => (
                <CommandItem
                  key={code}
                  value={`${code} ${getCurrencyName(code)}`}
                  data-checked={code === currency}
                  onSelect={() => {
                    setCurrency(code);
                    setOpen(false);
                  }}
                >
                  <span className="w-8 shrink-0 text-muted-foreground">{getCurrencySymbol(code)}</span>
                  <span>{getCurrencyName(code)}</span>
                  <span className="ml-auto text-xs uppercase text-muted-foreground">{code}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="All currencies">
              {otherCurrencyCodes.map((code) => (
                <CommandItem
                  key={code}
                  value={`${code} ${getCurrencyName(code)}`}
                  data-checked={code === currency}
                  onSelect={() => {
                    setCurrency(code);
                    setOpen(false);
                  }}
                >
                  <span className="w-8 shrink-0 text-muted-foreground">{getCurrencySymbol(code)}</span>
                  <span>{getCurrencyName(code)}</span>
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
