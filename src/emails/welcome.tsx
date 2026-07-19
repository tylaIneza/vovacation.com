// Plain-React email templates — swap in a renderer (e.g. react-email) and a
// transactional email provider once one is chosen; not wired to send yet.
interface WelcomeEmailProps {
  name: string;
}

export function WelcomeEmail({ name }: WelcomeEmailProps) {
  return (
    <div style={{ fontFamily: "sans-serif", color: "#1E293B", maxWidth: 480 }}>
      <h1 style={{ color: "#00A1DE" }}>Welcome to VOVACATION, {name}.</h1>
      <p>Your journey starts here — browse hotels, resorts, and homes worldwide.</p>
    </div>
  );
}
