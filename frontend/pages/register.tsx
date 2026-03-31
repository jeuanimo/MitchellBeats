import { useState, FormEvent } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { authApi } from "../lib/api";
import { saveTokens } from "../lib/auth";

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (password !== password2) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      // Register the user
      await authApi.register({ username, email, password });
      // Auto-login after registration
      const tokens = await authApi.login(username, password);
      saveTokens(tokens.access, tokens.refresh);
      const next = typeof router.query.next === "string" ? router.query.next : "/profile";
      router.push(next);
    } catch (err: unknown) {
      if (err instanceof Error) {
        const data = (err as unknown as { data?: Record<string, string[]> }).data;
        if (data) {
          const msgs = Object.values(data).flat().join(" ");
          setError(msgs || err.message);
        } else {
          setError(err.message);
        }
      } else {
        setError("Registration failed.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #050816 0%, #111827 100%)",
        padding: "2rem",
        fontFamily: "Inter, Arial, sans-serif",
        color: "#f9fafb",
      }}
    >
      <div
        style={{
          background: "#1e293b",
          borderRadius: 14,
          padding: "2.5rem 2rem",
          width: "100%",
          maxWidth: 400,
          boxShadow: "0 8px 32px #0004",
        }}
      >
        <h1 style={{ textAlign: "center", marginBottom: "0.25rem" }}>Create Account</h1>
        <p style={{ textAlign: "center", color: "#64748b", fontSize: "0.875rem", marginBottom: "1.75rem" }}>
          Join Mitchell Beats
        </p>

        {error && (
          <p
            style={{
              background: "#7f1d1d33",
              border: "1px solid #ef444444",
              color: "#fca5a5",
              borderRadius: 8,
              padding: "0.75rem 1rem",
              marginBottom: "1.25rem",
              fontSize: "0.875rem",
            }}
          >
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.875rem" }}>
            Username
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
              style={inputStyle}
            />
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.875rem" }}>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
            />
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.875rem" }}>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              style={inputStyle}
            />
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.875rem" }}>
            Confirm Password
            <input
              type="password"
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
              required
              minLength={8}
              style={inputStyle}
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: 4,
              padding: "0.75rem",
              borderRadius: 8,
              border: "none",
              background: loading ? "#374151" : "linear-gradient(90deg, #3b82f6, #8b5cf6)",
              color: "#fff",
              fontWeight: 700,
              fontSize: "1rem",
              cursor: loading ? "not-allowed" : "pointer",
              transition: "opacity 0.2s",
            }}
          >
            {loading ? "Creating account…" : "Create Account"}
          </button>
        </form>

        <p style={{ textAlign: "center", marginTop: "1.5rem", fontSize: "0.875rem", color: "#64748b" }}>
          Already have an account?{" "}
          <Link href="/login" style={{ color: "#60a5fa" }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  padding: "0.625rem 0.875rem",
  borderRadius: 8,
  border: "1px solid #334155",
  background: "#0f172a",
  color: "#f9fafb",
  fontSize: "0.9375rem",
  outline: "none",
};
