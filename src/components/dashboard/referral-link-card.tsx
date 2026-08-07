"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function ReferralLinkCard({ referralCode, referralUrl }: { referralCode: string; referralUrl: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(referralUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <p id="referral-link-label" className="text-sm font-medium">
        Your referral link
      </p>
      <div className="mt-2 flex gap-2">
        <Input
          value={referralUrl}
          readOnly
          onFocus={(e) => e.currentTarget.select()}
          aria-labelledby="referral-link-label"
          className="font-mono text-sm"
        />
        <Button type="button" variant="outline" className="shrink-0 gap-1.5" onClick={handleCopy}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Or share your code directly: <span className="font-mono font-medium text-foreground">{referralCode}</span>
      </p>
    </div>
  );
}
