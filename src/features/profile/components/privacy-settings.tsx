"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { updateMarketingPreference, exportMyData, requestAccountDeletion } from "@/actions/privacy.actions";

function downloadJson(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function PrivacySettings({ initialMarketingOptIn }: { initialMarketingOptIn: boolean }) {
  const router = useRouter();
  const [marketingOptIn, setMarketingOptIn] = useState(initialMarketingOptIn);
  const [isPending, startTransition] = useTransition();
  const [isExporting, setIsExporting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  function handleMarketingToggle(checked: boolean) {
    setMarketingOptIn(checked);
    startTransition(async () => {
      const result = await updateMarketingPreference(checked);
      if (!result.success) {
        setMarketingOptIn(!checked);
        toast.error(result.error);
      }
    });
  }

  async function handleExport() {
    setIsExporting(true);
    const result = await exportMyData();
    setIsExporting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    downloadJson(result.data, `vovacation-data-export-${new Date().toISOString().slice(0, 10)}.json`);
    toast.success("Your data export has downloaded");
  }

  async function handleDelete() {
    setIsDeleting(true);
    const result = await requestAccountDeletion();
    setIsDeleting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Your account has been deleted");
    router.push("/");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
        <div className="space-y-0.5">
          <Label htmlFor="marketing-opt-in">Marketing emails</Label>
          <p className="text-sm text-muted-foreground">
            Receive occasional emails about deals, new destinations, and offers.
          </p>
        </div>
        <Switch
          id="marketing-opt-in"
          checked={marketingOptIn}
          disabled={isPending}
          onCheckedChange={handleMarketingToggle}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border p-4">
        <div className="space-y-0.5">
          <p className="text-sm font-medium">Export your data</p>
          <p className="text-sm text-muted-foreground">
            Download a copy of your profile, bookings, reviews, and other account data.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport} disabled={isExporting}>
          {isExporting ? <Loader2 className="size-4 animate-spin" /> : null}
          Export my data
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-destructive">Delete account</p>
          <p className="text-sm text-muted-foreground">
            Permanently anonymizes your account. This can&apos;t be undone.
          </p>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm" disabled={isDeleting}>
              {isDeleting ? <Loader2 className="size-4 animate-spin" /> : null}
              Delete account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                This removes your personal details and signs you out everywhere. Your booking and payment
                history is kept for legal and accounting purposes but is no longer linked to your name. You
                must cancel any upcoming bookings and unpublish any active listings first.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete}>Delete my account</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
