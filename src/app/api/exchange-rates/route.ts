import { NextResponse } from "next/server";
import { getExchangeRates } from "@/lib/currency/exchange-rate";
import { getAllCurrencyCodes } from "@/config/currencies";

/**
 * Public, unauthenticated, read-only — exposes nothing beyond what
 * Frankfurter itself already serves publicly. Exists because the
 * currency-selector's chosen display currency lives in localStorage
 * (src/components/providers/preferences-provider.tsx), which Server
 * Components can't read; ConvertedPrice (src/components/shared/converted-price.tsx)
 * calls this from the client instead. Response is cheap to compute —
 * getExchangeRates itself is cached server-side (Section 11's cache
 * layer), so this route rarely does a real network call.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const base = searchParams.get("base") ?? "USD";

  if (!getAllCurrencyCodes().includes(base)) {
    return NextResponse.json({ error: "Unknown base currency" }, { status: 400 });
  }

  const table = await getExchangeRates(base);
  if (!table) {
    return NextResponse.json({ error: "Exchange rates unavailable" }, { status: 502 });
  }

  return NextResponse.json(table, {
    headers: { "Cache-Control": "public, max-age=3600" },
  });
}
