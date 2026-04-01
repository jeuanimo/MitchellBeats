const API_BASE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL) ||
  "http://localhost:8000/api";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access_token");
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;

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
    const msg = body?.detail || body?.non_field_errors?.[0] || `Request failed: ${res.status}`;
    const err = new Error(msg) as Error & { status: number };
    err.status = res.status;
    throw err;
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export type MvpBeat = {
  id: number;
  title: string;
  slug: string;
  producer: number;
  producer_username: string;
  description?: string;
  bpm: number;
  musical_key: string;
  genre: number;
  genre_name: string;
  price: string;
  cover_image: string | null;
  preview_file?: string | null;
  is_active: boolean;
  created_at: string;
};

export type LicenseType = {
  id: number;
  name: string;
  code: string;
  description: string;
  price_multiplier: string | null;
  fixed_price: string | null;
  is_active: boolean;
};

export const mvpApi = {
  listBeats: (): Promise<MvpBeat[]> => apiFetch("/mvp/catalog/beats/"),

  getBeat: (slug: string): Promise<MvpBeat> => apiFetch(`/mvp/catalog/beats/${slug}/`),

  listGenres: (): Promise<Array<{ id: number; name: string; slug: string }>> =>
    apiFetch("/mvp/catalog/genres/"),

  listLicenseTypes: (): Promise<LicenseType[]> => apiFetch("/mvp/licenses/types/"),

  checkout: (beatSlug: string, licenseCode: string): Promise<any> =>
    apiFetch("/mvp/orders/checkout/", {
      method: "POST",
      body: JSON.stringify({ beat_slug: beatSlug, license_code: licenseCode }),
    }),

  createBeat: (form: FormData): Promise<MvpBeat> =>
    apiFetch("/mvp/catalog/beats/", {
      method: "POST",
      body: form,
    }),
};
