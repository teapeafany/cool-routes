import { PROTO_TODAY, fmtClock } from './format.js';

/**
 * Placeholder heat model. Replace with the NO-HEAT UTCI forecast endpoint.
 * day: 0 = today, 1 = tomorrow, 2 = day after…   hour: 0–24 (fractional ok)
 *
 * Daylight bounds use Georgia Tech / Atlanta sunrise–sunset (approx. NOAA solar).
 */
export const NOW_TEMP_F = 80;

/** Georgia Tech campus — used for sunrise / sunset */
export const CAMPUS = { lat: 33.7756, lon: -84.3963, name: 'Atlanta' };

/** @deprecated Prefer routeHours(day) — kept for callers that only need a ballpark. */
export const ROUTE_HOURS = { start: 7, end: 20 };

const RAD = Math.PI / 180;

function dateForDay(dayOffset = 0) {
  const d = new Date(PROTO_TODAY.getFullYear(), PROTO_TODAY.getMonth(), PROTO_TODAY.getDate());
  d.setDate(d.getDate() + dayOffset);
  return d;
}

/** Day of year 1–366 */
function dayOfYear(date) {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.round((date - start) / 86400000);
}

/**
 * Approximate sunrise / sunset (local clock hours) for a calendar day at `CAMPUS`.
 * Zenith 90.833° includes refraction; good to ~1–2 min for Atlanta.
 */
function sunRiseSet(date, { lat, lon } = CAMPUS) {
  const N = dayOfYear(date);
  // Eastern Time: EST = UTC−5, EDT = UTC−4 (2nd Sun Mar → 1st Sun Nov)
  const y = date.getFullYear();
  const mar = new Date(y, 2, 1);
  const nov = new Date(y, 10, 1);
  const dstStart = new Date(y, 2, 14 - ((mar.getDay() + 6) % 7)); // 2nd Sunday March
  const dstEnd = new Date(y, 10, 7 - ((nov.getDay() + 6) % 7)); // 1st Sunday November
  const tz = date >= dstStart && date < dstEnd ? -4 : -5;

  const lngHour = lon / 15;
  const zenith = 90.833;

  const calc = (rise) => {
    const t = N + ((rise ? 6 : 18) - lngHour) / 24;
    const M = 0.9856 * t - 3.289;
    let L = M + 1.916 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 282.634;
    L = ((L % 360) + 360) % 360;
    let RA = (Math.atan(0.91764 * Math.tan(L * RAD)) / RAD + 360) % 360;
    const Lq = Math.floor(L / 90) * 90;
    const RAq = Math.floor(RA / 90) * 90;
    RA = (RA + (Lq - RAq)) / 15;
    const sinDec = 0.39782 * Math.sin(L * RAD);
    const cosDec = Math.cos(Math.asin(sinDec));
    const cosH =
      (Math.cos(zenith * RAD) - sinDec * Math.sin(lat * RAD)) / (cosDec * Math.cos(lat * RAD));
    if (cosH > 1 || cosH < -1) return null; // polar day/night — unused at Atlanta
    const H = (rise ? 360 - Math.acos(cosH) / RAD : Math.acos(cosH) / RAD) / 15;
    const T = H + RA - 0.06571 * t - 6.622;
    let UT = ((T - lngHour) % 24 + 24) % 24;
    let local = UT + tz;
    if (local < 0) local += 24;
    if (local >= 24) local -= 24;
    return local;
  };

  return { sunrise: calc(true), sunset: calc(false), tz };
}

function snapQuarter(h) {
  return Math.round(h * 4) / 4;
}

function toClock(h) {
  const hour = Math.floor(h);
  const minute = Math.round((h - hour) * 60);
  if (minute === 60) return { hour: hour + 1, minute: 0 };
  return { hour, minute };
}

/**
 * Daylight / route window for a plan day offset.
 * Slider runs sunrise → sunset; times update when you switch Today / Tomorrow.
 */
export function daylightFor(day = 0) {
  const date = dateForDay(day);
  const { sunrise, sunset } = sunRiseSet(date);
  const rise = sunrise ?? 7;
  const set = sunset ?? 20;
  const start = snapQuarter(rise);
  const end = Math.max(start + 0.5, snapQuarter(set));
  const riseClk = toClock(rise);
  const setClk = toClock(set);
  return {
    date,
    sunrise: rise,
    sunset: set,
    start,
    end,
    sunriseClock: riseClk,
    sunsetClock: setClk,
    sunriseLabel: fmtClock(riseClk.hour, riseClk.minute),
    sunsetLabel: fmtClock(setClk.hour, setClk.minute),
    windowLabel: `${fmtClock(riseClk.hour, riseClk.minute)} – ${fmtClock(setClk.hour, setClk.minute)}`,
  };
}

/** Route hours for a given day (sunrise → sunset). */
export function routeHours(day = 0) {
  const { start, end } = daylightFor(day);
  return { start, end };
}

export function forecastTemp(day, hour) {
  const { sunrise, sunset } = daylightFor(day);
  const noon = (sunrise + sunset) / 2;
  // Peak heat ~1.5h after solar noon; cooler near sunrise/sunset
  const span = Math.max(4, sunset - sunrise);
  const x = (hour - (noon + 1.5)) / (span / 2);
  const daily = 72 + 12 * Math.exp(-0.5 * x * x) - 4 * Math.cos(((hour - sunrise) / span) * Math.PI);
  return daily - day * 0.8 + (day === 2 ? 2 : 0);
}

// Colour ramp used by the heat bar (cool teal → green → yellow → orange → red)
const STOPS = [
  [66, [12, 128, 139]],
  [70, [47, 163, 107]],
  [74, [242, 193, 46]],
  [78, [243, 112, 33]],
  [81, [229, 68, 58]],
];
export function heatColor(tempF) {
  if (tempF <= STOPS[0][0]) return `rgb(${STOPS[0][1].join(',')})`;
  for (let i = 1; i < STOPS.length; i++) {
    if (tempF <= STOPS[i][0]) {
      const [t0, c0] = STOPS[i - 1];
      const [t1, c1] = STOPS[i];
      const k = (tempF - t0) / (t1 - t0);
      return `rgb(${c0.map((v, j) => Math.round(v + (c1[j] - v) * k)).join(',')})`;
    }
  }
  return `rgb(${STOPS[STOPS.length - 1][1].join(',')})`;
}

export function heatGradient(day) {
  const { start, end } = routeHours(day);
  const stops = [];
  for (let h = start; h <= end + 1e-6; h += 0.25) {
    stops.push(`${heatColor(forecastTemp(day, h))} ${(((h - start) / (end - start)) * 100).toFixed(1)}%`);
  }
  return `linear-gradient(90deg, ${stops.join(', ')})`;
}

export function comfortLabel(tempF) {
  if (tempF < 78) return 'Comfortable';
  if (tempF < 86) return 'Warm';
  return 'Hot';
}

/** Coolest hour (on the quarter-hour) within daylight for a given day offset. */
export function coolestHour(day) {
  const { start, end } = routeHours(day);
  let best = start;
  let bestTemp = forecastTemp(day, start);
  for (let h = start; h <= end + 1e-6; h += 0.25) {
    const t = forecastTemp(day, h);
    if (t < bestTemp) {
      bestTemp = t;
      best = h;
    }
  }
  const clk = toClock(best);
  return { hour: clk.hour, minute: clk.minute, temp: bestTemp };
}

/**
 * Map visuals driven by browsed time — cool hours = teal veil + soft shade,
 * hot midday = warm veil + stronger shade.
 */
export function heatVisual(day, hour) {
  const temp = forecastTemp(day, hour);
  const { start, end, sunrise, sunset } = daylightFor(day);
  const span = Math.max(0.5, end - start);
  const sun =
    hour < sunrise || hour > sunset
      ? 0
      : Math.max(0, Math.sin((Math.PI * (hour - sunrise)) / (sunset - sunrise)));
  const heatNorm = Math.max(0, Math.min(1, (temp - 68) / 16));
  const cool = heatNorm < 0.45;
  return {
    temp,
    heatNorm,
    sun,
    veilOpacity: 0.1 + heatNorm * 0.28 + sun * 0.06,
    veilColor: cool
      ? `rgba(12, 128, 139, ${0.18 + (0.45 - heatNorm) * 0.25})`
      : `rgba(244, 113, 33, ${0.16 + heatNorm * 0.35})`,
    shadeStrength: 0.2 + sun * 0.8,
    daylight: { start, end, sunrise, sunset },
  };
}
