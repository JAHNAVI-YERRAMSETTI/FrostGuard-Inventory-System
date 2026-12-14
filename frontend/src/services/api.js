import axios from 'axios';

const TOKEN_KEY = 'fg_token';

// Empty base URL = same origin; the Vite dev server proxies /api to http://localhost:2017.
export const API_BASE = import.meta.env.VITE_API_URL || '';

const api = axios.create({ baseURL: API_BASE, timeout: 60000 });

api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem(TOKEN_KEY);
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && !err.config?.url?.includes('/api/auth/login')) {
      onUnauthorized && onUnauthorized();
    }
    return Promise.reject(err);
  }
);

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Human readable message from an API error */
export function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback;
  if (err.response?.data instanceof Blob) return fallback;
  const d = err.response?.data;
  if (d?.message) return d.message;
  if (err.code === 'ECONNABORTED') return 'The server took too long to respond.';
  if (!err.response) return 'Cannot reach the FrostGuard server. Check that the backend is running.';
  return fallback;
}

export function fieldErrors(err) {
  return err?.response?.data?.fieldErrors || {};
}

/** Download a file (PDF / Excel) from an authenticated endpoint */
export async function download(url, params, fallbackName) {
  const res = await api.get(url, { params, responseType: 'blob' });
  const cd = res.headers['content-disposition'] || '';
  const m = /filename="?([^";]+)"?/.exec(cd);
  const name = m ? m[1] : fallbackName;
  const href = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 2000);
}

export const fileUrl = (path) => (path ? `${API_BASE}${path}` : null);

export default api;
