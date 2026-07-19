import type { Metadata } from "next";
import { CheckCircle2, XCircle } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Verification" };
export const dynamic = "force-dynamic";

function Row({ label, done }: { label: string; done: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border p-3">
      {done ? (
        <CheckCircle2 className="h-5 w-5 text-green-600" />
      ) : (
        <XCircle className="h-5 w-5 text-muted-foreground" />
      )}
      <span className="text-sm">{label}</span>
    </div>
  );
}

export default async function PartnerVerificationPage() {
  const session = await auth();
  const user = await prisma.user.findUnique({ where: { id: session!.user.id } });

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Verification</h1>
        <p className="text-sm text-muted-foreground">
          Complete these so your properties can be reviewed and go live.
        </p>
      </div>

      <div className="space-y-2">
        <Row label="Email verified" done={Boolean(user?.emailVerified)} />
        <Row label="Phone number on file" done={Boolean(user?.phone)} />
        <Row label="Country on file" done={Boolean(user?.countryId)} />
        <Row label="Business name (optional)" done={Boolean(user?.businessName)} />
      </div>

      {!user?.emailVerified ? (
        <p className="text-sm text-muted-foreground">
          Check your inbox for the verification link sent when you registered.
        </p>
      ) : null}
    </div>
  );
}
