"use client";

import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { ChevronDown, Loader2, MapPin, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { createCity } from "@/actions/city.actions";
import type { City as PrismaCity } from "@prisma/client";

interface City {
  id: string;
  name: string;
}

interface CityComboboxProps {
  cities: City[];
  countryId?: string;
  value?: string;
  onChange: (cityId: string) => void;
  onCityCreated: (city: PrismaCity) => void;
  error?: string;
  id?: string;
}

export function CityCombobox({
  cities,
  countryId,
  value,
  onChange,
  onCityCreated,
  error,
  id,
}: CityComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [isPending, startTransition] = useTransition();
  const listboxId = useId();

  const selected = cities.find((city) => city.id === value);
  const trimmedSearch = search.trim();
  const matches = cities.filter((city) => city.name.toLowerCase().includes(trimmedSearch.toLowerCase()));
  const hasExactMatch = cities.some((city) => city.name.toLowerCase() === trimmedSearch.toLowerCase());

  function handleCreate() {
    if (!countryId || !trimmedSearch) return;
    startTransition(async () => {
      const result = await createCity(countryId, trimmedSearch);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      onCityCreated(result.city);
      onChange(result.city.id);
      setSearch("");
      setOpen(false);
    });
  }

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
            disabled={!countryId}
            className={cn(
              "flex h-8 w-full items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
              error && "border-destructive",
            )}
          >
            <span className={cn("truncate", !selected && "text-muted-foreground")}>
              {selected ? selected.name : countryId ? "Select city" : "Select a country first"}
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent id={listboxId} className="w-72 p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput placeholder="Search or add a city…" value={search} onValueChange={setSearch} />
            <CommandList>
              <CommandGroup>
                {matches.map((city) => (
                  <CommandItem
                    key={city.id}
                    value={city.id}
                    data-checked={city.id === value}
                    onSelect={() => {
                      onChange(city.id);
                      setSearch("");
                      setOpen(false);
                    }}
                  >
                    <MapPin className="mr-1 h-3.5 w-3.5 text-muted-foreground" />
                    {city.name}
                  </CommandItem>
                ))}
                {trimmedSearch && !hasExactMatch ? (
                  <CommandItem
                    value={`__create__${trimmedSearch}`}
                    disabled={isPending}
                    onSelect={handleCreate}
                  >
                    {isPending ? (
                      <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="mr-1 h-3.5 w-3.5" />
                    )}
                    Add &ldquo;{trimmedSearch}&rdquo;
                  </CommandItem>
                ) : null}
                {matches.length === 0 && !trimmedSearch ? (
                  <p className="px-2 py-3 text-center text-sm text-muted-foreground">
                    No cities yet — type a name to add one.
                  </p>
                ) : null}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
