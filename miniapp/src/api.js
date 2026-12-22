export const tg = window.Telegram?.WebApp;

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.code = data && data.code;
    this.data = data || {};
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (tg?.initData) headers.Authorization = `tma ${tg.initData}`;
  if (body) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError("Internet aloqasini tekshiring", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || 'Xatolik yuz berdi', res.status, data);
  return data;
}

export function haptic(type) {
  try {
    if (type === 'success' || type === 'error' || type === 'warning') {
      tg?.HapticFeedback?.notificationOccurred(type);
    } else if (type === 'select') {
      tg?.HapticFeedback?.selectionChanged();
    } else {
      tg?.HapticFeedback?.impactOccurred(type || 'light');
    }
  } catch {
    // haptic qo'llab-quvvatlanmaydi
  }
}

const ONBOARD_KEY = 'ilm_onboarded_v2';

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

// Natijalar uchun mavzu belgisi (eski natijalarda topicLabel bo'lmasligi mumkin)
export function resultLabel(r) {
  if (r.topicLabel) return r.topicLabel;
  if (r.topicNumber === 0) return 'Muqaddima';
  return r.topicNumber != null ? `${r.topicNumber}-hadis` : 'Mavzu';
}

export function initials(name = '?') {
  const parts = String(name).replace('@', '').trim().split(/\s+/);
  return ((parts[0] || '?')[0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
}

export function minutesFor(questionCount, seconds = 15) {
  return Math.max(1, Math.round((questionCount * (seconds + 3)) / 60));
}

// Telegram bergan profil rasmi (Mini App ochilganda) va serverdagi katta o'lchamli rasm
export function tgPhoto() {
  return tg?.initDataUnsafe?.user?.photo_url || null;
}

export function avatarLg(url) {
  return url ? `${url}&w=lg` : null;
}

// Mavzudan yetarli foiz bilan o'tilganmi (shunda keyingi mavzu ochiladi)
export function isPassed(topic, settings) {
  return Boolean(topic.progress) && topic.progress.bestScore >= settings.passPercent;
}

// Bitta testdagi savollar soni (ustoz sozlamasi: 0 — mavzudagi barcha savollar)
export function quizSize(count, settings) {
  const limit = settings && settings.questionsPerQuiz;
  return limit > 0 ? Math.min(count, limit) : count;
}
