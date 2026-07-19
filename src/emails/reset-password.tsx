interface ResetPasswordEmailProps {
  resetUrl: string;
}

export function ResetPasswordEmail({ resetUrl }: ResetPasswordEmailProps) {
  return (
    <div style={{ fontFamily: "sans-serif", color: "#1E293B", maxWidth: 480 }}>
      <h1 style={{ color: "#00A1DE" }}>Reset your password</h1>
      <p>We received a request to reset your VOVACATION password. This link expires in 1 hour.</p>
      <a
        href={resetUrl}
        style={{
          display: "inline-block",
          marginTop: 16,
          padding: "12px 20px",
          borderRadius: 8,
          background: "#00A1DE",
          color: "#FFFFFF",
          textDecoration: "none",
        }}
      >
        Reset password
      </a>
      <p style={{ marginTop: 16, fontSize: 13, color: "#64748B" }}>
        If you didn&apos;t request this, you can safely ignore this email.
      </p>
    </div>
  );
}
