// Small Fetch API wrapper: attaches the access token and transparently
// refreshes it (once) when the server answers 401.

const KEY = 'canteenq_auth';

export const tokenStore = {
  get() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {
      return {};
    }
  },
  set(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  },
  clear() {
    localStorage.removeItem(KEY);
  },
};

let onAuthLost = () => {};
export const setOnAuthLost = (fn) => {
  onAuthLost = fn;
};

let refreshing = null; // share one refresh between parallel requests

export async function refreshTokens() {
  const { refreshToken } = tokenStore.get();
  if (!refreshToken) throw new Error('No refresh token');
  if (!refreshing) {
    refreshing = fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || 'Session expired');
        tokenStore.set({ accessToken: data.accessToken, refreshToken: data.refreshToken, user: data.user });
        return data;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export async function api(path, { method = 'GET', body, retry = true } = {}) {
  const { accessToken } = tokenStore.get();
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && retry && tokenStore.get().refreshToken && !path.startsWith('/auth/')) {
    try {
      await refreshTokens();
    } catch {
      tokenStore.clear();
      onAuthLost();
      throw new Error('Session expired, please log in again');
    }
    return api(path, { method, body, retry: false });
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

export const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
