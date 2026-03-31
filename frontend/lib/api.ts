const API_BASE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL) ||
  "http://localhost:8000/api";

// ---------------------------------------------------------------------------
// Auth token helpers (localStorage-backed; SSR-safe)
// ---------------------------------------------------------------------------
function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access_token");
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ---------------------------------------------------------------------------
// Generic fetch wrappers
// ---------------------------------------------------------------------------
async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isFormData =
    typeof FormData !== "undefined" && init.body instanceof FormData;

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...authHeaders(),
      ...(init.headers as Record<string, string>),
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg =
      body?.detail ||
      body?.non_field_errors?.[0] ||
      `Request failed: ${res.status} ${res.statusText}`;
    const err = new Error(msg) as Error & { status: number; data: unknown };
    err.status = res.status;
    err.data = body;
    throw err;
  }

  // 204 No Content
  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
}

export function get<T>(path: string): Promise<T> {
  return apiFetch<T>(path, { method: "GET" });
}

export function post<T>(path: string, body: unknown): Promise<T> {
  return apiFetch<T>(path, { method: "POST", body: JSON.stringify(body) });
}

// ---------------------------------------------------------------------------
// Domain types
// ---------------------------------------------------------------------------
export interface Beat {
  id: number;
  title: string;
  owner: number;
  owner_username: string;
  bpm: number;
  musical_key: string;
  genre: string;
  price: string;
  file_url: string | null;
  cover_art_url: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export type LicenseTier = "basic" | "premium" | "exclusive";

export interface License {
  id: number;
  beat: number;
  tier: LicenseTier;
  price: string;
  terms: string;
}

export interface Order {
  id: number;
  buyer: number;
  buyer_username: string;
  seller: number;
  seller_username: string;
  beat: number;
  license: number;
  amount: string;
  currency: string;
  platform_fee_amount: string;
  seller_payout_amount: string;
  status: "pending" | "paid" | "failed" | "refunded";
  stripe_checkout_session_id: string;
  stripe_payment_intent_id: string;
  paid_at: string | null;
  download_count: number;
  created_at: string;
}

// ─────────────────────────────────────────────────────────────────────────
// DAW Projects
// ─────────────────────────────────────────────────────────────────────────

export interface DAWProject {
  id: number;
  owner: number;
  owner_username: string;
  title: string;
  description: string;
  daw_type: "fl_studio" | "ableton" | "logic";
  is_public: boolean;
  beat: number | null;
  version_count: number;
  latest_version: ProjectVersion | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectVersion {
  id: number;
  version_number: number;
  original_filename: string;
  file_size: number;
  file_size_mb: number;
  metadata: Record<string, unknown>;
  virus_scan_status: "pending" | "clean" | "infected" | "skipped" | "error";
  virus_scan_result: string;
  changelog: string;
  uploaded_by: number;
  uploaded_by_username: string;
  created_at: string;
  download_url: string;
}

export interface ProjectCollaborator {
  id: number;
  user: number;
  username: string;
  role: "viewer" | "editor" | "admin";
  invited_by: number | null;
  created_at: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// ---------------------------------------------------------------------------
// Stripe-specific types
// ---------------------------------------------------------------------------
export interface CreateCheckoutSessionInput {
  beat_id: number;
  license_tier: LicenseTier;
  success_url: string;
  cancel_url: string;
}

export interface CheckoutSessionResponse {
  checkout_session_id: string;
  checkout_url: string;
  order_id: number;
}

export interface DownloadResponse {
  order_id: number;
  beat_id: number;
  license_tier: string;
  download_url: string;
}

export interface AuthTokenResponse {
  access: string;
  refresh: string;
}

export interface MobileUserSummary {
  id: number;
  username: string;
  avatar_url: string | null;
}

export interface MobileUserProfile extends MobileUserSummary {
  email: string;
  bio: string;
  primary_genre: string;
  followers_count: number;
  following_count: number;
  beats_count: number;
  is_following: boolean;
  date_joined: string;
}

export interface MobileBeatSummary {
  id: number;
  title: string;
  owner: MobileUserSummary;
  bpm: number;
  musical_key: string;
  genre: string;
  cover_art_url: string | null;
  price: string;
  likes_count: number;
}

export interface MobileBeatDetail extends MobileBeatSummary {
  file_url: string | null;
  is_published: boolean;
  is_liked: boolean;
  has_purchased: boolean;
  created_at: string;
  updated_at: string;
}

export interface MobileCursorMeta {
  cursor: string | null;
  next_cursor: string | null;
  has_next: boolean;
  limit: number;
  total: number;
}

export interface MobilePageMeta {
  page: number;
  has_next: boolean;
  total_pages: number;
  limit: number;
  total: number;
}

export interface MobileCursorResponse<T> {
  data: T[];
  meta: MobileCursorMeta;
}

export interface MobilePageResponse<T> {
  data: T[];
  meta: MobilePageMeta;
}

export interface MobileOrder {
  id: number;
  buyer: MobileUserSummary;
  seller: MobileUserSummary;
  beat: MobileBeatSummary;
  license: number;
  amount: string;
  currency: string;
  status: "pending" | "paid" | "failed" | "refunded";
  paid_at: string | null;
  download_url: string | null;
  created_at: string;
}

export interface MobileMessage {
  id: number;
  sender: MobileUserSummary;
  recipient: MobileUserSummary;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface MobileMessageThread {
  id: number;
  other_user: MobileUserSummary;
  last_message: {
    content: string;
    created_at: string;
  };
  unread_count: number;
  created_at: string;
}

export interface MobileNotification {
  id: number;
  actor: MobileUserSummary | null;
  kind: "order" | "like" | "comment" | "follow" | "message";
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface MobileThreadDetailResponse {
  data: MobileMessage[];
  other_user: MobileUserSummary;
}

// ---------------------------------------------------------------------------
// API helpers
// ---------------------------------------------------------------------------
export const beatsApi = {
  list: () => get<PaginatedResponse<Beat>>("/beats/beats/"),

  listPublished: () =>
    get<PaginatedResponse<Beat>>("/beats/beats/?is_published=true"),

  getLicenses: (beatId: number) =>
    get<PaginatedResponse<License>>(`/beats/licenses/?beat=${beatId}`),

  /**
   * Create a Stripe Checkout Session for the given beat + license tier.
   * Returns the hosted `checkout_url` to redirect the user to.
   */
  createCheckoutSession: (
    input: CreateCheckoutSessionInput
  ): Promise<CheckoutSessionResponse> =>
    post("/beats/payments/checkout-session/", input),

  /**
   * Fetch a time-limited signed download URL for a beat the user has paid for.
   * Only succeeds when there is a paid Order for the user + beat combination.
   */
  downloadBeat: (
    beatId: number,
    licenseTier?: LicenseTier
  ): Promise<DownloadResponse> =>
    post("/beats/payments/download/", {
      beat_id: beatId,
      ...(licenseTier ? { license_tier: licenseTier } : {}),
    }),

  listOrders: () => get<PaginatedResponse<Order>>("/beats/orders/"),
};

export const dawApi = {
  listProjects: () => get<PaginatedResponse<DAWProject>>("/daw/projects/"),

  createProject: (data: {
    title: string;
    description?: string;
    daw_type: "fl_studio" | "ableton" | "logic";
    is_public?: boolean;
    beat?: number;
  }): Promise<DAWProject> => post("/daw/projects/", data),

  getProject: (projectId: number): Promise<DAWProject> =>
    get(`/daw/projects/${projectId}/`),

  updateProject: (
    projectId: number,
    data: Partial<DAWProject>
  ): Promise<DAWProject> =>
    post(`/daw/projects/${projectId}/`, {
      ...data,
      method: "PATCH",
    } as any),

  deleteProject: (projectId: number): Promise<void> =>
    post(`/daw/projects/${projectId}/`, { method: "DELETE" } as any).then(
      () => undefined
    ),

  // Versions
  listVersions: (projectId: number): Promise<PaginatedResponse<ProjectVersion>> =>
    get(`/daw/projects/${projectId}/versions/`),

  uploadVersion: (projectId: number, file: File, changelog: string = "") => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("changelog", changelog);
    return apiFetch<ProjectVersion>(
      `/daw/projects/${projectId}/versions/`,
      {
        method: "POST",
        body: formData,
        headers: {
          ...authHeaders(),
        },
      }
    );
  },

  getVersion: (
    projectId: number,
    versionId: number
  ): Promise<ProjectVersion> =>
    get(`/daw/projects/${projectId}/versions/${versionId}/`),

  downloadVersion: (projectId: number, versionId: number): Promise<string> =>
    get(`/daw/projects/${projectId}/versions/${versionId}/download/`),

  diffVersions: (
    projectId: number,
    fromVersion: number,
    toVersion: number
  ): Promise<{
    from_version: number;
    to_version: number;
    changes: Record<string, { from: unknown; to: unknown }>;
    unchanged_keys: string[];
  }> =>
    get(
      `/daw/projects/${projectId}/versions/diff/?from=${fromVersion}&to=${toVersion}`
    ),

  // Collaborators
  listCollaborators: (
    projectId: number
  ): Promise<PaginatedResponse<ProjectCollaborator>> =>
    get(`/daw/projects/${projectId}/collaborators/`),

  inviteCollaborator: (
    projectId: number,
    userId: number,
    role: "viewer" | "editor" | "admin"
  ): Promise<ProjectCollaborator> =>
    post(`/daw/projects/${projectId}/collaborators/`, {
      user: userId,
      role,
    }),

  removeCollaborator: (projectId: number, collaboratorId: number) =>
    post(`/daw/projects/${projectId}/collaborators/${collaboratorId}/`, {
      method: "DELETE",
    } as any),
};

export const authApi = {
  login: (username: string, password: string): Promise<AuthTokenResponse> =>
    post("/auth/token/", { username, password }),

  refresh: (refresh: string): Promise<{ access: string }> =>
    post("/auth/token/refresh/", { refresh }),

  register: (data: {
    username: string;
    email: string;
    password: string;
    role?: string;
  }): Promise<{ id: number; username: string; email: string }> =>
    post("/auth/register/", data),

  me: (): Promise<{
    id: number; user: { id: number; username: string; email: string };
    display_name: string; bio: string; avatar_url: string | null;
    cover_image_url: string | null; primary_genre: string;
  }> => get("/profiles/me/"),

  uploadAvatar: (blob: Blob): Promise<{ avatar_url: string | null }> => {
    const form = new FormData();
    form.append("avatar", blob, "avatar.jpg");
    return apiFetch("/profiles/me/upload-avatar/", { method: "PATCH", body: form, headers: { ...authHeaders() } });
  },

  uploadCover: (blob: Blob): Promise<{ cover_image_url: string | null }> => {
    const form = new FormData();
    form.append("cover_image", blob, "cover.jpg");
    return apiFetch("/profiles/me/upload-cover/", { method: "PATCH", body: form, headers: { ...authHeaders() } });
  },
};

export const mobileApi = {
  listBeats: (params?: {
    cursor?: string;
    limit?: number;
    genre?: string;
    search?: string;
    musical_key?: string;
    bpm_min?: number;
    bpm_max?: number;
  }): Promise<MobileCursorResponse<MobileBeatSummary>> => {
    const query = new URLSearchParams();
    if (params?.cursor) query.set("cursor", params.cursor);
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.genre) query.set("genre", params.genre);
    if (params?.search) query.set("search", params.search);
    if (params?.musical_key) query.set("musical_key", params.musical_key);
    if (params?.bpm_min) query.set("bpm_min", String(params.bpm_min));
    if (params?.bpm_max) query.set("bpm_max", String(params.bpm_max));
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return get(`/mobile/v1/beats/${suffix}`);
  },

  getBeat: (beatId: number): Promise<MobileBeatDetail> =>
    get(`/mobile/v1/beats/${beatId}/`),

  createBeat: (data: FormData): Promise<MobileBeatDetail> =>
    apiFetch(`/mobile/v1/beats/`, {
      method: "POST",
      body: data,
      headers: {
        ...authHeaders(),
      },
    }),

  likeBeat: (beatId: number): Promise<{ liked: boolean }> =>
    post(`/mobile/v1/beats/${beatId}/like/`, {}),

  unlikeBeat: (beatId: number): Promise<void> =>
    apiFetch(`/mobile/v1/beats/${beatId}/like/`, { method: "DELETE" }),

  getMe: (): Promise<MobileUserProfile> => get(`/mobile/v1/users/me/`),

  getUser: (userId: number): Promise<MobileUserProfile> =>
    get(`/mobile/v1/users/${userId}/`),

  searchUsers: (search: string): Promise<{ data: MobileUserSummary[] }> =>
    get(`/mobile/v1/users/?search=${encodeURIComponent(search)}`),

  listUsers: (params?: { page?: number; limit?: number }): Promise<{ data: MobileUserSummary[] }> => {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return get(`/mobile/v1/users/${suffix}`);
  },

  getUserBeats: (userId: number): Promise<{ data: MobileBeatSummary[] }> =>
    get(`/mobile/v1/users/${userId}/beats/`),

  followUser: (
    userId: number
  ): Promise<{ following: boolean; followers_count: number }> =>
    post(`/mobile/v1/users/${userId}/follow/`, {}),

  unfollowUser: (userId: number): Promise<void> =>
    apiFetch(`/mobile/v1/users/${userId}/follow/`, { method: "DELETE" }),

  listOrders: (params?: {
    page?: number;
    limit?: number;
  }): Promise<MobilePageResponse<MobileOrder>> => {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return get(`/mobile/v1/orders/${suffix}`);
  },

  getOrder: (orderId: number): Promise<MobileOrder> =>
    get(`/mobile/v1/orders/${orderId}/`),

  createOrder: (beatId: number, licenseId: number): Promise<MobileOrder> =>
    post(`/mobile/v1/orders/`, { beat_id: beatId, license_id: licenseId }),

  listThreads: (): Promise<{ data: MobileMessageThread[] }> =>
    get(`/mobile/v1/messages/`),

  getThread: (userId: number): Promise<MobileThreadDetailResponse> =>
    get(`/mobile/v1/messages/${userId}/`),

  sendMessage: (userId: number, content: string): Promise<MobileMessage> =>
    post(`/mobile/v1/messages/${userId}/send/`, { content }),

  listNotifications: (params?: {
    cursor?: string;
    limit?: number;
  }): Promise<MobileCursorResponse<MobileNotification>> => {
    const query = new URLSearchParams();
    if (params?.cursor) query.set("cursor", params.cursor);
    if (params?.limit) query.set("limit", String(params.limit));
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return get(`/mobile/v1/notifications/${suffix}`);
  },

  getUnreadNotificationCount: (): Promise<{ unread_count: number }> =>
    get(`/mobile/v1/notifications/unread_count/`),

  markNotificationRead: (notificationId: number): Promise<MobileNotification> =>
    post(`/mobile/v1/notifications/${notificationId}/read/`, {}),
};
