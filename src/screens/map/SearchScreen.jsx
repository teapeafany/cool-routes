import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp, CURRENT } from '../../state/AppContext.jsx';
import { PLACES, USER_HOME } from '../../map/world.js';
import { gridMiles } from '../../map/routing.js';
import { fmtDist } from '../../lib/format.js';
import { CurrentDot, MapPin, NavArrow, Search, X } from '../../components/Icons';
import Keyboard from './Keyboard.jsx';

/** Destination / start search. Typing filters places; the iOS keyboard is clickable. */
export default function SearchScreen() {
  const { flow, draft, choosePlace, startPick, back, settings } = useApp();
  const field = flow.field || 'to';
  const [q, setQ] = useState(field === 'to' && draft.to && !draft.to.isCurrent ? '' : '');
  const input = useRef(null);
  useEffect(() => input.current?.focus(), []);

  const origin = field === 'to' && draft.from ? draft.from : USER_HOME;
  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = term
      ? PLACES.filter((p) => `${p.name} ${p.fullName || ''} ${p.address}`.toLowerCase().includes(term))
      : PLACES.slice(0, 5);
    return list
      .map((p) => ({ ...p, miles: gridMiles(origin, p) }))
      .sort((a, b) => a.miles - b.miles);
  }, [q, origin]);

  const submit = () => results[0] && choosePlace(results[0]);

  return (
    <div className="search">
      <div className="search__bar">
        <label className="search__input">
          <Search size={16} strokeWidth={1.6} />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            placeholder={field === 'from' ? 'Choose start' : 'Enter destination'}
            aria-label="Search places"
          />
        </label>
        <button className="search__close" onClick={back} aria-label="Close search">
          <X size={18} strokeWidth={1.7} />
        </button>
      </div>

      <div className="search__options">
        <button onClick={() => choosePlace(CURRENT)}>
          <CurrentDot size={26} />
          Use current location
        </button>
        <button onClick={startPick}>
          <span className="search__opt-icon"><NavArrow size={20} /></span>
          Choose from map
        </button>
      </div>

      <p className="search__label">{q ? 'Places' : 'Places'}</p>
      <div className="search__results">
        {results.map((p) => (
          <button key={p.id} className="place-row" onClick={() => choosePlace(p)}>
            <MapPin size={20} strokeWidth={1.5} />
            <span className="place-row__text">
              <strong>{p.name}</strong>
              <span>{p.address}</span>
            </span>
            <span className="place-row__dist">{fmtDist(p.miles, settings.dist)}</span>
          </button>
        ))}
        {!results.length && <p className="search__empty">No places match “{q}”. Try a street or building name.</p>}
      </div>

      <Keyboard
        onKey={(k) => setQ((s) => (s ? s + k.toLowerCase() : k))}
        onBackspace={() => setQ((s) => s.slice(0, -1))}
        onReturn={submit}
      />
    </div>
  );
}
