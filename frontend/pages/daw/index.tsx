import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { dawApi, DAWProject } from "../../lib/api";
import { isLoggedIn } from "../../lib/auth";

const DAW_COLORS: Record<string, string> = {
  fl_studio: "#3490dc",
  ableton: "#ff6600",
  logic: "#555555",
};

const DAW_NAMES: Record<string, string> = {
  fl_studio: "FL Studio",
  ableton: "Ableton Live",
  logic: "Logic Pro",
};

export default function DAWProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<DAWProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    daw_type: "fl_studio" as const,
    is_public: false,
  });

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace("/login?next=/daw");
      return;
    }
    fetchProjects();
  }, [router]);

  const fetchProjects = useCallback(async () => {
    try {
      const res = await dawApi.listProjects();
      setProjects(res.results ?? []);
    } catch {
      setError("Failed to load projects.");
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const newProject = await dawApi.createProject(formData);
      setProjects((prev) => [newProject, ...prev]);
      setFormData({ title: "", description: "", daw_type: "fl_studio", is_public: false });
      setShowCreateForm(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create project.";
      setError(msg);
    } finally {
      setCreating(false);
    }
  };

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
          maxWidth: 1000,
          margin: "0 auto 2rem",
        }}
      >
        <Link href="/" style={{ color: "#60a5fa", textDecoration: "none", fontWeight: 700 }}>
          Mitchell Beats
        </Link>
        <nav style={{ display: "flex", gap: 20, alignItems: "center" }}>
          <Link href="/beats" style={{ color: "#94a3b8", textDecoration: "none", fontSize: "0.875rem" }}>
            Browse Beats
          </Link>
          <Link href="/orders" style={{ color: "#94a3b8", textDecoration: "none", fontSize: "0.875rem" }}>
            My Orders
          </Link>
          <button
            onClick={() => {
              localStorage.clear();
              router.push("/");
            }}
            style={{
              border: "none",
              background: "transparent",
              color: "#94a3b8",
              cursor: "pointer",
              fontSize: "0.875rem",
            }}
          >
            Logout
          </button>
        </nav>
      </header>

      <main style={{ maxWidth: 1000, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
          <h1 style={{ fontSize: "1.75rem", margin: 0 }}>My DAW Projects</h1>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            style={{
              padding: "0.75rem 1.5rem",
              borderRadius: 8,
              border: "none",
              background: "linear-gradient(90deg, #3b82f6, #8b5cf6)",
              color: "#fff",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {showCreateForm ? "Cancel" : "+ New Project"}
          </button>
        </div>

        {error && (
          <div
            style={{
              background: "#7f1d1d33",
              border: "1px solid #ef444444",
              color: "#fca5a5",
              borderRadius: 8,
              padding: "1rem",
              marginBottom: "1.5rem",
            }}
          >
            {error}
          </div>
        )}

        {showCreateForm && (
          <form
            onSubmit={handleCreateProject}
            style={{
              background: "#1e293b",
              borderRadius: 10,
              padding: "1.5rem",
              marginBottom: "2rem",
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.875rem" }}>
              Project Title *
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
                autoFocus
                style={inputStyle}
              />
            </label>

            <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.875rem" }}>
              Description
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                style={{ ...inputStyle, minHeight: 80 }}
              />
            </label>

            <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.875rem" }}>
              DAW Type *
              <select
                value={formData.daw_type}
                onChange={(e) => {
                  const val = e.target.value as any;
                  setFormData({ ...formData, daw_type: val });
                }}
                style={inputStyle}
              >
                <option value="fl_studio">FL Studio</option>
                <option value="ableton">Ableton Live</option>
                <option value="logic">Logic Pro</option>
              </select>
            </label>

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.875rem", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={formData.is_public}
                onChange={(e) => setFormData({ ...formData, is_public: e.target.checked })}
              />
              Make project public
            </label>

            <button
              type="submit"
              disabled={creating}
              style={{
                marginTop: 8,
                padding: "0.75rem",
                borderRadius: 8,
                border: "none",
                background: creating ? "#374151" : "linear-gradient(90deg, #3b82f6, #8b5cf6)",
                color: "#fff",
                fontWeight: 700,
                cursor: creating ? "not-allowed" : "pointer",
              }}
            >
              {creating ? "Creating…" : "Create Project"}
            </button>
          </form>
        )}

        {loading && <p style={{ color: "#94a3b8" }}>Loading projects…</p>}
        {!loading && projects.length === 0 && (
          <div style={{ textAlign: "center", color: "#94a3b8", marginTop: "2rem" }}>
            <p>No projects yet. Create one to get started!</p>
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
          {projects.map((proj) => (
            <Link
              key={proj.id}
              href={`/daw/${proj.id}`}
              style={{ textDecoration: "none" }}
            >
              <div
                style={{
                  background: "#1e293b",
                  borderRadius: 10,
                  padding: "1.5rem",
                  cursor: "pointer",
                  transition: "transform 0.2s, box-shadow 0.2s",
                  border: "1px solid #334155",
                  height: "100%",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.transform = "translateY(-4px)";
                  (e.currentTarget as HTMLElement).style.borderColor = "#60a5fa";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.transform = "";
                  (e.currentTarget as HTMLElement).style.borderColor = "#334155";
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: "0.75rem" }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 8,
                      background: DAW_COLORS[proj.daw_type] + "22",
                      border: `2px solid ${DAW_COLORS[proj.daw_type]}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "1.5rem",
                      fontWeight: 700,
                    }}
                  >
                    {DAW_NAMES[proj.daw_type][0]}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 600, color: "#f1f5f9" }}>
                      {proj.title}
                    </h3>
                    <p style={{ margin: 0, fontSize: "0.8125rem", color: "#64748b" }}>
                      {DAW_NAMES[proj.daw_type]}
                    </p>
                  </div>
                  {proj.is_public && (
                    <span
                      style={{
                        fontSize: "0.7rem",
                        padding: "3px 8px",
                        borderRadius: 4,
                        background: "#10b98155",
                        color: "#86efac",
                        fontWeight: 700,
                      }}
                    >
                      PUBLIC
                    </span>
                  )}
                </div>

                {proj.description && (
                  <p style={{ margin: 0, fontSize: "0.875rem", color: "#cbd5e1", marginBottom: "1rem" }}>
                    {proj.description.substring(0, 100)}
                    {proj.description.length > 100 ? "…" : ""}
                  </p>
                )}

                <div style={{ display: "flex", gap: 12, fontSize: "0.8125rem", color: "#94a3b8" }}>
                  <span>📁 {proj.version_count} version{proj.version_count !== 1 ? "s" : ""}</span>
                  <span>{new Date(proj.updated_at).toLocaleDateString()}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </main>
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
