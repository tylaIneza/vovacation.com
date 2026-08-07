import { cached, CACHE_TTL_SECONDS } from "@/lib/cache";
import { logger } from "@/lib/logger";

/**
 * Frankfurter (frankfurter.dev) — free, no API key, rates sourced from the
 * European Central Bank's daily reference rates. Chosen over a paid
 * provider (Open Exchange Rates, Fixer, ...) since this app has no FX
 * budget/account today; the "no unnecessary dependencies" rule also rules
 * out an SDK for what's one GET request. Only covers ~30 major currencies
 * (not the ~150 in src/config/currencies.ts's full picker list) — callers
 * must handle a requested currency simply not being in the response.
 */
const FRANKFURTER_URL = "https://api.frankfurter.dev/v1/latest";

interface RateTable {
  base: string;
  date: string;
  rates: Record<string, number>;
}

async function fetchRates(base: string): Promise<RateTable | null> {
  try {
    const response = await fetch(`${FRANKFURTER_URL}?base=${encodeURIComponent(base)}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      logger.warn("exchange_rate.fetch_failed", { base, status: response.status });
      return null;
    }
    const data = (await response.json()) as { base: string; date: string; rates: Record<string, number> };
    return { base: data.base, date: data.date, rates: data.rates };
  } catch (error) {
    // Network failure, timeout, or Frankfurter itself down — never let a
    // display-only conversion feature break page rendering. Callers fall
    // back to showing the amount in its native currency, unconverted.
    logger.warn("exchange_rate.fetch_error", { base, error: error instanceof Error ? error.message : String(error) });
    return null;
  }
}

/**
 * Rates move once a day at most (ECB reference rates) — an hour of
 * staleness is irrelevant, so this reuses the same "long" tier the admin
 * analytics aggregates use. Not in CACHE_KEYS (src/lib/cache.ts) since
 * that object is fixed string keys and this one is parameterized by base
 * currency — every other cached() caller in this app has exactly one key.
 */
export async function getExchangeRates(base: string): Promise<RateTable | null> {
  return cached(`cache:exchange-rates:${base}`, CACHE_TTL_SECONDS.long, () => fetchRates(base));
}

/**
 * Returns null (not the original amount) when the target currency isn't
 * one Frankfurter covers, or the rate table couldn't be fetched at all —
 * forces callers to explicitly decide the fallback (always: display the
 * original, native-currency amount) rather than silently trusting a
 * same-value non-conversion.
 */
export async function convertAmount(amount: number, from: string, to: string): Promise<number | null> {
  if (from === to) return amount;
  const table = await getExchangeRates(from);
  const rate = table?.rates[to];
  if (rate == null) return null;
  return amount * rate;
}
