import Link from "next/link";
import { useRouter } from "next/router";

/**
 * /checkout/cancel
 *
 * Stripe redirects here when the user cancels or closes the checkout page.
 * The pending Order record on the server will be marked `failed` once
 * the `checkout.session.expired` webhook fires (within ~30 min).
 */
export default function CheckoutCancelPage() {
  const { query } = useRouter();
  const beatId = query.beat_id as string | undefined;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #050816 0%, #111827 100%)",
        color: "#f9fafb",
        fontFamily: "Inter, Arial, sans-serif",
        display: "grid",
        placeItems: "center",
        padding: "2rem",
      }}
    >
      <div
        style={{
          maxWidth: 480,
          width: "100%",
          background: "#1e293b",
          borderRadius: 16,
          padding: "2.5rem",
          textAlign: "center",
          boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)",
        }}
      >
        <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>😕</div>

        <h1 style={{ fontSize: "1.75rem", marginBottom: "0.5rem", color: "#f1f5f9" }}>
          Payment Cancelled
        </h1>
        <p style={{ color: "#94a3b8", marginBottom: "2rem" }}>
          No charge was made. You can go back and try again anytime.
        </p>

        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
          {beatId ? (
            <Link
              href="/beats"
              style={{
                background: "#3b82f6",
                color: "#fff",
                padding: "10px 20px",
                borderRadius: 8,
                textDecoration: "none",
                fontWeight: 600,
                fontSize: "0.9375rem",
              }}
            >
              Try Again
            </Link>
          ) : null}
          <Link
            href="/beats"
            style={{
              color: "#94a3b8",
              textDecoration: "none",
              padding: "10px 20px",
              border: "1px solid #334155",
              borderRadius: 8,
              fontSize: "0.9375rem",
            }}
          >
            Browse Beats
          </Link>
        </div>
      </div>
    </div>
  );
}
