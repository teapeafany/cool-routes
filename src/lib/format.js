export const fmtTemp = (f, unit) => (unit === 'C' ? `${Math.round((f - 32) / 1.8)}°` : `${Math.round(f)}°`);
export const fmtTempUnit = (f, unit) => `${fmtTemp(f, unit)}${unit}`;

export function fmtDist(miles, unit) {
  const v = unit === 'km' ? miles * 1.609 : miles;
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${unit}`;
}

/** Short distance for turn instructions ("In 200 ft", "In 60 m") */
export function fmtShort(miles, unit) {
  if (unit === 'km') {
    const m = miles * 1609;
    if (m > 950) return `${(m / 1000).toFixed(1)} km`;
    return `${Math.max(10, Math.round(m / 10) * 10)} m`;
  }
  const ft = miles * 5280;
  if (ft > 1000) return `${(miles).toFixed(1)} mi`;
  const step = ft > 300 ? 50 : 10;
  return `${Math.max(10, Math.round(ft / step) * step)} ft`;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Prototype "today" — aligned with current session / Atlanta daylight */
export const PROTO_TODAY = new Date(2026, 11, 13);

export function dayLabel(offset, { short = false } = {}) {
  if (offset === 0) return 'Today';
  if (offset === 1) return 'Tomorrow';
  const d = new Date(PROTO_TODAY);
  d.setDate(d.getDate() + offset);
  if (short) return DAYS[d.getDay()];
  return `${DAYS[d.getDay()]} ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function fmtClock(hour, minute) {
  const h12 = ((hour + 11) % 12) + 1;
  return `${h12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}

export const fmtHourShort = (h) => `${((h + 11) % 12) + 1}${h < 12 ? 'AM' : 'PM'}`;
