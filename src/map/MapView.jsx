import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  BLOCKS, BUILDINGS, TREES, FOUNTAINS, TRANSIT, EXTENT, VX, HY, V_NAMES, H_NAMES, PARK, WORLD, rng,
} from './world.js';
import { pathLength, pointAt } from './routing.js';
import { Droplet, MapPin, Thermometer, TreePine } from '../components/Icons';
import { BusFront } from '../components/Icons';
import { fmtTemp } from '../lib/format.js';
import { heatVisual } from '../lib/weather.js';
import './map.css';

const VIEW_W = 402;
const VIEW_H = 874;
const CENTER = { x: VIEW_W / 2, y: VIEW_H / 2 };
const ZOOM_MIN = 0.42;
const ZOOM_MAX = 2.4;
const TILT_3D = 58;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rad = (d) => (d * Math.PI) / 180;

const PERSPECTIVE = 1100;
/** world point (+ height above ground) → screen point, matching the CSS stage transform */
function project(x, y, h, c) {
  const r = rad(c.rot), t = rad(c.tilt);
  const dx = x - c.cx, dy = y - c.cy;
  const rx = (dx * Math.cos(r) - dy * Math.sin(r)) * c.zoom;
  const ry = (dx * Math.sin(r) + dy * Math.cos(r)) * c.zoom;
  const hz = h * c.zoom;
  const y2 = ry * Math.cos(t) - hz * Math.sin(t);
  const z2 = ry * Math.sin(t) + hz * Math.cos(t);
  const f = PERSPECTIVE / (PERSPECTIVE - z2);
  return { x: CENTER.x + rx * f, y: CENTER.y + y2 * f, ok: PERSPECTIVE - z2 > 60 };
}

/** screen-space offset → world-space offset for the current camera */
function screenToWorld(dx, dy, cam) {
  const tiltK = Math.cos(rad(cam.tilt)) || 1;
  const sx = dx / cam.zoom;
  const sy = dy / cam.zoom / Math.max(0.35, tiltK);
  const r = rad(-cam.rot);
  return { x: sx * Math.cos(r) - sy * Math.sin(r), y: sx * Math.sin(r) + sy * Math.cos(r) };
}

/* ======================================================================== */
/*  Static layers (memoised — the camera moves via CSS variables only)      */
/* ======================================================================== */

const satTint = (() => {
  const r = rng(5);
  const palette = ['#7c8370', '#8a8676', '#6f7a66', '#958d7c', '#7a7f75', '#858a72'];
  const m = {};
  BLOCKS.forEach((b) => (m[b.id] = palette[Math.floor(r() * palette.length)]));
  return m;
})();

const BaseLayer = memo(function BaseLayer({ styleName, showShade, showTrees, shadeStrength = 1 }) {
  const w = EXTENT.x1 - EXTENT.x0;
  const h = EXTENT.y1 - EXTENT.y0;
  const sat = styleName === 'satellite';
  const labels = [];
  HY.forEach((y, i) => {
    for (let k = 0; k < VX.length - 1; k += 3) {
      labels.push(
        <text key={`h${i}${k}`} className="m-label" x={VX[k] + 74} y={y + 3.5} textAnchor="middle">
          {H_NAMES[i].toUpperCase()}
        </text>
      );
    }
  });
  VX.forEach((x, i) => {
    for (let k = 1; k < HY.length - 1; k += 3) {
      labels.push(
        <text key={`v${i}${k}`} className="m-label" transform={`translate(${x + 3.5} ${HY[k] + 140}) rotate(-90)`} textAnchor="middle">
          {V_NAMES[i].toUpperCase()}
        </text>
      );
    }
  });

  return (
    <svg
      className="map-base"
      width={w}
      height={h}
      viewBox={`${EXTENT.x0} ${EXTENT.y0} ${w} ${h}`}
      style={{ left: EXTENT.x0, top: EXTENT.y0 }}
    >
      <defs>
        <filter id="satNoise" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" />
          <feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.24  0 0 0 0 0.2  0 0 0 0.9 0" />
        </filter>
        <radialGradient id="shadeGlow">
          <stop offset="0%" stopColor="var(--shade-color)" stopOpacity="0.55" />
          <stop offset="100%" stopColor="var(--shade-color)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect className="m-street" x={EXTENT.x0} y={EXTENT.y0} width={w} height={h} />
      {BLOCKS.map((b) => (
        <rect
          key={b.id}
          className="m-block"
          x={b.x}
          y={b.y}
          width={b.w}
          height={b.h}
          rx="8"
          style={sat ? { fill: satTint[b.id] } : undefined}
        />
      ))}
      <rect className="m-park" x={PARK.x} y={PARK.y} width={PARK.w} height={PARK.h} rx="8" />
      {sat && <rect x={EXTENT.x0} y={EXTENT.y0} width={w} height={h} filter="url(#satNoise)" opacity="0.45" style={{ mixBlendMode: 'multiply' }} />}
      {!sat && labels}
      <g
        className={`m-shade ${showShade && showTrees ? 'is-on' : ''}`}
        style={{ '--shade-strength': shadeStrength }}
      >
        {TREES.map((t) => (
          <circle key={t.id} cx={t.x} cy={t.y} r="30" fill="url(#shadeGlow)" />
        ))}
      </g>
    </svg>
  );
});

const Buildings = memo(function Buildings({ visible, walls, near }) {
  const list = useMemo(
    () =>
      BUILDINGS.filter((b) => {
        if (!near) return b.core;
        return Math.hypot(b.x + b.w / 2 - near.x, b.y + b.h / 2 - near.y) < 760;
      }),
    [near]
  );
  return (
    <div className={`bldgs ${visible ? 'is-on' : ''}`}>
      {list.map((b) => (
        <div key={b.id} className="bldg" style={{ left: b.x, top: b.y, width: b.w, height: b.h, '--bh': b.height }}>
          {walls && (
            <>
              <i className="bldg__n" />
              <i className="bldg__w" />
              <i className="bldg__e" />
              <i className="bldg__s" />
            </>
          )}
          <i className="bldg__top" />
        </div>
      ))}
    </div>
  );
});

/** Top-down tree glyph — layered canopy + bole so it reads as a tree, not a teal dot. */
function TreeGlyph({ variant = 0 }) {
  const rot = (variant % 5) * 18 - 36;
  return (
    <svg className="tree__glyph" viewBox="-16 -16 32 32" width="32" height="32" aria-hidden>
      <ellipse className="tree__ground" cx="1.5" cy="4" rx="11" ry="7.5" />
      <g transform={`rotate(${rot})`}>
        <circle className="tree__leaf tree__leaf--deep" cx="-4.5" cy="1" r="8.2" />
        <circle className="tree__leaf tree__leaf--mid" cx="5" cy="2" r="7.4" />
        <circle className="tree__leaf tree__leaf--lit" cx="0.5" cy="-5" r="7.8" />
        <circle className="tree__leaf tree__leaf--mid" cx="2" cy="0.5" r="5.6" />
        <circle className="tree__leaf tree__leaf--bright" cx="-1.5" cy="-2.5" r="4.2" />
        <circle className="tree__bole" cx="0.2" cy="0.4" r="1.85" />
      </g>
    </svg>
  );
}

const Trees = memo(function Trees({ visible }) {
  return (
    <div className={`trees ${visible ? 'is-on' : ''}`}>
      {TREES.map((t, i) => {
        const scale = Math.max(0.75, Math.min(1.35, (t.circles?.[0]?.r || 9) / 9));
        return (
          <div
            key={t.id}
            className="tree"
            style={{ left: t.x, top: t.y, '--d': `${(i % 40) * 8}ms`, '--ts': scale }}
          >
            <span className="tree__trunk" />
            <div className="tree__bb">
              <TreeGlyph variant={i} />
            </div>
          </div>
        );
      })}
    </div>
  );
});

const Pois = memo(function Pois({ fountains, transit, selected, onSelect, clearNear = null }) {
  const near = (p) => clearNear && Math.hypot(p.x - clearNear.x, p.y - clearNear.y) < 55;
  const render = (list, on, kind) =>
    on &&
    list.map((p, i) => (
      <button
        key={p.id}
        className={`ov poi poi--${kind}${near(p) ? ' is-dimmed' : ''}`}
        data-wx={p.x}
        data-wy={p.y}
        data-lift="4"
        style={{ animationDelay: `${i * 35}ms` }}
        onClick={(e) => {
          e.stopPropagation();
          if (near(p)) return;
          onSelect(selected === p.id ? null : p.id);
        }}
        aria-label={p.name}
        aria-hidden={near(p) || undefined}
      >
        <span className="ov__anchor">
          <span className="poi__badge">{kind === 'fountain' ? <Droplet size={14} strokeWidth={2} /> : <BusFront size={14} strokeWidth={1.9} />}</span>
        {selected === p.id && !near(p) && (
          <span className="poi__callout">
            <strong>{p.name}</strong>
            <span>{kind === 'fountain' ? 'Refill station · open now' : 'Next bus in 6 min'}</span>
          </span>
        )}
        </span>
      </button>
    ));
  return (
    <>
      {render(FOUNTAINS, fountains, 'fountain')}
      {render(TRANSIT, transit, 'transit')}
    </>
  );
});

/* ======================================================================== */
/*  Route layer                                                              */
/* ======================================================================== */
function RouteLayer({ routes, selectedId, onSelect, progress = null, labelTemp }) {
  if (!routes?.length) return null;
  const w = EXTENT.x1 - EXTENT.x0;
  const h = EXTENT.y1 - EXTENT.y0;
  const d = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
  const sel = routes.find((r) => r.id === selectedId);
  const others = routes.filter((r) => r.id !== selectedId);
  const selLen = sel ? pathLength(sel.pts) : 0;
  const traveled = progress != null && sel ? pointAt(sel.pts, selLen * progress) : null;

  return (
    <svg className="map-routes" width={w} height={h} viewBox={`${EXTENT.x0} ${EXTENT.y0} ${w} ${h}`} style={{ left: EXTENT.x0, top: EXTENT.y0 }}>
      {progress == null &&
        others.map((r) => (
          <g key={r.id} className="route route--alt" onClick={() => onSelect?.(r.id)}>
            <path className="route__hit" d={d(r.pts)} />
            <path className="route__line" d={d(r.pts)} />
          </g>
        ))}
      {sel && (
        <g className="route route--sel">
          <path className="route__casing" d={d(sel.pts)} />
          <path key={sel.id + routes.length} className="route__line route__line--draw" d={d(sel.pts)} style={{ '--len': selLen }} />
          {traveled && (
            <path
              className="route__done"
              d={d([...sel.pts.slice(0, traveled.seg + 1), traveled])}
            />
          )}
        </g>
      )}
    </svg>
  );
}

function RouteLabel({ route, unit }) {
  const L = pathLength(route.pts);
  const p = pointAt(route.pts, L * 0.5);
  const vertical = Math.abs(Math.cos(p.heading)) < 0.5;
  return (
    <div className={`ov route-label ${vertical ? 'is-left' : 'is-up'}`} data-wx={p.x} data-wy={p.y} data-lift="10" key={route.id}>
      <div className="ov__anchor"><div className="route-label__box">
        <strong>{route.minutes} mins</strong>
        <span><Thermometer size={11} strokeWidth={2} />{fmtTemp(route.tempF, unit)}</span>
        <span><TreePine size={11} strokeWidth={2} />{route.greenery}%</span>
      </div></div>
    </div>
  );
}

/* ======================================================================== */
/*  MapView                                                                  */
/* ======================================================================== */
const MapView = forwardRef(function MapView(
  {
    styleName = 'light',
    layers = {},
    units = { temp: 'F', dist: 'mi' },
    routes = [],
    selectedId,
    onSelectRoute,
    user,
    userOverride, // position during navigation
    userHeading = null, // radians, world space (atan2); drives the direction cone
    origin, // non-current-location start (saved routes)
    destination,
    showTrees = false,
    mode3D = false,
    progress = null,
    pickMode = false,
    onPick,
    showLabel = true,
    pickedPoint,
    onUserGesture,
    /** { day, hour, minute } — when set, map veil + shade track this heat browse time */
    heatWhen = null,
  },
  ref
) {
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const cam = useRef({ cx: user.x, cy: user.y - 10, zoom: 1, tilt: 0, rot: 0, k: 0 });
  const [selPoi, setSelPoi] = useState(null);
  const [walls, setWalls] = useState(false);
  const [near, setNear] = useState(null);

  const apply = useCallback((next, { animate = true } = {}) => {
    cam.current = { ...cam.current, ...next };
    const s = stageRef.current;
    if (!s) return;
    s.classList.toggle('snap', !animate);
    const c = cam.current;
    s.style.setProperty('--cx', c.cx);
    s.style.setProperty('--cy', c.cy);
    s.style.setProperty('--zoom', c.zoom);
    s.style.setProperty('--tilt', c.tilt);
    s.style.setProperty('--rot', c.rot);
    s.style.setProperty('--k', c.k);
  }, []);

  useEffect(() => apply(cam.current, { animate: false }), [apply]);

  /* ---- 2D overlay markers follow the (animated) 3D camera every frame ---- */
  const overlayRef = useRef(null);
  useEffect(() => {
    let raf;
    const loop = () => {
      const s = stageRef.current, o = overlayRef.current;
      if (s && o) {
        const cs = getComputedStyle(s);
        const v = (n, d = 0) => { const x = parseFloat(cs.getPropertyValue(n)); return Number.isFinite(x) ? x : d; };
        const c = { cx: v('--cx'), cy: v('--cy'), zoom: v('--zoom', 1), tilt: v('--tilt'), rot: v('--rot'), k: v('--k') };
        o.querySelectorAll('[data-wx]').forEach((el) => {
          const p = project(+el.dataset.wx, +el.dataset.wy, (+el.dataset.lift || 0) * c.k * 6, c);
          el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
          el.style.visibility = p.ok ? '' : 'hidden';
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  /* ---- camera API used by screens ---- */
  useImperativeHandle(
    ref,
    () => ({
      centerOn(pt, { zoom, offset = { x: 0, y: 0 }, rot, animate = true } = {}) {
        const z = zoom ?? cam.current.zoom;
        const r = rot ?? cam.current.rot;
        const o = screenToWorld(offset.x, offset.y, { ...cam.current, zoom: z, rot: r });
        apply({ cx: pt.x - o.x, cy: pt.y - o.y, zoom: z, rot: r }, { animate });
      },
      fit(points, rect, { maxZoom = 1.3, pad = 46 } = {}) {
        if (!points.length) return;
        const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
        const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad;
        const y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
        const tiltK = Math.cos(rad(cam.current.tilt));
        const z = clamp(Math.min((rect.right - rect.left) / (x1 - x0), (rect.bottom - rect.top) / ((y1 - y0) * tiltK)), ZOOM_MIN, maxZoom);
        const o = { x: (rect.left + rect.right) / 2 - CENTER.x, y: (rect.top + rect.bottom) / 2 - CENTER.y };
        const ow = screenToWorld(o.x, o.y, { ...cam.current, zoom: z, rot: 0 });
        apply({ cx: (x0 + x1) / 2 - ow.x, cy: (y0 + y1) / 2 - ow.y, zoom: z, rot: 0 });
      },
      setRotation(rot) {
        apply({ rot }, { animate: false });
      },
      get camera() {
        return { ...cam.current };
      },
    }),
    [apply]
  );

  /* ---- 2D ⇄ 3D ---- */
  useEffect(() => {
    let t;
    if (mode3D) {
      setNear({ x: cam.current.cx, y: cam.current.cy });
      setWalls(true);
      // let the walls mount at height 0 first, then rise
      requestAnimationFrame(() => apply({ tilt: TILT_3D, k: 1, zoom: clamp(cam.current.zoom * 1.12, ZOOM_MIN, ZOOM_MAX) }));
    } else {
      apply({ tilt: 0, k: 0 });
      t = setTimeout(() => setWalls(false), 850);
    }
    return () => clearTimeout(t);
  }, [mode3D, apply]);

  /* ---- gestures: drag to pan, wheel / pinch to zoom, tap to pick ---- */
  const drag = useRef(null);
  const scaleOf = () => {
    const el = rootRef.current;
    return el ? el.getBoundingClientRect().width / el.offsetWidth || 1 : 1;
  };
  const toLocal = (e) => {
    const r = rootRef.current.getBoundingClientRect();
    const s = scaleOf();
    return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s };
  };

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    drag.current = { start: toLocal(e), cam: { ...cam.current }, moved: false, id: e.pointerId };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const p = toLocal(e);
    const dx = p.x - d.start.x, dy = p.y - d.start.y;
    if (!d.moved && Math.hypot(dx, dy) > 5) {
      d.moved = true;
      rootRef.current.setPointerCapture(d.id);
      rootRef.current.classList.add('is-grabbing');
      onUserGesture?.();
    }
    if (d.moved) {
      const w = screenToWorld(dx, dy, d.cam);
      apply(
        {
          cx: clamp(d.cam.cx - w.x, EXTENT.x0 + 200, EXTENT.x1 - 200),
          cy: clamp(d.cam.cy - w.y, EXTENT.y0 + 200, EXTENT.y1 - 200),
        },
        { animate: false }
      );
    }
  };
  const onPointerUp = (e) => {
    const d = drag.current;
    drag.current = null;
    rootRef.current?.classList.remove('is-grabbing');
    if (!d) return;
    if (!d.moved) {
      setSelPoi(null);
      if (pickMode && onPick) {
        const p = toLocal(e);
        const w = screenToWorld(p.x - CENTER.x, p.y - CENTER.y, cam.current);
        onPick({ x: cam.current.cx + w.x, y: cam.current.cy + w.y });
      }
    }
  };

  const gestureRef = useRef(onUserGesture);
  gestureRef.current = onUserGesture;
  useEffect(() => {
    const el = rootRef.current;
    const onWheel = (e) => {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018));
      apply({ zoom: clamp(cam.current.zoom * factor, ZOOM_MIN, ZOOM_MAX) }, { animate: false });
      gestureRef.current?.();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [apply]);

  const sel = routes.find((r) => r.id === selectedId);
  const userPos = userOverride || user;
  const browsingHeat = !!heatWhen;
  const hv = browsingHeat
    ? heatVisual(heatWhen.day, heatWhen.hour + (heatWhen.minute || 0) / 60)
    : null;
  // Trees + canopy shade only when the Tree Shade layer is on (never force-on).
  const treesOn = !!layers.trees;

  return (
    <div
      ref={rootRef}
      className={`map map--${styleName} ${pickMode ? 'is-picking' : ''} ${browsingHeat ? 'map--heat-browse' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className="map-sky" />
      {hv && (
        <div
          className="map-heat-veil"
          style={{ opacity: hv.veilOpacity, background: hv.veilColor }}
          aria-hidden
        />
      )}
      <div ref={stageRef} className="map-stage">
        <BaseLayer
          styleName={styleName}
          showShade={treesOn}
          showTrees={treesOn}
          shadeStrength={hv ? hv.shadeStrength : 1}
        />
        <RouteLayer routes={routes} selectedId={selectedId} onSelect={onSelectRoute} progress={progress} />
        <Buildings visible={mode3D || !!layers.buildings} walls={walls} near={near} />
        <Trees visible={treesOn} />

        {origin && (
          <div className="origin-dot flat" style={{ left: origin.x, top: origin.y }}>
            <span />
          </div>
        )}
        <div
          className="user-dot flat"
          style={{
            left: userPos.x,
            top: userPos.y,
            // atan2(y,x) with y-down → CSS degrees so the cone points along travel
            '--heading': `${((userHeading ?? -Math.PI / 2) * 180) / Math.PI + 90}deg`,
          }}
        >
          <span className="user-dot__cone" aria-hidden />
          <span className="user-dot__halo" />
          <span className="user-dot__core" />
        </div>
      </div>
      <div ref={overlayRef} className="map-overlay">
        {destination && (
          <div className="ov dest-pin" data-wx={destination.x} data-wy={destination.y} data-lift="6" key={`${destination.x},${destination.y}`}>
            <span className="ov__anchor dest-pin__head">
              <MapPin size={17} strokeWidth={1.9} />
            </span>
          </div>
        )}
        {pickedPoint && !destination && (
          <div className="ov dest-pin" data-wx={pickedPoint.x} data-wy={pickedPoint.y} key={`p${pickedPoint.x},${pickedPoint.y}`}>
            <span className="ov__anchor dest-pin__head">
              <MapPin size={17} strokeWidth={1.9} />
            </span>
          </div>
        )}
        <Pois
          fountains={!!layers.fountains}
          transit={!!layers.transit}
          selected={selPoi}
          onSelect={setSelPoi}
          clearNear={showLabel && sel && progress == null ? pointAt(sel.pts, pathLength(sel.pts) * 0.5) : null}
        />
        {showLabel && sel && progress == null && <RouteLabel route={sel} unit={units.temp} />}
      </div>
    </div>
  );
});

export default MapView;
export { WORLD };
