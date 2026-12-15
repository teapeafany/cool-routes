/**
 * Atlanta / Georgia Tech geographic bridge.
 * Prototype places & routes stay in world (x,y); the live map uses WGS84.
 */
import { USER_HOME, VX, HY, V_NAMES, H_NAMES } from './world.js';

/** Georgia Tech campus — map home anchor */
export const ATL_ORIGIN = { lat: 33.7756, lng: -84.3963 };

/** Meters per world pixel (tuned so the campus grid sits on Midtown streets) */
const M_PER_PX = 0.62;

const LAT_M = 111320;
const lngM = (lat) => LAT_M * Math.cos((lat * Math.PI) / 180);

export function worldToLngLat(p) {
  if (!p) return null;
  if (typeof p.lat === 'number' && typeof p.lng === 'number') return { lng: p.lng, lat: p.lat };
  const dx = (p.x - USER_HOME.x) * M_PER_PX;
  const dy = (p.y - USER_HOME.y) * M_PER_PX;
  const lat = ATL_ORIGIN.lat - dy / LAT_M;
  const lng = ATL_ORIGIN.lng + dx / lngM(ATL_ORIGIN.lat);
  return { lng, lat };
}

export function lngLatToWorld({ lng, lat }) {
  const dy = (ATL_ORIGIN.lat - lat) * LAT_M;
  const dx = (lng - ATL_ORIGIN.lng) * lngM(ATL_ORIGIN.lat);
  return {
    x: USER_HOME.x + dx / M_PER_PX,
    y: USER_HOME.y + dy / M_PER_PX,
  };
}

/**
 * Prototype zoom 1 = ~one phone-width of world (~402 px → ~250 m), matching the
 * original Figma street view — not a city overview.
 */
const MAP_Z_AT_WORLD_1 = 17.65;

export function worldZoomToMap(z = 1) {
  return MAP_Z_AT_WORLD_1 + Math.log2(Math.max(0.25, z)) * 1.65;
}

export function mapZoomToWorld(z) {
  return 2 ** ((z - MAP_Z_AT_WORLD_1) / 1.65);
}

/**
 * Cool Routes service area — Atlanta metro (approx.). At street zoom the fence is
 * off-screen; zoom way out to see the grey veil + dark outline.
 */
export const ATL_SERVICE_BOUNDARY = [
  [-84.52, 33.88],
  [-84.45, 33.92],
  [-84.36, 33.93],
  [-84.28, 33.91],
  [-84.24, 33.86],
  [-84.23, 33.8],
  [-84.24, 33.74],
  [-84.26, 33.69],
  [-84.3, 33.66],
  [-84.36, 33.64],
  [-84.42, 33.64],
  [-84.48, 33.66],
  [-84.53, 33.7],
  [-84.55, 33.76],
  [-84.54, 33.82],
  [-84.52, 33.88],
];

/** [[west, south], [east, north]] — keeps the camera in Atlanta (no world map). */
export function serviceMaxBounds(pad = 0.08) {
  let w = Infinity;
  let s = Infinity;
  let e = -Infinity;
  let n = -Infinity;
  for (const [lng, lat] of ATL_SERVICE_BOUNDARY) {
    w = Math.min(w, lng);
    e = Math.max(e, lng);
    s = Math.min(s, lat);
    n = Math.max(n, lat);
  }
  return [
    [w - pad, s - pad],
    [e + pad, n + pad],
  ];
}

/**
 * Inverted mask: world ring (CCW) with the service area as a CW hole.
 * GeoJSON right-hand rule — wrong winding fills the whole map and hides the boundary.
 */
export function serviceMaskGeoJSON() {
  const hole = [...ATL_SERVICE_BOUNDARY].reverse();
  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-180, 85],
          [-180, -85],
          [180, -85],
          [180, 85],
          [-180, 85],
        ],
        hole,
      ],
    },
  };
}

/** Service area polygon for the dark perimeter stroke. */
export function serviceBoundaryGeoJSON() {
  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'LineString',
      coordinates: ATL_SERVICE_BOUNDARY,
    },
  };
}

/**
 * Original prototype street labels — one peach name per street (not per block).
 * Each label sits on that street near the user so map-home still shows names,
 * without repeating into a grid of duplicates when zoomed out.
 */
export function streetLabelAnchors() {
  const out = [];
  const hyIdx = HY.reduce((best, y, i) => (Math.abs(y - USER_HOME.y) < Math.abs(HY[best] - USER_HOME.y) ? i : best), 0);
  const vxIdx = VX.reduce((best, x, i) => (Math.abs(x - USER_HOME.x) < Math.abs(VX[best] - USER_HOME.x) ? i : best), 0);
  const labelY = HY[Math.min(hyIdx, HY.length - 2)] * 0.5 + HY[Math.min(hyIdx + 1, HY.length - 1)] * 0.5;
  const labelX = VX[Math.min(vxIdx, VX.length - 2)] * 0.5 + VX[Math.min(vxIdx + 1, VX.length - 1)] * 0.5;

  V_NAMES.forEach((name, i) => {
    if (VX[i] == null) return;
    out.push({ id: `v-${i}`, name, orient: 'v', x: VX[i], y: labelY });
  });
  H_NAMES.forEach((name, i) => {
    if (HY[i] == null) return;
    out.push({ id: `h-${i}`, name, orient: 'h', x: labelX, y: HY[i] });
  });
  return out;
}

export function originalStreetLabelsGeoJSON() {
  return {
    type: 'FeatureCollection',
    features: streetLabelAnchors().map((p) => {
      const ll = worldToLngLat(p);
      return {
        type: 'Feature',
        properties: { name: p.name, orient: p.orient },
        geometry: { type: 'Point', coordinates: [ll.lng, ll.lat] },
      };
    }),
  };
}

export function pointsToLineGeoJSON(pts) {
  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'LineString',
      coordinates: pts.map((p) => {
        const ll = worldToLngLat(p);
        return [ll.lng, ll.lat];
      }),
    },
  };
}

export function collectionOfPoints(list, propsFn) {
  return {
    type: 'FeatureCollection',
    features: list.map((p, i) => {
      const ll = worldToLngLat(p);
      return {
        type: 'Feature',
        properties: propsFn ? propsFn(p, i) : { id: p.id },
        geometry: { type: 'Point', coordinates: [ll.lng, ll.lat] },
      };
    }),
  };
}
