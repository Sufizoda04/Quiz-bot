import Icon from './Icon.jsx';
import { haptic } from '../api.js';

const TABS = [
  { id: 'home', icon: 'home', label: 'Bosh sahifa' },
  { id: 'courses', icon: 'book', label: 'Darslar' },
  { id: 'rating', icon: 'trophy', label: 'Reyting' },
  { id: 'profile', icon: 'user', label: 'Profil' },
];

export default function BottomNav({ tab, onChange }) {
  return (
    <nav className="nav">
      {TABS.map((t) => (
        <button
          key={t.id}
          className={tab === t.id ? 'nav-item on' : 'nav-item'}
          onClick={() => {
            haptic('select');
            onChange(t.id);
          }}
        >
          <Icon name={t.icon} size={22} strokeWidth={tab === t.id ? 2.4 : 2} />
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
