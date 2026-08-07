import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { auth } from "@/lib/auth";
import { getExperienceBookingInvoice } from "@/services/invoice.service";
import { InvoiceDocument } from "@/lib/pdf/invoice-document";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { id } = await params;
  const isAdmin = session.user.role === "ADMIN" || session.user.role === "SUPER_ADMIN";
  const invoice = await getExperienceBookingInvoice(id, session.user.id, isAdmin);
  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  // See the identical comment in app/api/bookings/[id]/invoice/route.ts —
  // called directly as a function, not via createElement/JSX.
  const pdfBuffer = await renderToBuffer(InvoiceDocument({ invoice }));

  return new NextResponse(new Uint8Array(pdfBuffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="invoice-${invoice.bookingNumber}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
