import { haptic } from '../api.js';

const TABS = [
  { id: 'home', icon: '🏠', label: 'Bosh sahifa' },
  { id: 'tests', icon: '📝', label: 'Testlar' },
  { id: 'rating', icon: '🏆', label: 'Reyting' },
  { id: 'profile', icon: '👤', label: 'Profil' },
];

export default function BottomNav({ tab, onChange }) {
  return (
    <nav className="bottom-nav">
      {TABS.map((t) => (
        <button
          key={t.id}
          className={tab === t.id ? 'nav-item active' : 'nav-item'}
          onClick={() => {
            haptic('light');
            onChange(t.id);
          }}
        >
          <span className="nav-icon">{t.icon}</span>
          <span className="nav-label">{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
