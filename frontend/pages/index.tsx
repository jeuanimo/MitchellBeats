export default function HomePage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "linear-gradient(135deg, #050816 0%, #111827 100%)",
        color: "#f9fafb",
        fontFamily: "Inter, Arial, sans-serif",
        padding: "2rem",
      }}
    >
      <section style={{ maxWidth: 720, textAlign: "center" }}>
        <p style={{ letterSpacing: "0.2em", textTransform: "uppercase", color: "#60a5fa" }}>
          Mitchell Beats
        </p>
        <h1 style={{ fontSize: "clamp(2.5rem, 6vw, 4.5rem)", marginBottom: "1rem" }}>
          Launch your music platform faster.
        </h1>
        <p style={{ fontSize: "1.125rem", lineHeight: 1.7, color: "#cbd5e1" }}>
          Starter monorepo with a Django API, a Next.js frontend, and Terraform-ready infrastructure
          placeholders.
        </p>
      </section>
    </main>
  );
}
