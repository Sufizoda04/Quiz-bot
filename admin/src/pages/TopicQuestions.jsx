import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';
import { api, go } from '../api.js';

const LETTERS = ['A', 'B', 'C', 'D'];
const EMPTY = { text: '', optionA: '', optionB: '', optionC: '', optionD: '', correctAnswer: 'A', timeLimit: 15 };

const BULK_EXAMPLE = `Islom necha narsa ustiga qurilgan?
A) 3 ta
B) 5 ta
C) 7 ta
D) 10 ta
JAVOB: B

Niyat qayerda bo'ladi?
A) Tilda
B) Qo'lda
C) Qalbda
D) Ko'zda
JAVOB: C`;

function QuestionForm({ topicId, initial, onSaved, onClose }) {
  const [form, setForm] = useState(initial ? { ...EMPTY, ...initial } : { ...EMPTY });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const body = { ...form, topicId };
      if (initial) await api(`/questions/${initial.id}`, { method: 'PUT', body });
      else await api('/questions', { method: 'POST', body });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initial ? 'Savolni tahrirlash' : "Yangi savol"} onClose={onClose} wide>
      <form className="form" onSubmit={submit}>
        <label>
          Savol matni
          <textarea rows={3} value={form.text} onChange={set('text')} placeholder="Savolni yozing..." autoFocus />
        </label>
        <div className="options-grid">
          {LETTERS.map((l) => (
            <label key={l} className={form.correctAnswer === l ? 'option-input correct' : 'option-input'}>
              <span className="option-head">
                <input type="radio" name="correct" checked={form.correctAnswer === l} onChange={() => setForm({ ...form, correctAnswer: l })} />
                Variant {l} {form.correctAnswer === l && <b className="ok-text">— to'g'ri javob</b>}
              </span>
              <input value={form[`option${l}`]} onChange={set(`option${l}`)} placeholder={`${l} variant`} />
            </label>
          ))}
        </div>
        <div className="form-row">
          <label>
            Vaqt (soniya)
            <input type="number" min="5" max="120" value={form.timeLimit} onChange={set('timeLimit')} />
          </label>
          <p className="muted small grow">To'g'ri javobni variant yonidagi doirachani bosib belgilang. O'quvchilarga variantlar shu tartibda chiqadi.</p>
        </div>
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

function BulkModal({ topicId, onSaved, onClose }) {
  const [text, setText] = useState('');
  const [check, setCheck] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (preview) => {
    setBusy(true);
    setError('');
    try {
      const r = await api('/questions/bulk', { method: 'POST', body: { topicId, text, preview } });
      if (preview) setCheck(r);
      else onSaved(r.count);
    } catch (err) {
      setCheck(err.data || null);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Ko'plab savol qo'shish"
      subtitle="Savollarni matn ko'rinishida joylashtiring (har bir savol orasida bo'sh qator)"
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn" onClick={() => setText(BULK_EXAMPLE)}>
            Namuna
          </button>
          <div className="grow" />
          <button className="btn" onClick={() => run(true)} disabled={busy || !text.trim()}>
            Tekshirish
          </button>
          <button className="btn btn-primary" onClick={() => run(false)} disabled={busy || !text.trim()}>
            <Icon name="upload" /> Qo'shish
          </button>
        </>
      }
    >
      <div className="bulk-grid">
        <textarea className="bulk-text" rows={16} value={text} onChange={(e) => { setText(e.target.value); setCheck(null); }} placeholder={BULK_EXAMPLE} />
        <div className="bulk-help">
          <h4>Format</h4>
          <ul>
            <li>Birinchi qator — savol matni</li>
            <li>
              Keyin 4 ta variant: <code>A)</code> <code>B)</code> <code>C)</code> <code>D)</code>
            </li>
            <li>
              Oxirida to'g'ri javob: <code>JAVOB: B</code>
            </li>
            <li>Savollar orasida bitta bo'sh qator</li>
          </ul>
          {check && (
            <div className={check.errors && check.errors.length ? 'check-box bad' : 'check-box ok'}>
              <b>{check.count || 0} ta savol topildi</b>
              {check.errors && check.errors.map((e) => <p key={e}>{e}</p>)}
            </div>
          )}
          {error && !check && <p className="error-text">{error}</p>}
        </div>
      </div>
    </Modal>
  );
}

export default function TopicQuestions({ id }) {
  const [topic, setTopic] = useState(null);
  const [course, setCourse] = useState(null);
  const [questions, setQuestions] = useState(null);
  const [form, setForm] = useState(null);
  const [bulk, setBulk] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    try {
      const [acc, qs] = await Promise.all([api(`/topics/${id}/access`), api(`/questions?topicId=${id}`)]);
      setTopic(acc.topic);
      setCourse(acc.topic.course);
      setQuestions(qs.questions);
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const remove = async (q) => {
    if (!window.confirm(`Savol o'chirilsinmi?\n\n«${q.text}»`)) return;
    await api(`/questions/${q.id}`, { method: 'DELETE' });
    load();
  };

  if (error) return <p className="error-text">{error}</p>;
  if (!questions) return <div className="spinner" />;

  return (
    <>
      <button className="back-link" onClick={() => go('courses', course.id)}>
        <Icon name="left" size={16} /> {course.emoji} {course.title}
      </button>
      <div className="page-head">
        <div>
          <h1>
            {topic.label}: {topic.title}
          </h1>
          <p className="muted">{questions.length} ta savol</p>
        </div>
        <div className="head-actions">
          <button className="btn" onClick={() => setBulk(true)}>
            <Icon name="upload" /> Ko'plab qo'shish
          </button>
          <button className="btn btn-primary" onClick={() => setForm('new')}>
            <Icon name="plus" /> Savol qo'shish
          </button>
        </div>
      </div>
      {notice && <div className="notice">{notice}</div>}

      <div className="q-list">
        {questions.map((q, i) => (
          <div key={q.id} className="q-item">
            <div className="q-item-head">
              <span className="q-no">{i + 1}</span>
              <p className="q-item-text">{q.text}</p>
              <div className="nowrap">
                <button className="icon-btn" title="Tahrirlash" onClick={() => setForm(q)}>
                  <Icon name="edit" />
                </button>
                <button className="icon-btn danger" title="O'chirish" onClick={() => remove(q)}>
                  <Icon name="trash" />
                </button>
              </div>
            </div>
            <div className="q-opts">
              {LETTERS.map((l) => (
                <span key={l} className={q.correctAnswer === l ? 'q-opt correct' : 'q-opt'}>
                  <b>{l})</b> {q[`option${l}`]}
                </span>
              ))}
            </div>
          </div>
        ))}
        {!questions.length && (
          <div className="empty">
            <Icon name="list" size={30} />
            <p>Bu mavzuda hali savol yo'q. «Savol qo'shish» yoki «Ko'plab qo'shish» tugmasini bosing.</p>
          </div>
        )}
      </div>

      {form && (
        <QuestionForm
          topicId={Number(id)}
          initial={form === 'new' ? null : form}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            load();
          }}
        />
      )}
      {bulk && (
        <BulkModal
          topicId={Number(id)}
          onClose={() => setBulk(false)}
          onSaved={(count) => {
            setBulk(false);
            setNotice(`✅ ${count} ta savol qo'shildi`);
            setTimeout(() => setNotice(''), 5000);
            load();
          }}
        />
      )}
    </>
  );
}
