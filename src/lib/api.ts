const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'https://alfa-api.servicesbr.duckdns.org/baruktv').replace(/\/+$/, '');
const TOKEN_KEY = 'btv_admin_token';

export function getToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

/** Cópia compatível com iOS Safari (clipboard API + fallback execCommand). */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback abaixo
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}, auth = true): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (auth) {
    const token = getToken();
    if (!token) throw new ApiError(401, 'Sessão não iniciada.');
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const text = await res.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { detail: text };
  }
  if (!res.ok) {
    if (res.status === 401 && auth) {
      setToken(null);
    }
    throw new ApiError(res.status, data?.detail || `Erro HTTP ${res.status}`);
  }
  return data as T;
}

export type PlanCode = 'trial_24h' | '30' | '90' | '180' | '365' | 'lifetime';

export const PLAN_CATALOG: { code: PlanCode; label: string; shortLabel: string }[] = [
  { code: 'trial_24h', label: 'Teste 24h (1x por TV)', shortLabel: '24h' },
  { code: '30', label: 'Mensal (30 dias)', shortLabel: 'Mensal' },
  { code: '90', label: 'Trimestral (90 dias)', shortLabel: 'Trimestral' },
  { code: '180', label: 'Semestral (180 dias)', shortLabel: 'Semestral' },
  { code: '365', label: 'Anual (365 dias)', shortLabel: 'Anual' },
  { code: 'lifetime', label: 'Vitalício', shortLabel: 'Vitalício' },
];

export interface AuthUser {
  username: string;
  role: 'admin' | 'reseller';
  name: string;
  reseller_id: number | null;
  must_change_password: boolean;
  allowed_plans?: string[];
}

export interface OverviewMetrics {
  pins: {
    total: number;
    available: number;
    active: number;
    expired: number;
    revoked: number;
    conversion_pct: number;
  };
  devices: {
    total: number;
    licensed: number;
    free: number;
  };
  engagement: {
    dau: { total: number; licensed: number; free: number };
    mau: { total: number; licensed: number; free: number };
    daily_series: { day: string; total: number; licensed: number; free: number }[];
  };
  distributions: {
    platforms: { platform: string; count: number }[];
    app_versions: { version: string; count: number }[];
    os_versions: { os_version: string; count: number }[];
  };
  health_7d: { event_type: string; count: number }[];
}

export interface PinItem {
  id: number;
  pin_code: string;
  pin_mask: string;
  status: 'available' | 'active' | 'expired' | 'revoked';
  label: string;
  batch_id: string;
  device_id: string | null;
  platform: string;
  validity_days: number | null;
  validity_hours?: number | null;
  is_trial?: boolean;
  expires_at: string | null;
  is_lifetime: boolean;
  reseller_id?: number | null;
  created_by?: string;
  reseller_name?: string | null;
  created_at: string;
  activated_at: string | null;
  revoked_at: string | null;
  revoke_reason: string;
  reset_count: number;
  device: {
    model: string;
    manufacturer: string;
    app_version: string;
    os_version: string;
    last_seen_at: string;
    tamper_flags: string;
  } | null;
}

export interface ResellerMetricsPlans {
  teste_24h: number;
  mensal: number;
  trimestral: number;
  semestral: number;
  anual: number;
  vitalicio: number;
  outros: number;
}

export interface ResellerItem {
  id: number;
  username: string;
  name: string;
  contact: string;
  notes: string;
  is_active: boolean;
  must_change_password: boolean;
  failed_login_attempts: number;
  locked_until: string | null;
  is_locked: boolean;
  allowed_plans: string[];
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
  metrics: {
    total_pins: number;
    active_pins: number;
    available_pins: number;
    expired_pins: number;
    revoked_pins: number;
    conversion_pct: number;
    created_7d: number;
    created_30d: number;
    plans: ResellerMetricsPlans;
  };
}

export interface ResellersResponse {
  summary: {
    total_resellers: number;
    active_resellers: number;
    total_pins_resellers: number;
    active_pins_resellers: number;
    available_pins_resellers: number;
    created_30d_resellers: number;
  };
  items: ResellerItem[];
}

export interface DeviceItem {
  device_id: string;
  platform: string;
  license_mode: 'free' | 'licensed';
  app_version: string;
  os_version: string;
  manufacturer: string;
  model: string;
  tamper_flags: string;
  terms_accepted_at: string | null;
  first_seen_at: string;
  last_seen_at: string;
  pin_mask: string | null;
  pin_label: string | null;
}

export interface ErrorEventItem {
  id: number;
  device_id: string;
  model: string | null;
  platform: string;
  event_type: string;
  app_version: string;
  os_version: string;
  error_code: string;
  detail: string;
  created_at: string;
}

export interface PlaylistSource {
  key: string;
  name: string;
  kind: 'channels' | 'vod' | 'meta' | 'm3u_extra';
  url: string;
  enabled: boolean;
  updated_at?: string;
}

export interface AuditItem {
  id: number;
  actor: string;
  action: string;
  target: string;
  ip: string;
  created_at: string;
}

export const api = {
  login: async (username: string, password: string) => {
    const res = await request<AuthUser & { access_token: string }>(
      '/api/v1/admin/login',
      { method: 'POST', body: JSON.stringify({ username, password }) },
      false,
    );
    setToken(res.access_token);
    return res;
  },
  me: () => request<AuthUser>('/api/v1/admin/me'),
  changePassword: async (currentPassword: string, newPassword: string) => {
    const res = await request<{ ok: boolean; access_token: string; must_change_password: boolean }>(
      '/api/v1/admin/change-password',
      {
        method: 'POST',
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      },
    );
    if (res.access_token) setToken(res.access_token);
    return res;
  },
  overview: () => request<OverviewMetrics>('/api/v1/admin/metrics/overview'),
  listPins: (status = 'all', q = '', page = 1, resellerId = 'all') =>
    request<{ items: PinItem[]; total: number; page: number; limit: number }>(
      `/api/v1/admin/pins?status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}&reseller_id=${encodeURIComponent(resellerId)}&page=${page}&limit=30`,
    ),
  generatePins: (
    quantity: number,
    label: string,
    validityDays: number | null = null,
    extra: { is_trial?: boolean; validity_hours?: number | null } = {},
  ) =>
    request<{ batch_id: string; pins: PinItem[] }>('/api/v1/admin/pins/generate', {
      method: 'POST',
      body: JSON.stringify({
        quantity,
        label,
        validity_days: validityDays,
        is_trial: Boolean(extra.is_trial),
        validity_hours: extra.validity_hours ?? null,
      }),
    }),
  updatePin: (
    id: number,
    payload: {
      label?: string;
      validity_days?: number | null;
      validity_hours?: number | null;
      is_trial?: boolean;
      make_lifetime?: boolean;
    },
  ) =>
    request<{ ok: boolean }>(`/api/v1/admin/pins/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  revokePin: (id: number, reason: string) =>
    request<{ ok: boolean }>(`/api/v1/admin/pins/${id}/revoke`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  resetPinDevice: (id: number) =>
    request<{ ok: boolean }>(`/api/v1/admin/pins/${id}/reset-device`, { method: 'POST' }),
  listResellers: () => request<ResellersResponse>('/api/v1/admin/resellers'),
  createReseller: (payload: {
    username: string;
    name: string;
    contact: string;
    notes: string;
    allowed_plans: string[];
  }) =>
    request<Omit<ResellerItem, 'metrics'>>('/api/v1/admin/resellers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateReseller: (
    id: number,
    payload: {
      username?: string;
      name?: string;
      contact?: string;
      notes?: string;
      is_active?: boolean;
      allowed_plans?: string[];
    },
  ) =>
    request<{ ok: boolean }>(`/api/v1/admin/resellers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  resetResellerPassword: (id: number) =>
    request<{ ok: boolean }>(`/api/v1/admin/resellers/${id}/reset-password`, { method: 'POST' }),
  unlockReseller: (id: number) =>
    request<{ ok: boolean }>(`/api/v1/admin/resellers/${id}/unlock`, { method: 'POST' }),
  deleteReseller: (id: number, revokePins = false) =>
    request<{ ok: boolean }>(`/api/v1/admin/resellers/${id}?revoke_pins=${revokePins ? 'true' : 'false'}`, {
      method: 'DELETE',
    }),
  listDevices: (mode = 'all', platform = 'all', q = '', page = 1) =>
    request<{ items: DeviceItem[]; total: number; page: number; limit: number }>(
      `/api/v1/admin/devices?mode=${encodeURIComponent(mode)}&platform=${encodeURIComponent(platform)}&q=${encodeURIComponent(q)}&page=${page}&limit=30`,
    ),
  healthErrors: (days = 7, platform = 'all') =>
    request<{ items: ErrorEventItem[] }>(
      `/api/v1/admin/health/errors?days=${days}&platform=${encodeURIComponent(platform)}`,
    ),
  getPlaylists: () => request<{ sources: PlaylistSource[] }>('/api/v1/admin/playlists'),
  updatePlaylists: (sources: PlaylistSource[]) =>
    request<{ ok: boolean }>('/api/v1/admin/playlists', {
      method: 'PUT',
      body: JSON.stringify({ sources }),
    }),
  getSettings: () =>
    request<{ downloader_code: string; updated_at: string | null }>('/api/v1/admin/settings'),
  updateSettings: (downloaderCode: string) =>
    request<{ ok: boolean; downloader_code: string; updated_at: string | null }>(
      '/api/v1/admin/settings',
      {
        method: 'PUT',
        body: JSON.stringify({ downloader_code: downloaderCode }),
      },
    ),
  auditLogs: () => request<{ items: AuditItem[] }>('/api/v1/admin/audit'),
};
