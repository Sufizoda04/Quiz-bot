import { useState } from 'react';
import usePoll from '../usePoll.js';
import Icon from '../components/Icon.jsx';
import ResultModal from '../components/ResultModal.jsx';
import Avatar from '../components/Avatar.jsx';
import { api, formatDate, go, resultLabel, scoreClass } from '../api.js';

export default function Results() {
  const { data, error } = usePoll(() => api('/results'));
  const [resultId, setResultId] = useState(null);
  const [course, setCourse] = useState('');

  if (error) return <p className="error-text">{error}</p>;
  if (!data) return <div className="spinner" />;

  const { results, passPercent } = data;
  const titles = [...new Set(results.map((r) => r.courseTitle).filter(Boolean))];
  const list = course ? results.filter((r) => r.courseTitle === course) : results;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Natijalar</h1>
          <p className="muted">Kim, qachon, qaysi mavzudan qancha yechgani · batafsil ko'rish uchun qatorni bosing</p>
        </div>
        <select value={course} onChange={(e) => setCourse(e.target.value)}>
          <option value="">Barcha darsliklar</option>
          {titles.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <section className="panel">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Sana</th>
                <th>O'quvchi</th>
                <th>Mavzu</th>
                <th className="th-icon ok" title="To'g'ri"><Icon name="check" size={15} strokeWidth={2.4} /></th>
                <th className="th-icon bad" title="Xato"><Icon name="x" size={15} strokeWidth={2.4} /></th>
                <th>⏭</th>
                <th>Natija</th>
                <th>Token</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id} className="clickable" onClick={() => setResultId(r.id)}>
                  <td className="nowrap">{formatDate(r.completedAt)}</td>
                  <td>
                    <div className="person">
                      <Avatar src={r.studentAvatar} name={r.studentName} size="sm" />
                      <div>
                        <button
                          className="link-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            go('students', r.studentId);
                          }}
                        >
                          {r.studentName}
                        </button>
                        {r.student?.username && <p className="muted xs">@{r.student.username}</p>}
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="ellipsis-cell">
                      {resultLabel(r)}: {r.topicTitle}
                    </span>
                    <span className="muted xs">{r.courseTitle}</span>
                  </td>
                  <td>{r.correctCount}</td>
                  <td>{r.wrongCount}</td>
                  <td>{r.passCount}</td>
                  <td>
                    <span className={scoreClass(r.score, passPercent)}>{r.score}%</span>
                  </td>
                  <td className="gold-text">
                    +{r.tokensEarned}
                    {!r.isFirstAttempt && <span className="muted xs"> (qayta)</span>}
                  </td>
                </tr>
              ))}
              {!list.length && (
                <tr>
                  <td colSpan={8} className="muted center">
                    Natijalar yo'q
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {resultId && <ResultModal id={resultId} onClose={() => setResultId(null)} />}
    </>
  );
}
