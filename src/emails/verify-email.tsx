interface VerifyEmailProps {
  verifyUrl: string;
}

export function VerifyEmail({ verifyUrl }: VerifyEmailProps) {
  return (
    <div style={{ fontFamily: "sans-serif", color: "#1E293B", maxWidth: 480 }}>
      <h1 style={{ color: "#00A1DE" }}>Verify your email</h1>
      <p>Confirm your address to activate your VOVACATION account.</p>
      <a
        href={verifyUrl}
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
        Verify email
      </a>
    </div>
  );
}
