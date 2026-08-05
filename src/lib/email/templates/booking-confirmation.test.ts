import { describe, expect, it } from "vitest";
import { bookingConfirmationEmail } from "./booking-confirmation";

describe("bookingConfirmationEmail", () => {
  const props = {
    guestName: "Amina",
    propertyName: "Lakeview Villa",
    roomName: "Deluxe Suite",
    bookingNumber: "VOV-20260803-ABC123",
    checkInDate: new Date(2026, 7, 10),
    checkOutDate: new Date(2026, 7, 13),
    totalAmount: 450,
    currency: "USD",
    confirmationUrl: "https://vovacation.com/booking/confirmation/abc123",
  };

  it("includes the booking details in both the HTML and plain-text bodies", () => {
    const { subject, html, text } = bookingConfirmationEmail(props);

    expect(subject).toContain("Lakeview Villa");
    expect(subject).toContain(props.bookingNumber);

    for (const body of [html, text]) {
      expect(body).toContain(props.guestName);
      expect(body).toContain(props.propertyName);
      expect(body).toContain(props.roomName);
      expect(body).toContain(props.bookingNumber);
      expect(body).toContain(props.confirmationUrl);
    }
  });

  it("renders a complete HTML document", () => {
    const { html } = bookingConfirmationEmail(props);
    expect(html).toContain("<!doctype html>");
    expect(html).toContain("</html>");
  });
});
