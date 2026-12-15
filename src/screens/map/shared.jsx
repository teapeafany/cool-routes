import { useApp } from '../../state/AppContext.jsx';
import { Chip, IconCircle } from '../../components/ui';
import { ArrowUpDown, Bike, CurrentDot, Hourglass, MapPin, Plus, Search, Sliders, Sun, TreePine, Walk } from '../../components/Icons';
import { fmtTempUnit } from '../../lib/format.js';
import { NOW_TEMP_F } from '../../lib/weather.js';

/** Circular "Map options" button that toggles the global Map filters sheet. */
export function FilterButton({ style, className = '' }) {
  const { overlay, setOverlay } = useApp();
  return (
    <IconCircle
      className={`map-ctrl map-ctrl--filters ${overlay === 'filters' ? 'is-active' : ''} ${className}`}
      label="Map options"
      onClick={() => setOverlay(overlay === 'filters' ? null : 'filters')}
      style={style}
    >
      <Sliders size={24} />
    </IconCircle>
  );
}

/** 2D / 3D map-view toggle pill (tilt + free orbit in 3D). */
export function DimToggle({ style }) {
  const { mode3D, setMode3D } = useApp();
  return (
    <div className="dim-toggle" role="radiogroup" aria-label="Map view" style={style} title={mode3D ? 'Drag to look around · two-finger or right-drag to pan' : 'Map view'}>
      <button role="radio" aria-checked={!mode3D} className={!mode3D ? 'is-on' : ''} onClick={() => setMode3D(false)}>2D</button>
      <button role="radio" aria-checked={mode3D} className={mode3D ? 'is-on' : ''} onClick={() => setMode3D(true)}>3D</button>
    </div>
  );
}

/** Start / destination box with swap — used by Start your journey and Plan Ahead */
export function LocationBox({ destIcon = 'search' }) {
  const { draft, openSearch, swapEnds } = useApp();
  const row = (field, value, placeholder) => {
    const isCurrent = value?.isCurrent;
    return (
      <button className={`locbox__row ${isCurrent ? 'is-current' : ''} ${value ? 'is-filled' : ''}`} onClick={() => openSearch(field)}>
        {isCurrent ? (
          <CurrentDot size={20} />
        ) : field === 'to' && !value && destIcon === 'search' ? (
          <Search size={17} strokeWidth={1.6} />
        ) : (
          <MapPin size={17} strokeWidth={1.6} />
        )}
        <span className="locbox__text">{value ? value.name : placeholder}</span>
      </button>
    );
  };
  return (
    <div className="locbox">
      {row('from', draft.from, 'Choose start')}
      {row('to', draft.to, destIcon === 'search' ? 'Enter Destination' : 'Enter destination')}
      <button className="locbox__swap" onClick={swapEnds} aria-label="Swap start and destination">
        <ArrowUpDown size={16} strokeWidth={1.6} />
      </button>
    </div>
  );
}

export function SectionHead({ children, action }) {
  return (
    <div className="section-head">
      <p className="t-section">{children}</p>
      {action}
    </div>
  );
}

export function AddStops() {
  const { setToast } = useApp();
  return (
    <button className="add-stops" onClick={() => setToast('Multi-stop routes are coming soon')}>
      <Plus size={13} strokeWidth={1.6} /> Add Stops
    </button>
  );
}

const MODE_COPY = {
  walk: { title: 'Walk', body: 'Routes and times are for walking.' },
  bike: { title: 'Bike', body: 'Routes and times are for biking — usually faster.' },
};

const PRIORITY_COPY = {
  coolest: { title: 'Coolest', body: 'lowest heat', detail: 'Lowest heat exposure along the walk.' },
  greenest: { title: 'Greenest', body: 'most tree shade', detail: 'Most trees and shade along the way.' },
  shortest: { title: 'Shortest', body: 'fastest', detail: 'The quickest path to your destination.' },
};

export function ModePriority() {
  const { draft, setDraft } = useApp();
  const selected = draft.priorities?.length ? draft.priorities : [draft.priority || 'coolest'];
  const modeFb = MODE_COPY[draft.mode];

  const setMode = (mode) => setDraft((d) => ({ ...d, mode }));
  const togglePriority = (id) => {
    setDraft((d) => {
      const cur = d.priorities?.length ? d.priorities : [d.priority || 'coolest'];
      let next;
      if (cur.includes(id)) {
        if (cur.length === 1) return d; // keep at least one
        next = cur.filter((x) => x !== id);
      } else {
        next = [...cur, id];
      }
      return { ...d, priorities: next, priority: next[0] };
    });
  };

  const priorityTitle = selected.map((id) => PRIORITY_COPY[id].title).join(' + ');
  const priorityBody =
    selected.length === 1
      ? `${PRIORITY_COPY[selected[0]].detail} Leads your route list.`
      : `Balancing ${selected.map((id) => PRIORITY_COPY[id].body).join(' and ')}. Those routes lead your list — you can still compare all options.`;

  return (
    <>
      <SectionHead>Mode</SectionHead>
      <div className="chip-grid">
        <Chip icon={<Walk size={16} />} selected={draft.mode === 'walk'} onClick={() => setMode('walk')}>Walk</Chip>
        <Chip icon={<Bike size={16} strokeWidth={1.6} />} selected={draft.mode === 'bike'} onClick={() => setMode('bike')}>Bike</Chip>
      </div>
      {modeFb && (
        <p className="choice-feedback" aria-live="polite" key={`mode-${draft.mode}`}>
          <strong>{modeFb.title}</strong>
          <span>{modeFb.body}</span>
        </p>
      )}

      <SectionHead>Priority</SectionHead>
      <p className="priority-hint">Select one or more — tap again to remove.</p>
      <div className="chip-grid">
        <Chip icon={<Sun size={16} strokeWidth={1.6} />} selected={selected.includes('coolest')} onClick={() => togglePriority('coolest')}>Coolest</Chip>
        <Chip icon={<TreePine size={16} strokeWidth={1.6} />} selected={selected.includes('greenest')} onClick={() => togglePriority('greenest')}>Greenest</Chip>
        <Chip icon={<Hourglass size={16} strokeWidth={1.6} />} selected={selected.includes('shortest')} onClick={() => togglePriority('shortest')}>Shortest</Chip>
      </div>
      <p className="choice-feedback" aria-live="polite" key={`priority-${selected.join('-')}`}>
        <strong>{priorityTitle}</strong>
        <span>{priorityBody}</span>
      </p>
    </>
  );
}

export function TempChip({ tempF = NOW_TEMP_F, forecast = false, style }) {
  const { settings } = useApp();
  return (
    <div className={`temp-chip ${forecast ? 'is-forecast' : ''}`} style={style} title={forecast ? 'Forecast for your planned time' : 'Feels-like temperature now'}>
      {fmtTempUnit(tempF, settings.temp)}
    </div>
  );
}

export const kindIcon = (kind, size = 26) =>
  kind === 'greenest' ? <TreePine size={size} strokeWidth={1.2} /> : kind === 'shortest' ? <Hourglass size={size} strokeWidth={1.2} /> : <Sun size={size} strokeWidth={1.2} />;
