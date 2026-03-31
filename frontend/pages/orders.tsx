import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { beatsApi, Order } from "../lib/api";
import { isLoggedIn } from "../lib/auth";

const STATUS_COLORS: Record<Order["status"], string> = {
  paid: "#4ade80",
  pending: "#facc15",
  failed: "#f87171",
  refunded: "#94a3b8",
};

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<number | null>(null);
  const [downloadErrors, setDownloadErrors] = useState<Record<number, string>>({});

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace("/login?next=/orders");
      return;
    }
    beatsApi
      .listOrders()
      .then((res) => setOrders(res.results))
      .catch(() => setError("Failed to load orders."))
      .finally(() => setLoading(false));
  }, [router]);

  const handleDownload = useCallback(async (order: Order) => {
    setDownloading(order.id);
    setDownloadErrors((prev) => ({ ...prev, [order.id]: "" }));
    try {
      const result = await beatsApi.downloadBeat(order.beat);
      window.open(result.download_url, "_blank", "noopener,noreferrer");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Download failed.";
      setDownloadErrors((prev) => ({ ...prev, [order.id]: msg }));
    } finally {
      setDownloading(null);
    }
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #050816 0%, #111827 100%)",
        color: "#f9fafb",
        fontFamily: "Inter, Arial, sans-serif",
        padding: "2rem",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          maxWidth: 900,
          margin: "0 auto 2rem",
        }}
      >
        <Link href="/" style={{ color: "#60a5fa", textDecoration: "none", fontWeight: 700 }}>
          Mitchell Beats
        </Link>
        <Link href="/beats" style={{ color: "#94a3b8", textDecoration: "none", fontSize: "0.875rem" }}>
          ← Browse beats
        </Link>
      </header>

      <main style={{ maxWidth: 900, margin: "0 auto" }}>
        <h1 style={{ fontSize: "1.75rem", marginBottom: "1.5rem" }}>My Orders</h1>

        {loading && <p style={{ color: "#94a3b8" }}>Loading orders…</p>}
        {error && <p style={{ color: "#f87171" }}>{error}</p>}
        {!loading && !error && orders.length === 0 && (
          <p style={{ color: "#94a3b8" }}>
            No orders yet.{" "}
            <Link href="/beats" style={{ color: "#60a5fa" }}>
              Browse beats to get started.
            </Link>
          </p>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {orders.map((order) => (
            <div
              key={order.id}
              style={{
                background: "#1e293b",
                borderRadius: 10,
                padding: "1.25rem 1.5rem",
                display: "flex",
                alignItems: "center",
                gap: 20,
                flexWrap: "wrap",
              }}
            >
              {/* Status badge */}
              <span
                style={{
                  padding: "3px 10px",
                  borderRadius: 20,
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  background: STATUS_COLORS[order.status] + "22",
                  color: STATUS_COLORS[order.status],
                  border: `1px solid ${STATUS_COLORS[order.status]}44`,
                  flexShrink: 0,
                }}
              >
                {order.status.toUpperCase()}
              </span>

              {/* Details */}
              <div style={{ flex: 1, minWidth: 160 }}>
                <p style={{ margin: 0, fontWeight: 600, color: "#f1f5f9" }}>
                  Beat #{order.beat}
                </p>
                <p style={{ margin: 0, fontSize: "0.8125rem", color: "#64748b" }}>
                  License #{order.license} &middot; ${order.amount}{" "}
                  {order.currency.toUpperCase()} &middot; Order #{order.id}
                </p>
              </div>

              {/* Date */}
              <span style={{ fontSize: "0.8125rem", color: "#64748b", flexShrink: 0 }}>
                {order.paid_at
                  ? new Date(order.paid_at).toLocaleDateString()
                  : new Date(order.created_at).toLocaleDateString()}
              </span>

              {/* Download */}
              {order.status === "paid" && (
                <div style={{ flexShrink: 0 }}>
                  <button
                    onClick={() => handleDownload(order)}
                    disabled={downloading === order.id}
                    style={{
                      padding: "6px 16px",
                      borderRadius: 6,
                      border: "1px solid #3b82f6",
                      background: "transparent",
                      color: "#60a5fa",
                      cursor: downloading === order.id ? "not-allowed" : "pointer",
                      fontSize: "0.8125rem",
                      fontWeight: 600,
                    }}
                  >
                    {downloading === order.id ? "…" : "⬇ Download"}
                  </button>
                  {downloadErrors[order.id] && (
                    <p style={{ margin: "4px 0 0", fontSize: "0.75rem", color: "#f87171" }}>
                      {downloadErrors[order.id]}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
