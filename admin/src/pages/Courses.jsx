import { useState } from 'react';
import usePoll from '../usePoll.js';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';
import Toggle from '../components/Toggle.jsx';
import CourseCover from '../components/CourseCover.jsx';
import { StarBadge } from '../components/Ornaments.jsx';
import { api, go } from '../api.js';

export function CourseForm({ initial, onSaved, onClose }) {
  const [form, setForm] = useState({
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    emoji: initial?.emoji ?? '📖',
    unitName: initial?.unitName ?? 'mavzu',
    sortOrder: initial?.sortOrder ?? 0,
    isActive: initial?.isActive ?? true,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (initial) await api(`/courses/${initial.id}`, { method: 'PUT', body: form });
      else await api('/courses', { method: 'POST', body: form });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initial ? 'Darslikni tahrirlash' : 'Yangi darslik'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <div className="form-row">
          <label className="emoji-field">
            Belgi
            <input value={form.emoji} onChange={set('emoji')} maxLength={8} />
          </label>
          <label className="grow">
            Nomi
            <input value={form.title} onChange={set('title')} placeholder="Masalan: Qirq hadis sharhi" autoFocus />
          </label>
        </div>
        <label>
          Qisqacha tavsif
          <textarea rows={2} value={form.description} onChange={set('description')} placeholder="O'quvchilar ko'radigan qisqa izoh" />
        </label>
        <div className="form-row">
          <label className="grow">
            Mavzu birligi
            <input value={form.unitName} onChange={set('unitName')} placeholder="hadis, dars, bob, mavzu..." />
            <small className="muted">O'quvchilarga «3-{form.unitName || 'mavzu'}» ko'rinishida chiqadi</small>
          </label>
          <label>
            Tartib
            <input type="number" value={form.sortOrder} onChange={set('sortOrder')} />
          </label>
        </div>
        <Toggle
          checked={form.isActive}
          onChange={(v) => setForm({ ...form, isActive: v })}
          label={form.isActive ? "O'quvchilarga ko'rinadi" : "Yashirin (o'quvchilar ko'rmaydi)"}
        />
        {error && <p className="error-text">{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>
            Bekor qilish
          </button>
          <button className="btn btn-primary" disabled={saving}>
            {saving ? 'Saqlanmoqda...' : 'Saqlash'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Courses() {
  const { data, error, reload } = usePoll(() => api('/courses').then((d) => d.courses), 30000);
  const [form, setForm] = useState(null);

  if (error) return <p className="error-text">{error}</p>;
  if (!data) return <div className="spinner" />;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Darsliklar</h1>
          <p className="muted">Har bir darslik — alohida kitob yoki kurs. Ichida mavzular va savollar bo'ladi.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setForm('new')}>
          <Icon name="plus" /> Yangi darslik
        </button>
      </div>

      <div className="course-grid">
        {data.map((c) => (
          <div key={c.id} className={c.isActive ? 'course-tile' : 'course-tile hidden'}>
            <div className="course-tile-top">
              <CourseCover course={c} size={54} />
              <span className={c.isActive ? 'tag ok' : 'tag'}>{c.isActive ? 'Faol' : 'Yashirin'}</span>
            </div>
            <h3>{c.title}</h3>
            {c.description && <p className="muted small">{c.description}</p>}
            <div className="course-tile-stats">
              <span>
                <b>{c.topicCount}</b> mavzu
              </span>
              <span>
                <b>{c.questionCount}</b> savol
              </span>
              <span>
                <b>{c.grantCount}</b> ruxsat
              </span>
            </div>
            <div className="tile-progress">
              <span className="progress">
                <i style={{ width: `${c.topicCount ? Math.round(((c.openTopicCount || 0) / c.topicCount) * 100) : 0}%` }} />
              </span>
              <span className="muted xs">
                {c.openTopicCount || 0} / {c.topicCount} mavzu ochiq
              </span>
            </div>
            <div className="course-tile-actions">
              <button className="btn btn-primary btn-sm" onClick={() => go('courses', c.id)}>
                Mavzular <Icon name="right" size={15} />
              </button>
              <button className="icon-btn" title="Tahrirlash" onClick={() => setForm(c)}>
                <Icon name="edit" />
              </button>
            </div>
          </div>
        ))}
        <button className="course-tile add" onClick={() => setForm('new')}>
          <StarBadge tone="plain" size={52}>
            <Icon name="plus" size={22} />
          </StarBadge>
          <span>Yangi darslik qo'shish</span>
        </button>
      </div>

      {form && (
        <CourseForm
          initial={form === 'new' ? null : form}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            reload();
          }}
        />
      )}
    </>
  );
}
