import { useCallback, useEffect, useRef, useState } from 'react';
import { maneuvers, pathLength, pointAt } from '../../map/routing.js';
import { PX_PER_MILE } from '../../map/world.js';

const NAV_ZOOM = 1.3;
const NAV_OFFSET = { x: 0, y: 150 }; // user sits below centre, route ahead is visible
const shortestAngle = (from, to) => ((((to - from) % 360) + 540) % 360) - 180;

/**
 * Simulated turn-by-turn navigation. Walks the selected route in ~25–45s,
 * drives a heading-up camera, and exposes the current/next maneuver.
 */
export function useNavSim(route, mapRef, destName) {
  const [state, setState] = useState({ progress: 0, pos: null, heading: null, arrived: false });
  const [following, setFollowing] = useState(true);
  const prog = useRef(0);
  const rot = useRef(0);
  const followRef = useRef(true);
  followRef.current = following;

  const L = route ? pathLength(route.pts) : 0;
  const steps = route ? maneuvers(route, destName) : [];
  const duration = Math.min(45, Math.max(24, (L / 1000) * 30)) * 1000;

  useEffect(() => {
    if (!route?.pts?.length) {
      setState({ progress: 0, pos: null, heading: null, arrived: false });
      return undefined;
    }
    const pts = route.pts;
    const len = pathLength(pts);
    const dur = Math.min(45, Math.max(24, (len / 1000) * 30)) * 1000;
    prog.current = 0;
    setFollowing(true);
    setState({ progress: 0, pos: { x: pts[0].x, y: pts[0].y }, heading: null, arrived: false });

    const start = pointAt(pts, 0);
    // MapLibre bearing: degrees clockwise from north (heading-up)
    rot.current = (start.heading * 180) / Math.PI + 90;

    const frameCamera = (p, animate) => {
      try {
        mapRef.current?.centerOn(p, {
          zoom: NAV_ZOOM,
          offset: NAV_OFFSET,
          rot: rot.current,
          animate,
        });
      } catch {
        /* map may still be booting */
      }
    };
    try {
      mapRef.current?.stop?.();
    } catch {
      /* ignore */
    }
    frameCamera(start, true);

    let raf;
    let last = null;
    const delay = performance.now() + 700; // let the camera arrive first
    const tick = (t) => {
      if (t < delay) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const dt = last == null ? 16 : Math.min(48, t - last);
      last = t;
      prog.current = Math.min(1, prog.current + dt / dur);
      const p = pointAt(pts, prog.current * len);
      // look slightly ahead so the camera starts turning just before the corner
      const ahead = pointAt(pts, Math.min(len, prog.current * len + 18));
      const target = (ahead.heading * 180) / Math.PI + 90;
      rot.current += shortestAngle(rot.current, target) * Math.min(1, dt / 260);
      if (followRef.current) frameCamera(p, false);
      const arrived = prog.current >= 1;
      setState({ progress: prog.current, pos: { x: p.x, y: p.y }, heading: p.heading, arrived });
      if (!arrived) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // Only restart when the chosen route changes — pts is a new array every planRoutes() call
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route?.id]);

  const dist = state.progress * L;
  const next = steps.find((s) => s.at > dist + 1) || steps[steps.length - 1];
  const toNext = next ? Math.max(0, next.at - dist) / PX_PER_MILE : 0;
  const remainingMiles = Math.max(0, L - dist) / PX_PER_MILE;
  const remainingMin = route ? Math.max(0, Math.ceil(route.minutes * (1 - state.progress))) : 0;

  const pauseFollow = useCallback(() => setFollowing(false), []);
  const resumeFollow = useCallback(() => {
    setFollowing(true);
    const p = state.pos;
    if (p) mapRef.current?.centerOn(p, { zoom: NAV_ZOOM, offset: NAV_OFFSET, rot: rot.current, animate: true });
  }, [mapRef, state.pos]);
  /** Demo helper: jump to just before the next maneuver */
  const skipAhead = useCallback(() => {
    if (!next) return;
    prog.current = Math.min(1, Math.max(prog.current, (next.at - 25) / L));
  }, [next, L]);

  return {
    ...state,
    next: state.arrived ? steps[steps.length - 1] : next,
    toNextMiles: toNext,
    remainingMiles,
    remainingMin,
    following,
    pauseFollow,
    resumeFollow,
    skipAhead,
  };
}
