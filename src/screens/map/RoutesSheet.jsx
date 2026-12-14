import { useApp } from '../../state/AppContext.jsx';
import { BackButton, CloseButton, Sheet } from '../../components/ui';
import { ArrowRight } from '../../components/Icons';
import { fmtDist } from '../../lib/format.js';
import { DimToggle } from './shared.jsx';

/** "Your journey" — three scored routes. Now-context shows Go; Plan-context shows → (preview). */
export default function RoutesSheet() {
  const { routes, selectedRoute, setSelectedRouteId, chooseRoute, flow, closeFlow, back, settings } = useApp();
  const plan = flow.ctx !== 'now';
  return (
    <>
      {plan && <BackButton className="float-back" onClick={back} />}
      <DimToggle />
      <Sheet height={488 - (3 - routes.length) * 99} grabber draggable peek={130} className="routes">
        <div className="sheet-head sheet-head--tight">
          <h2 className="t-sheet-title routes__title">Your journey</h2>
          <CloseButton onClick={closeFlow} />
        </div>
        <p className="routes__hint">Ranked by your priorities first — tap another to compare.</p>
        <div className="routes__list">
          {routes.map((r) => (
            <div
              key={r.id}
              role="button"
              tabIndex={0}
              className={`route-card ${selectedRoute?.id === r.id ? 'is-selected' : ''} ${r.preferred ? 'is-preferred' : ''}`}
              onClick={() => setSelectedRouteId(r.id)}
              onKeyDown={(e) => e.key === 'Enter' && setSelectedRouteId(r.id)}
            >
              <div className="route-card__text">
                <strong>{r.minutes} mins</strong>
                <span>
                  {r.label} · {fmtDist(r.miles, settings.dist)}
                </span>
              </div>
              <button
                className="route-card__go"
                onClick={(e) => {
                  e.stopPropagation();
                  chooseRoute(r.id);
                }}
                aria-label={plan ? `Preview ${r.label} route` : `Start ${r.label} route`}
              >
                {plan ? <ArrowRight size={16} strokeWidth={1.8} /> : 'Go'}
              </button>
            </div>
          ))}
        </div>
      </Sheet>
    </>
  );
}
