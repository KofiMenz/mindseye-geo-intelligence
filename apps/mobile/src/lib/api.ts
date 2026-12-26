import * as SecureStore from 'expo-secure-store';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4200';
const TOKEN_KEY = 'mindseye.session';

export interface Session {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    orgId: string | null;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    permissions: string[];
  };
}

// Session lives in memory for synchronous access and is persisted to the
// platform keystore (iOS Keychain / Android Keystore) via expo-secure-store.
let memorySession: Session | null = null;
let hydrated = false;

export function getSession(): Session | null {
  return memorySession;
}

/** Call once at app start (root layout) to restore the persisted session. */
export async function loadSession(): Promise<Session | null> {
  if (hydrated) return memorySession;
  hydrated = true;
  try {
    const raw = await SecureStore.getItemAsync(TOKEN_KEY);
    if (raw) memorySession = JSON.parse(raw) as Session;
  } catch {
    memorySession = null;
  }
  return memorySession;
}

export function setSession(session: Session) {
  memorySession = session;
  void SecureStore.setItemAsync(TOKEN_KEY, JSON.stringify(session)).catch(() => {});
}

export function clearSession() {
  memorySession = null;
  void SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const session = getSession();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (session?.accessToken) headers.Authorization = `Bearer ${session.accessToken}`;

  const res = await fetch(`${API_URL}/api/v1${path}`, { ...options, headers });

  if (res.status === 401 && session?.refreshToken) {
    const refreshed = await refreshSession();
    if (refreshed) return request<T>(path, options);
    clearSession();
    throw new ApiError(401, 'Session expired');
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message = Array.isArray(body.message)
      ? body.message.join(', ')
      : body.message ?? `Request failed (${res.status})`;
    throw new ApiError(res.status, message);
  }
  return res.json() as Promise<T>;
}

async function refreshSession(): Promise<boolean> {
  const session = getSession();
  if (!session?.refreshToken) return false;
  try {
    const res = await fetch(`${API_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as Session;
    setSession({ ...session, ...data });
    return true;
  } catch {
    return false;
  }
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body ?? {}) }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body ?? {}) }),
  login: (email: string, password: string) =>
    request<Session>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (payload: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    orgName?: string;
  }) =>
    request<Session>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
