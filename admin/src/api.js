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
  if (!res.ok) {
    const err = new Error(data.error || 'Xatolik yuz berdi');
    err.data = data;
    throw err;
  }
  return data;
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function resultLabel(r) {
  if (r.topicLabel) return r.topicLabel;
  if (r.topicNumber === 0) return 'Muqaddima';
  return r.topicNumber != null ? `${r.topicNumber}-hadis` : '—';
}

// Natija rangi: yashil — o'tgan (keyingi mavzu ochiladigan foiz), sariq — o'rtacha, qizil — past
export function scoreClass(score, passPercent) {
  return `score ${score >= passPercent ? 'ok' : score >= 40 ? 'mid' : 'bad'}`;
}

export function studentName(s) {
  if (!s) return '—';
  const full = [s.firstName, s.lastName].filter(Boolean).join(' ');
  return full || (s.username ? `@${s.username}` : "O'quvchi");
}

export function initials(name = '?') {
  const parts = String(name).replace('@', '').trim().split(/\s+/);
  return ((parts[0] || '?')[0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
}

export const STATUS = {
  active: { label: 'Faol', cls: 'tag ok' },
  pending: { label: 'Parol kiritmagan', cls: 'tag warn' },
  blocked: { label: 'Bloklangan', cls: 'tag bad' },
};

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// Oddiy hash-marshrutlash: #/courses/3 → { page: 'courses', id: 3 }
export function parseRoute(hash = window.location.hash) {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  return { page: parts[0] || 'dashboard', id: parts[1] ? Number(parts[1]) : null };
}

export function go(page, id) {
  window.location.hash = id ? `#/${page}/${id}` : `#/${page}`;
}
