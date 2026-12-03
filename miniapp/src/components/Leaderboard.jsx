const MEDALS = { 1: '🥇', 2: '🥈', 3: '🥉' };

export default function Leaderboard({ board }) {
  const rows = board?.leaderboard || [];
  const me = board?.me;
  const meInList = rows.some((r) => r.isMe);

  return (
    <>
      <h2 className="page-title">🏆 Reyting</h2>
      <p className="muted small page-sub">Jami {board?.total || 0} ta o'quvchi · tokenlar bo'yicha</p>

      {me && (
        <div className="my-rank">
          <span>Sizning o'rningiz</span>
          <b>{me.rank}-o'rin · {me.totalTokens} 🪙</b>
        </div>
      )}

      <div className="table-card">
        <div className="lb-row lb-head">
          <span>#</span>
          <span className="grow">O'quvchi</span>
          <span>🪙</span>
          <span>✅</span>
          <span>⏭</span>
        </div>
        {rows.map((r) => (
          <div key={r.id} className={r.isMe ? 'lb-row me' : 'lb-row'}>
            <span className="lb-rank">{MEDALS[r.rank] || r.rank}</span>
            <span className="grow lb-name">
              {r.name}
              {r.isMe && <em> (siz)</em>}
            </span>
            <span className="lb-num"><b>{r.totalTokens}</b></span>
            <span className="lb-num">{r.totalCorrect}</span>
            <span className="lb-num">{r.totalPass}</span>
          </div>
        ))}
        {!rows.length && <p className="muted center pad">Hali hech kim test ishlamagan. Birinchi bo'ling!</p>}
      </div>
      {!meInList && !me && rows.length > 0 && (
        <p className="muted small center">Reytingga kirish uchun birorta test ishlang.</p>
      )}
    </>
  );
}
