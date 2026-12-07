import { useState } from 'react';
import usePoll from '../usePoll.js';
import Icon from '../components/Icon.jsx';
import { api, formatDate, go, STATUS } from '../api.js';
import Avatar from '../components/Avatar.jsx';

const FILTERS = [
  { id: 'all', label: 'Hammasi' },
  { id: 'active', label: 'Faol' },
  { id: 'pending', label: 'Parol kiritmagan' },
  { id: 'blocked', label: 'Bloklangan' },
];

export default function Students() {
  const { data, error, reload } = usePoll(() => api('/students').then((d) => d.students));
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(null);

  const patch = async (e, s, body) => {
    e.stopPropagation();
    setBusy(s.id);
    try {
      await api(`/students/${s.id}`, { method: 'PATCH', body });
      await reload();
    } finally {
      setBusy(null);
    }
  };

  if (error) return <p className="error-text">{error}</p>;
  if (!data) return <div className="spinner" />;

  const term = q.trim().toLowerCase();
  const list = data
    .filter((s) => filter === 'all' || s.status === filter)
    .filter((s) => !term || [s.name, s.username, s.phone, String(s.telegramId)].filter(Boolean).some((v) => v.toLowerCase().includes(term)));
  const count = (f) => (f === 'all' ? data.length : data.filter((s) => s.status === f).length);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>O'quvchilar</h1>
          <p className="muted">Reyting bo'yicha tartiblangan · profil va ruxsatlar uchun qatorni bosing</p>
        </div>
        <div className="search-box">
          <Icon name="search" size={16} />
          <input placeholder="Ism, username, telefon yoki ID" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      <div className="tabs">
        {FILTERS.map((f) => (
          <button key={f.id} className={filter === f.id ? 'tab on' : 'tab'} onClick={() => setFilter(f.id)}>
            {f.label} <span className="tab-count">{count(f.id)}</span>
          </button>
        ))}
      </div>

      <section className="panel">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>O'rin</th>
                <th>O'quvchi</th>
                <th>Telefon</th>
                <th>Holat</th>
                <th>Token</th>
                <th>To'g'ri / Xato / Pass</th>
                <th>Testlar</th>
                <th>Qo'shilgan</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id} className="clickable" onClick={() => go('students', s.id)}>
                  <td>
                    <b>{s.rank ?? '—'}</b>
                  </td>
                  <td>
                    <div className="person">
                      <Avatar src={s.avatar} name={s.name} size="sm" />
                      <div>
                        <b>{s.name}</b>
                        <p className="muted xs">{s.username ? `@${s.username}` : `ID: ${s.telegramId}`}</p>
                      </div>
                    </div>
                  </td>
                  <td className="nowrap">{s.phone || '—'}</td>
                  <td>
                    <span className={STATUS[s.status].cls}>{STATUS[s.status].label}</span>
                  </td>
                  <td>
                    <b className="gold-text">{s.totalTokens}</b>
                  </td>
                  <td className="nowrap">
                    {s.totalCorrect} / {s.totalWrong} / {s.totalPass}
                  </td>
                  <td>{s.attempts}</td>
                  <td className="nowrap muted">{formatDate(s.createdAt)}</td>
                  <td className="nowrap actions">
                    {s.status === 'pending' && (
                      <button className="btn btn-sm btn-primary" disabled={busy === s.id} onClick={(e) => patch(e, s, { isApproved: true })}>
                        Tasdiqlash
                      </button>
                    )}
                    {s.status === 'blocked' ? (
                      <button className="btn btn-sm" disabled={busy === s.id} onClick={(e) => patch(e, s, { isBlocked: false })}>
                        Blokdan chiqarish
                      </button>
                    ) : (
                      <button className="icon-btn danger" title="Bloklash" disabled={busy === s.id} onClick={(e) => patch(e, s, { isBlocked: true })}>
                        <Icon name="shield" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {!list.length && (
                <tr>
                  <td colSpan={9} className="muted center">
                    Hech kim topilmadi
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
