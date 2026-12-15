/** GeoJSON helpers for Cool Routes functional overlays (buildings, shade, POIs). */
import { BUILDINGS, TREES, FOUNTAINS, TRANSIT } from './world.js';
import { worldToLngLat } from './geo.js';

export { TREES };

function rectPolygon(b) {
  const corners = [
    { x: b.x, y: b.y },
    { x: b.x + b.w, y: b.y },
    { x: b.x + b.w, y: b.y + b.h },
    { x: b.x, y: b.y + b.h },
    { x: b.x, y: b.y },
  ];
  return corners.map((p) => {
    const ll = worldToLngLat(p);
    return [ll.lng, ll.lat];
  });
}

/** Core campus buildings — footprints + height for 3D extrusion. */
export function buildingsGeoJSON() {
  return {
    type: 'FeatureCollection',
    features: BUILDINGS.filter((b) => b.core).map((b) => ({
      type: 'Feature',
      properties: {
        id: b.id,
        // MapLibre meters — tall enough that orbiting in 3D shows real facades
        height: Math.max(12, b.height * 0.7),
        base: 0,
      },
      geometry: { type: 'Polygon', coordinates: [rectPolygon(b)] },
    })),
  };
}

export function treesGeoJSON() {
  return {
    type: 'FeatureCollection',
    features: TREES.map((t) => {
      const ll = worldToLngLat(t);
      const r = t.circles?.[0]?.r || 9;
      return {
        type: 'Feature',
        properties: { id: t.id, r },
        geometry: { type: 'Point', coordinates: [ll.lng, ll.lat] },
      };
    }),
  };
}

export function shadeGeoJSON() {
  return {
    type: 'FeatureCollection',
    features: TREES.map((t) => {
      const ll = worldToLngLat(t);
      return {
        type: 'Feature',
        properties: { id: `sh-${t.id}` },
        geometry: { type: 'Point', coordinates: [ll.lng, ll.lat] },
      };
    }),
  };
}

export { FOUNTAINS, TRANSIT };
