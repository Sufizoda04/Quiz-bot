import { useState } from 'react';
import usePoll from '../usePoll.js';
import { api, formatDate } from '../api.js';

export default function Students({ onOpen }) {
  const { data, error } = usePoll(() => api('/students').then((d) => d.students));
  const [q, setQ] = useState('');

  if (error) return <p className="error-text">{error}</p>;
  if (!data) return <div className="spinner" />;

  const term = q.trim().toLowerCase();
  const list = term
    ? data.filter((s) =>
        [s.name, s.username, s.phone, String(s.telegramId)].filter(Boolean).some((v) => v.toLowerCase().includes(term)),
      )
    : data;

  return (
    <>
      <div className="page-head">
        <div>
          <h2>O'quvchilar profillari</h2>
          <p className="muted small">Jami {data.length} ta · reyting bo'yicha tartiblangan · profilni ochish uchun qatorni bosing</p>
        </div>
        <input className="search" placeholder="🔍 Ism, username, telefon yoki ID" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <section className="panel">
        <table className="table">
          <thead>
            <tr>
              <th>O'rin</th>
              <th>Ism</th>
              <th>Telegram</th>
              <th>Telefon</th>
              <th>🪙 Token</th>
              <th>✅ To'g'ri</th>
              <th>❌ Xato</th>
              <th>⏭ Pass</th>
              <th>Urinishlar</th>
              <th>Ro'yxatdan o'tgan</th>
            </tr>
          </thead>
          <tbody>
            {list.map((s) => (
              <tr key={s.id} className="clickable" onClick={() => onOpen(s.id)}>
                <td><b>{s.rank ?? '—'}</b></td>
                <td><b>{s.name}</b></td>
                <td>
                  {s.username ? `@${s.username}` : '—'}
                  <div className="muted small">ID: {s.telegramId}</div>
                </td>
                <td className="nowrap">{s.phone || '—'}</td>
                <td><b>{s.totalTokens}</b></td>
                <td>{s.totalCorrect}</td>
                <td>{s.totalWrong}</td>
                <td>{s.totalPass}</td>
                <td>{s.attempts}</td>
                <td className="nowrap muted">{formatDate(s.createdAt)}</td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan={10} className="muted center">Hech kim topilmadi</td></tr>}
          </tbody>
        </table>
      </section>
    </>
  );
}
