import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { WORLD } from './world.js';
import {
  ATL_ORIGIN,
  worldToLngLat,
  lngLatToWorld,
  worldZoomToMap,
  mapZoomToWorld,
  serviceMaxBounds,
  serviceMaskGeoJSON,
  serviceBoundaryGeoJSON,
  streetLabelAnchors,
  pointsToLineGeoJSON,
} from './geo.js';
import { buildingsGeoJSON, shadeGeoJSON, TREES, FOUNTAINS, TRANSIT } from './overlays.js';
import { styleFor, styleTransform, loadStyle, applyOriginalMapLook, VOID } from './tiles.js';
import { pathLength, pointAt } from './routing.js';
import { MapPin, Thermometer, TreePine, Droplet, BusFront } from '../components/Icons';
import { fmtTemp } from '../lib/format.js';
import { heatVisual } from '../lib/weather.js';
import './map.css';

const VIEW_W = 402;
const VIEW_H = 874;
const MAX_BOUNDS = serviceMaxBounds(0.1);

function bearingFromWorldHeading(h) {
  if (h == null || Number.isNaN(h)) return 0;
  return (h * 180) / Math.PI + 90;
}

function mountReactMarker(map, ll, className, node, anchor = 'bottom') {
  const el = document.createElement('div');
  el.className = className;
  const root = createRoot(el);
  root.render(node);
  const marker = new maplibregl.Marker({ element: el, anchor }).setLngLat([ll.lng, ll.lat]).addTo(map);
  return {
    marker,
    setLngLat: (next) => marker.setLngLat([next.lng, next.lat]),
    remove: () => {
      marker.remove();
      setTimeout(() => root.unmount(), 0);
    },
  };
}

/** Original top-down tree glyph (SVG) — same look as the CSS map. */
function makeTreeMarkerEl(variant = 0, scale = 1) {
  const el = document.createElement('div');
  el.className = 'atl-tree';
  el.style.setProperty('--ts', String(scale));
  const rot = (variant % 5) * 18 - 36;
  el.innerHTML = `<svg class="tree__glyph" viewBox="-16 -16 32 32" width="32" height="32" aria-hidden="true">
    <ellipse class="tree__ground" cx="1.5" cy="4" rx="11" ry="7.5"></ellipse>
    <g transform="rotate(${rot})">
      <circle class="tree__leaf tree__leaf--deep" cx="-4.5" cy="1" r="8.2"></circle>
      <circle class="tree__leaf tree__leaf--mid" cx="5" cy="2" r="7.4"></circle>
      <circle class="tree__leaf tree__leaf--lit" cx="0.5" cy="-5" r="7.8"></circle>
      <circle class="tree__leaf tree__leaf--mid" cx="2" cy="0.5" r="5.6"></circle>
      <circle class="tree__leaf tree__leaf--bright" cx="-1.5" cy="-2.5" r="4.2"></circle>
      <circle class="tree__bole" cx="0.2" cy="0.4" r="1.85"></circle>
    </g>
  </svg>`;
  return el;
}

/** Service dim/outline + routes + buildings + trees/shade + labels. POIs are HTML markers. */
function addOverlayLayers(map, styleName = 'light') {
  const dark = styleName === 'dark';
  const sat = styleName === 'satellite';
  // Match live Cool Routes: medium grey veil + hard black outline
  const dimColor = dark ? '#000000' : sat ? '#12161a' : '#8a8a8a';
  const dimOpacity = dark ? 0.58 : sat ? 0.52 : 0.5;
  const strokeColor = dark ? '#f0ebe6' : '#111111';
  const bldgFill = dark ? '#4a4a4a' : sat ? '#b9b5ab' : '#fffdfc';
  const bldgWall = dark ? '#2f2f2f' : sat ? '#6e6b64' : '#efdcd3';
  const bldgEdge = dark ? '#555' : sat ? '#9a968c' : '#eedfd7';

  if (!map.getSource('service-mask')) {
    map.addSource('service-mask', { type: 'geojson', data: serviceMaskGeoJSON() });
    map.addLayer({
      id: 'service-mask',
      type: 'fill',
      source: 'service-mask',
      paint: {
        'fill-color': dimColor,
        'fill-opacity': dimOpacity,
        'fill-antialias': true,
      },
    });
  } else {
    map.getSource('service-mask').setData(serviceMaskGeoJSON());
    if (map.getLayer('service-mask')) {
      map.setPaintProperty('service-mask', 'fill-color', dimColor);
      map.setPaintProperty('service-mask', 'fill-opacity', dimOpacity);
    }
  }

  if (!map.getSource('service-boundary')) {
    map.addSource('service-boundary', { type: 'geojson', data: serviceBoundaryGeoJSON() });
    map.addLayer({
      id: 'service-boundary',
      type: 'line',
      source: 'service-boundary',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': strokeColor, 'line-width': 3, 'line-opacity': 1 },
    });
  } else {
    map.getSource('service-boundary').setData(serviceBoundaryGeoJSON());
    if (map.getLayer('service-boundary')) {
      map.setPaintProperty('service-boundary', 'line-color', strokeColor);
      map.setPaintProperty('service-boundary', 'line-width', 3);
    }
  }

  if (!map.getSource('buildings')) {
    map.addSource('buildings', { type: 'geojson', data: buildingsGeoJSON() });
    map.addLayer({
      id: 'buildings-2d',
      type: 'fill',
      source: 'buildings',
      layout: { visibility: 'none' },
      paint: { 'fill-color': bldgFill, 'fill-opacity': 0.92, 'fill-outline-color': bldgEdge },
    });
    map.addLayer({
      id: 'buildings-3d',
      type: 'fill-extrusion',
      source: 'buildings',
      layout: { visibility: 'none' },
      paint: {
        'fill-extrusion-color': bldgWall,
        'fill-extrusion-height': ['get', 'height'],
        'fill-extrusion-base': 0,
        'fill-extrusion-opacity': 0.92,
      },
    });
  } else {
    if (map.getLayer('buildings-2d')) {
      map.setPaintProperty('buildings-2d', 'fill-color', bldgFill);
      map.setPaintProperty('buildings-2d', 'fill-outline-color', bldgEdge);
    }
    if (map.getLayer('buildings-3d')) map.setPaintProperty('buildings-3d', 'fill-extrusion-color', bldgWall);
  }

  if (!map.getSource('routes-alt')) {
    map.addSource('routes-alt', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addSource('routes-sel', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({
      id: 'routes-alt',
      type: 'line',
      source: 'routes-alt',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': styleName === 'dark' ? '#6b6b6b' : '#b8b8b8',
        'line-width': 5,
        'line-opacity': 0.95,
      },
    });
    map.addLayer({
      id: 'routes-sel-casing',
      type: 'line',
      source: 'routes-sel',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#ffffff', 'line-width': 9 },
    });
    map.addLayer({
      id: 'routes-sel',
      type: 'line',
      source: 'routes-sel',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#0c808b', 'line-width': 5.5 },
    });
  }

  if (!map.getSource('shade')) {
    map.addSource('shade', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({
      id: 'shade',
      type: 'circle',
      source: 'shade',
      layout: { visibility: 'none' },
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 13, 14, 16, 28, 18, 40],
        'circle-color': '#2f7a5c',
        'circle-opacity': 0.18,
        'circle-blur': 0.75,
      },
    });
  }

  // Tree canopies + street names are HTML markers (glyphs are unreliable on some basemap hosts).
  // Shade glow stays as a circle layer.

  applyOriginalMapLook(map, styleName);

  // Veil + outline above basemap / buildings so the fence always reads when zoomed out
  try {
    if (map.getLayer('service-mask')) map.moveLayer('service-mask');
    if (map.getLayer('service-boundary')) map.moveLayer('service-boundary');
  } catch {
    /* ignore */
  }
}

const MapView = forwardRef(function MapView(
  {
    styleName = 'light',
    layers = {},
    units = { temp: 'F', dist: 'mi' },
    routes = [],
    selectedId,
    onSelectRoute,
    user,
    userOverride,
    userHeading = null,
    origin,
    destination,
    mode3D = false,
    progress = null,
    pickMode = false,
    onPick,
    showLabel = true,
    pickedPoint,
    onUserGesture,
    heatWhen = null,
  },
  ref
) {
  const rootRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef({});
  const styleNameRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [markerEpoch, setMarkerEpoch] = useState(0);
  const [selPoi, setSelPoi] = useState(null);
  const pickRef = useRef({ pickMode, onPick });
  pickRef.current = { pickMode, onPick };
  const gestureRef = useRef(onUserGesture);
  gestureRef.current = onUserGesture;
  const routesRef = useRef(routes);
  routesRef.current = routes;
  const selectedRef = useRef(selectedId);
  selectedRef.current = selectedId;
  const onSelectRef = useRef(onSelectRoute);
  onSelectRef.current = onSelectRoute;
  const styleRef = useRef(styleName);
  styleRef.current = styleName;
  const layersRef = useRef(layers);
  layersRef.current = layers;

  const progressRef = useRef(progress);
  progressRef.current = progress;

  const refreshRoutes = useCallback(() => {
    const map = mapRef.current;
    if (!map?.getSource('routes-sel')) return;
    const list = routesRef.current || [];
    const sel = selectedRef.current;
    const alts = list.filter((r) => r.id !== sel && progressRef.current == null);
    const selected = list.find((r) => r.id === sel);
    map.getSource('routes-alt').setData({
      type: 'FeatureCollection',
      features: alts.map((r) => ({ ...pointsToLineGeoJSON(r.pts), properties: { id: r.id } })),
    });
    map.getSource('routes-sel').setData({
      type: 'FeatureCollection',
      features: selected ? [{ ...pointsToLineGeoJSON(selected.pts), properties: { id: selected.id } }] : [],
    });
  }, []);

  const mode3DRef = useRef(mode3D);
  mode3DRef.current = mode3D;

  const refreshLayers = useCallback(() => {
    const map = mapRef.current;
    const L = layersRef.current || {};
    if (!map?.getSource('shade') && !map?.getSource('buildings')) return;
    const treesOn = !!L.trees;
    const empty = { type: 'FeatureCollection', features: [] };
    if (map.getSource('shade')) {
      map.getSource('shade').setData(treesOn ? shadeGeoJSON() : empty);
      if (map.getLayer('shade')) map.setLayoutProperty('shade', 'visibility', treesOn ? 'visible' : 'none');
    }
    const vis = (id, on) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
    };
    const showBldg = !!L.buildings || !!mode3DRef.current;
    const extrude = !!mode3DRef.current;
    vis('buildings-2d', showBldg && !extrude);
    vis('buildings-3d', showBldg && extrude);
  }, []);

  const refreshRoutesRef = useRef(refreshRoutes);
  refreshRoutesRef.current = refreshRoutes;
  const refreshLayersRef = useRef(refreshLayers);
  refreshLayersRef.current = refreshLayers;

  /* ---- create map ---- */
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;

    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 2, 3) : 2;
    const map = new maplibregl.Map({
      container: el,
      style: {
        version: 8,
        sources: {},
        layers: [{ id: 'background', type: 'background', paint: { 'background-color': VOID.light } }],
      },
      center: [ATL_ORIGIN.lng, ATL_ORIGIN.lat],
      zoom: worldZoomToMap(1),
      minZoom: 10,
      maxZoom: 18.5,
      maxBounds: MAX_BOUNDS,
      maxPitch: 70,
      pitch: 0,
      bearing: 0,
      pixelRatio: dpr,
      dragPan: true,
      dragRotate: true,
      scrollZoom: true,
      boxZoom: true,
      doubleClickZoom: true,
      keyboard: true,
      touchZoomRotate: true,
      touchPitch: true,
      pitchWithRotate: true,
      cooperativeGestures: false,
      attributionControl: false,
      fadeDuration: 0,
      renderWorldCopies: false,
    });
    map.scrollZoom.setWheelZoomRate(1 / 280);
    map.scrollZoom.setZoomRate(1 / 80);
    map.touchZoomRotate.enable();
    map.touchZoomRotate.enableRotation();
    mapRef.current = map;

    // Only real pointer/touch/wheel gestures — programmatic easeTo/jumpTo also
    // fire zoom/rotate events and must not pause nav follow.
    const bumpGesture = (e) => {
      if (!e?.originalEvent) return;
      gestureRef.current?.();
    };
    map.on('dragstart', bumpGesture);
    map.on('zoomstart', bumpGesture);
    map.on('rotatestart', bumpGesture);
    map.on('pitchstart', bumpGesture);

    map.on('click', (e) => {
      setSelPoi(null);
      const { pickMode: pm, onPick: op } = pickRef.current;
      if (pm && op) op(lngLatToWorld({ lng: e.lngLat.lng, lat: e.lngLat.lat }));
    });

    const ro = new ResizeObserver(() => map.resize());
    ro.observe(el);

    let cancelled = false;
    let bootTimer = null;
    let didInitialCamera = false;
    const bootOverlays = () => {
      if (cancelled) return;
      if (bootTimer) clearTimeout(bootTimer);
      try {
        map.resize();
        // Only snap home on first basemap — never clobber an in-progress nav camera
        if (!didInitialCamera) {
          map.jumpTo({
            center: [ATL_ORIGIN.lng, ATL_ORIGIN.lat],
            zoom: worldZoomToMap(1),
            bearing: 0,
            pitch: 0,
          });
          didInitialCamera = true;
        }
        addOverlayLayers(map, styleRef.current);
        refreshRoutesRef.current();
        refreshLayersRef.current();
        styleNameRef.current = styleRef.current || 'light';
      } catch (err) {
        console.error('Cool Routes map overlays failed', err);
      } finally {
        if (!cancelled) {
          setReady(true);
          setMarkerEpoch((n) => n + 1);
          if (typeof window !== 'undefined') window.__coolMap = map;
        }
      }
    };

    const applyBasemap = async () => {
      if (cancelled) return;
      const name = styleRef.current || 'light';
      try {
        const style = await loadStyle(name);
        if (cancelled) return;
        map.once('style.load', bootOverlays);
        map.setStyle(style);
      } catch (err) {
        console.warn('Cool Routes basemap fetch failed, using URL style', err);
        if (cancelled) return;
        map.once('style.load', bootOverlays);
        map.setStyle(styleFor(name), { transformStyle: styleTransform(name) });
      }
    };

    let started = false;
    const loadBasemap = () => {
      if (started || cancelled) return;
      started = true;
      applyBasemap();
      // Overlays must come up even if the basemap host stalls — routes/nav need them
      bootTimer = setTimeout(() => {
        if (cancelled) return;
        if (!map.getLayer('service-mask')) {
          console.warn('Cool Routes basemap slow — booting overlays on current style');
          bootOverlays();
        }
      }, 3500);
    };

    // Empty placeholder style can finish before we subscribe — avoid a stuck map
    map.once('load', loadBasemap);
    if (map.loaded()) loadBasemap();

    return () => {
      cancelled = true;
      clearTimeout(bootTimer);
      ro.disconnect();
      Object.values(markersRef.current).forEach((m) => m?.remove?.());
      markersRef.current = {};
      if (typeof window !== 'undefined' && window.__coolMap === map) delete window.__coolMap;
      map.remove();
      mapRef.current = null;
      setReady(false);
    };
    // Mount once — route/layer refresh goes through refs so nav progress can't recreate the map
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---- basemap style ---- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    if (styleNameRef.current === styleName) return;
    styleNameRef.current = styleName;
    const center = map.getCenter();
    const zoom = map.getZoom();
    const bearing = map.getBearing();
    const pitch = map.getPitch();
    Object.values(markersRef.current).forEach((m) => m?.remove?.());
    markersRef.current = {};
    let cancelled = false;
    (async () => {
      try {
        const style = await loadStyle(styleName);
        if (cancelled) return;
        map.setStyle(style);
      } catch {
        if (cancelled) return;
        map.setStyle(styleFor(styleName), { transformStyle: styleTransform(styleName) });
      }
      map.once('style.load', () => {
        if (cancelled) return;
        try {
          map.jumpTo({ center, zoom, bearing, pitch });
          addOverlayLayers(map, styleName);
          refreshRoutes();
          refreshLayers();
        } catch (err) {
          console.error('Cool Routes style swap failed', err);
        }
        setMarkerEpoch((n) => n + 1);
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [styleName, ready, refreshRoutes, refreshLayers]);

  useEffect(() => {
    if (ready) refreshRoutes();
  }, [ready, routes, selectedId, progress, refreshRoutes]);

  useEffect(() => {
    if (ready) refreshLayers();
  }, [ready, layers, refreshLayers]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const onClick = (e) => {
      const id = e.features?.[0]?.properties?.id;
      if (id) onSelectRef.current?.(id);
    };
    map.on('click', 'routes-alt', onClick);
    const enter = () => {
      map.getCanvas().style.cursor = 'pointer';
    };
    const leave = () => {
      map.getCanvas().style.cursor = '';
    };
    map.on('mouseenter', 'routes-alt', enter);
    map.on('mouseleave', 'routes-alt', leave);
    return () => {
      map.off('click', 'routes-alt', onClick);
      map.off('mouseenter', 'routes-alt', enter);
      map.off('mouseleave', 'routes-alt', leave);
    };
  }, [ready, styleName]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    // Tilt + yaw so extrusions read in perspective (north-up pitch alone looks flat)
    const bearing = mode3D ? (Math.abs(map.getBearing()) < 8 ? -48 : map.getBearing()) : 0;
    map.easeTo({
      pitch: mode3D ? 58 : 0,
      bearing,
      duration: 750,
      essential: true,
    });
    // Buildings: 2D footprints ↔ 3D extrusions (same as original walls rising)
    const L = layersRef.current || {};
    const showBldg = !!L.buildings || mode3D;
    if (map.getLayer('buildings-2d')) {
      map.setLayoutProperty('buildings-2d', 'visibility', showBldg && !mode3D ? 'visible' : 'none');
    }
    if (map.getLayer('buildings-3d')) {
      map.setLayoutProperty('buildings-3d', 'visibility', showBldg && mode3D ? 'visible' : 'none');
    }
  }, [mode3D, ready, layers.buildings]);

  /* ---- 3D orbit: one-finger drag looks around; two-finger / right-drag pans ---- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return undefined;
    const canvas = map.getCanvas();
    if (!mode3D) {
      map.dragPan.enable();
      map.dragRotate.enable();
      map.touchPitch.enable();
      canvas.style.cursor = '';
      return undefined;
    }

    map.dragPan.disable();
    map.dragRotate.disable();
    canvas.style.cursor = 'grab';

    const pointers = new Map();
    let gesture = null;

    const onContextMenu = (e) => e.preventDefault();

    const onDown = (e) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size >= 2) {
        const pts = [...pointers.values()];
        gesture = {
          kind: 'pan',
          x: (pts[0].x + pts[1].x) / 2,
          y: (pts[0].y + pts[1].y) / 2,
        };
        canvas.style.cursor = 'grabbing';
        return;
      }
      if (e.button === 2 || e.buttons === 2) {
        gesture = { kind: 'pan', x: e.clientX, y: e.clientY };
      } else if (e.isPrimary !== false && (e.button === 0 || e.pointerType === 'touch')) {
        gesture = {
          kind: 'orbit',
          x: e.clientX,
          y: e.clientY,
          bearing: map.getBearing(),
          pitch: map.getPitch(),
        };
      } else {
        return;
      }
      canvas.style.cursor = 'grabbing';
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };

    const onMove = (e) => {
      if (!pointers.has(e.pointerId) && gesture?.kind !== 'orbit' && gesture?.kind !== 'pan') return;
      if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!gesture) return;

      if (gesture.kind === 'orbit' && pointers.size <= 1) {
        const dx = e.clientX - gesture.x;
        const dy = e.clientY - gesture.y;
        map.jumpTo({
          bearing: gesture.bearing - dx * 0.45,
          pitch: Math.max(28, Math.min(70, gesture.pitch + dy * 0.32)),
        });
        return;
      }

      if (gesture.kind === 'pan' || pointers.size >= 2) {
        if (pointers.size >= 2) {
          const pts = [...pointers.values()];
          const x = (pts[0].x + pts[1].x) / 2;
          const y = (pts[0].y + pts[1].y) / 2;
          map.panBy([gesture.x - x, gesture.y - y], { animate: false });
          gesture.x = x;
          gesture.y = y;
          gesture.kind = 'pan';
        } else {
          map.panBy([gesture.x - e.clientX, gesture.y - e.clientY], { animate: false });
          gesture.x = e.clientX;
          gesture.y = e.clientY;
        }
      }
    };

    const onUp = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size === 0) {
        gesture = null;
        canvas.style.cursor = 'grab';
      } else if (pointers.size === 1 && gesture) {
        const pt = [...pointers.values()][0];
        gesture = {
          kind: 'orbit',
          x: pt.x,
          y: pt.y,
          bearing: map.getBearing(),
          pitch: map.getPitch(),
        };
      }
    };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    canvas.addEventListener('contextmenu', onContextMenu);

    return () => {
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('contextmenu', onContextMenu);
      pointers.clear();
      map.dragPan.enable();
      map.dragRotate.enable();
      map.touchPitch.enable();
      canvas.style.cursor = '';
    };
  }, [mode3D, ready]);

  /* ---- HTML markers (original pin / user UI) ---- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const ms = markersRef.current;
    const userPos = userOverride || user;
    const ull = worldToLngLat(userPos);
    if (!ull) return;

    // setStyle removes DOM markers — recreate if the node left the document
    const userAlive = ms.user?.el?.isConnected;
    if (!userAlive) {
      ms.user?.marker?.remove?.();
      const el = document.createElement('div');
      el.className = 'atl-user';
      el.innerHTML = `<span class="atl-user__halo"></span><span class="atl-user__cone"></span><span class="atl-user__core"></span>`;
      ms.user = {
        el,
        marker: new maplibregl.Marker({ element: el, anchor: 'center', pitchAlignment: 'viewport', rotationAlignment: 'viewport' })
          .setLngLat([ull.lng, ull.lat])
          .addTo(map),
        remove() {
          this.marker.remove();
        },
        setLngLat(ll) {
          this.marker.setLngLat([ll.lng, ll.lat]);
        },
      };
    } else {
      ms.user.setLngLat(ull);
    }
    const cone = ms.user.el.querySelector('.atl-user__cone');
    if (cone) cone.style.setProperty('--heading', `${bearingFromWorldHeading(userHeading)}deg`);

    const syncReact = (key, pt, node, className, anchor) => {
      if (!pt) {
        ms[key]?.remove?.();
        delete ms[key];
        return;
      }
      const ll = worldToLngLat(pt);
      if (ms[key]?.marker?.getElement?.()?.isConnected) {
        ms[key].setLngLat(ll);
        return;
      }
      ms[key]?.remove?.();
      ms[key] = mountReactMarker(map, ll, className, node, anchor);
    };

    syncReact(
      'dest',
      destination,
      <span className="dest-pin__head">
        <MapPin size={17} strokeWidth={1.9} />
      </span>,
      'dest-pin'
    );
    syncReact(
      'picked',
      !destination && pickedPoint ? pickedPoint : null,
      <span className="dest-pin__head">
        <MapPin size={17} strokeWidth={1.9} />
      </span>,
      'dest-pin'
    );

    if (origin) {
      const ll = worldToLngLat(origin);
      if (!ms.origin?.marker?.getElement?.()?.isConnected) {
        ms.origin?.remove?.();
        const el = document.createElement('div');
        el.className = 'atl-origin';
        el.innerHTML = '<span></span>';
        ms.origin = {
          marker: new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([ll.lng, ll.lat]).addTo(map),
          remove() {
            this.marker.remove();
          },
          setLngLat(n) {
            this.marker.setLngLat([n.lng, n.lat]);
          },
        };
      } else ms.origin.setLngLat(ll);
    } else {
      ms.origin?.remove?.();
      delete ms.origin;
    }

    /* Street names — peach HTML labels (original map look; not basemap glyphs) */
    const showStreetLabels = styleName !== 'satellite';
    const wantedLabels = new Set();
    if (showStreetLabels) {
      streetLabelAnchors().forEach((p) => {
        const key = `lbl-${p.id}`;
        wantedLabels.add(key);
        const ll = worldToLngLat(p);
        if (ms[key]?.marker?.getElement?.()?.isConnected) {
          ms[key].setLngLat(ll);
          return;
        }
        ms[key]?.remove?.();
        const el = document.createElement('div');
        el.className = `atl-street-label atl-street-label--${p.orient}`;
        el.textContent = p.name;
        ms[key] = {
          marker: new maplibregl.Marker({ element: el, anchor: 'center', pitchAlignment: 'viewport' })
            .setLngLat([ll.lng, ll.lat])
            .addTo(map),
          remove() {
            this.marker.remove();
          },
          setLngLat(n) {
            this.marker.setLngLat([n.lng, n.lat]);
          },
        };
      });
    }
    Object.keys(ms).forEach((k) => {
      if (k.startsWith('lbl-') && !wantedLabels.has(k)) {
        ms[k]?.remove?.();
        delete ms[k];
      }
    });

    /* Trees — original canopy glyphs (Tree Shade layer) */
    const wantedTrees = new Set();
    if (layers.trees) {
      TREES.forEach((t, i) => {
        const key = `tree-${t.id}`;
        wantedTrees.add(key);
        const ll = worldToLngLat(t);
        if (ms[key]?.marker?.getElement?.()?.isConnected) {
          ms[key].setLngLat(ll);
          return;
        }
        ms[key]?.remove?.();
        const scale = Math.max(0.75, Math.min(1.35, (t.circles?.[0]?.r || 9) / 9));
        const el = makeTreeMarkerEl(i, scale);
        ms[key] = {
          marker: new maplibregl.Marker({ element: el, anchor: 'center', pitchAlignment: 'viewport' })
            .setLngLat([ll.lng, ll.lat])
            .addTo(map),
          remove() {
            this.marker.remove();
          },
          setLngLat(n) {
            this.marker.setLngLat([n.lng, n.lat]);
          },
        };
      });
    }
    Object.keys(ms).forEach((k) => {
      if (k.startsWith('tree-') && !wantedTrees.has(k)) {
        ms[k]?.remove?.();
        delete ms[k];
      }
    });

    /* Cool spots — fountains + transit (original POI badges + callouts) */
    const wantedPois = new Set();
    if (layers.fountains) FOUNTAINS.forEach((p) => wantedPois.add(`poi-${p.id}`));
    if (layers.transit) TRANSIT.forEach((p) => wantedPois.add(`poi-${p.id}`));
    Object.keys(ms).forEach((k) => {
      if (k.startsWith('poi-') && !wantedPois.has(k)) {
        ms[k]?.remove?.();
        delete ms[k];
      }
    });
    const placePoi = (p, kind) => {
      const key = `poi-${p.id}`;
      const ll = worldToLngLat(p);
      const selected = selPoi === p.id;
      const sig = `${kind}:${selected ? 1 : 0}`;
      if (ms[key]?.sig === sig && ms[key]?.marker?.getElement?.()?.isConnected) {
        ms[key].setLngLat(ll);
        return;
      }
      ms[key]?.remove?.();
      ms[key] = mountReactMarker(
        map,
        ll,
        `ov poi poi--${kind}`,
        <span className="ov__anchor">
          <span className="poi__badge">
            {kind === 'fountain' ? <Droplet size={14} strokeWidth={2} /> : <BusFront size={14} strokeWidth={1.9} />}
          </span>
          {selected && (
            <span className="poi__callout">
              <strong>{p.name}</strong>
              <span>{kind === 'fountain' ? 'Refill station · open now' : 'Next bus in 6 min'}</span>
            </span>
          )}
        </span>,
        'bottom'
      );
      ms[key].sig = sig;
      const el = ms[key].marker.getElement();
      el.style.cursor = 'pointer';
      el.onclick = (e) => {
        e.stopPropagation();
        setSelPoi((cur) => (cur === p.id ? null : p.id));
      };
    };
    if (layers.fountains) FOUNTAINS.forEach((p) => placePoi(p, 'fountain'));
    if (layers.transit) TRANSIT.forEach((p) => placePoi(p, 'transit'));

    const sel = routes.find((r) => r.id === selectedId);
    if (showLabel && sel && progress == null) {
      const mid = pointAt(sel.pts, pathLength(sel.pts) * 0.5);
      const labelSig = `${sel.id}:${sel.minutes}:${sel.tempF}:${sel.greenery}:${units.temp}`;
      if (ms.label && ms.label.sig === labelSig) {
        ms.label.setLngLat(worldToLngLat(mid));
      } else {
        ms.label?.remove?.();
        ms.label = mountReactMarker(
          map,
          worldToLngLat(mid),
          'atl-route-label',
          <div className="route-label__box">
            <strong>{sel.minutes} mins</strong>
            <span>
              <Thermometer size={11} strokeWidth={2} />
              {fmtTemp(sel.tempF, units.temp)}
            </span>
            <span>
              <TreePine size={11} strokeWidth={2} />
              {sel.greenery}%
            </span>
          </div>,
          'center'
        );
        ms.label.sig = labelSig;
      }
    } else {
      ms.label?.remove?.();
      delete ms.label;
    }
  }, [ready, markerEpoch, user, userOverride, userHeading, destination, pickedPoint, origin, routes, selectedId, showLabel, progress, units.temp, styleName, layers, selPoi]);

  useImperativeHandle(
    ref,
    () => ({
      stop() {
        mapRef.current?.stop();
      },
      centerOn(pt, { zoom, offset = { x: 0, y: 0 }, rot, animate = true } = {}) {
        const map = mapRef.current;
        if (!map) return;
        const ll = worldToLngLat(pt);
        if (!ll) return;
        const z = zoom != null ? worldZoomToMap(zoom) : map.getZoom();
        const bearing = rot != null ? rot : map.getBearing();
        const pitch = map.getPitch();
        if (animate) {
          map.easeTo({
            center: [ll.lng, ll.lat],
            zoom: z,
            bearing,
            pitch,
            offset: [offset.x, offset.y],
            duration: 650,
            essential: true,
          });
          return;
        }
        // jumpTo ignores AnimationOptions.offset — bake it into the center so
        // heading-up nav can keep the user below mid-screen every frame.
        let center = [ll.lng, ll.lat];
        if (offset.x || offset.y) {
          const projected = map.project(ll);
          const shifted = map.unproject([projected.x - offset.x, projected.y - offset.y]);
          center = [shifted.lng, shifted.lat];
        }
        map.jumpTo({ center, zoom: z, bearing, pitch });
      },
      fit(points, rect, { maxZoom = 1.3, pad = 46, pitch, bearing } = {}) {
        const map = mapRef.current;
        if (!map || !points?.length) return;
        const bounds = new maplibregl.LngLatBounds();
        points.forEach((p) => {
          const ll = worldToLngLat(p);
          bounds.extend([ll.lng, ll.lat]);
        });
        map.fitBounds(bounds, {
          padding: {
            top: (rect?.top ?? 80) + pad / 2,
            bottom: VIEW_H - (rect?.bottom ?? VIEW_H - 120) + pad / 2,
            left: (rect?.left ?? 24) + pad / 2,
            right: VIEW_W - (rect?.right ?? VIEW_W - 24) + pad / 2,
          },
          maxZoom: worldZoomToMap(maxZoom),
          // Caller can pin 3D pitch/yaw — otherwise fitBounds would freeze a mid-tween pitch of ~0
          pitch: pitch != null ? pitch : map.getPitch(),
          bearing: bearing != null ? bearing : map.getBearing(),
          duration: 700,
          essential: true,
        });
      },
      setRotation(rot) {
        const map = mapRef.current;
        if (!map) return;
        map.jumpTo({ bearing: rot, pitch: map.getPitch() });
      },
      get camera() {
        const map = mapRef.current;
        if (!map) return { cx: user.x, cy: user.y, zoom: 1, tilt: 0, rot: 0, k: 0 };
        const c = map.getCenter();
        const w = lngLatToWorld({ lng: c.lng, lat: c.lat });
        return {
          cx: w.x,
          cy: w.y,
          zoom: mapZoomToWorld(map.getZoom()),
          tilt: map.getPitch(),
          rot: map.getBearing(),
          k: map.getPitch() > 20 ? 1 : 0,
        };
      },
      get map() {
        return mapRef.current;
      },
    }),
    [user]
  );

  const browsingHeat = !!heatWhen;
  const hv = browsingHeat ? heatVisual(heatWhen.day, heatWhen.hour + (heatWhen.minute || 0) / 60) : null;

  return (
    <div className={`map map--atl map--${styleName} ${pickMode ? 'is-picking' : ''} ${browsingHeat ? 'map--heat-browse' : ''}`}>
      <div ref={rootRef} className="map-atl-root" />
      {hv && <div className="map-heat-veil" style={{ opacity: hv.veilOpacity * 0.75, background: hv.veilColor }} aria-hidden />}
    </div>
  );
});

export default MapView;
export { WORLD };
