const STATUS = {
  correct: { icon: '✅', label: "To'g'ri" },
  wrong: { icon: '❌', label: 'Xato' },
  pass: { icon: '⏭', label: 'Pass' },
};

export default function AnswerList({ answers = [] }) {
  return (
    <div className="answers">
      {answers.map((a, i) => (
        <div key={i} className={`answer ${a.status}`}>
          <p className="answer-q">
            {i + 1}. {a.text}
          </p>
          <p className="small">
            {STATUS[a.status].icon} {STATUS[a.status].label}
            {a.selected && a.status === 'wrong' && <> · Siz: {a.selected}) {a.options[a.selected]}</>}
          </p>
          {a.status !== 'correct' && (
            <p className="small muted">
              To'g'ri javob: {a.correctAnswer}) {a.options[a.correctAnswer]}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
