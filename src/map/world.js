/**
 * World model for the prototype map.
 * 1 world unit = 1 CSS px at zoom 1 (the zoom used on the Map home screen in Figma:
 * 125px-wide blocks, 22px streets).
 *
 * Everything here is deterministic (seeded RNG) so the map looks the same on every load.
 * Swap this file for real OSM / UTCI / NDVI data later — the rest of the app only reads
 * the exported arrays and helpers.
 */

export const STREET = 22;
export const BLOCK_W = 125;
const PITCH_X = BLOCK_W + STREET; // 147
const BLOCK_H_PATTERN = [125, 260]; // short / tall blocks alternate, like the Figma map

/* ---------- Seeded RNG ---------- */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Street grid ---------- */
// Core streets (routable). Index = street id.
export const VX = Array.from({ length: 8 }, (_, i) => 60 + i * PITCH_X);
export const HY = (() => {
  const ys = [60];
  for (let i = 1; i < 9; i++) ys.push(ys[i - 1] + STREET + BLOCK_H_PATTERN[(i - 1) % 2]);
  return ys;
})();

export const WORLD = { w: VX[VX.length - 1] + 60, h: HY[HY.length - 1] + 60 };

export const V_NAMES = [
  'Hemphill Ave',
  'Atlantic Dr',
  'State St',
  'Centennial Olympic Park',
  'Spring St',
  'W Peachtree St',
  'Peachtree St',
  'Piedmont Ave',
];
export const H_NAMES = [
  '14th St',
  '10th St',
  '8th St',
  'North Av NW',
  'Merritts Ave',
  '5th St',
  'Ponce De Leon Ave',
  'Pine St',
  'Baker St',
];

// Extended (decorative) grid so the map never shows an edge when panning or in 3D.
const EXT = 5;
export const VX_EXT = [
  ...Array.from({ length: EXT }, (_, i) => VX[0] - (EXT - i) * PITCH_X),
  ...VX,
  ...Array.from({ length: EXT }, (_, i) => VX[VX.length - 1] + (i + 1) * PITCH_X),
];
export const HY_EXT = (() => {
  const before = [];
  let y = HY[0];
  for (let i = 0; i < EXT; i++) {
    y -= STREET + BLOCK_H_PATTERN[(i + 1) % 2];
    before.unshift(y);
  }
  const after = [];
  y = HY[HY.length - 1];
  for (let i = 0; i < EXT; i++) {
    y += STREET + BLOCK_H_PATTERN[(i + 8) % 2];
    after.push(y);
  }
  return [...before, ...HY, ...after];
})();

export const EXTENT = {
  x0: VX_EXT[0] - 80,
  y0: HY_EXT[0] - 80,
  x1: VX_EXT[VX_EXT.length - 1] + 80,
  y1: HY_EXT[HY_EXT.length - 1] + 80,
};

/**
 * Cool Routes service area — irregular perimeter around the active campus
 * (same idea as the live app’s Atlanta boundary: inside = covered, outside = dimmed).
 */
export const SERVICE_BOUNDARY = (() => {
  const cx = (VX[0] + VX[VX.length - 1]) / 2;
  const cy = (HY[0] + HY[HY.length - 1]) / 2;
  const rx = (VX[VX.length - 1] - VX[0]) / 2 + 95;
  const ry = (HY[HY.length - 1] - HY[0]) / 2 + 110;
  // Vary radius so the edge reads as a real geofence, not a perfect oval
  const bumps = [1.06, 0.9, 1.1, 0.94, 1.02, 0.86, 1.12, 0.96, 1.05, 0.88, 1.08, 0.93, 1.0, 0.91, 1.09, 0.97];
  return bumps.map((b, i) => {
    const a = (Math.PI * 2 * i) / bumps.length - Math.PI / 2;
    return { x: cx + Math.cos(a) * rx * b, y: cy + Math.sin(a) * ry * b };
  });
})();

export function serviceBoundaryPath() {
  const pts = SERVICE_BOUNDARY;
  return `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} ${pts
    .slice(1)
    .map((p) => `L${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ')} Z`;
}

/* ---------- Blocks ---------- */
const half = STREET / 2;
export const BLOCKS = [];
for (let i = 0; i < VX_EXT.length - 1; i++) {
  for (let j = 0; j < HY_EXT.length - 1; j++) {
    const x = VX_EXT[i] + half;
    const y = HY_EXT[j] + half;
    const w = VX_EXT[i + 1] - VX_EXT[i] - STREET;
    const h = HY_EXT[j + 1] - HY_EXT[j] - STREET;
    const core =
      VX_EXT[i] >= VX[0] && VX_EXT[i + 1] <= VX[VX.length - 1] && HY_EXT[j] >= HY[0] && HY_EXT[j + 1] <= HY[HY.length - 1];
    BLOCKS.push({ id: `b${i}_${j}`, x, y, w, h, core });
  }
}

// The park block (Centennial Olympic Park): between VX[3]-VX[4] and HY[2]-HY[3]
export const PARK = (() => {
  const x = VX[3] + half;
  const y = HY[2] + half;
  return { x, y, w: VX[4] - VX[3] - STREET, h: HY[3] - HY[2] - STREET };
})();

const inRect = (p, r, pad = 0) => p.x > r.x - pad && p.x < r.x + r.w + pad && p.y > r.y - pad && p.y < r.y + r.h + pad;

/* ---------- Buildings (footprints + heights for 3D) ---------- */
export const BUILDINGS = (() => {
  const r = rng(42);
  const out = [];
  BLOCKS.forEach((b) => {
    if (inRect({ x: b.x + b.w / 2, y: b.y + b.h / 2 }, PARK)) return;
    const pad = 9;
    const innerW = b.w - pad * 2;
    const innerH = b.h - pad * 2;
    const rows = b.h > 200 ? 3 : 1;
    const cellH = (innerH - (rows - 1) * 8) / rows;
    // Taller towers along W Peachtree / Peachtree (the "cool corridor" — building shade)
    const cx = b.x + b.w / 2;
    const towerZone = cx > VX[4] && cx < VX[6];
    for (let k = 0; k < rows; k++) {
      const split = r() > 0.45;
      const parts = split ? [0.55 + r() * 0.1] : [1];
      let accX = b.x + pad;
      const widths = split ? [innerW * parts[0] - 4, innerW * (1 - parts[0]) - 4] : [innerW];
      widths.forEach((w) => {
        const inset = r() * 6;
        const base = towerZone ? 70 + r() * 90 : 18 + r() * 48;
        out.push({
          id: `bd${out.length}`,
          x: accX + inset * 0.5,
          y: b.y + pad + k * (cellH + 8) + inset * 0.5,
          w: Math.max(18, w - inset),
          h: Math.max(18, cellH - inset),
          height: Math.round(base),
          core: b.core,
        });
        accX += w + 8;
      });
    }
  });
  return out;
})();

/* ---------- Trees ---------- */
function treeCluster(r, x, y, scale = 1) {
  const n = 1 + Math.floor(r() * 3.2);
  const circles = [];
  for (let i = 0; i < n; i++) {
    circles.push({
      dx: (r() - 0.5) * 16 * scale,
      dy: (r() - 0.5) * 14 * scale,
      r: (7 + r() * 5) * scale,
    });
  }
  return { x, y, circles };
}

export const TREES = (() => {
  const r = rng(7);
  const out = [];
  const sideOff = half + 8;
  const alongV = (x, y0, y1, density) => {
    for (let y = y0; y < y1; y += 22) {
      if (r() > density) continue;
      const side = r() > 0.5 ? 1 : -1;
      out.push(treeCluster(r, x + side * (sideOff + r() * 4), y + r() * 10, 0.8 + r() * 0.35));
    }
  };
  const alongH = (y, x0, x1, density) => {
    for (let x = x0; x < x1; x += 22) {
      if (r() > density) continue;
      const side = r() > 0.5 ? 1 : -1;
      out.push(treeCluster(r, x + r() * 10, y + side * (sideOff + r() * 4), 0.8 + r() * 0.35));
    }
  };
  // Leafy corridors (greenest routes detour onto these)
  alongV(VX[1], HY[0], HY[8], 0.5); // Atlantic Dr
  alongH(HY[2], VX[0], VX[4], 0.4); // 8th St, toward the park
  alongH(HY[6], VX[0], VX[7], 0.32); // Ponce De Leon
  alongV(VX[7], HY[0], HY[6], 0.3); // Piedmont Ave
  // Sparse everywhere else
  VX.forEach((x) => alongV(x, HY[0], HY[8], 0.035));
  HY.forEach((y) => alongH(y, VX[0], VX[7], 0.035));
  // Park
  for (let i = 0; i < 12; i++) {
    out.push(treeCluster(r, PARK.x + 16 + r() * (PARK.w - 32), PARK.y + 16 + r() * (PARK.h - 32), 0.85 + r() * 0.3));
  }
  // A few scattered courtyard trees in blocks
  BLOCKS.filter((b) => b.core).forEach((b) => {
    if (r() > 0.8) out.push(treeCluster(r, b.x + 20 + r() * (b.w - 28), b.y + 20 + r() * (b.h - 40), 0.9));
  });
  return out.map((t, i) => ({ ...t, id: `t${i}` }));
})();

/* ---------- Points of interest ---------- */
export const FOUNTAINS = (() => {
  const r = rng(99);
  const out = [];
  const spots = [
    [3, 2.5], [5, 4.5], [2, 3.4], [6, 1.5], [4, 5.5], [1, 6.4], [5, 7.4], [7, 2.6], [3, 6.6], [0, 4.2], [6, 5.3], [2, 0.6],
  ];
  spots.forEach(([vi, hy]) => {
    const j = Math.floor(hy);
    const y = HY[j] + (HY[Math.min(j + 1, HY.length - 1)] - HY[j]) * (hy - j);
    out.push({ id: `f${out.length}`, kind: 'fountain', x: VX[vi] + (r() > 0.5 ? 1 : -1) * (half + 5), y, name: 'Water fountain' });
  });
  return out;
})();

export const TRANSIT = (() => {
  const out = [];
  const stops = [
    { vi: 4, hy: 1.5, name: 'Spring St @ 10th St' },
    { vi: 4, hy: 4.5, name: 'Spring St @ North Ave' },
    { vi: 6, hy: 2.5, name: 'Peachtree Center Stn' },
    { vi: 6, hy: 6.5, name: 'Peachtree St @ Pine St' },
    { vi: 1, hy: 3.5, name: 'Atlantic Dr @ North Ave' },
    { vi: 2, hy: 6.5, name: 'State St @ Ponce' },
    { vi: 7, hy: 4.5, name: 'Piedmont Ave @ 5th St' },
    { vi: 5, hy: 0.5, name: 'W Peachtree @ 14th St' },
  ];
  stops.forEach((s, i) => {
    const j = Math.floor(s.hy);
    const y = HY[j] + (HY[j + 1] - HY[j]) * (s.hy - j);
    out.push({ id: `bus${i}`, kind: 'transit', x: VX[s.vi] - half - 5, y, name: s.name });
  });
  return out;
})();

/* ---------- Places (search results / destinations) ---------- */
export const USER_HOME = { x: VX[2] + 57, y: (HY[3] + HY[4]) / 2 + 6 }; // mid-block, like the Figma map

export const PLACES = [
  { id: 'publix-wp', name: 'Publix', address: '950 W Peachtree', x: VX[5] + 46, y: HY[1] + 92 },
  { id: 'tsrb', name: 'TSRB', fullName: 'Tech Square Research Building (TSRB)', address: '549 Piedmont Ave', x: VX[6] + 52, y: HY[2] + 40 },
  { id: 'publix-ponce', name: 'Publix', fullName: 'Publix (Midtown)', address: '1001 Ponce De Leon', x: VX[7] - 40, y: HY[7] + 60 },
  { id: 'standard', name: 'The Standard Atlanta', address: '800 Spring St NW', x: VX[1] + 40, y: HY[6] + 70 },
  { id: 'park', name: 'Centennial Olympic Park', address: '265 Park Ave W NW', x: PARK.x + PARK.w / 2, y: PARK.y + PARK.h / 2 },
  { id: 'library', name: 'Georgia Tech Library', address: '704 Cherry St NW', x: VX[0] + 60, y: HY[1] + 40 },
  { id: 'stadium', name: 'Bobby Dodd Stadium', address: '177 North Ave NW', x: VX[3] + 70, y: HY[5] + 60 },
  { id: 'ponce-market', name: 'Ponce City Market', address: '675 Ponce De Leon Ave', x: VX[6] + 60, y: HY[6] + 30 },
];

export const placeById = (id) => PLACES.find((p) => p.id === id);

/* ---------- Spatial index for fast proximity queries ---------- */
const CELL = 40;
function buildIndex(items, getRect) {
  const map = new Map();
  items.forEach((it) => {
    const rc = getRect(it);
    for (let cx = Math.floor(rc.x0 / CELL); cx <= Math.floor(rc.x1 / CELL); cx++)
      for (let cy = Math.floor(rc.y0 / CELL); cy <= Math.floor(rc.y1 / CELL); cy++) {
        const k = cx + ',' + cy;
        if (!map.has(k)) map.set(k, []);
        map.get(k).push(it);
      }
  });
  return map;
}
const treeIdx = buildIndex(TREES, (t) => ({ x0: t.x - 12, y0: t.y - 12, x1: t.x + 12, y1: t.y + 12 }));
const tallIdx = buildIndex(
  BUILDINGS.filter((b) => b.height >= 70),
  (b) => ({ x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h })
);

export function treesNear(x, y, radius) {
  const out = [];
  for (let cx = Math.floor((x - radius) / CELL); cx <= Math.floor((x + radius) / CELL); cx++)
    for (let cy = Math.floor((y - radius) / CELL); cy <= Math.floor((y + radius) / CELL); cy++) {
      const list = treeIdx.get(cx + ',' + cy);
      if (list) list.forEach((t) => Math.hypot(t.x - x, t.y - y) < radius && out.push(t));
    }
  return out;
}
export function tallBuildingNear(x, y, radius) {
  for (let cx = Math.floor((x - radius) / CELL); cx <= Math.floor((x + radius) / CELL); cx++)
    for (let cy = Math.floor((y - radius) / CELL); cy <= Math.floor((y + radius) / CELL); cy++) {
      const list = tallIdx.get(cx + ',' + cy);
      if (!list) continue;
      for (const b of list) {
        const dx = Math.max(b.x - x, 0, x - (b.x + b.w));
        const dy = Math.max(b.y - y, 0, y - (b.y + b.h));
        if (Math.hypot(dx, dy) < radius) return true;
      }
    }
  return false;
}

export const PX_PER_MILE = 1150;
