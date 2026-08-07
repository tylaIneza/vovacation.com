"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DownloadInvoiceButton({ href }: { href: string }) {
  return (
    <Button variant="outline" className="gap-2 print:hidden" asChild>
      <a href={href} download>
        <Download className="h-4 w-4" />
        Download invoice
      </a>
    </Button>
  );
}
