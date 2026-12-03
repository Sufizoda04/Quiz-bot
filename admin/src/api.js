const KEY = 'arbain_admin_password';

export function getPassword() {
  try {
    return sessionStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
}

export function setPassword(value) {
  try {
    if (value) sessionStorage.setItem(KEY, value);
    else sessionStorage.removeItem(KEY);
  } catch {
    // storage yo'q
  }
}

export class AuthError extends Error {}

export async function api(path, { method = 'GET', body, password } = {}) {
  const headers = { 'x-admin-password': password ?? getPassword() };
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(`/api/admin${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    if (password === undefined) window.dispatchEvent(new Event('admin-auth-failed'));
    throw new AuthError(data.error || "Parol noto'g'ri");
  }
  if (!res.ok) throw new Error(data.error || 'Xatolik yuz berdi');
  return data;
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function hadithLabel(number) {
  if (number === null || number === undefined) return '—';
  return number === 0 ? 'Muqaddima' : `${number}-hadis`;
}

export function studentName(s) {
  if (!s) return '—';
  const full = [s.firstName, s.lastName].filter(Boolean).join(' ');
  return full || (s.username ? `@${s.username}` : "O'quvchi");
}
