/**
 * Basemap styles + original Cool Routes map look
 * (cream blocks, white streets, peach labels — from map.css theme vars).
 */

export const VOID = {
  light: '#faf5f3',
  dark: '#262626',
  satellite: '#1a1c18',
};

const PALETTE = {
  light: {
    void: '#faf5f3',
    street: '#ffffff',
    block: '#faf5f3',
    park: '#faf5f3',
    water: '#e4ecef',
    building: '#fffdfc',
    buildingOutline: '#eedfd7',
    roadCasing: '#f0e4dc',
    label: '#d4896a',
    labelHalo: '#faf5f3',
    rail: '#e8ddd6',
  },
  dark: {
    void: '#262626',
    street: '#3a3a3a',
    block: '#3a3a3a',
    park: '#353a37',
    water: '#2a3336',
    building: '#4a4a4a',
    buildingOutline: '#555555',
    roadCasing: '#2f2f2f',
    label: '#6f6560',
    labelHalo: '#262626',
    rail: '#444444',
  },
};

const STREET_INNER = new Set([
  'highway_path',
  'highway_minor',
  'highway_major_inner',
  'highway_major_subtle',
  'highway_motorway_inner',
  'highway_motorway_subtle',
  'highway_motorway_bridge_inner',
  'tunnel_motorway_inner',
  'road_pier',
  'aeroway-taxiway',
  'aeroway-runway',
]);

const STREET_CASING = new Set([
  'highway_major_casing',
  'highway_motorway_casing',
  'highway_motorway_bridge_casing',
  'tunnel_motorway_casing',
  'aeroway-runway-casing',
]);

const LAND_FILL = {
  park: 'park',
  landuse_park: 'park',
  landuse_residential: 'block',
  landcover_wood: 'park',
  landcover_ice_shelf: 'block',
  landcover_glacier: 'block',
  'aeroway-area': 'block',
  road_area_pier: 'street',
  building: 'building',
  water: 'water',
};

/** Mutate a MapLibre style JSON into the original Cool Routes palette (basemap is decorative). */
export function transformToOriginalLook(style, styleName = 'light') {
  if (!style || styleName === 'satellite') return style;
  const p = PALETTE[styleName] || PALETTE.light;
  const layers = (style.layers || []).map((layer) => {
    const id = layer.id;
    const next = { ...layer, paint: { ...(layer.paint || {}) }, layout: { ...(layer.layout || {}) } };

    if (id === 'background') {
      next.paint['background-color'] = p.void;
      return next;
    }

    if (layer.type === 'fill') {
      // Hide OSM buildings — Cool Routes BUILDINGS overlay owns footprints / 3D
      if (id === 'building') {
        next.layout.visibility = 'none';
        return next;
      }
      const key = LAND_FILL[id];
      if (key) next.paint['fill-color'] = p[key];
      if (id === 'water') next.paint['fill-color'] = p.water;
      return next;
    }

    if (layer.type === 'line') {
      if (STREET_INNER.has(id)) next.paint['line-color'] = p.street;
      else if (STREET_CASING.has(id)) next.paint['line-color'] = p.roadCasing;
      else if (id === 'waterway') next.paint['line-color'] = p.water;
      else if (id.startsWith('railway')) next.paint['line-color'] = p.rail;
      else if (id.startsWith('boundary')) next.layout.visibility = 'none';
      return next;
    }

    // Basemap is decorative only — hide OSM text/shields/POIs (Cool Routes overlays carry the UI)
    if (layer.type === 'symbol') {
      next.layout.visibility = 'none';
      return next;
    }

    // Soften / drop extra basemap clutter so buildings, trees, cool spots read clearly
    if (
      id.startsWith('railway') ||
      id.startsWith('aeroway') ||
      id.startsWith('boundary') ||
      id === 'highway_path' ||
      id === 'tunnel_motorway_casing' ||
      id === 'tunnel_motorway_inner'
    ) {
      next.layout.visibility = 'none';
    }

    return next;
  });

  return { ...style, layers };
}

export function originalLabelPaint(styleName = 'light') {
  const p = PALETTE[styleName] || PALETTE.light;
  return {
    'text-color': p.label,
    'text-halo-color': p.labelHalo,
    'text-halo-width': 1.6,
    'text-halo-blur': 0.2,
    'text-opacity': 1,
  };
}

/** Runtime tweak after overlays are added (void color, label paint). */
export function applyOriginalMapLook(map, styleName = 'light') {
  if (!map?.getStyle || styleName === 'satellite') return;
  const p = PALETTE[styleName] || PALETTE.light;
  if (map.getLayer('background')) {
    try {
      map.setPaintProperty('background', 'background-color', p.void);
    } catch {
      /* ignore */
    }
  }
}

export function styleUrl(name = 'light') {
  if (name === 'dark') return 'https://tiles.openfreemap.org/styles/dark';
  if (name === 'satellite') return null;
  return 'https://tiles.openfreemap.org/styles/positron';
}

export function satelliteStyle() {
  return {
    version: 8,
    glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
    sources: {
      basemap: {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        attribution: '© Esri',
        maxzoom: 19,
      },
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': VOID.satellite } },
      { id: 'basemap', type: 'raster', source: 'basemap' },
    ],
  };
}

/** Style argument for Map / setStyle, with original look baked in via transformStyle. */
export function styleFor(name = 'light') {
  if (name === 'satellite') return satelliteStyle();
  return styleUrl(name);
}

export function styleTransform(styleName) {
  return (_prev, next) => transformToOriginalLook(next, styleName);
}

/**
 * Prefetch + transform so MapLibre setStyle gets a plain style object.
 * Avoids hung URL style loads (workers / flaky hosts) blocking the whole map.
 */
export async function loadStyle(name = 'light') {
  if (name === 'satellite') return satelliteStyle();
  const url = styleUrl(name);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Basemap style ${res.status}`);
  const raw = await res.json();
  return transformToOriginalLook(raw, name);
}
