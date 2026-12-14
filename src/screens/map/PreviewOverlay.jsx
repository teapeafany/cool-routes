import { useApp } from '../../state/AppContext.jsx';
import { Button, Sheet } from '../../components/ui';
import { ArrowRight, Bookmark, Calendar, Walk, Bike, ChevronLeft } from '../../components/Icons';
import { dayLabel, fmtClock, fmtDist } from '../../lib/format.js';
import { forecastTemp } from '../../lib/weather.js';
import { DimToggle, FilterButton, TempChip, kindIcon } from './shared.jsx';

/** Route preview (plan + saved): 2D/3D, map layers filter, Save Route, Begin Navigation */
export default function PreviewOverlay() {
  const { draft, selectedRoute: r, saveRoute, isSaved, beginNav, back, settings, goToSaved, overlay, flow, planAgain } =
    useApp();
  if (!r) return null;
  const planned = draft.when.type !== 'now' && !draft.when.now;
  const fromSaved = flow?.ctx === 'saved' || flow?.fromSaved;
  const name = draft.name || draft.to?.name;
  const filtersOpen = overlay === 'filters';
  const sheetH = fromSaved ? 448 : isSaved ? 384 : 342;

  return (
    <>
      <button className="preview-card" onClick={back} aria-label="Back">
        <ChevronLeft size={18} strokeWidth={1.8} />
        <span className="preview-card__text">
          <span>Previewing</span>
          <strong>{name}</strong>
        </span>
      </button>
      <DimToggle />
      <TempChip
        tempF={planned ? forecastTemp(draft.when.day, draft.when.hour + draft.when.minute / 60) : undefined}
        forecast={planned}
        style={{ top: 183 }}
      />
      {!filtersOpen && <FilterButton style={{ top: 250 }} />}

      {!filtersOpen && (
        <Sheet height={sheetH} className="preview">
          <div className="preview__body">
            <p className="preview__when">
              {planned ? dayLabel(draft.when.day) : 'Right now'}
              <br />
              {name}
            </p>
            <p className="preview__time">{planned ? fmtClock(draft.when.hour, draft.when.minute) : `${r.minutes} min walk`}</p>
            <div className="trip-stats">
              <div className="trip-stats__l">
                {r.mode === 'bike' ? <Bike size={26} strokeWidth={1.3} /> : <Walk size={28} strokeWidth={1.3} />}
                <div>
                  <small>{fmtDist(r.miles, settings.dist)}</small>
                  <strong>{r.minutes} mins</strong>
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
            <div className="preview__actions">
              <Button onClick={saveRoute} iconRight={<Bookmark size={16} strokeWidth={1.7} fill={isSaved ? 'currentColor' : 'none'} />}>
                {isSaved ? 'Saved' : 'Save Route'}
              </Button>
              <Button variant="teal" onClick={beginNav} iconRight={<ArrowRight size={16} strokeWidth={1.8} />}>
                Begin Navigation
              </Button>
              {fromSaved && (
                <Button
                  variant="ghost"
                  onClick={() =>
                    planAgain({
                      id: flow?.sourceId,
                      name: draft.name,
                      from: draft.from,
                      to: draft.to,
                      mode: draft.mode,
                      priority: draft.priority,
                      priorities: draft.priorities,
                    })
                  }
                  iconRight={<Calendar size={16} strokeWidth={1.7} />}
                >
                  Plan again
                </Button>
              )}
              {(isSaved || fromSaved) && (
                <button type="button" className="preview__saved-link" onClick={goToSaved}>
                  View saved routes
                  <ArrowRight size={15} strokeWidth={1.8} />
                </button>
              )}
            </div>
          </div>
        </Sheet>
      )}
    </>
  );
}
