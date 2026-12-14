import { useEffect, useRef } from 'react';
import { dayLabel } from '../../lib/format.js';

const ROW = 36;
const VISIBLE = 5;
const PAD = Math.floor(VISIBLE / 2) * ROW; // center the selection row

/** iOS-style scroll-snap column */
function Column({ items, index, onChange, className = '', ariaLabel }) {
  const ref = useRef(null);
  const settle = useRef(null);
  const dragging = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || dragging.current) return;
    const target = index * ROW;
    if (Math.abs(el.scrollTop - target) > 1) el.scrollTo({ top: target, behavior: 'smooth' });
  }, [index]);

  const commit = () => {
    const el = ref.current;
    if (!el) return;
    const i = Math.max(0, Math.min(items.length - 1, Math.round(el.scrollTop / ROW)));
    el.scrollTo({ top: i * ROW, behavior: 'smooth' });
    if (i !== index) onChange(i);
  };

  return (
    <div
      className={`ios-picker__col ${className}`}
      ref={ref}
      role="listbox"
      aria-label={ariaLabel}
      onScroll={() => {
        dragging.current = true;
        clearTimeout(settle.current);
        settle.current = setTimeout(() => {
          dragging.current = false;
          commit();
        }, 80);
      }}
    >
      <div style={{ height: PAD }} aria-hidden />
      {items.map((it, i) => (
        <button
          key={`${it}-${i}`}
          type="button"
          role="option"
          aria-selected={i === index}
          className={`ios-picker__item ${i === index ? 'is-on' : ''}`}
          onClick={() => onChange(i)}
        >
          {it}
        </button>
      ))}
      <div style={{ height: PAD }} aria-hidden />
    </div>
  );
}

/**
 * Apple-style date/time wheel for Plan Ahead.
 * Day · hour · : · minute · AM/PM — no filler labels.
 */
export default function TimeWheel({ value, onChange, days = 7 }) {
  const dayItems = Array.from({ length: days }, (_, i) => dayLabel(i));
  const hours = Array.from({ length: 12 }, (_, i) => String(i + 1));
  const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
  const h12 = ((value.hour + 11) % 12) + 1;
  const pm = value.hour >= 12;
  const minuteIdx = Math.max(0, Math.min(59, value.minute | 0));

  const setHour = (h12val, isPm) => {
    const hour = (h12val % 12) + (isPm ? 12 : 0);
    onChange({ ...value, hour, now: false });
  };

  return (
    <div className="ios-picker" role="group" aria-label="Date and time">
      <div className="ios-picker__well">
        <div className="ios-picker__highlight" aria-hidden />
        <div className="ios-picker__cols">
          <Column
            className="ios-picker__col--day"
            ariaLabel="Day"
            items={dayItems}
            index={value.day}
            onChange={(day) => onChange({ ...value, day, now: false })}
          />
          <Column
            className="ios-picker__col--hour"
            ariaLabel="Hour"
            items={hours}
            index={h12 - 1}
            onChange={(i) => setHour(i + 1, pm)}
          />
          <span className="ios-picker__colon" aria-hidden>
            :
          </span>
          <Column
            className="ios-picker__col--min"
            ariaLabel="Minute"
            items={minutes}
            index={minuteIdx}
            onChange={(i) => onChange({ ...value, minute: i, now: false })}
          />
          <Column
            className="ios-picker__col--ampm"
            ariaLabel="AM or PM"
            items={['AM', 'PM']}
            index={pm ? 1 : 0}
            onChange={(i) => setHour(h12, i === 1)}
          />
        </div>
      </div>
    </div>
  );
}
