import { VX, HY, V_NAMES, H_NAMES, PX_PER_MILE, treesNear, tallBuildingNear } from './world.js';
import { forecastTemp, NOW_TEMP_F } from '../lib/weather.js';

/* ---------- geometry helpers ---------- */
const nearestIndex = (arr, v) => arr.reduce((best, x, i) => (Math.abs(x - v) < Math.abs(arr[best] - v) ? i : best), 0);

export function cleanPath(pts) {
  const out = [];
  pts.forEach((p) => {
    const last = out[out.length - 1];
    if (last && Math.abs(last.x - p.x) < 0.5 && Math.abs(last.y - p.y) < 0.5) return;
    out.push({ x: p.x, y: p.y });
  });
  // drop collinear middle points
  for (let i = out.length - 2; i > 0; i--) {
    const a = out[i - 1], b = out[i], c = out[i + 1];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    const dot = (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y);
    if (Math.abs(cross) < 0.5 && dot > 0) out.splice(i, 1);
  }
  return out;
}

const hasUTurn = (pts) => {
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    const dot = (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y);
    if (Math.abs(cross) < 0.5 && dot < 0) return true;
  }
  return false;
};

export const pathLength = (pts) => pts.reduce((s, p, i) => (i ? s + Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : 0), 0);

export function pointAt(pts, d) {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (acc + seg >= d) {
      const t = seg ? (d - acc) / seg : 0;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, seg: i - 1, heading: Math.atan2(b.y - a.y, b.x - a.x) };
    }
    acc += seg;
  }
  const a = pts[pts.length - 2], b = pts[pts.length - 1];
  return { ...b, seg: pts.length - 2, heading: Math.atan2(b.y - a.y, b.x - a.x) };
}

function sample(pts, step = 9) {
  const L = pathLength(pts);
  const out = [];
  for (let d = 0; d <= L; d += step) out.push(pointAt(pts, d));
  return out;
}

/** Name of the street a segment runs along. */
export function streetName(a, b) {
  if (Math.abs(a.x - b.x) < 1) {
    const i = VX.findIndex((x) => Math.abs(x - a.x) < 1);
    return i >= 0 ? V_NAMES[i] : null;
  }
  if (Math.abs(a.y - b.y) < 1) {
    const i = HY.findIndex((y) => Math.abs(y - a.y) < 1);
    return i >= 0 ? H_NAMES[i] : null;
  }
  return null;
}

/* ---------- route planning ---------- */
const KIND_LABEL = { coolest: 'Coolest', greenest: 'Greenest', shortest: 'Shortest' };
const MIN_PER_MILE = { walk: 21, bike: 6.5 };

function evaluate(pts, ambient) {
  const s = sample(pts);
  let shaded = 0, towers = 0;
  s.forEach((p) => {
    if (treesNear(p.x, p.y, 26).length) shaded++;
    if (tallBuildingNear(p.x, p.y, 28)) towers++;
  });
  const shadeFrac = shaded / s.length;
  const towerFrac = towers / s.length;
  const length = pathLength(pts);
  return {
    length,
    greenery: Math.min(96, Math.round(shadeFrac * 112)),
    temp: ambient + 3 - 7 * shadeFrac - 6 * towerFrac,
    turns: pts.length - 2,
  };
}

/**
 * Generate candidate street-grid paths between two points and pick the coolest,
 * greenest and shortest. `priorities` (or single `priority`) leads the list order.
 */
export function planRoutes(from, to, { mode = 'walk', when = null, priority = 'coolest', priorities } = {}) {
  const preferred = (priorities?.length ? priorities : [priority]).filter(Boolean);
  if (!from || !to) return [];
  const ambient = when ? forecastTemp(when.day, when.hour + when.minute / 60) : NOW_TEMP_F;
  const xs = VX[nearestIndex(VX, from.x)];
  const xd = VX[nearestIndex(VX, to.x)];
  const S = { x: from.x, y: from.y }, S1 = { x: xs, y: from.y };
  const D = { x: to.x, y: to.y }, D1 = { x: xd, y: to.y };

  const raw = [];
  if (xs === xd) raw.push([S, S1, D1, D]);
  HY.forEach((yh) => raw.push([S, S1, { x: xs, y: yh }, { x: xd, y: yh }, D1, D]));
  HY.forEach((y1) =>
    VX.forEach((xm) => {
      if (xm === xs || xm === xd) return;
      HY.forEach((y2) => raw.push([S, S1, { x: xs, y: y1 }, { x: xm, y: y1 }, { x: xm, y: y2 }, { x: xd, y: y2 }, D1, D]));
    })
  );

  const seen = new Set();
  let cands = [];
  raw.forEach((r) => {
    const pts = cleanPath(r);
    if (pts.length < 2 || hasUTurn(pts)) return;
    const key = pts.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join('|');
    if (seen.has(key)) return;
    seen.add(key);
    cands.push({ pts, key });
  });
  if (!cands.length) return [];
  const minLen = Math.min(...cands.map((c) => pathLength(c.pts)));
  cands = cands.filter((c) => pathLength(c.pts) <= minLen * 1.75 + 60).map((c) => ({ ...c, ...evaluate(c.pts, ambient) }));

  const pick = (score, exclude = []) =>
    cands.filter((c) => !exclude.includes(c.key)).sort((a, b) => score(a) - score(b))[0] || null;

  // Always try for three distinct paths so Coolest / Greenest / Shortest all show up.
  const cScore = (c) => c.temp + c.length / 700 + c.turns * 0.15;
  const gScore = (c) => -c.greenery + c.length / 70 + c.turns * 1.5;
  const sScore = (c) => c.length + c.turns * 12;

  const shortest = pick(sScore, []);
  const coolest = pick(cScore, shortest ? [shortest.key] : []) || pick(cScore, []) || shortest;
  const greenest =
    pick(gScore, [shortest?.key, coolest?.key].filter(Boolean)) ||
    pick(gScore, [coolest?.key].filter(Boolean)) ||
    pick(gScore, []) ||
    coolest;

  const byKind = {
    coolest,
    greenest,
    shortest,
  };

  const toRoute = (c, kind, idx) => {
    if (!c) return null;
    const miles = c.length / PX_PER_MILE;
    return {
      id: kind,
      kind,
      label: KIND_LABEL[kind],
      letter: 'ABC'[idx],
      pts: c.pts,
      length: c.length,
      miles,
      minutes: Math.max(1, Math.round(miles * MIN_PER_MILE[mode] || MIN_PER_MILE.walk)),
      tempF: Math.round(c.temp),
      greenery: c.greenery,
      mode,
      preferred: preferred.includes(kind),
    };
  };

  // Selected priorities lead (in tap order); remaining kinds follow.
  const rest = ['coolest', 'greenest', 'shortest'].filter((k) => !preferred.includes(k));
  const order = [...preferred, ...rest].filter((k, i, a) => byKind[k] && a.indexOf(k) === i);
  const used = new Set();
  const out = [];
  order.forEach((kind) => {
    const c = byKind[kind];
    if (!c || used.has(c.key)) return;
    used.add(c.key);
    out.push(toRoute(c, kind, out.length));
  });
  if (out.length === 1 && preferred[0] && KIND_LABEL[preferred[0]]) {
    out[0] = { ...out[0], id: preferred[0], kind: preferred[0], label: KIND_LABEL[preferred[0]], preferred: true };
  }
  return out;
}

/** Straight-line-ish (grid) distance used for search results. */
export function gridMiles(a, b) {
  return (Math.abs(a.x - b.x) + Math.abs(a.y - b.y)) / PX_PER_MILE;
}

/* ---------- turn-by-turn ---------- */
export function maneuvers(route, destName) {
  const pts = route.pts;
  const out = [];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    acc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (i === pts.length - 1) {
      out.push({ at: acc, type: 'arrive', text: 'You have reached!', sub: destName });
    } else {
      const a = pts[i - 1], b = pts[i], c = pts[i + 1];
      const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
      const dir = cross > 0 ? 'right' : 'left';
      const name = streetName(b, c);
      out.push({ at: acc, type: dir, text: name ? `Turn ${dir} onto ${name}` : `Turn ${dir} toward ${destName}` });
    }
  }
  return out;
}
