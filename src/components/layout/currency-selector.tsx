"use client";

import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

// Visual currency switcher — live FX conversion is a later phase.
export function CurrencySelector({ transparent = false }: { transparent?: boolean }) {
  const [currency, setCurrency] = useState<string>(siteConfig.currencies[0]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn("px-2", transparent && "text-white hover:bg-white/10 hover:text-white")}
        >
          {currency}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {siteConfig.currencies.map((option) => (
          <DropdownMenuItem key={option} onSelect={() => setCurrency(option)}>
            {option}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
