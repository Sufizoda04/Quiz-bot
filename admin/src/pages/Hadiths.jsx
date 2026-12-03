import { useState } from 'react';
import usePoll from '../usePoll.js';
import Modal from '../components/Modal.jsx';
import { api, formatDate, hadithLabel } from '../api.js';

function HadithForm({ initial, onSaved, onClose }) {
  const [form, setForm] = useState({ number: initial?.number ?? '', title: initial?.title ?? '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (initial) await api(`/hadiths/${initial.id}`, { method: 'PUT', body: form });
      else await api('/hadiths', { method: 'POST', body: form });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initial ? 'Hadisni tahrirlash' : "Yangi hadis (bo'lim) qo'shish"} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label>
          Raqami (0 — Muqaddima)
          <input type="number" min="0" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} />
        </label>
        <label>
          Nomi
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Masalan: Amallar niyatlarga ko'radir" />
        </label>
        {error && <p className="error-text">{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>Bekor qilish</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Saqlanmoqda...' : 'Saqlash'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Hadiths() {
  const { data, error, reload } = usePoll(() => api('/hadiths').then((d) => d.hadiths), 20000);
  const [busy, setBusy] = useState(null);
  const [form, setForm] = useState(null); // null | 'new' | hadith
  const [msg, setMsg] = useState('');

  const toggle = async (h) => {
    if (!h.isOpen && h.questionCount === 0) {
      setMsg(`${hadithLabel(h.number)} uchun hali savol yo'q — avval "Savollar" bo'limida qo'shing.`);
      return;
    }
    setBusy(h.id);
    setMsg('');
    try {
      await api(`/hadiths/${h.id}/open`, { method: 'PATCH', body: { isOpen: !h.isOpen } });
      await reload();
      setMsg(h.isOpen ? `🔒 ${hadithLabel(h.number)} yopildi` : `🔓 ${hadithLabel(h.number)} o'quvchilar uchun ochildi`);
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(null);
    }
  };

  const remove = async (h) => {
    if (!window.confirm(`${hadithLabel(h.number)} va uning ${h.questionCount} ta savoli o'chirilsinmi? Natijalar tarixi saqlanib qoladi.`)) return;
    try {
      await api(`/hadiths/${h.id}`, { method: 'DELETE' });
      await reload();
    } catch (e) {
      setMsg(e.message);
    }
  };

  if (error) return <p className="error-text">{error}</p>;
  if (!data) return <div className="spinner" />;
  const openCount = data.filter((h) => h.isOpen).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Hadislar — testga ruxsat berish</h2>
          <p className="muted small">
            Darsda hadisni o'tib bo'lgach, «Ochish» tugmasini bosing — o'quvchilarda shu hadis testi paydo bo'ladi. Ochiq: {openCount} / {data.length}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setForm('new')}>+ Hadis qo'shish</button>
      </div>
      {msg && <div className="notice">{msg}</div>}

      <section className="panel">
        <table className="table">
          <thead>
            <tr>
              <th>№</th>
              <th>Nomi</th>
              <th>Savollar</th>
              <th>Ishlagan o'quvchilar</th>
              <th>Holat</th>
              <th>Ochilgan sana</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.map((h) => (
              <tr key={h.id} className={h.isOpen ? '' : 'row-muted'}>
                <td><b>{hadithLabel(h.number)}</b></td>
                <td>{h.title}</td>
                <td>{h.questionCount}</td>
                <td>{h.studentCount}</td>
                <td>{h.isOpen ? <span className="tag ok">🔓 Ochiq</span> : <span className="tag">🔒 Yopiq</span>}</td>
                <td className="nowrap muted">{h.isOpen ? formatDate(h.openedAt) : '—'}</td>
                <td className="nowrap actions">
                  <button className={h.isOpen ? 'btn btn-sm' : 'btn btn-sm btn-primary'} disabled={busy === h.id} onClick={() => toggle(h)}>
                    {h.isOpen ? 'Yopish' : 'Ochish'}
                  </button>
                  <button className="icon-btn" title="Tahrirlash" onClick={() => setForm(h)}>✏️</button>
                  <button className="icon-btn" title="O'chirish" onClick={() => remove(h)}>🗑</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {form && (
        <HadithForm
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
