import { useApp } from '../../state/AppContext.jsx';
import { Moon, Sun } from '../../components/Icons';
import { dayLabel, fmtClock, fmtTemp } from '../../lib/format.js';
import { comfortLabel, coolestHour, daylightFor, forecastTemp, heatColor, heatGradient } from '../../lib/weather.js';

/**
 * Heat-over-day card.
 * - browse: interactive slider — Plan home (bounds = sunrise → sunset for that day)
 * - locked: static day visual with a marker at the planned time — Plan Ahead
 */
export default function HeatCard({ when, onChange, mode = 'browse', onPlanAt, className = '' }) {
  const { settings } = useApp();
  const day = daylightFor(when.day);
  const { start, end, sunriseLabel, sunsetLabel } = day;
  const t = when.hour + when.minute / 60;
  const pos = Math.max(0, Math.min(1, (t - start) / (end - start)));
  const temp = forecastTemp(when.day, t);
  const outside = t < start || t > end;
  const locked = mode === 'locked';
  const cool = coolestHour(when.day);
  const coolLabel = fmtClock(cool.hour, cool.minute);

  const fromEvent = (e) => {
    if (locked || !onChange) return;
    const r = e.currentTarget.getBoundingClientRect();
    const k = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const hrs = start + k * (end - start);
    const snapped = Math.round(hrs * 4) / 4;
    onChange({ ...when, hour: Math.floor(snapped), minute: Math.round((snapped % 1) * 60), now: false });
  };

  return (
    <div className={`heat-card ${locked ? 'heat-card--locked' : 'heat-card--browse'} ${className}`}>
      {locked ? (
        <>
          <small>At your planned time</small>
          <strong>
            {fmtTemp(temp, settings.temp)}
            <span className="heat-card__comfort"> {comfortLabel(temp)}</span>
          </strong>
          <p className="heat-card__hint">
            {dayLabel(when.day)} · {fmtClock(when.hour, when.minute)}
          </p>
        </>
      ) : (
        <>
          <small>Best times to walk</small>
          <strong>
            {fmtTemp(temp, settings.temp)} <span className="heat-card__comfort">{comfortLabel(temp)}</span>
          </strong>
          <div className="heat-card__days" role="radiogroup" aria-label="Day">
            {[0, 1].map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={when.day === d}
                className={`heat-card__day ${when.day === d ? 'is-on' : ''}`}
                onClick={() => {
                  const c = coolestHour(d);
                  onChange?.({ ...when, day: d, hour: c.hour, minute: c.minute, now: false });
                }}
              >
                {dayLabel(d)}
              </button>
            ))}
          </div>
        </>
      )}

      {outside && (
        <p className="heat-card__warn">
          Outside daylight ({sunriseLabel}–{sunsetLabel})
        </p>
      )}

      {locked ? (
        <div
          className="heat-day"
          role="img"
          aria-label={`Heat from sunrise ${sunriseLabel} to sunset ${sunsetLabel}; planned time marked`}
        >
          <div className="heat-day__track" style={{ background: heatGradient(when.day) }}>
            <span className="heat-day__mark" style={{ left: `${pos * 100}%`, background: heatColor(temp) }} />
          </div>
          <div className="heat-day__ticks">
            <span className="heat-day__bound">
              <em>{sunriseLabel}</em>
              Sunrise
            </span>
            <span className="heat-day__now">{fmtClock(when.hour, when.minute)}</span>
            <span className="heat-day__bound heat-day__bound--end">
              <em>{sunsetLabel}</em>
              Sunset
            </span>
          </div>
        </div>
      ) : (
        <>
          <div className="heat-card__row">
            <Sun size={15} strokeWidth={1.4} aria-hidden />
            <div
              className="heat-bar"
              style={{ background: heatGradient(when.day) }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                fromEvent(e);
              }}
              onPointerMove={(e) => e.buttons && fromEvent(e)}
              role="slider"
              aria-valuemin={start}
              aria-valuemax={end}
              aria-valuenow={t}
              aria-label={`Browse heat from sunrise ${sunriseLabel} to sunset ${sunsetLabel}`}
            >
              <span className="heat-bar__knob" style={{ left: `${pos * 100}%`, background: heatColor(temp) }}>
                <em>{fmtTemp(temp, settings.temp)}</em>
              </span>
            </div>
            <Moon size={15} strokeWidth={1.4} aria-hidden />
          </div>
          <div className="heat-card__ticks">
            <span className="heat-card__bound">
              <em>{sunriseLabel}</em>
              Sunrise
            </span>
            <span className="heat-card__bound heat-card__bound--end">
              <em>{sunsetLabel}</em>
              Sunset
            </span>
          </div>
          <p className="heat-card__tip">
            Coolest at {coolLabel} · {fmtTemp(cool.temp, settings.temp)}
          </p>
          {onPlanAt && (
            <button
              type="button"
              className="heat-card__cta"
              onClick={() =>
                onPlanAt({ type: 'leave', day: when.day, hour: when.hour, minute: when.minute, now: false })
              }
            >
              Plan a walk at {fmtClock(when.hour, when.minute)}
            </button>
          )}
        </>
      )}
    </div>
  );
}
