import { useApp } from '../../state/AppContext.jsx';
import { Button, IconCircle } from '../../components/ui';
import { ArrowUp, Bike, NavArrow, Redo2, Sliders, Star, Undo2, Walk } from '../../components/Icons';
import { fmtDist, fmtShort } from '../../lib/format.js';
import { TempChip, kindIcon } from './shared.jsx';

/** Turn-by-turn navigation. Tap the instruction card to skip to the next turn (demo helper). */
export default function NavOverlay({ nav }) {
  const { selectedRoute: r, endNav, settings, setOverlay } = useApp();
  if (!r) return null;
  const step = nav.next;
  const arrived = nav.arrived;
  const icon = arrived ? <Star size={28} strokeWidth={1.4} /> : step?.type === 'left' ? <Undo2 size={28} strokeWidth={1.6} /> : step?.type === 'right' ? <Redo2 size={28} strokeWidth={1.6} /> : <ArrowUp size={28} strokeWidth={1.6} />;

  return (
    <>
      <button className="nav-card" onClick={nav.skipAhead} key={arrived ? 'arrived' : step?.at} title="Skip to next turn">
        {icon}
        <span>
          <small>In {fmtShort(arrived ? 20 / 5280 : nav.toNextMiles, settings.dist)}</small>
          <strong>{arrived ? 'You have reached!' : step?.type === 'arrive' ? `Arrive at ${step.sub}` : step?.text}</strong>
        </span>
      </button>
      <TempChip style={{ top: 182 }} />
      <IconCircle className="map-ctrl map-ctrl--filters" label="Map options" onClick={() => setOverlay('filters')} style={{ top: 524 }}>
        <Sliders size={24} />
      </IconCircle>
      <IconCircle
        className={`map-ctrl map-ctrl--locate ${nav.following ? 'is-active' : ''}`}
        label="Recenter"
        onClick={nav.resumeFollow}
        style={{ top: 595 }}
      >
        <NavArrow size={22} />
      </IconCircle>

      <div className="nav-foot">
        <div className="trip-stats">
          <div className="trip-stats__l">
            {r.mode === 'bike' ? <Bike size={26} strokeWidth={1.3} /> : <Walk size={28} strokeWidth={1.3} />}
            <div>
              <small>{fmtDist(nav.remainingMiles, settings.dist)}</small>
              <strong>{arrived ? 'Arrived' : `${nav.remainingMin} mins`}</strong>
            </div>
          </div>
          <div className="trip-stats__r">
            <div>
              <small>Route {r.letter}</small>
              <strong>{r.label}</strong>
            </div>
            {kindIcon(r.kind)}
          </div>
        </div>
        <div className="nav-progress">
          <span style={{ width: `${nav.progress * 100}%` }} />
        </div>
        <Button variant="teal" size="md" onClick={endNav}>
          End route
        </Button>
      </div>
    </>
  );
}
