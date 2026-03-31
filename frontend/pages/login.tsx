import { useState, FormEvent } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { authApi } from "../lib/api";
import { saveTokens } from "../lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const next = (router.query.next as string) || "/profile";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const tokens = await authApi.login(username, password);
      saveTokens(tokens.access, tokens.refresh);
      router.push(next);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Login failed. Check your credentials.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "0.75rem 1rem",
    borderRadius: 8,
    border: "1px solid #334155",
    background: "#0f172a",
    color: "#f1f5f9",
    fontSize: "1rem",
    outline: "none",
    boxSizing: "border-box",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: "0.875rem",
    color: "#94a3b8",
    marginBottom: 6,
  };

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
          maxWidth: 420,
          width: "100%",
          background: "#1e293b",
          borderRadius: 16,
          padding: "2.5rem",
          boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)",
        }}
      >
        <Link
          href="/"
          style={{
            display: "block",
            textAlign: "center",
            color: "#60a5fa",
            fontWeight: 700,
            fontSize: "1.125rem",
            textDecoration: "none",
            marginBottom: "1.5rem",
          }}
        >
          Mitchell Beats
        </Link>

        <h1 style={{ fontSize: "1.5rem", marginBottom: "0.25rem", textAlign: "center" }}>
          Sign in
        </h1>
        <p style={{ color: "#64748b", textAlign: "center", marginBottom: "2rem", fontSize: "0.875rem" }}>
          Sign in to purchase and download beats
        </p>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div>
            <label htmlFor="username" style={labelStyle}>Username</label>
            <input
              id="username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div>
            <label htmlFor="password" style={labelStyle}>Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={inputStyle}
            />
          </div>

          {error && (
            <p style={{ margin: 0, color: "#f87171", fontSize: "0.875rem" }}>{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: "0.875rem",
              borderRadius: 8,
              border: "none",
              background: loading ? "#1d4ed8" : "#3b82f6",
              color: "#fff",
              fontSize: "1rem",
              fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer",
              transition: "background 0.2s",
            }}
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p style={{ textAlign: "center", marginTop: "1.5rem", fontSize: "0.875rem", color: "#64748b" }}>
          No account?{" "}
          <Link href="/register" style={{ color: "#60a5fa", textDecoration: "none" }}>
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
