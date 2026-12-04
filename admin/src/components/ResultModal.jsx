import { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import { api, formatDate, resultLabel } from '../api.js';

const STATUS = {
  correct: { cls: 'tag ok', label: "✅ To'g'ri" },
  wrong: { cls: 'tag bad', label: '❌ Xato' },
  pass: { cls: 'tag warn', label: '⏭ Pass' },
};

export default function ResultModal({ id, onClose }) {
  const [r, setR] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/results/${id}`)
      .then((d) => setR(d.result))
      .catch((e) => setError(e.message));
  }, [id]);

  return (
    <Modal title="Natija tafsiloti" subtitle={r ? `${r.studentName} · ${formatDate(r.completedAt)}` : ''} onClose={onClose} wide>
      {error && <p className="error-text">{error}</p>}
      {!r && !error && <div className="spinner" />}
      {r && (
        <>
          <div className="detail-grid">
            <div>
              <span className="muted">Darslik</span>
              <b>{r.courseTitle || '—'}</b>
            </div>
            <div>
              <span className="muted">Mavzu</span>
              <b>
                {resultLabel(r)}: {r.topicTitle}
              </b>
            </div>
            <div>
              <span className="muted">Natija</span>
              <b>
                {r.score}% ({r.correctCount}/{r.totalQuestions})
              </b>
            </div>
            <div>
              <span className="muted">To'g'ri / Xato / Pass</span>
              <b>
                {r.correctCount} / {r.wrongCount} / {r.passCount}
              </b>
            </div>
            <div>
              <span className="muted">Token</span>
              <b>
                +{r.tokensEarned} {r.isFirstAttempt ? '' : '(qayta urinish)'}
              </b>
            </div>
            <div>
              <span className="muted">Sana</span>
              <b>{formatDate(r.completedAt)}</b>
            </div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Savol</th>
                  <th>O'quvchi javobi</th>
                  <th>To'g'ri javob</th>
                  <th>Holat</th>
                  <th>Vaqt</th>
                </tr>
              </thead>
              <tbody>
                {r.answers.map((a, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td className="q-cell">{a.text}</td>
                    <td>{a.selected ? `${a.selected}) ${a.options[a.selected]}` : <span className="muted">— javob yo'q</span>}</td>
                    <td>
                      {a.correctAnswer}) {a.options[a.correctAnswer]}
                    </td>
                    <td>
                      <span className={STATUS[a.status].cls}>{STATUS[a.status].label}</span>
                    </td>
                    <td className="nowrap">{a.status === 'pass' && !a.selected ? '⏰' : `${a.timeSpent} s`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Modal>
  );
}
