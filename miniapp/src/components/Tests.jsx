import { hadithLabel } from '../api.js';

export default function Tests({ hadiths, settings, onStart }) {
  const openCount = hadiths.filter((h) => h.isOpen).length;

  return (
    <>
      <h2 className="page-title">📝 Testlar</h2>
      <p className="muted small page-sub">
        {openCount} ta test ochiq · yopiq testlarni ustoz hadisni o'tgach ochadi
        {settings.tokensOnlyFirstAttempt ? ' · token faqat birinchi urinishda' : ''}
      </p>

      <div className="list">
        {hadiths.map((h) => {
          const locked = !h.isOpen;
          const empty = h.questionCount === 0;
          return (
            <button
              key={h.id}
              className={locked ? 'list-item locked' : 'list-item'}
              onClick={() => onStart(h)}
              disabled={empty && !locked}
            >
              <span className={locked ? 'num-badge locked' : h.progress ? 'num-badge done' : 'num-badge'}>
                {locked ? '🔒' : h.number === 0 ? '📖' : h.number}
              </span>
              <span className="grow">
                <span className="item-title">{h.title}</span>
                <span className="muted small">
                  {hadithLabel(h.number)} · {h.questionCount} ta savol
                  {locked && ' · hali ochilmagan'}
                </span>
              </span>
              {!locked && h.progress && <span className="pill-ok">{h.progress.bestScore}%</span>}
              {!locked && !h.progress && !empty && <span className="pill-new">Boshlash</span>}
            </button>
          );
        })}
        {!hadiths.length && <p className="muted center">Hozircha testlar yo'q</p>}
      </div>
    </>
  );
}
