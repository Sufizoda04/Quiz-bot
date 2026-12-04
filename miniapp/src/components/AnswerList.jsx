import Icon from './Icon.jsx';

const STATUS = {
  correct: { icon: 'check', label: "To'g'ri" },
  wrong: { icon: 'x', label: 'Xato' },
  pass: { icon: 'clock', label: 'Pass' },
};

export default function AnswerList({ answers = [] }) {
  return (
    <div className="answers">
      {answers.map((a, i) => (
        <div key={i} className={`answer ${a.status}`}>
          <div className="answer-head">
            <span className="answer-no">{i + 1}</span>
            <span className="answer-badge">
              <Icon name={STATUS[a.status].icon} size={14} strokeWidth={2.6} /> {STATUS[a.status].label}
            </span>
          </div>
          <p className="answer-q">{a.text}</p>
          {a.selected && a.status === 'wrong' && (
            <p className="answer-line bad-line">
              Siz: <b>{a.selected})</b> {a.options[a.selected]}
            </p>
          )}
          <p className="answer-line ok-line">
            To'g'ri javob: <b>{a.correctAnswer})</b> {a.options[a.correctAnswer]}
          </p>
        </div>
      ))}
    </div>
  );
}
