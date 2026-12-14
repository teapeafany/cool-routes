import { useApp } from '../../state/AppContext.jsx';
import { BackButton, Button, Chip, Progress } from '../../components/ui';
import { Bike, Building2, BusFront, Droplet, Hourglass, Sun, TreePine, Walk } from '../../components/Icons';
import './onboarding.css';

const ROUTE_PREFS = [
  { id: 'coolness', label: 'Coolest', hint: 'Lowest heat', icon: <Sun size={16} strokeWidth={1.6} /> },
  { id: 'greenery', label: 'Greenest', hint: 'Most shade', icon: <TreePine size={16} strokeWidth={1.6} /> },
  { id: 'distance', label: 'Shortest', hint: 'Fastest path', icon: <Hourglass size={16} strokeWidth={1.6} /> },
];
const FEATURES = [
  { id: 'trees', label: 'Tree shade', icon: <TreePine size={16} strokeWidth={1.6} /> },
  { id: 'transit', label: 'Transit stations', icon: <BusFront size={16} strokeWidth={1.6} /> },
  { id: 'fountains', label: 'Water fountains', icon: <Droplet size={16} strokeWidth={1.6} /> },
  { id: 'buildings', label: 'Buildings', icon: <Building2 size={16} strokeWidth={1.6} /> },
];

export default function Personalize() {
  const { prefs, setPrefs, setScreen } = useApp();
  const toggle = (key, id) =>
    setPrefs((p) => {
      const cur = p[key];
      if (key === 'route') {
        // keep at least one route preference
        if (cur.includes(id) && cur.length === 1) return p;
      }
      return { ...p, [key]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
    });

  return (
    <div className="onb">
      <div className="onb__header">
        <BackButton onClick={() => setScreen('signup')} />
        <Progress step={1} />
        <span />
      </div>
      <div className="onb__body">
        <div className="onb__intro">
          <h1 className="t-title">Personalize it</h1>
          <p className="t-sub">You can change these anytime in your profile.</p>
        </div>

        <div className="pers__group">
          <p className="t-label">How do you usually get around?</p>
          <div className="pers__chips">
            <Chip icon={<Walk size={17} />} selected={prefs.mode === 'walk'} onClick={() => setPrefs((p) => ({ ...p, mode: 'walk' }))}>Walking</Chip>
            <Chip icon={<Bike size={17} strokeWidth={1.6} />} selected={prefs.mode === 'bike'} onClick={() => setPrefs((p) => ({ ...p, mode: 'bike' }))}>Biking</Chip>
          </div>
        </div>

        <div className="pers__group">
          <p className="t-label">What should we prioritize?</p>
          <p className="pers__hint">Pick one or more. Coolest means lowest heat — same idea as “coolness.”</p>
          <div className="pers__chips">
            {ROUTE_PREFS.map((r) => (
              <Chip key={r.id} icon={r.icon} selected={prefs.route.includes(r.id)} onClick={() => toggle('route', r.id)}>
                {r.label}
              </Chip>
            ))}
          </div>
        </div>

        <div className="pers__group">
          <p className="t-label">Show on your map</p>
          <p className="pers__hint">Layers you can turn on while exploring — tree shade, transit, fountains, and buildings.</p>
          <div className="pers__chips">
            {FEATURES.map((f) => (
              <Chip key={f.id} icon={f.icon} selected={prefs.features.includes(f.id)} onClick={() => toggle('features', f.id)}>{f.label}</Chip>
            ))}
          </div>
        </div>
      </div>
      <div className="onb__footer">
        <Button onClick={() => setScreen('scoring')}>Continue</Button>
      </div>
    </div>
  );
}
