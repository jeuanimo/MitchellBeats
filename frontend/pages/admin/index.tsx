import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Overview = {
  users_total: number;
  users_active: number;
  beats_total: number;
  beats_published: number;
  beats_pending: number;
  orders_paid: number;
  orders_pending: number;
  revenue_total: string;
  revenue_month: string;
};

type AdminUser = {
  id: number;
  username: string;
  email: string;
  role: "producer" | "artist" | "admin";
  is_active: boolean;
  is_staff: boolean;
  date_joined: string;
  beats_count: number;
  total_sales: string;
};

type AdminBeat = {
  id: number;
  owner: number;
  owner_username: string;
  title: string;
  genre: string;
  bpm: number;
  price: string;
  is_published: boolean;
  created_at: string;
  orders_count: number;
  paid_sales: string;
};

type RevenuePoint = {
  day: string;
  revenue: number;
  orders: number;
};

type RevenueResponse = {
  start_date: string;
  end_date: string;
  series: RevenuePoint[];
};

type TopUser = {
  id: number;
  username: string;
  email: string;
  sales: number;
  sales_count: number;
  beats_count: number;
};

type TopBeat = {
  id: number;
  title: string;
  owner_id: number;
  owner_username: string;
  genre: string;
  is_published: boolean;
  sales: number;
  sales_count: number;
};

type ReportResponse<T> = {
  start_date: string;
  end_date: string;
  results: T[];
};

const API_BASE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL) ||
  "http://localhost:8000/api";

function authHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.detail || `Request failed: ${res.status}`);
  }
  return (await res.json()) as T;
}

async function apiPatch<T>(path: string, payload: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.detail || `Request failed: ${res.status}`);
  }
  return (await res.json()) as T;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function daysAgoIso(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function exportCsv(filename: string, rows: Array<Record<string, unknown>>) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const v = row[h] ?? "";
          const s = String(v).replace(/"/g, '""');
          return `"${s}"`;
        })
        .join(",")
    ),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<Overview | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [beats, setBeats] = useState<AdminBeat[]>([]);
  const [revenue, setRevenue] = useState<RevenuePoint[]>([]);
  const [topUsers, setTopUsers] = useState<TopUser[]>([]);
  const [topBeats, setTopBeats] = useState<TopBeat[]>([]);

  const [userQuery, setUserQuery] = useState("");
  const [userRole, setUserRole] = useState("");
  const [beatQuery, setBeatQuery] = useState("");
  const [beatPublished, setBeatPublished] = useState("");
  const [analyticsStartDate, setAnalyticsStartDate] = useState("");
  const [analyticsEndDate, setAnalyticsEndDate] = useState("");

  useEffect(() => {
    setAnalyticsStartDate(daysAgoIso(30));
    setAnalyticsEndDate(todayIso());
    void loadAll();
  }, []);

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const [
        overviewRes,
        usersRes,
        beatsRes,
        revenueRes,
        topUsersRes,
        topBeatsRes,
      ] = await Promise.all([
        apiGet<Overview>("/admin-dashboard/overview/"),
        apiGet<AdminUser[]>("/admin-dashboard/users/?limit=100"),
        apiGet<AdminBeat[]>("/admin-dashboard/beats/?limit=100"),
        apiGet<RevenueResponse>(
          `/admin-dashboard/revenue/?start_date=${analyticsStartDate}&end_date=${analyticsEndDate}`
        ),
        apiGet<ReportResponse<TopUser>>(
          `/admin-dashboard/reports/top-users/?limit=10&start_date=${analyticsStartDate}&end_date=${analyticsEndDate}`
        ),
        apiGet<ReportResponse<TopBeat>>(
          `/admin-dashboard/reports/top-beats/?limit=10&start_date=${analyticsStartDate}&end_date=${analyticsEndDate}`
        ),
      ]);

      setOverview(overviewRes);
      setUsers(usersRes);
      setBeats(beatsRes);
      setRevenue(revenueRes.series);
      setTopUsers(topUsersRes.results);
      setTopBeats(topBeatsRes.results);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to load admin dashboard.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  async function applyAnalyticsRange() {
    try {
      const [revenueRes, topUsersRes, topBeatsRes] = await Promise.all([
        apiGet<RevenueResponse>(
          `/admin-dashboard/revenue/?start_date=${analyticsStartDate}&end_date=${analyticsEndDate}`
        ),
        apiGet<ReportResponse<TopUser>>(
          `/admin-dashboard/reports/top-users/?limit=10&start_date=${analyticsStartDate}&end_date=${analyticsEndDate}`
        ),
        apiGet<ReportResponse<TopBeat>>(
          `/admin-dashboard/reports/top-beats/?limit=10&start_date=${analyticsStartDate}&end_date=${analyticsEndDate}`
        ),
      ]);
      setRevenue(revenueRes.series);
      setTopUsers(topUsersRes.results);
      setTopBeats(topBeatsRes.results);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to apply analytics date range.");
    }
  }

  async function filterUsers() {
    try {
      const qs = new URLSearchParams();
      qs.set("limit", "100");
      if (userQuery.trim()) qs.set("q", userQuery.trim());
      if (userRole) qs.set("role", userRole);
      const data = await apiGet<AdminUser[]>(`/admin-dashboard/users/?${qs.toString()}`);
      setUsers(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to filter users.");
    }
  }

  async function filterBeats() {
    try {
      const qs = new URLSearchParams();
      qs.set("limit", "100");
      if (beatQuery.trim()) qs.set("q", beatQuery.trim());
      if (beatPublished) qs.set("published", beatPublished);
      const data = await apiGet<AdminBeat[]>(`/admin-dashboard/beats/?${qs.toString()}`);
      setBeats(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to filter beats.");
    }
  }

  async function toggleBeatPublish(beat: AdminBeat) {
    try {
      const updated = await apiPatch<AdminBeat>(
        `/admin-dashboard/beats/${beat.id}/moderate/`,
        { is_published: !beat.is_published }
      );
      setBeats((prev) => prev.map((b) => (b.id === beat.id ? updated : b)));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to moderate beat.");
    }
  }

  async function toggleUserActive(user: AdminUser) {
    try {
      const updated = await apiPatch<AdminUser>(`/admin-dashboard/users/${user.id}/`, {
        is_active: !user.is_active,
      });
      setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to update user.");
    }
  }

  const kpis = useMemo(() => {
    if (!overview) return [];
    return [
      { label: "Users", value: overview.users_total },
      { label: "Active Users", value: overview.users_active },
      { label: "Beats", value: overview.beats_total },
      { label: "Pending Beats", value: overview.beats_pending },
      { label: "Paid Orders", value: overview.orders_paid },
      { label: "Revenue (Month)", value: `$${overview.revenue_month}` },
    ];
  }, [overview]);

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <h1 style={{ margin: 0 }}>Admin Dashboard</h1>
        <div style={{ display: "flex", gap: 16 }}>
          <Link href="/beats" style={styles.link}>Beats</Link>
          <button onClick={() => void loadAll()} style={styles.secondaryBtn}>Refresh</button>
        </div>
      </header>

      <section style={{ ...styles.card, marginBottom: "1rem" }}>
        <h3 style={styles.sectionTitle}>Analytics Date Range</h3>
        <div style={styles.filters}>
          <input
            type="date"
            value={analyticsStartDate}
            onChange={(e) => setAnalyticsStartDate(e.target.value)}
            style={styles.input}
          />
          <input
            type="date"
            value={analyticsEndDate}
            onChange={(e) => setAnalyticsEndDate(e.target.value)}
            style={styles.input}
          />
          <button onClick={() => void applyAnalyticsRange()} style={styles.secondaryBtn}>Apply Range</button>
          <button
            onClick={() =>
              exportCsv(
                `revenue_${analyticsStartDate}_to_${analyticsEndDate}.csv`,
                revenue.map((r) => ({ day: r.day, revenue: r.revenue, orders: r.orders }))
              )
            }
            style={styles.secondaryBtn}
          >
            Export Revenue CSV
          </button>
        </div>
      </section>

      {loading && <p style={styles.muted}>Loading dashboard...</p>}
      {error && <p style={styles.error}>{error}</p>}

      {!loading && overview && (
        <>
          <section style={styles.kpiGrid}>
            {kpis.map((kpi) => (
              <article key={kpi.label} style={styles.card}>
                <div style={styles.kpiLabel}>{kpi.label}</div>
                <div style={styles.kpiValue}>{kpi.value}</div>
              </article>
            ))}
          </section>

          <section style={styles.row}>
            <article style={{ ...styles.card, flex: 2 }}>
              <h3 style={styles.sectionTitle}>Revenue (Last 30 Days)</h3>
              <div style={{ width: "100%", height: 280 }}>
                <ResponsiveContainer>
                  <LineChart data={revenue}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="day" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="revenue" stroke="#60a5fa" strokeWidth={2} />
                    <Line type="monotone" dataKey="orders" stroke="#34d399" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article style={{ ...styles.card, flex: 1 }}>
              <h3 style={styles.sectionTitle}>Published vs Pending Beats</h3>
              <div style={{ width: "100%", height: 280 }}>
                <ResponsiveContainer>
                  <BarChart
                    data={[
                      { name: "Published", count: overview.beats_published },
                      { name: "Pending", count: overview.beats_pending },
                    ]}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip />
                    <Bar dataKey="count" fill="#818cf8" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
          </section>

          <section style={styles.row}>
            <article style={{ ...styles.card, flex: 1 }}>
              <div style={styles.sectionHeader}>
                <h3 style={styles.sectionTitle}>Top Users</h3>
                <button
                  onClick={() =>
                    exportCsv(
                      `top_users_${analyticsStartDate}_to_${analyticsEndDate}.csv`,
                      topUsers.map((u) => ({
                        id: u.id,
                        username: u.username,
                        email: u.email,
                        sales: u.sales,
                        sales_count: u.sales_count,
                        beats_count: u.beats_count,
                      }))
                    )
                  }
                  style={styles.smallBtn}
                >
                  Export CSV
                </button>
              </div>
              <table style={styles.table}>
                <thead>
                  <tr><th>User</th><th>Sales</th><th>Orders</th></tr>
                </thead>
                <tbody>
                  {topUsers.map((u) => (
                    <tr key={u.id}>
                      <td>{u.username}</td>
                      <td>${u.sales.toFixed(2)}</td>
                      <td>{u.sales_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </article>
            <article style={{ ...styles.card, flex: 1 }}>
              <div style={styles.sectionHeader}>
                <h3 style={styles.sectionTitle}>Top Beats</h3>
                <button
                  onClick={() =>
                    exportCsv(
                      `top_beats_${analyticsStartDate}_to_${analyticsEndDate}.csv`,
                      topBeats.map((b) => ({
                        id: b.id,
                        title: b.title,
                        owner_username: b.owner_username,
                        genre: b.genre,
                        is_published: b.is_published,
                        sales: b.sales,
                        sales_count: b.sales_count,
                      }))
                    )
                  }
                  style={styles.smallBtn}
                >
                  Export CSV
                </button>
              </div>
              <table style={styles.table}>
                <thead>
                  <tr><th>Beat</th><th>Owner</th><th>Sales</th></tr>
                </thead>
                <tbody>
                  {topBeats.map((b) => (
                    <tr key={b.id}>
                      <td>{b.title}</td>
                      <td>{b.owner_username}</td>
                      <td>${b.sales.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </article>
          </section>

          <section style={styles.card}>
            <h3 style={styles.sectionTitle}>User Management</h3>
            <div style={styles.filters}>
              <input
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="Search username or email"
                style={styles.input}
              />
              <select value={userRole} onChange={(e) => setUserRole(e.target.value)} style={styles.input}>
                <option value="">All roles</option>
                <option value="producer">Producer</option>
                <option value="artist">Artist</option>
                <option value="admin">Admin</option>
              </select>
              <button onClick={() => void filterUsers()} style={styles.secondaryBtn}>Apply</button>
            </div>
            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>ID</th><th>Username</th><th>Email</th><th>Role</th><th>Active</th><th>Sales</th><th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>{u.id}</td>
                      <td>{u.username}</td>
                      <td>{u.email}</td>
                      <td>{u.role}</td>
                      <td>{u.is_active ? "Yes" : "No"}</td>
                      <td>${Number(u.total_sales).toFixed(2)}</td>
                      <td>
                        <button onClick={() => void toggleUserActive(u)} style={styles.smallBtn}>
                          {u.is_active ? "Disable" : "Enable"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section style={styles.card}>
            <h3 style={styles.sectionTitle}>Beat Moderation</h3>
            <div style={styles.filters}>
              <input
                value={beatQuery}
                onChange={(e) => setBeatQuery(e.target.value)}
                placeholder="Search title or genre"
                style={styles.input}
              />
              <select value={beatPublished} onChange={(e) => setBeatPublished(e.target.value)} style={styles.input}>
                <option value="">All status</option>
                <option value="true">Published</option>
                <option value="false">Pending</option>
              </select>
              <button onClick={() => void filterBeats()} style={styles.secondaryBtn}>Apply</button>
            </div>
            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>ID</th><th>Title</th><th>Owner</th><th>Genre</th><th>Published</th><th>Sales</th><th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {beats.map((b) => (
                    <tr key={b.id}>
                      <td>{b.id}</td>
                      <td>{b.title}</td>
                      <td>{b.owner_username}</td>
                      <td>{b.genre}</td>
                      <td>{b.is_published ? "Yes" : "No"}</td>
                      <td>${Number(b.paid_sales).toFixed(2)}</td>
                      <td>
                        <button onClick={() => void toggleBeatPublish(b)} style={styles.smallBtn}>
                          {b.is_published ? "Unpublish" : "Publish"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #050816 0%, #111827 100%)",
    color: "#f9fafb",
    fontFamily: "Inter, Arial, sans-serif",
    padding: "1.5rem",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "1rem",
  },
  link: { color: "#60a5fa", textDecoration: "none" },
  muted: { color: "#94a3b8" },
  error: { color: "#fca5a5", marginBottom: "1rem" },
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
    gap: "0.75rem",
    marginBottom: "1rem",
  },
  row: {
    display: "flex",
    gap: "1rem",
    marginBottom: "1rem",
    flexWrap: "wrap",
  },
  card: {
    background: "#111827",
    border: "1px solid #334155",
    borderRadius: 10,
    padding: "1rem",
  },
  kpiLabel: { color: "#94a3b8", fontSize: "0.8rem" },
  kpiValue: { fontSize: "1.2rem", fontWeight: 700, marginTop: 6 },
  sectionTitle: { marginTop: 0, marginBottom: "0.75rem" },
  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "0.5rem",
  },
  filters: {
    display: "flex",
    gap: "0.5rem",
    marginBottom: "0.75rem",
    flexWrap: "wrap",
  },
  input: {
    background: "#0b1220",
    border: "1px solid #334155",
    color: "#f9fafb",
    borderRadius: 8,
    padding: "0.45rem 0.6rem",
    minWidth: 180,
  },
  secondaryBtn: {
    border: "1px solid #334155",
    background: "#1f2937",
    color: "#f9fafb",
    borderRadius: 8,
    padding: "0.45rem 0.7rem",
    cursor: "pointer",
  },
  smallBtn: {
    border: "1px solid #334155",
    background: "#1e3a8a",
    color: "#f9fafb",
    borderRadius: 6,
    padding: "0.3rem 0.55rem",
    cursor: "pointer",
  },
  tableWrap: { overflowX: "auto" },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "0.9rem",
  },
};
