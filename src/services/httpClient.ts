import type {
  AppState,
  CreatePostPayload,
  PrivacySettings,
  RegistrationPayload,
  SafetyReport,
} from '../types/domain.ts';

const TOKEN_STORAGE_KEY = 'sparzi_session_token_v2';
let memoryToken: string | null = null;

function hasWebStorage(): boolean {
  try {
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis && Boolean(globalThis.localStorage);
  } catch {
    return false;
  }
}

export function getStoredToken(): string | null {
  if (hasWebStorage()) {
    try {
      return globalThis.localStorage.getItem(TOKEN_STORAGE_KEY) || memoryToken;
    } catch {
      return memoryToken;
    }
  }
  return memoryToken;
}

export function setStoredToken(token: string | null): void {
  memoryToken = token;
  if (hasWebStorage()) {
    try {
      if (token) globalThis.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      else globalThis.localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {}
  }
}

function resolveApiBase(): string | null {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) return configured.replace(/\/+$/, '');
  if (typeof globalThis !== 'undefined' && 'location' in globalThis && globalThis.location?.origin?.startsWith('http')) {
    if (globalThis.location.hostname.endsWith('.github.io')) {
      return null;
    }
    return globalThis.location.origin;
  }
  return 'http://127.0.0.1:3001';
}

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  status: number;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<ApiResult<T>> {
  const base = resolveApiBase();
  if (!base) {
    return { ok: false, status: 0, error: 'Static hosting mode (local demo active).' };
  }
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(`${base}${path}`, {
      ...init,
      headers,
    });
    const contentType = res.headers.get('content-type') || '';
    const text = await res.text();
    const isJson = contentType.includes('application/json');
    const json = text && isJson
      ? (JSON.parse(text) as T & { error?: string })
      : ({} as T & { error?: string });
    if (!res.ok) {
      return { ok: false, status: res.status, error: json.error || `Request failed (${res.status})` };
    }
    if (!isJson) {
      return { ok: false, status: res.status, error: 'Unexpected non-JSON API response.' };
    }
    return { ok: true, status: res.status, data: json };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Network unavailable.',
    };
  }
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  state: AppState;
}

export const sparziApi = {
  health: () =>
    request<{ ok: boolean; service: string; storage: string; demoLoginEnabled: boolean }>('/api/health'),

  bootstrap: () => request<{ state: AppState }>('/api/bootstrap'),

  register: (payload: RegistrationPayload & { password: string }) =>
    request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (handle: string, password: string) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ handle, password }),
    }),

  demoLogin: (personaId: string) =>
    request<AuthResponse>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ personaId }),
    }),

  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  createPost: (payload: CreatePostPayload) =>
    request<{ postId: string; state: AppState }>('/api/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  postToggle: (postId: string, action: 'like' | 'respark' | 'save' | 'pin') =>
    request<{ state: AppState }>(`/api/posts/${encodeURIComponent(postId)}/${action}`, { method: 'POST' }),

  votePoll: (postId: string, optionId: string) =>
    request<{ state: AppState }>(`/api/posts/${encodeURIComponent(postId)}/poll`, {
      method: 'POST',
      body: JSON.stringify({ optionId }),
    }),

  addComment: (postId: string, body: string) =>
    request<{ state: AppState }>(`/api/posts/${encodeURIComponent(postId)}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),

  markStorySeen: (storyId: string) =>
    request<{ state: AppState }>(`/api/stories/${encodeURIComponent(storyId)}/seen`, { method: 'POST' }),

  toggleCircleJoin: (circleId: string) =>
    request<{ state: AppState }>(`/api/circles/${encodeURIComponent(circleId)}/join`, { method: 'POST' }),

  watchAction: (watchId: string, action: 'like' | 'save' | 'follow') =>
    request<{ state: AppState }>(`/api/watch/${encodeURIComponent(watchId)}/${action}`, { method: 'POST' }),

  markConversationRead: (convId: string) =>
    request<{ state: AppState }>(`/api/messages/${encodeURIComponent(convId)}/read`, { method: 'POST' }),

  sendMessage: (convId: string, body: string) =>
    request<{ state: AppState }>(`/api/messages/${encodeURIComponent(convId)}`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),

  reactMessage: (convId: string, msgId: string, emoji: string) =>
    request<{ state: AppState }>(
      `/api/messages/${encodeURIComponent(convId)}/${encodeURIComponent(msgId)}/react`,
      { method: 'POST', body: JSON.stringify({ emoji }) },
    ),

  markNotifRead: (id: string) =>
    request<{ state: AppState }>(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' }),

  markAllNotifsRead: () =>
    request<{ state: AppState }>('/api/notifications/read-all', { method: 'POST' }),

  updateSettings: (patch: Partial<PrivacySettings>) =>
    request<{ state: AppState }>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  updateProfile: (patch: { displayName?: string; bio?: string; interests?: string[] }) =>
    request<{ state: AppState }>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  blockUser: (userId: string) =>
    request<{ state: AppState }>('/api/safety/block', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),

  unblockUser: (userId: string) =>
    request<{ state: AppState }>(`/api/safety/block/${encodeURIComponent(userId)}`, { method: 'DELETE' }),

  muteUser: (userId: string) =>
    request<{ state: AppState }>('/api/safety/mute', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),

  unmuteUser: (userId: string) =>
    request<{ state: AppState }>(`/api/safety/mute/${encodeURIComponent(userId)}`, { method: 'DELETE' }),

  submitReport: (
    targetType: SafetyReport['targetType'],
    targetId: string,
    targetLabel: string,
    reason: string,
  ) =>
    request<{ state: AppState }>('/api/safety/report', {
      method: 'POST',
      body: JSON.stringify({ targetType, targetId, targetLabel, reason }),
    }),

  exportData: () => request<Record<string, unknown>>('/api/export'),

  deleteAccount: () => request<{ ok: boolean; deleted: boolean }>('/api/account', { method: 'DELETE' }),
};
