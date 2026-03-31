import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { dawApi, DAWProject, ProjectVersion } from "../../lib/api";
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

export default function DAWProjectDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  const [project, setProject] = useState<DAWProject | null>(null);
  const [versions, setVersions] = useState<ProjectVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [changelog, setChangelog] = useState("");

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace(`/login?next=/daw/${id}`);
      return;
    }
    if (!id) return;
    fetchProject();
  }, [id, router]);

  const fetchProject = async () => {
    try {
      const proj = await dawApi.getProject(Number(id));
      setProject(proj);
      const versionList = await dawApi.listVersions(Number(id));
      setVersions(versionList.results);
    } catch {
      setError("Failed to load project.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileInputRef.current?.files?.[0]) {
      setError("Please select a file.");
      return;
    }
    const file = fileInputRef.current.files[0];
    setUploading(true);
    setError(null);
    try {
      const newVersion = await dawApi.uploadVersion(Number(id), file, changelog);
      setVersions((prev) => [newVersion, ...prev]);
      fileInputRef.current.value = "";
      setChangelog("");
      setShowUpload(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Upload failed.";
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <div style={{ color: "#94a3b8", padding: "2rem" }}>Loading…</div>;
  if (!project) return <div style={{ color: "#f87171", padding: "2rem" }}>Project not found.</div>;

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
          maxWidth: 1200,
          margin: "0 auto 2rem",
        }}
      >
        <div>
          <Link href="/" style={{ color: "#60a5fa", textDecoration: "none", fontWeight: 700 }}>
            Mitchell Beats
          </Link>
        </div>
        <Link href="/daw" style={{ color: "#94a3b8", textDecoration: "none", fontSize: "0.875rem" }}>
          ← Back to projects
        </Link>
      </header>

      <main style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 24, marginBottom: "2rem" }}>
          <div
            style={{
              width: 120,
              height: 120,
              borderRadius: 12,
              background: DAW_COLORS[project.daw_type] + "22",
              border: `3px solid ${DAW_COLORS[project.daw_type]}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "3rem",
              fontWeight: 700,
            }}
          >
            {DAW_NAMES[project.daw_type][0]}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <h1 style={{ margin: 0, fontSize: "2rem", marginBottom: "0.5rem" }}>{project.title}</h1>
                <p style={{ margin: 0, fontSize: "0.875rem", color: "#64748b", marginBottom: "0.5rem" }}>
                  {DAW_NAMES[project.daw_type]} •{" "}
                  {project.is_public ? "🌍 Public" : "🔒 Private"}
                </p>
                {project.description && (
                  <p style={{ margin: "0.5rem 0 0", fontSize: "0.9375rem", color: "#cbd5e1" }}>
                    {project.description}
                  </p>
                )}
              </div>
              <span style={{ fontSize: "0.875rem", color: "#94a3b8" }}>
                {versions.length} version{versions.length !== 1 ? "s" : ""}
              </span>
            </div>
          </div>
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

        {/* Upload Section */}
        <div style={{ marginBottom: "2rem" }}>
          <button
            onClick={() => setShowUpload(!showUpload)}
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
            {showUpload ? "Cancel" : "📤 Upload New Version"}
          </button>

          {showUpload && (
            <form
              onSubmit={handleUpload}
              style={{
                background: "#1e293b",
                borderRadius: 10,
                padding: "1.5rem",
                marginTop: "1rem",
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div
                style={{
                  border: "2px dashed #334155",
                  borderRadius: 8,
                  padding: "2rem",
                  textAlign: "center",
                  cursor: "pointer",
                  transition: "border-color 0.2s",
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  (e.currentTarget as HTMLElement).style.borderColor = "#60a5fa";
                }}
                onDragLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.borderColor = "#334155";
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  (e.currentTarget as HTMLElement).style.borderColor = "#334155";
                  if (fileInputRef.current && e.dataTransfer.files[0]) {
                    fileInputRef.current.files = e.dataTransfer.files;
                  }
                }}
                onClick={() => fileInputRef.current?.click()}
              >
                <p style={{ margin: 0, fontSize: "0.9375rem", color: "#cbd5e1" }}>
                  📁 Drag & drop your .zip file here, or click to browse
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".zip"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      const sizeMB = e.target.files[0].size / (1024 * 1024);
                      if (sizeMB > 500) {
                        setError("File exceeds 500 MB limit.");
                        e.target.value = "";
                      }
                    }
                  }}
                />
              </div>

              {fileInputRef.current?.files?.[0] && (
                <p style={{ margin: 0, fontSize: "0.875rem", color: "#94a3b8" }}>
                  ✓ {fileInputRef.current.files[0].name}
                </p>
              )}

              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.875rem" }}>
                Changelog (optional)
                <textarea
                  value={changelog}
                  onChange={(e) => setChangelog(e.target.value)}
                  placeholder="What's new in this version?"
                  style={{
                    ...inputStyle,
                    minHeight: 60,
                  }}
                />
              </label>

              <button
                type="submit"
                disabled={uploading || !fileInputRef.current?.files?.[0]}
                style={{
                  padding: "0.75rem",
                  borderRadius: 8,
                  border: "none",
                  background:
                    uploading || !fileInputRef.current?.files?.[0]
                      ? "#374151"
                      : "linear-gradient(90deg, #3b82f6, #8b5cf6)",
                  color: "#fff",
                  fontWeight: 700,
                  cursor: uploading ? "not-allowed" : "pointer",
                }}
              >
                {uploading ? "Uploading…" : "Upload Version"}
              </button>
            </form>
          )}
        </div>

        {/* Versions List */}
        <h2 style={{ fontSize: "1.25rem", marginBottom: "1rem" }}>Versions</h2>
        {versions.length === 0 ? (
          <p style={{ color: "#94a3b8" }}>No versions yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {versions.map((v) => (
              <div
                key={v.id}
                style={{
                  background: "#1e293b",
                  borderRadius: 10,
                  padding: "1.5rem",
                  border: "1px solid #334155",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: "0.75rem",
                  }}
                >
                  <div>
                    <p style={{ margin: 0, fontWeight: 700, fontSize: "1.125rem", color: "#f1f5f9" }}>
                      Version {v.version_number}
                    </p>
                    <p style={{ margin: "0.25rem 0 0", fontSize: "0.8125rem", color: "#64748b" }}>
                      {v.original_filename}
                    </p>
                  </div>
                  <span
                    style={{
                      padding: "3px 10px",
                      borderRadius: 6,
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      background: v.virus_scan_status === "clean" ? "#10b98155" : "#f8713055",
                      color: v.virus_scan_status === "clean" ? "#86efac" : "#fca5a5",
                    }}
                  >
                    {v.virus_scan_status === "clean" ? "✓ SAFE" : v.virus_scan_status.toUpperCase()}
                  </span>
                </div>

                {v.metadata && Object.keys(v.metadata).length > 0 && (
                  <div style={{ marginBottom: "0.75rem", fontSize: "0.8125rem" }}>
                    {(v.metadata as any).bpm ? <span>🎵 {String((v.metadata as any).bpm)} BPM</span> : null}
                    {(v.metadata as any).time_signature_numerator ? (
                      <>
                        <span> • ⏱️ {String((v.metadata as any).time_signature_numerator)}/{String((v.metadata as any).time_signature_denominator)}</span>
                      </>
                    ) : null}
                    {(v.metadata as any).total_track_count ? <span> • 📻 {String((v.metadata as any).total_track_count)} tracks</span> : null}
                    {(v.metadata as any).daw_version ? <span> • {String((v.metadata as any).daw_version)}</span> : null}
                  </div>
                )}

                {v.changelog && (
                  <p style={{ margin: "0.75rem 0 0", fontSize: "0.875rem", color: "#cbd5e1" }}>
                    {v.changelog}
                  </p>
                )}

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1rem" }}>
                  <span style={{ fontSize: "0.8125rem", color: "#94a3b8" }}>
                    {v.file_size_mb} MB • by @{v.uploaded_by_username} on {new Date(v.created_at).toLocaleDateString()}
                  </span>
                  <a
                    href={v.download_url}
                    download
                    style={{
                      padding: "6px 14px",
                      borderRadius: 6,
                      border: "1px solid #3b82f6",
                      background: "transparent",
                      color: "#60a5fa",
                      textDecoration: "none",
                      fontSize: "0.8125rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    ⬇ Download
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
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
