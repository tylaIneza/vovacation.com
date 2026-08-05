"use client";

import { useId, useState } from "react";
import { ChevronDown, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

interface Country {
  id: string;
  name: string;
  flag: string | null;
}

interface CountryComboboxProps {
  countries: Country[];
  value?: string;
  onChange: (value: string) => void;
  error?: string;
  id?: string;
}

export function CountryCombobox({ countries, value, onChange, error, id }: CountryComboboxProps) {
  const [open, setOpen] = useState(false);
  const listboxId = useId();
  const selected = countries.find((country) => country.id === value);

  return (
    <div className="space-y-1.5">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            className={cn(
              "relative flex h-14 w-full items-center rounded-2xl border bg-white/70 pt-4 pr-9 pb-1 pl-10 text-left text-base outline-none transition-all duration-200",
              "border-border/80 hover:bg-white focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10",
              error && "border-destructive focus:border-destructive focus:ring-destructive/15",
              open && "border-primary bg-white ring-4 ring-primary/10",
            )}
          >
            <Globe className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <span className="pointer-events-none absolute top-2.5 left-10 text-xs font-medium text-muted-foreground">
              Country
            </span>
            <span className={cn("truncate", !selected && "text-muted-foreground")}>
              {selected ? `${selected.flag ? `${selected.flag} ` : ""}${selected.name}` : "Select country"}
            </span>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent id={listboxId} className="w-80 p-0" align="start">
          <Command>
            <CommandInput placeholder="Search countries…" />
            <CommandList>
              <CommandEmpty>No country found.</CommandEmpty>
              <CommandGroup>
                {countries.map((country) => (
                  <CommandItem
                    key={country.id}
                    value={country.name}
                    data-checked={country.id === value}
                    onSelect={() => {
                      onChange(country.id);
                      setOpen(false);
                    }}
                  >
                    {country.flag ? `${country.flag} ` : ""}
                    {country.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {error ? <p className="pl-1 text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
