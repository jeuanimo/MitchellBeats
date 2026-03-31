import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { beatsApi, DownloadResponse, LicenseTier } from "../../lib/api";
import { isLoggedIn } from "../../lib/auth";

/**
 * /checkout/success
 *
 * Stripe redirects here after a completed Checkout Session.
 * Query params (set in success_url):
 *   - session_id  — Stripe session ID (for display only; trust is on the server)
 *   - beat_id     — Beat that was purchased
 *   - license_tier — License tier purchased
 */
export default function CheckoutSuccessPage() {
  const router = useRouter();
  const { beat_id, license_tier, session_id } = router.query;

  const [downloading, setDownloading] = useState(false);
  const [downloadResult, setDownloadResult] = useState<DownloadResponse | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  // Redirect unauthenticated users to login
  useEffect(() => {
    if (router.isReady && !isLoggedIn()) {
      router.replace("/login?next=/beats");
    }
  }, [router]);

  const handleDownload = async () => {
    if (!beat_id) return;
    setDownloading(true);
    setDownloadError(null);

    try {
      const result = await beatsApi.downloadBeat(
        Number(beat_id),
        license_tier as LicenseTier | undefined
      );
      setDownloadResult(result);

      // Open the signed URL in a new tab so the download starts immediately
      window.open(result.download_url, "_blank", "noopener,noreferrer");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Download failed. Please try again.";
      setDownloadError(msg);
    } finally {
      setDownloading(false);
    }
  };

  const tierLabel =
    license_tier
      ? (license_tier as string).charAt(0).toUpperCase() +
        (license_tier as string).slice(1)
      : "—";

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
          maxWidth: 520,
          width: "100%",
          background: "#1e293b",
          borderRadius: 16,
          padding: "2.5rem",
          textAlign: "center",
          boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)",
        }}
      >
        {/* Success icon */}
        <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🎉</div>

        <h1 style={{ fontSize: "1.75rem", marginBottom: "0.5rem", color: "#4ade80" }}>
          Purchase Complete!
        </h1>
        <p style={{ color: "#94a3b8", marginBottom: "2rem" }}>
          You&apos;ve unlocked the{" "}
          <strong style={{ color: "#f1f5f9" }}>{tierLabel}</strong> license.
          {session_id && (
            <span style={{ display: "block", fontSize: "0.75rem", marginTop: 6 }}>
              Session: <code style={{ color: "#64748b" }}>{session_id}</code>
            </span>
          )}
        </p>

        {/* Download button */}
        <button
          onClick={handleDownload}
          disabled={downloading || !!downloadResult}
          style={{
            width: "100%",
            padding: "0.875rem",
            borderRadius: 8,
            border: "none",
            background:
              downloadResult ? "#166534" : downloading ? "#1d4ed8" : "#3b82f6",
            color: "#fff",
            fontSize: "1rem",
            fontWeight: 700,
            cursor: downloading || downloadResult ? "not-allowed" : "pointer",
            marginBottom: "1rem",
            transition: "background 0.2s",
          }}
        >
          {downloadResult
            ? "✓ Download started"
            : downloading
            ? "Preparing download…"
            : "⬇ Download Beat"}
        </button>

        {downloadError && (
          <p style={{ color: "#f87171", fontSize: "0.875rem", marginBottom: "1rem" }}>
            {downloadError}
          </p>
        )}

        {downloadResult && (
          <p style={{ color: "#86efac", fontSize: "0.875rem", marginBottom: "1rem" }}>
            Your file opened in a new tab. If it didn&apos;t,{" "}
            <a
              href={downloadResult.download_url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#60a5fa" }}
            >
              click here
            </a>
            .
          </p>
        )}

        {/* Navigation */}
        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
          <Link
            href="/beats"
            style={{
              color: "#94a3b8",
              textDecoration: "none",
              fontSize: "0.875rem",
              padding: "8px 16px",
              border: "1px solid #334155",
              borderRadius: 6,
            }}
          >
            Browse more beats
          </Link>
          <Link
            href="/orders"
            style={{
              color: "#94a3b8",
              textDecoration: "none",
              fontSize: "0.875rem",
              padding: "8px 16px",
              border: "1px solid #334155",
              borderRadius: 6,
            }}
          >
            My orders
          </Link>
        </div>
      </div>
    </div>
  );
}
