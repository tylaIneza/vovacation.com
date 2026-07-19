interface BookingConfirmationEmailProps {
  guestName: string;
  bookingNumber: string;
  propertyName: string;
  dateRange: string;
  totalFormatted: string;
}

export function BookingConfirmationEmail({
  guestName,
  bookingNumber,
  propertyName,
  dateRange,
  totalFormatted,
}: BookingConfirmationEmailProps) {
  return (
    <div style={{ fontFamily: "sans-serif", color: "#1E293B", maxWidth: 480 }}>
      <h1 style={{ color: "#00A1DE" }}>You&apos;re booked, {guestName}.</h1>
      <p>
        Booking <strong>{bookingNumber}</strong> at <strong>{propertyName}</strong> is confirmed.
      </p>
      <p style={{ marginTop: 8 }}>
        {dateRange} · Total paid: {totalFormatted}
      </p>
    </div>
  );
}
