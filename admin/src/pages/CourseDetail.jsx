import { useEffect, useMemo, useState } from 'react';
import usePoll from '../usePoll.js';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';
import Toggle from '../components/Toggle.jsx';
import { CourseForm } from './Courses.jsx';
import { api, go, STATUS } from '../api.js';
import Avatar from '../components/Avatar.jsx';
import CourseCover from '../components/CourseCover.jsx';

function TopicForm({ courseId, initial, nextNumber, onSaved, onClose }) {
  const [form, setForm] = useState({ number: initial?.number ?? nextNumber, title: initial?.title ?? '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (initial) await api(`/topics/${initial.id}`, { method: 'PUT', body: form });
      else await api(`/courses/${courseId}/topics`, { method: 'POST', body: form });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initial ? 'Mavzuni tahrirlash' : 'Yangi mavzu'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <div className="form-row">
          <label>
            Raqami
            <input type="number" min="0" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} />
            <small className="muted">0 — muqaddima</small>
          </label>
          <label className="grow">
            Nomi
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Mavzu nomi" autoFocus />
          </label>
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

// Mavzu kimga ochiq: hammaga yoki tanlangan o'quvchilarga
export function TopicAccessModal({ topicId, onClose, onSaved }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [openForAll, setOpenForAll] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [notify, setNotify] = useState(true);
  const [q, setQ] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api(`/topics/${topicId}/access`)
      .then((d) => {
        setData(d);
        setOpenForAll(d.topic.openForAll);
        setSelected(new Set(d.students.filter((s) => s.hasAccess).map((s) => s.id)));
      })
      .catch((e) => setError(e.message));
  }, [topicId]);

  const visible = useMemo(() => {
    if (!data) return [];
    const term = q.trim().toLowerCase();
    return data.students.filter((s) => !term || [s.name, s.username].filter(Boolean).some((v) => v.toLowerCase().includes(term)));
  }, [data, q]);

  const toggle = (id) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const r = await api(`/topics/${topicId}/access`, {
        method: 'PUT',
        body: {
          openForAll,
          studentIds: [...selected],
          // oyna ochilgandagi ruxsatlar: shu orada testdan o'tib, mavzusi ochilganlar yopilib qolmasligi uchun
          knownIds: data.students.filter((s) => s.hasAccess).map((s) => s.id),
          notify,
        },
      });
      onSaved(r);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const t = data && data.topic;
  return (
    <Modal
      title={t ? `${t.label}: ${t.title}` : 'Ruxsatlar'}
      subtitle={t ? `${t.course.emoji} ${t.course.title} · kimga ochiq?` : ''}
      onClose={onClose}
      footer={
        data && (
          <>
            <Toggle checked={notify} onChange={setNotify} label="Ochilganlarga Telegram'da xabar yuborish" />
            <div className="grow" />
            <button className="btn" onClick={onClose}>
              Bekor qilish
            </button>
            <button className="btn btn-primary" onClick={save} disabled={saving}>
              {saving ? 'Saqlanmoqda...' : 'Saqlash'}
            </button>
          </>
        )
      }
    >
      {error && <p className="error-text">{error}</p>}
      {!data && !error && <div className="spinner" />}
      {data && (
        <>
          <div className={openForAll ? 'all-box on' : 'all-box'}>
            <Toggle checked={openForAll} onChange={setOpenForAll} />
            <div>
              <b>Hammaga ochiq</b>
              <p className="muted small">Barcha o'quvchilar (keyin qo'shiladiganlar ham) bu mavzuni ishlay oladi.</p>
            </div>
          </div>
          {!openForAll && (
            <>
              <div className="access-tools">
                <div className="search-box">
                  <Icon name="search" size={16} />
                  <input placeholder="O'quvchini qidirish" value={q} onChange={(e) => setQ(e.target.value)} />
                </div>
                <button className="btn btn-sm" onClick={() => setSelected(new Set(data.students.filter((s) => s.status === 'active').map((s) => s.id)))}>
                  Hammasini belgilash
                </button>
                <button className="btn btn-sm" onClick={() => setSelected(new Set())}>
                  Tozalash
                </button>
              </div>
              <p className="muted small">
                Belgilangan: <b>{selected.size}</b> / {data.students.length} o'quvchi
              </p>
              <div className="student-checks">
                {visible.map((s) => (
                  <label key={s.id} className={selected.has(s.id) ? 'check-row on' : 'check-row'}>
                    <input type="checkbox" checked={selected.has(s.id)} onChange={() => toggle(s.id)} />
                    <Avatar src={s.avatar} name={s.name} size="sm" />
                    <span className="grow">
                      <b>{s.name}</b>
                      {s.username && <span className="muted xs"> @{s.username}</span>}
                    </span>
                    {s.status !== 'active' && <span className={STATUS[s.status].cls}>{STATUS[s.status].label}</span>}
                  </label>
                ))}
                {!data.students.length && <p className="muted small">Hali parol kiritgan o'quvchilar yo'q.</p>}
              </div>
            </>
          )}
        </>
      )}
    </Modal>
  );
}

export default function CourseDetail({ id }) {
  const { data, error, reload } = usePoll(() => api(`/courses/${id}/topics`), 30000, [id]);
  const [topicForm, setTopicForm] = useState(null);
  const [courseForm, setCourseForm] = useState(false);
  const [accessId, setAccessId] = useState(null);
  const [notice, setNotice] = useState('');

  const removeTopic = async (t) => {
    if (!window.confirm(`«${t.label}: ${t.title}» va uning ${t.questionCount} ta savoli o'chirilsinmi? Natijalar tarixi saqlanib qoladi.`)) return;
    await api(`/topics/${t.id}`, { method: 'DELETE' });
    reload();
  };

  const removeCourse = async () => {
    if (!window.confirm(`«${data.course.title}» darsligi, uning barcha mavzulari va savollari o'chirilsinmi? Bu amalni qaytarib bo'lmaydi (natijalar tarixi saqlanadi).`)) return;
    await api(`/courses/${id}`, { method: 'DELETE' });
    go('courses');
  };

  if (error) return <p className="error-text">{error}</p>;
  if (!data) return <div className="spinner" />;
  const { course, topics, activeStudents, passPercent } = data;
  const nextNumber = topics.length ? Math.max(...topics.map((t) => t.number)) + 1 : 0;

  return (
    <>
      <button className="back-link" onClick={() => go('courses')}>
        <Icon name="left" size={16} /> Darsliklar
      </button>
      <div className="page-head">
        <div className="title-with-emoji">
          <CourseCover course={course} size={64} />
          <div>
            <h1>{course.title}</h1>
            <p className="muted">
              {topics.length} mavzu · {topics.reduce((s, t) => s + t.questionCount, 0)} savol · {activeStudents} faol o'quvchi
              {!course.isActive && ' · o\'quvchilardan yashirilgan'}
            </p>
          </div>
        </div>
        <div className="head-actions">
          <button className="btn" onClick={() => setCourseForm(true)}>
            <Icon name="edit" /> Tahrirlash
          </button>
          <button className="btn btn-primary" onClick={() => setTopicForm('new')}>
            <Icon name="plus" /> Mavzu qo'shish
          </button>
        </div>
      </div>

      <div className="hint-box">
        <Icon name="unlock" size={18} />
        <p>
          Birinchi mavzuni <b>«Ruxsat»</b> tugmasi orqali oching (masalan, hammaga). Testdan <b>{passPercent}%</b> va undan yuqori
          olgan o'quvchiga keyingi mavzu <b>avtomatik ochiladi</b>, kam olganlar qayta topshiradi. Istalgan mavzuni «Ruxsat»
          orqali o'zingiz ham ochishingiz mumkin.
        </p>
      </div>
      {notice && <div className="notice">{notice}</div>}

      <section className="panel">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Mavzu</th>
                <th>Nomi</th>
                <th>Savollar</th>
                <th>Kimga ochiq</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {topics.map((t) => (
                <tr key={t.id}>
                  <td className="nowrap">
                    <b>{t.label}</b>
                  </td>
                  <td>{t.title}</td>
                  <td>
                    <button className="link-btn" onClick={() => go('topics', t.id)}>
                      {t.questionCount} ta <Icon name="right" size={13} />
                    </button>
                  </td>
                  <td>
                    {t.openForAll ? (
                      <span className="tag ok">
                        <Icon name="unlock" size={13} /> Hammaga
                      </span>
                    ) : t.accessCount ? (
                      <span className="tag brand">
                        <Icon name="users" size={13} /> {t.accessCount} ta o'quvchi
                      </span>
                    ) : (
                      <span className="tag">
                        <Icon name="lock" size={13} /> Yopiq
                      </span>
                    )}
                  </td>
                  <td className="nowrap actions">
                    <button className="btn btn-sm btn-primary" onClick={() => setAccessId(t.id)} disabled={!t.questionCount} title={!t.questionCount ? "Avval savol qo'shing" : ''}>
                      <Icon name="unlock" size={15} /> Ruxsat
                    </button>
                    <button className="icon-btn" title="Savollar" onClick={() => go('topics', t.id)}>
                      <Icon name="list" />
                    </button>
                    <button className="icon-btn" title="Tahrirlash" onClick={() => setTopicForm(t)}>
                      <Icon name="edit" />
                    </button>
                    <button className="icon-btn danger" title="O'chirish" onClick={() => removeTopic(t)}>
                      <Icon name="trash" />
                    </button>
                  </td>
                </tr>
              ))}
              {!topics.length && (
                <tr>
                  <td colSpan={5} className="muted center">
                    Hali mavzular yo'q — «Mavzu qo'shish» tugmasini bosing
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="danger-zone">
        <button className="btn btn-danger-ghost" onClick={removeCourse}>
          <Icon name="trash" /> Darslikni o'chirish
        </button>
      </div>

      {topicForm && (
        <TopicForm
          courseId={course.id}
          initial={topicForm === 'new' ? null : topicForm}
          nextNumber={nextNumber}
          onClose={() => setTopicForm(null)}
          onSaved={() => {
            setTopicForm(null);
            reload();
          }}
        />
      )}
      {courseForm && (
        <CourseForm
          initial={course}
          onClose={() => setCourseForm(false)}
          onSaved={() => {
            setCourseForm(false);
            reload();
          }}
        />
      )}
      {accessId && (
        <TopicAccessModal
          topicId={accessId}
          onClose={() => setAccessId(null)}
          onSaved={(r) => {
            setAccessId(null);
            setNotice(
              `Saqlandi: ${r.added} ta o'quvchiga ochildi, ${r.removed} ta yopildi${r.notified ? `, ${r.notified} ta xabar yuborildi` : ''}.`,
            );
            setTimeout(() => setNotice(''), 6000);
            reload();
          }}
        />
      )}
    </>
  );
}
