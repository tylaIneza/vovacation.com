import { NextResponse } from "next/server";
import { runFraudScan } from "@/services/admin/fraud.service";
import { logger } from "@/lib/logger";

/**
 * Same external-scheduling story as /api/cron/booking-lifecycle — nothing
 * in this app triggers this on its own. A daily run is enough for the
 * time-window heuristics runFraudScan() uses (see fraud.service.ts).
 *
 *   0 7 * * * curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://your-domain/api/cron/fraud-scan
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: "Cron not configured" }, { status: 501 });
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await runFraudScan();
  logger.info("cron.fraud_scan.run", result);

  return NextResponse.json(result);
}
