import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { formatCurrency } from "@/utils/currency";
import { siteConfig } from "@/config/site";
import type { BookingInvoiceData } from "@/services/invoice.service";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, color: "#1a1a1a", fontFamily: "Helvetica" },
  brand: { fontSize: 18, fontWeight: 700, color: "#0f6b4c" },
  tagline: { fontSize: 9, color: "#666666", marginTop: 2 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 },
  invoiceMeta: { alignItems: "flex-end" },
  invoiceTitle: { fontSize: 14, fontWeight: 700 },
  metaLine: { fontSize: 9, color: "#666666", marginTop: 2 },
  section: { marginBottom: 18 },
  sectionLabel: { fontSize: 9, color: "#888888", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 },
  bold: { fontWeight: 700 },
  itemBlock: { padding: 12, backgroundColor: "#f6f6f4", borderRadius: 4, marginBottom: 18 },
  itemTitle: { fontSize: 12, fontWeight: 700 },
  itemDetail: { fontSize: 9, color: "#555555", marginTop: 4 },
  table: { marginTop: 4 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: "#eeeeee" },
  rowLabel: { color: "#555555" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingTop: 8, marginTop: 4 },
  totalLabel: { fontSize: 12, fontWeight: 700 },
  totalValue: { fontSize: 12, fontWeight: 700 },
  footer: { position: "absolute", bottom: 40, left: 40, right: 40, fontSize: 8, color: "#999999", textAlign: "center" },
  note: { fontSize: 8, color: "#999999", marginTop: 2 },
});

const PAYMENT_STATUS_LABEL: Record<string, string> = {
  SUCCESS: "Paid",
  PENDING: "Pending",
  FAILED: "Failed",
  REFUNDED: "Refunded",
};

export function InvoiceDocument({ invoice }: { invoice: BookingInvoiceData }) {
  const totalCredits = invoice.credits.reduce((sum, c) => sum + c.amount, 0);
  const totalRefunded = invoice.refunds.reduce((sum, r) => sum + r.amount, 0);

  return (
    <Document title={`Invoice ${invoice.bookingNumber}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.brand}>{siteConfig.name}</Text>
            <Text style={styles.tagline}>{siteConfig.url}</Text>
          </View>
          <View style={styles.invoiceMeta}>
            <Text style={styles.invoiceTitle}>Invoice / Receipt</Text>
            <Text style={styles.metaLine}>Booking {invoice.bookingNumber}</Text>
            <Text style={styles.metaLine}>Issued {invoice.issuedAt.toDateString()}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Billed to</Text>
          <Text style={styles.bold}>{invoice.guestName}</Text>
          <Text>{invoice.guestEmail}</Text>
        </View>

        <View style={styles.itemBlock}>
          <Text style={styles.itemTitle}>{invoice.itemTitle}</Text>
          <Text style={styles.itemDetail}>{invoice.itemLocation}</Text>
          <Text style={styles.itemDetail}>{invoice.itemDateLine}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Summary</Text>
          <View style={styles.table}>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Booking total (taxes and fees included)</Text>
              <Text>{formatCurrency(invoice.totalAmount, invoice.currency)}</Text>
            </View>
            {invoice.credits.map((credit) => (
              <View style={styles.row} key={credit.label}>
                <Text style={styles.rowLabel}>{credit.label}</Text>
                <Text>-{formatCurrency(credit.amount, invoice.currency)}</Text>
              </View>
            ))}
          </View>

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>
              {invoice.amountCharged != null ? "Charged to payment method" : "Amount due"}
            </Text>
            <Text style={styles.totalValue}>
              {formatCurrency(invoice.amountCharged ?? Math.max(0, invoice.totalAmount - totalCredits), invoice.currency)}
            </Text>
          </View>
          {invoice.paymentProvider ? (
            <Text style={styles.note}>
              Payment method: {invoice.paymentProvider === "credit" ? "Gift card / loyalty credit" : invoice.paymentProvider}
              {invoice.paymentStatus ? ` · ${PAYMENT_STATUS_LABEL[invoice.paymentStatus] ?? invoice.paymentStatus}` : ""}
              {invoice.paidAt ? ` · ${invoice.paidAt.toDateString()}` : ""}
            </Text>
          ) : null}
        </View>

        {invoice.refunds.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Refunds</Text>
            {invoice.refunds.map((refund, i) => (
              <View style={styles.row} key={i}>
                <Text style={styles.rowLabel}>{refund.reason ?? "Refund"} · {refund.createdAt.toDateString()}</Text>
                <Text>-{formatCurrency(refund.amount, invoice.currency)}</Text>
              </View>
            ))}
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Net paid</Text>
              <Text style={styles.totalValue}>
                {formatCurrency(Math.max(0, (invoice.amountCharged ?? 0) - totalRefunded), invoice.currency)}
              </Text>
            </View>
          </View>
        ) : null}

        <Text style={styles.footer}>
          {siteConfig.name} · This receipt reflects the amount actually charged for this booking and is not a VAT invoice.
        </Text>
      </Page>
    </Document>
  );
}
