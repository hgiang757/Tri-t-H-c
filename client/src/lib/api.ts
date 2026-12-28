const TOKEN_KEY = 'pm_auth_token';
const DEVICE_ID_KEY = 'pm_device_id';

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: any;

  constructor(message: string, status: number, code?: string, details?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getDeviceId(): string {
  try {
    let existing = localStorage.getItem(DEVICE_ID_KEY);
    if (!existing) {
      const rand =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      existing = `pm_dev_${rand}`;
      localStorage.setItem(DEVICE_ID_KEY, existing);
    }
    return existing;
  } catch {
    return 'pm_dev_ephemeral';
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: {
    method?: string;
    body?: any;
    isFormData?: boolean;
  } = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'X-Device-Id': getDeviceId(),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!options.isFormData && options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`/api${endpoint}`, {
    method: options.method || 'GET',
    headers,
    credentials: 'include',
    body:
      options.body === undefined
        ? undefined
        : options.isFormData
          ? options.body
          : JSON.stringify(options.body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (
      res.status === 401 &&
      (data?.code === 'SESSION_CONFLICT_KICKED' || data?.code === 'DEVICE_MISMATCH') &&
      typeof window !== 'undefined'
    ) {
      window.dispatchEvent(
        new CustomEvent('pm:session-conflict', {
          detail: {
            code: data.code,
            message: data.error,
            activeDeviceLabel: data.active_device_label || null,
          },
        })
      );
    }
    throw new ApiError(data.error || `Lỗi máy chủ (${res.status})`, res.status, data?.code, data);
  }
  return data as T;
}

export function formatStudyDuration(seconds: number): string {
  if (!seconds || seconds < 60) return `${seconds || 0} giây`;
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs}g ${mins}p`;
  return `${mins} phút`;
}
