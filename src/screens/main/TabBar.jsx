import { useApp } from '../../state/AppContext.jsx';
import { Bookmark, MapIcon, PlanRoute } from '../../components/Icons';

const TABS = [
  { id: 'plan', label: 'Plan', Icon: PlanRoute },
  { id: 'map', label: 'Map', Icon: MapIcon },
  { id: 'saved', label: 'Saved', Icon: Bookmark },
];

/** Floating pill tab bar: 270×63, active segment 114 wide (tomato). */
export default function TabBar() {
  const { tab, setTab, setOverlay, tour } = useApp();
  const idx = TABS.findIndex((t) => t.id === tab);
  return (
    <nav className="tabbar" data-tour="tabbar" aria-label="Main">
      <span className="tabbar__pill" style={{ transform: `translateX(${idx * 78}px)` }} />
      {TABS.map(({ id, label, Icon }) => (
        <button
          key={id}
          className={`tabbar__item ${tab === id ? 'is-active' : ''}`}
          onClick={() => {
            if (tour != null) return;
            setOverlay(null);
            setTab(id);
          }}
          aria-current={tab === id ? 'page' : undefined}
          aria-label={label}
        >
          <Icon size={28} strokeWidth={1.6} />
          <span className="tabbar__label">{label}</span>
        </button>
      ))}
    </nav>
  );
}
