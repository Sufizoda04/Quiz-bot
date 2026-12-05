// Reytingdagi o'rin: 1–3 uchun oltin/kumush/bronza medal, qolganlari — raqam
export default function RankMark({ rank, className = '' }) {
  if (!rank || rank > 3) return <span className={`rank-num num ${className}`}>{rank || '—'}</span>;
  return <span className={`rank-medal r${rank} ${className}`}>{rank}</span>;
}
