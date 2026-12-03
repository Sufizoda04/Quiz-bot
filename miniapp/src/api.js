export const tg = window.Telegram?.WebApp;

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'ngrok-skip-browser-warning': '1' };
  if (tg?.initData) headers.Authorization = `tma ${tg.initData}`;
  if (body) headers['Content-Type'] = 'application/json';

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Xatolik yuz berdi');
  return data;
}

export function haptic(type) {
  try {
    if (type === 'success' || type === 'error' || type === 'warning') {
      tg?.HapticFeedback?.notificationOccurred(type);
    } else {
      tg?.HapticFeedback?.impactOccurred(type || 'light');
    }
  } catch {
    // haptic qo'llab-quvvatlanmaydi
  }
}

const ONBOARD_KEY = 'arbain_onboarded_v1';

function cloudSupported() {
  return Boolean(tg?.CloudStorage && tg.isVersionAtLeast?.('6.9'));
}

export function isOnboarded() {
  return new Promise((resolve) => {
    try {
      if (localStorage.getItem(ONBOARD_KEY) === '1') return resolve(true);
    } catch {
      // localStorage yo'q
    }
    if (!cloudSupported()) return resolve(false);
    const timer = setTimeout(() => resolve(false), 1500);
    tg.CloudStorage.getItem(ONBOARD_KEY, (err, value) => {
      clearTimeout(timer);
      resolve(!err && value === '1');
    });
    return null;
  });
}

export function setOnboarded() {
  try {
    localStorage.setItem(ONBOARD_KEY, '1');
  } catch {
    // localStorage yo'q
  }
  if (cloudSupported()) tg.CloudStorage.setItem(ONBOARD_KEY, '1');
}

export function formatDate(value) {
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function hadithLabel(number) {
  return number === 0 ? 'Muqaddima' : `${number}-hadis`;
}
