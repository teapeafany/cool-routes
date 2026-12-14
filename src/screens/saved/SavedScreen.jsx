import { useState } from 'react';
import { useApp } from '../../state/AppContext.jsx';
import { IconCircle } from '../../components/ui';
import { Bike, Bookmark, Calendar, Search, Sliders, Walk } from '../../components/Icons';
import MiniMap from './MiniMap.jsx';
import './saved.css';

const SORTS = ['Recent', 'A–Z'];

/** Saved routes list. Tap a card to preview; Plan again to schedule another time. */
export default function SavedScreen() {
  const { saved, openTrip, planAgain, unsave, setToast } = useApp();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState(0);
  let list = saved.filter((s) => s.name.toLowerCase().includes(q.trim().toLowerCase()));
  if (sort === 1) list = [...list].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="saved">
      <div className="saved__bar">
        <label className="saved__search">
          <Search size={16} strokeWidth={1.6} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search saved plans by name" aria-label="Search saved routes" />
        </label>
        <IconCircle
          className="saved__filter"
          label="Sort"
          onClick={() => {
            const n = (sort + 1) % SORTS.length;
            setSort(n);
            setToast(`Sorted: ${SORTS[n]}`);
          }}
        >
          <Sliders size={24} />
        </IconCircle>
      </div>

      <div className="saved__list">
        {list.map((s) => (
          <div key={s.id} className="saved-card">
            <div
              className="saved-card__main"
              role="button"
              tabIndex={0}
              onClick={() => openTrip(s, 'saved')}
              onKeyDown={(e) => e.key === 'Enter' && openTrip(s, 'saved')}
            >
              <div className="saved-card__head">
                <h3>{s.name}</h3>
                <button
                  className="saved-card__mark"
                  aria-label="Remove from saved"
                  onClick={(e) => {
                    e.stopPropagation();
                    unsave(s.id);
                    setToast('Removed from saved routes');
                  }}
                >
                  <Bookmark size={17} strokeWidth={1.6} fill="currentColor" />
                </button>
              </div>
              <div className="saved-card__body">
                <div className="saved-card__map">
                  <MiniMap trip={s} />
                  <div className="saved-card__meta">
                    {s.mode === 'bike' ? <Bike size={13} strokeWidth={1.6} /> : <Walk size={14} />}
                    <span className="kind-chip">{s.priority[0].toUpperCase() + s.priority.slice(1)}</span>
                  </div>
                </div>
                <div className="saved-card__ends">
                  <small>From</small>
                  <strong>{s.from.isCurrent ? 'Current Location' : s.from.fullName || s.from.name}</strong>
                  <small>To</small>
                  <strong>{s.to.fullName || s.to.name}</strong>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="saved-card__again"
              onClick={(e) => {
                e.stopPropagation();
                planAgain(s);
              }}
            >
              <Calendar size={15} strokeWidth={1.7} />
              Plan again
            </button>
          </div>
        ))}
        {!list.length && (
          <p className="saved__empty">
            {q ? `No saved routes match “${q}”.` : 'Save a route from its preview to find it here — plan it again anytime.'}
          </p>
        )}
        <div style={{ height: 120 }} />
      </div>
    </div>
  );
}
