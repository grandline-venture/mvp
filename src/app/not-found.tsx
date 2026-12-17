import Link from "next/link";

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#05070B",
        color: "#E2E8F0",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "32px 20px",
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: 520,
          width: "100%",
          background: "#0B101D",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          borderRadius: 16,
          padding: "40px 32px",
          textAlign: "center",
          boxShadow: "0 24px 64px rgba(0, 0, 0, 0.55)",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "4px 12px",
            borderRadius: 999,
            background: "rgba(37, 99, 235, 0.14)",
            border: "1px solid rgba(96, 165, 250, 0.35)",
            color: "#60A5FA",
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.08em",
            fontFamily: "'JetBrains Mono', monospace",
            marginBottom: 18,
          }}
        >
          HTTP 404 · ROUTE NOT FOUND
        </div>

        <h1
          style={{
            fontSize: 28,
            fontWeight: 800,
            color: "#F8FAFC",
            margin: "0 0 12px",
            letterSpacing: "-0.02em",
          }}
        >
          GRANDLINE CAPITAL
        </h1>

        <p
          style={{
            fontSize: 14.5,
            lineHeight: 1.6,
            color: "#94A3B8",
            margin: "0 0 28px",
          }}
        >
          The requested terminal route or market desk does not exist. Return to the main institutional platform to access live market telemetry and execution desks.
        </p>

        <Link
          href="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            background: "linear-gradient(135deg, #2563EB, #1D4ED8)",
            color: "#F8FAFC",
            textDecoration: "none",
            fontWeight: 600,
            fontSize: 14,
            padding: "12px 24px",
            borderRadius: 10,
            boxShadow: "0 8px 24px rgba(37, 99, 235, 0.3)",
          }}
        >
          Return to Grandline Home
        </Link>
      </div>
    </main>
  );
}
