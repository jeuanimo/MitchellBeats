import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { beatsApi, Beat, License, LicenseTier } from "../../lib/api";
import { isLoggedIn } from "../../lib/auth";

const TIER_LABELS: Record<LicenseTier, string> = {
  basic: "Basic",
  premium: "Premium",
  exclusive: "Exclusive",
};

const TIER_COLORS: Record<LicenseTier, string> = {
  basic: "#3b82f6",
  premium: "#8b5cf6",
  exclusive: "#f59e0b",
};

// ---------------------------------------------------------------------------
// Helper: build the success / cancel URLs for a given beat + tier
// ---------------------------------------------------------------------------
function buildCheckoutUrls(beatId: number, tier: LicenseTier) {
  const base = typeof window !== "undefined" ? window.location.origin : "";
  return {
    success_url: `${base}/checkout/success?beat_id=${beatId}&license_tier=${tier}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/checkout/cancel?beat_id=${beatId}`,
  };
}

// ---------------------------------------------------------------------------
// Sub-component: one beat card
// ---------------------------------------------------------------------------
interface BeatCardProps {
  beat: Beat;
}

function BeatCard({ beat }: BeatCardProps) {
  const router = useRouter();
  const [licenses, setLicenses] = useState<License[]>([]);
  const [loading, setLoading] = useState(false);
  const [purchasing, setPurchasing] = useState<LicenseTier | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    beatsApi
      .getLicenses(beat.id)
      .then((res) => setLicenses(res.results))
      .catch(() => {});
  }, [beat.id]);

  const handleBuy = useCallback(
    async (tier: LicenseTier) => {
      if (!isLoggedIn()) {
        router.push(`/login?next=/beats`);
        return;
      }

      setError(null);
      setPurchasing(tier);

      try {
        const { success_url, cancel_url } = buildCheckoutUrls(beat.id, tier);
        const session = await beatsApi.createCheckoutSession({
          beat_id: beat.id,
          license_tier: tier,
          success_url,
          cancel_url,
        });
        // Redirect to Stripe-hosted checkout
        window.location.href = session.checkout_url;
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to start checkout";
        setError(msg);
        setPurchasing(null);
      }
    },
    [beat.id, router]
  );

  return (
    <article
      style={{
        background: "#1e293b",
        borderRadius: 12,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Cover art */}
      {beat.cover_art_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={beat.cover_art_url}
          alt={`${beat.title} cover`}
          style={{ width: "100%", height: 180, objectFit: "cover" }}
        />
      ) : (
        <div
          style={{
            width: "100%",
            height: 180,
            background: "linear-gradient(135deg, #1d4ed8 0%, #7c3aed 100%)",
            display: "grid",
            placeItems: "center",
            fontSize: "2.5rem",
          }}
        >
          🎵
        </div>
      )}

      <div style={{ padding: "1rem", flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: "1.125rem", color: "#f1f5f9" }}>{beat.title}</h2>
        <p style={{ margin: 0, fontSize: "0.8125rem", color: "#94a3b8" }}>
          {beat.owner_username} &middot; {beat.genre} &middot; {beat.bpm} BPM &middot;{" "}
          {beat.musical_key}
        </p>

        {error && (
          <p style={{ margin: 0, fontSize: "0.8125rem", color: "#f87171" }}>{error}</p>
        )}

        {/* License tier buttons */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: "auto", paddingTop: 12 }}>
          {licenses.length === 0 && (
            <span style={{ fontSize: "0.8125rem", color: "#64748b" }}>No licenses available</span>
          )}
          {licenses.map((lic) => {
            const tier = lic.tier as LicenseTier;
            const isBuying = purchasing === tier;
            return (
              <button
                key={lic.id}
                onClick={() => handleBuy(tier)}
                disabled={!!purchasing || loading}
                style={{
                  padding: "6px 14px",
                  borderRadius: 6,
                  border: `1px solid ${TIER_COLORS[tier]}`,
                  background: isBuying ? TIER_COLORS[tier] : "transparent",
                  color: isBuying ? "#fff" : TIER_COLORS[tier],
                  cursor: purchasing ? "not-allowed" : "pointer",
                  fontSize: "0.8125rem",
                  fontWeight: 600,
                  transition: "background 0.15s, color 0.15s",
                }}
              >
                {isBuying ? "Redirecting…" : `${TIER_LABELS[tier]} — $${lic.price}`}
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
export default function BeatsPage() {
  const [beats, setBeats] = useState<Beat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    setLoggedIn(isLoggedIn());
  }, []);

  useEffect(() => {
    beatsApi
      .listPublished()
      .then((res) => setBeats(res.results))
      .catch(() => setError("Failed to load beats. Is the backend running?"))
      .finally(() => setLoading(false));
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
      {/* Header */}
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          maxWidth: 1200,
          margin: "0 auto 2rem",
        }}
      >
        <Link href="/" style={{ color: "#60a5fa", textDecoration: "none", fontWeight: 700 }}>
          Mitchell Beats
        </Link>
        <nav style={{ display: "flex", gap: 16, alignItems: "center" }}>
          {loggedIn ? (
            <>
              <Link href="/orders" style={{ color: "#94a3b8", textDecoration: "none", fontSize: "0.875rem" }}>
                My Orders
              </Link>
              <button
                onClick={() => {
                  import("../../lib/auth").then((m) => {
                    m.clearTokens();
                    window.location.reload();
                  });
                }}
                style={{
                  background: "transparent",
                  border: "1px solid #475569",
                  color: "#94a3b8",
                  padding: "6px 14px",
                  borderRadius: 6,
                  cursor: "pointer",
                  fontSize: "0.875rem",
                }}
              >
                Log out
              </button>
            </>
          ) : (
            <Link
              href="/login?next=/beats"
              style={{
                background: "#3b82f6",
                color: "#fff",
                padding: "6px 14px",
                borderRadius: 6,
                textDecoration: "none",
                fontSize: "0.875rem",
                fontWeight: 600,
              }}
            >
              Log in to buy
            </Link>
          )}
        </nav>
      </header>

      <main style={{ maxWidth: 1200, margin: "0 auto" }}>
        <h1 style={{ fontSize: "1.75rem", marginBottom: "1.5rem" }}>Browse Beats</h1>

        {loading && (
          <p style={{ color: "#94a3b8" }}>Loading beats…</p>
        )}

        {error && (
          <p style={{ color: "#f87171" }}>{error}</p>
        )}

        {!loading && !error && beats.length === 0 && (
          <p style={{ color: "#94a3b8" }}>No published beats yet.</p>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: "1.5rem",
          }}
        >
          {beats.map((beat) => (
            <BeatCard key={beat.id} beat={beat} />
          ))}
        </div>
      </main>
    </div>
  );
}
