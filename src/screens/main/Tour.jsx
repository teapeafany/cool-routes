import { useLayoutEffect, useState } from 'react';
import { useApp } from '../../state/AppContext.jsx';
import { Button } from '../../components/ui';

/**
 * Coach-mark walkthrough. Each step spotlights one element (found by data-tour)
 * and dims the rest, exactly like the Figma tour frames. Tap anywhere to continue.
 */
const STEPS = [
  { tab: 'map', target: 'tabbar', title: 'Your map', body: 'See where you are and how hot it is. The dark outline is the Cool Routes service area — outside it stays dimmed.', pos: { top: 660, left: 28, right: 28 } },
  { tab: 'map', target: 'avatar', title: 'Your profile', body: 'Look at your personal info', pos: { top: 162, left: 28, right: 30 } },
  { tab: 'map', target: 'filters', title: 'Map options', body: 'Change units, map style, and what shows on the map.', pos: { top: 617, right: 99, width: 234 } },
  { tab: 'map', target: 'locate', title: 'Find yourself', body: 'Tap to bring the map back to your location.', pos: { top: 647, right: 99, width: 217 } },
  { tab: 'plan', target: 'tabbar', title: 'Plan a walk', body: 'Choose where and when you’re going, and set your preferences.', pos: { top: 660, left: 28, right: 28 } },
  { tab: 'plan', target: 'upcoming', title: 'Your upcoming plans', body: 'Plans you set up show here, so you can check the heat before you leave.', pos: { top: 319, left: 28, right: 30 } },
  { tab: 'saved', target: 'tabbar', title: 'Saved routes', body: 'Keep the walks you take often, like going to class, and find them again in one tap.', pos: { top: 621, left: 28, right: 28 }, cta: 'Get started!' },
];

function rectOf(name) {
  const screen = document.getElementById('screen');
  const el = screen?.querySelector(`[data-tour="${name}"]`);
  if (!el) return null;
  const s = screen.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const k = s.width / screen.offsetWidth || 1;
  const radius = parseFloat(getComputedStyle(el).borderRadius) || 12;
  return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k, radius: Math.min(radius, r.height / k / 2) };
}

export default function Tour() {
  const { tour, setTour, tab, setTab } = useApp();
  const step = STEPS[tour];
  const [hole, setHole] = useState(null);

  useLayoutEffect(() => {
    if (!step) return;
    if (tab !== step.tab) setTab(step.tab);
    let raf = requestAnimationFrame(() => (raf = requestAnimationFrame(() => setHole(rectOf(step.target)))));
    return () => cancelAnimationFrame(raf);
  }, [tour, step, tab, setTab]);

  if (!step) return null;
  const last = tour === STEPS.length - 1;
  const next = () => (last ? finish() : setTour(tour + 1));
  const finish = () => {
    setTour(null);
    setTab('map');
  };

  return (
    <div className="tour" onClick={last ? undefined : next} role="dialog" aria-label={step.title}>
      <svg className="tour__dim" width="402" height="874">
        <defs>
          <mask id="tour-mask">
            <rect width="402" height="874" fill="#fff" />
            {hole && <rect x={hole.x} y={hole.y} width={hole.w} height={hole.h} rx={hole.radius} fill="#000" />}
          </mask>
        </defs>
        <rect width="402" height="874" fill="rgba(0,0,0,0.16)" mask="url(#tour-mask)" />
      </svg>
      <div className="tour__tip" key={tour} style={step.pos}>
        <h3>{step.title}</h3>
        <p>{step.body}</p>
        {step.cta && (
          <Button variant="teal" size="sm" className="tour__cta" onClick={finish}>
            {step.cta}
          </Button>
        )}
      </div>
      {!last && (
        <button className="tour__skip" onClick={(e) => { e.stopPropagation(); finish(); }}>
          Skip tour
        </button>
      )}
    </div>
  );
}
