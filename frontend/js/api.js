/**
 * MediCore API Layer
 * Handles all HTTP communication with the Flask backend
 */
const BASE_URL = 'http://localhost:5000/api';

const Api = {
  token: localStorage.getItem('hms_token'),

  setToken(t) {
    this.token = t;
    if (t) localStorage.setItem('hms_token', t);
    else localStorage.removeItem('hms_token');
  },

  headers() {
    const h = { 'Content-Type': 'application/json' };
    if (this.token) h['Authorization'] = `Bearer ${this.token}`;
    return h;
  },

  async request(method, path, body = null) {
    const opts = { method, headers: this.headers() };
    if (body) opts.body = JSON.stringify(body);
    try {
      const res = await fetch(`${BASE_URL}${path}`, opts);
      const data = await res.json().catch(() => ({ error: 'Invalid server response' }));
      if (res.status === 401) {
        // Try refresh
        const refreshed = await this.tryRefresh();
        if (refreshed) {
          opts.headers = this.headers();
          const res2 = await fetch(`${BASE_URL}${path}`, opts);
          return { ok: res2.ok, status: res2.status, data: await res2.json().catch(() => ({})) };
        } else {
          Auth.logout();
          return { ok: false, status: 401, data };
        }
      }
      return { ok: res.ok, status: res.status, data };
    } catch (err) {
      return { ok: false, status: 0, data: { error: 'Cannot connect to server. Make sure the backend is running on port 5000.' } };
    }
  },

  async tryRefresh() {
    const rt = localStorage.getItem('hms_refresh');
    if (!rt) return false;
    try {
      const res = await fetch(`${BASE_URL}/refresh`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${rt}`, 'Content-Type': 'application/json' }
      });
      if (res.ok) {
        const data = await res.json();
        this.setToken(data.access_token);
        return true;
      }
    } catch { }
    return false;
  },

  get: (path) => Api.request('GET', path),
  post: (path, body) => Api.request('POST', path, body),
  put: (path, body) => Api.request('PUT', path, body),
  delete: (path) => Api.request('DELETE', path),
};
