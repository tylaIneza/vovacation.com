"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, ScanSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { runFraudScanAction } from "@/actions/admin/fraud.actions";

export function RunFraudScanButton() {
  const router = useRouter();
  const [running, setRunning] = useState(false);

  async function run() {
    setRunning(true);
    const result = await runFraudScanAction();
    setRunning(false);

    if (result.totalFlagsCreated > 0) {
      toast.warning(`${result.totalFlagsCreated} new flag${result.totalFlagsCreated === 1 ? "" : "s"} created`);
    } else {
      toast.success("No new fraud signals found");
    }
    router.refresh();
  }

  return (
    <Button variant="outline" className="gap-2" onClick={run} disabled={running}>
      {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanSearch className="h-4 w-4" />}
      {running ? "Scanning…" : "Run scan now"}
    </Button>
  );
}
