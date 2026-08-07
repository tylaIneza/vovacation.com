"use client";

import { useEffect, useState } from "react";
import { usePreferences } from "@/components/providers/preferences-provider";
import { formatCurrency } from "@/utils/currency";

/**
 * Module-level, shared across every ConvertedPrice instance on the page —
 * a search results grid renders dozens of these, and without this they'd
 * each independently fetch /api/exchange-rates. Keyed by native (from)
 * currency, not the display currency, since almost every price on this
 * site is stored in USD (Property/Room/Deal/Experience's schema default)
 * — in practice this collapses to one shared fetch per page. The route
 * itself is also cached server-side (see src/lib/currency/exchange-rate.ts),
 * so this is a cheap, non-authoritative convenience cache on top of an
 * already-cheap endpoint, not a second source of truth.
 */
const rateRequests = new Map<string, Promise<Record<string, number> | null>>();

function fetchRates(base: string): Promise<Record<string, number> | null> {
  const existing = rateRequests.get(base);
  if (existing) return existing;

  const request = fetch(`/api/exchange-rates?base=${encodeURIComponent(base)}`)
    .then((res) => (res.ok ? res.json() : null))
    .then((data: { rates: Record<string, number> } | null) => data?.rates ?? null)
    .catch(() => null);

  rateRequests.set(base, request);
  return request;
}

interface ConvertedPriceProps {
  amount: number;
  currency: string;
  className?: string;
}

/**
 * Displays `amount`/`currency` (a property/room's actual stored price) in
 * the guest's selected display currency (usePreferences, see
 * currency-selector.tsx) when a real conversion rate is available,
 * prefixed with "≈" to make clear it's an estimate — the guest is always
 * actually charged in the native currency at checkout (see
 * checkout-form.tsx / experience-checkout-form.tsx, deliberately NOT
 * wired to this component). Falls back to the plain native-currency
 * amount instantly (no loading state) whenever the preference matches the
 * native currency already, the rate table doesn't cover the target
 * currency, or the fetch fails — never blocks or reflows the price that
 * was already correct.
 */
export function ConvertedPrice({ amount, currency, className }: ConvertedPriceProps) {
  const { currency: displayCurrency } = usePreferences();
  const [converted, setConverted] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function sync() {
      if (displayCurrency === currency) {
        if (!cancelled) setConverted(null);
        return;
      }
      const rates = await fetchRates(currency);
      const rate = rates?.[displayCurrency];
      if (!cancelled) setConverted(rate != null ? amount * rate : null);
    }

    sync();
    return () => {
      cancelled = true;
    };
  }, [amount, currency, displayCurrency]);

  if (converted == null) {
    return <span className={className}>{formatCurrency(amount, currency)}</span>;
  }

  return (
    <span className={className} title={`${formatCurrency(amount, currency)} — charged in ${currency} at checkout`}>
      ≈ {formatCurrency(converted, displayCurrency)}
    </span>
  );
}
