import { useEffect, useState } from 'react';
import Modal from '../components/Modal.jsx';
import { api, hadithLabel } from '../api.js';

const LETTERS = ['A', 'B', 'C', 'D'];
const EMPTY = { hadithId: '', text: '', optionA: '', optionB: '', optionC: '', optionD: '', correctAnswer: 'A', timeLimit: 15 };

function QuestionForm({ initial, hadiths, defaultHadithId, onSaved, onClose }) {
  const [form, setForm] = useState(
    initial
      ? { ...EMPTY, ...initial }
      : { ...EMPTY, hadithId: defaultHadithId || hadiths[0]?.id || '' },
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (initial) await api(`/questions/${initial.id}`, { method: 'PUT', body: form });
      else await api('/questions', { method: 'POST', body: form });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initial ? 'Savolni tahrirlash' : "Yangi savol qo'shish"} onClose={onClose} wide>
      <form className="form" onSubmit={submit}>
        <div className="form-row">
          <label className="grow">
            Kitob bo'limi (hadis)
            <select value={form.hadithId} onChange={set('hadithId')}>
              {hadiths.map((h) => (
                <option key={h.id} value={h.id}>{hadithLabel(h.number)}: {h.title}</option>
              ))}
            </select>
          </label>
          <label>
            Vaqt (soniya)
            <input type="number" min="5" max="120" value={form.timeLimit} onChange={set('timeLimit')} />
          </label>
        </div>
        <label>
          Savol matni
          <textarea rows={3} value={form.text} onChange={set('text')} placeholder="Savolni yozing..." />
        </label>
        <div className="options-grid">
          {LETTERS.map((l) => (
            <label key={l} className={form.correctAnswer === l ? 'option-input correct' : 'option-input'}>
              <span className="option-head">
                <input
                  type="radio"
                  name="correct"
                  checked={form.correctAnswer === l}
                  onChange={() => setForm({ ...form, correctAnswer: l })}
                />
                Variant {l} {form.correctAnswer === l && <b className="ok-text">— to'g'ri javob</b>}
              </span>
              <input value={form[`option${l}`]} onChange={set(`option${l}`)} placeholder={`${l} variant`} />
            </label>
          ))}
        </div>
        <p className="muted small">To'g'ri javobni variant yonidagi doirachani bosib belgilang.</p>
        {error && <p className="error-text">{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>Bekor qilish</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Saqlanmoqda...' : 'Saqlash'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Questions() {
  const [hadiths, setHadiths] = useState([]);
  const [questions, setQuestions] = useState(null);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(null); // null | 'new' | question
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [h, q] = await Promise.all([
        api('/hadiths'),
        api(`/questions${filter ? `?hadithId=${filter}` : ''}`),
      ]);
      setHadiths(h.hadiths);
      setQuestions(q.questions);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const remove = async (q) => {
    if (!window.confirm(`Savol o'chirilsinmi?\n\n«${q.text}»`)) return;
    try {
      await api(`/questions/${q.id}`, { method: 'DELETE' });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const term = search.trim().toLowerCase();
  const list = (questions || []).filter(
    (q) => !term || [q.text, q.optionA, q.optionB, q.optionC, q.optionD].some((v) => v.toLowerCase().includes(term)),
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Savollar</h2>
          <p className="muted small">{questions ? `${list.length} ta savol` : 'Yuklanmoqda...'} · kitob asosida tuzilgan test savollari</p>
        </div>
        <div className="toolbar">
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">Barcha hadislar</option>
            {hadiths.map((h) => (
              <option key={h.id} value={h.id}>{hadithLabel(h.number)}: {h.title}</option>
            ))}
          </select>
          <input className="search" placeholder="🔍 Qidirish" value={search} onChange={(e) => setSearch(e.target.value)} />
          <button className="btn btn-primary" disabled={!hadiths.length} onClick={() => setForm('new')}>+ Savol qo'shish</button>
        </div>
      </div>
      {error && <p className="error-text">{error}</p>}

      <section className="panel">
        {!questions ? (
          <div className="spinner" />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Bo'lim</th>
                <th>Savol</th>
                <th>A</th>
                <th>B</th>
                <th>C</th>
                <th>D</th>
                <th>Javob</th>
                <th>⏱</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((q) => (
                <tr key={q.id}>
                  <td className="nowrap"><b>{hadithLabel(q.hadith.number)}</b></td>
                  <td className="q-text">{q.text}</td>
                  {LETTERS.map((l) => (
                    <td key={l} className={q.correctAnswer === l ? 'cell-correct' : ''}>{q[`option${l}`]}</td>
                  ))}
                  <td><span className="tag ok">{q.correctAnswer}</span></td>
                  <td className="nowrap">{q.timeLimit}s</td>
                  <td className="nowrap actions">
                    <button className="icon-btn" title="Tahrirlash" onClick={() => setForm(q)}>✏️</button>
                    <button className="icon-btn" title="O'chirish" onClick={() => remove(q)}>🗑</button>
                  </td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan={9} className="muted center">Savollar yo'q</td></tr>}
            </tbody>
          </table>
        )}
      </section>

      {form && (
        <QuestionForm
          initial={form === 'new' ? null : form}
          hadiths={hadiths}
          defaultHadithId={filter}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            load();
          }}
        />
      )}
    </>
  );
}
