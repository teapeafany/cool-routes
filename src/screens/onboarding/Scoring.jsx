import { useApp } from '../../state/AppContext.jsx';
import { BackButton, Button } from '../../components/ui';
import { Hourglass, Sun, TreePine } from '../../components/Icons';
import './onboarding.css';

const CARDS = [
  {
    title: 'Coolest',
    body: 'Lowest heat — how much sun and hot pavement you’ll pass, based on how hot it feels. (Also called coolness.)',
    icon: <Sun size={34} strokeWidth={1.1} />,
  },
  {
    title: 'Greenest',
    body: 'Trees, parks, and shade along the way — more greenery means a cooler walk.',
    icon: <TreePine size={34} strokeWidth={1.1} />,
  },
  {
    title: 'Shortest',
    body: 'How far the route is, so a cooler path never means a much longer one.',
    icon: <Hourglass size={34} strokeWidth={1.1} />,
  },
];

export default function Scoring() {
  const { setScreen, finishOnboarding } = useApp();
  return (
    <div className="onb">
      <div className="onb__header">
        <BackButton onClick={() => setScreen('personalize')} />
      </div>
      <div className="onb__body">
        <div className="onb__intro">
          <h1 className="t-title">How your route is scored</h1>
          <p className="t-sub">Every route is scored on three things. You choose which matter most — one or several.</p>
        </div>
        <div className="score__cards">
          {CARDS.map((c) => (
            <div className="score-card" key={c.title}>
              {c.icon}
              <div>
                <h3>{c.title}</h3>
                <p>{c.body}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="score__note">Routes stay inside the Cool Routes boundary · daylight hours only</div>
      </div>
      <div className="onb__footer">
        <Button onClick={finishOnboarding}>Get started</Button>
      </div>
    </div>
  );
}
