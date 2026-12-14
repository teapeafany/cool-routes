import { useMemo } from 'react';
import { BLOCKS, TREES } from '../../map/world.js';
import { planRoutes } from '../../map/routing.js';

function distSeg(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

/** Static thumbnail of a saved route: blocks, trees, alternates in grey, the route in orange. */
export default function MiniMap({ trip, size = 85 }) {
  const data = useMemo(() => {
    const priorities = trip.priorities?.length ? trip.priorities : [trip.priority || 'coolest'];
    const routes = planRoutes(trip.from, trip.to, { mode: trip.mode, priorities, priority: priorities[0] });
    const main = routes.find((r) => r.kind === priorities[0]) || routes[0];
    const pts = routes.flatMap((r) => r.pts);
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    const x0 = Math.min(...xs) - 40, x1 = Math.max(...xs) + 40, y0 = Math.min(...ys) - 40, y1 = Math.max(...ys) + 40;
    const s = Math.max(x1 - x0, y1 - y0);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const box = { x: cx - s / 2, y: cy - s / 2, s };
    const inBox = (r) => r.x + r.w > box.x && r.x < box.x + s && r.y + r.h > box.y && r.y < box.y + s;
    return {
      box,
      routes,
      main,
      blocks: BLOCKS.filter(inBox),
      trees: main ? TREES.filter((t) => main.pts.some((p, i) => i && distSeg(t, main.pts[i - 1], p) < 34)) : [],
    };
  }, [trip]);
  const d = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
  const { box } = data;
  const k = box.s / size;
  return (
    <svg className="minimap" width={size} height={size} viewBox={`${box.x} ${box.y} ${box.s} ${box.s}`}>
      <rect x={box.x} y={box.y} width={box.s} height={box.s} fill="#fff" />
      {data.blocks.map((b) => (
        <rect key={b.id} x={b.x} y={b.y} width={b.w} height={b.h} rx="6" fill="#f3ece8" />
      ))}
      {data.routes.filter((r) => r !== data.main).map((r) => (
        <path key={r.id} d={d(r.pts)} fill="none" stroke="#c4c4c4" strokeWidth={1.4 * k} />
      ))}
      {data.trees.map((t) => (
        <circle key={t.id} cx={t.x} cy={t.y} r={3 * k} fill="#5aa3a6" stroke="#3d898d" strokeWidth={0.5 * k} />
      ))}
      {data.main && <path d={d(data.main.pts)} fill="none" stroke="#f37021" strokeWidth={1.8 * k} />}
      {data.main && <circle cx={data.main.pts[0].x} cy={data.main.pts[0].y} r={2.4 * k} fill="#f37021" />}
    </svg>
  );
}
