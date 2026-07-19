"use client";

import { useState } from "react";
import { MapPin, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

const FALLBACK_DESTINATIONS = [
  "Kigali, Rwanda",
  "Cape Town, South Africa",
  "Zanzibar, Tanzania",
  "Marrakech, Morocco",
  "Nairobi, Kenya",
  "Dubai, United Arab Emirates",
];

interface DestinationComboboxProps {
  value: string;
  onChange: (value: string) => void;
  destinations?: string[];
  className?: string;
}

export function DestinationCombobox({
  value,
  onChange,
  destinations = FALLBACK_DESTINATIONS,
  className,
}: DestinationComboboxProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm hover:bg-muted/60",
            className,
          )}
        >
          <MapPin className="h-4 w-4 shrink-0 text-primary" />
          <span className={cn("truncate", !value && "text-muted-foreground")}>
            {value || "Where are you going?"}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-0">
        <Command>
          <div className="flex items-center border-b border-border px-3">
            <Search className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
            <CommandInput placeholder="Search destinations..." className="border-0" />
          </div>
          <CommandList>
            <CommandEmpty>No destinations found.</CommandEmpty>
            <CommandGroup heading="Popular destinations">
              {destinations.map((destination) => (
                <CommandItem
                  key={destination}
                  value={destination}
                  onSelect={(selected) => {
                    onChange(selected);
                    setOpen(false);
                  }}
                >
                  <MapPin className="mr-2 h-4 w-4 text-muted-foreground" />
                  {destination}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
