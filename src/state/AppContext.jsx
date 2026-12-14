import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { USER_HOME, placeById } from '../map/world.js';
import { planRoutes } from '../map/routing.js';
import { coolestHour } from '../lib/weather.js';

/**
 * Single store for the prototype. Screens read state + call actions via useApp().
 * Replace with your real data layer later; the action names map 1:1 to Figma interactions.
 */
const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

export const CURRENT = { id: 'current', name: 'Current Location', x: USER_HOME.x, y: USER_HOME.y, isCurrent: true };

const PREF_TO_PRIORITY = { coolness: 'coolest', greenery: 'greenest', distance: 'shortest' };

/** Map onboarding route prefs → Coolest / Greenest / Shortest (supports multi-select). */
export function prioritiesFromPrefs(prefs) {
  const list = (prefs?.route || []).map((id) => PREF_TO_PRIORITY[id]).filter(Boolean);
  return list.length ? list : ['coolest'];
}

const normalizePriorities = (tripOrDraft) => {
  if (Array.isArray(tripOrDraft?.priorities) && tripOrDraft.priorities.length) return tripOrDraft.priorities;
  if (tripOrDraft?.priority) return [tripOrDraft.priority];
  return ['coolest'];
};

const blankDraft = (prefs, overrides = {}) => {
  const priorities = overrides.priorities ?? prioritiesFromPrefs(prefs);
  return {
    name: '',
    from: CURRENT,
    to: null,
    mode: prefs.mode,
    when: { type: 'now', day: 0, hour: 12, minute: 0 },
    ...overrides,
    priorities,
    priority: priorities[0], // primary — first selected
  };
};

const INITIAL_PLANS = [
  {
    id: 'plan-walk-city',
    name: 'A Walk in the City',
    from: CURRENT,
    to: placeById('library'),
    mode: 'walk',
    priority: 'greenest',
    when: { type: 'leave', day: 1, hour: 9, minute: 0 },
  },
];
const INITIAL_SAVED = [
  { id: 'saved-class', name: 'Going to Class', from: placeById('standard'), to: placeById('tsrb'), mode: 'walk', priority: 'coolest' },
  { id: 'saved-grocery', name: 'Grocery Trip', from: placeById('tsrb'), to: placeById('publix-ponce'), mode: 'walk', priority: 'coolest' },
];

export function AppProvider({ children }) {
  /* ---------- onboarding / account ---------- */
  const [screen, setScreen] = useState('launch'); // launch | splash | signup | personalize | scoring | main
  const [account, setAccount] = useState({ first: '', last: '', email: '', password: '', location: null });
  const [prefs, setPrefs] = useState({ mode: 'walk', route: ['coolness'], features: [] });

  /* ---------- app chrome ---------- */
  const [settings, setSettings] = useState({ dist: 'mi', temp: 'F', mapStyle: 'light' });
  const [layers, setLayers] = useState({ trees: false, fountains: false, transit: false, buildings: false });
  const [tab, setTab] = useState('map'); // plan | map | saved
  const [tour, setTour] = useState(null); // step index or null
  const [overlay, setOverlay] = useState(null); // 'filters' | 'profile' | null
  const [toast, setToast] = useState(null);
  const [mode3D, setMode3D] = useState(false);
  const [planTipDismissed, setPlanTipDismissed] = useState(false);
  /* Plan-home heat browser — drives the map veil / shade while on the Plan tab */
  const [planBrowse, setPlanBrowse] = useState(() => {
    const c = coolestHour(0);
    return { type: 'leave', day: 0, hour: c.hour, minute: c.minute, now: false };
  });

  /* ---------- trip flow ---------- */
  // flow: null | { stage, ctx: 'now'|'plan'|'saved', field?, returnTo?, sourceId? }
  //   stages: journey | planAhead | search | pick | routes | preview | nav
  const [flow, setFlow] = useState(null);
  const [draft, setDraft] = useState(() => blankDraft({ mode: 'walk', route: ['coolness'] }));
  const [selectedRouteId, setSelectedRouteId] = useState('coolest');
  const [plans, setPlans] = useState(INITIAL_PLANS);
  const [saved, setSaved] = useState(INITIAL_SAVED);

  const routes = useMemo(
    () =>
      draft.from && draft.to
        ? planRoutes(draft.from, draft.to, {
            mode: draft.mode,
            when: draft.when.type === 'now' ? null : draft.when,
            priorities: normalizePriorities(draft),
          })
        : [],
    [draft.from, draft.to, draft.mode, draft.when, draft.priority, draft.priorities]
  );
  const selectedRoute = routes.find((r) => r.id === selectedRouteId) || routes[0] || null;

  /* ---------- actions ---------- */
  const finishOnboarding = useCallback(() => {
    // map feature preferences pre-enable the matching map layers
    setLayers({
      trees: prefs.features.includes('trees'),
      fountains: prefs.features.includes('fountains'),
      transit: prefs.features.includes('transit'),
      buildings: prefs.features.includes('buildings'),
    });
    setDraft(blankDraft(prefs));
    setScreen('main');
    setTab('map');
    setTour(0);
  }, [prefs]);

  const startJourney = useCallback(
    (to = null) => {
      setOverlay(null);
      setMode3D(false);
      setDraft(blankDraft(prefs, { to }));
      setFlow({ stage: 'journey', ctx: 'now' });
    },
    [prefs]
  );

  const startPlan = useCallback((whenOverride) => {
    setMode3D(false);
    setDraft(
      blankDraft(prefs, {
        when: whenOverride || { type: 'leave', day: 1, hour: 9, minute: 0, now: false },
      })
    );
    setFlow({ stage: 'planAhead', ctx: 'plan' });
  }, [prefs]);

  const openSearch = useCallback((field) => setFlow((f) => ({ ...f, stage: 'search', field, returnTo: f.stage })), []);
  const startPick = useCallback(() => setFlow((f) => ({ ...f, stage: 'pick' })), []);

  const choosePlace = useCallback((place) => {
    setFlow((f) => {
      setDraft((d) => ({ ...d, [f.field || 'to']: place }));
      return { ...f, stage: f.returnTo || 'journey', field: undefined };
    });
  }, []);

  const swapEnds = useCallback(() => setDraft((d) => ({ ...d, from: d.to, to: d.from })), []);

  const showRoutes = useCallback(() => {
    const primary = normalizePriorities(draft)[0];
    setSelectedRouteId(primary);
    setFlow((f) => ({ ...f, stage: 'routes', returnTo: f.stage }));
  }, [draft]);

  const chooseRoute = useCallback(
    (id) => {
      setSelectedRouteId(id);
      setFlow((f) => {
        // Schedule this timed walk on Upcoming Plans (supports repeating a saved route)
        if (f && (f.ctx === 'plan' || f.fromSaved) && draft.to && draft.when && draft.when.type !== 'now' && !draft.when.now) {
          const name = draft.name?.trim() || draft.to.name;
          setPlans((list) => {
            const exists = list.some(
              (p) =>
                p.name === name &&
                p.to?.id === draft.to.id &&
                p.when?.day === draft.when.day &&
                p.when?.hour === draft.when.hour &&
                p.when?.minute === draft.when.minute
            );
            if (exists) return list;
            return [
              {
                id: `plan-${Date.now()}`,
                name,
                from: draft.from,
                to: draft.to,
                mode: draft.mode,
                priority: id,
                priorities: draft.priorities,
                when: draft.when,
              },
              ...list,
            ];
          });
        }
        return { ...f, stage: f.ctx === 'now' ? 'nav' : 'preview' };
      });
    },
    [draft]
  );

  const openTrip = useCallback((trip, ctx) => {
    setOverlay(null);
    setMode3D(false);
    const priorities = normalizePriorities(trip);
    setDraft({
      name: trip.name,
      from: trip.from,
      to: trip.to,
      mode: trip.mode,
      priorities,
      priority: priorities[0],
      when: trip.when || { type: 'now', day: 0, hour: 12, minute: 0 },
    });
    setSelectedRouteId(priorities[0]);
    setFlow({ stage: 'preview', ctx, sourceId: trip.id });
  }, []);

  /** Reuse a saved (or any) trip’s ends/mode/priorities and pick a new time in Plan Ahead. */
  const planAgain = useCallback((trip) => {
    if (!trip?.to) return;
    setOverlay(null);
    setMode3D(false);
    setTab('plan');
    const priorities = normalizePriorities(trip);
    const cool = coolestHour(1);
    setDraft({
      name: trip.name || trip.to.name,
      from: trip.from,
      to: trip.to,
      mode: trip.mode || 'walk',
      priorities,
      priority: priorities[0],
      when: { type: 'leave', day: 1, hour: cool.hour, minute: cool.minute, now: false },
    });
    setSelectedRouteId(priorities[0]);
    setFlow({ stage: 'planAhead', ctx: 'plan', sourceId: trip.id, fromSaved: true });
  }, []);

  const beginNav = useCallback(() => {
    setOverlay(null);
    setMode3D(false);
    setFlow((f) => ({ ...f, stage: 'nav' }));
  }, []);

  const closeFlow = useCallback(() => {
    setMode3D(false);
    setFlow((f) => {
      if (f?.fromSaved) setTab('saved');
      return null;
    });
  }, []);

  const back = useCallback(() => {
    setOverlay(null);
    setFlow((f) => {
      if (!f) return null;
      if (f.stage === 'search' || f.stage === 'pick') return { ...f, stage: f.returnTo || 'journey' };
      if (f.stage === 'routes') return { ...f, stage: f.returnTo || (f.ctx === 'plan' ? 'planAhead' : 'journey') };
      if (f.stage === 'preview' && f.ctx === 'plan' && f.fromSaved) return { ...f, stage: 'routes' };
      if (f.stage === 'preview' && f.ctx === 'plan' && !f.sourceId) return { ...f, stage: 'routes' };
      if (f.stage === 'planAhead' && f.fromSaved) {
        setTab('saved');
        return null;
      }
      return null;
    });
    setMode3D(false);
  }, []);

  const isSaved = useMemo(
    () =>
      saved.some(
        (s) => s.from?.id === draft.from?.id && s.to?.id === draft.to?.id && s.priority === selectedRoute?.kind
      ),
    [saved, draft, selectedRoute]
  );

  const isTimedPlan = (when) => when && when.type !== 'now' && !when.now;

  const addUpcomingPlan = useCallback((base) => {
    setPlans((list) => [
      {
        id: `plan-${Date.now()}`,
        name: base.name,
        from: base.from,
        to: base.to,
        mode: base.mode,
        priority: base.priority,
        priorities: base.priorities,
        when: base.when,
      },
      ...list,
    ]);
  }, []);

  const saveRoute = useCallback(() => {
    if (!draft.to || !selectedRoute) return;
    if (isSaved) {
      setSaved((list) => list.filter((s) => !(s.from?.id === draft.from?.id && s.to?.id === draft.to?.id && s.priority === selectedRoute.kind)));
      setToast('Removed from saved routes');
      return;
    }
    const name = draft.name.trim() || draft.to.name;
    const trip = {
      id: `saved-${Date.now()}`,
      name,
      from: draft.from,
      to: draft.to,
      mode: draft.mode,
      priority: selectedRoute.kind,
      priorities: draft.priorities,
    };
    setSaved((list) => [trip, ...list]);
    // Timed plans (including repeats from Saved) land in Upcoming Plans
    if (isTimedPlan(draft.when) && (flow?.ctx === 'plan' || flow?.fromSaved)) {
      addUpcomingPlan({ ...trip, when: draft.when });
    }
    setToast('Route saved');
  }, [draft, selectedRoute, isSaved, flow, addUpcomingPlan]);

  const unsave = useCallback((id) => setSaved((l) => l.filter((s) => s.id !== id)), []);

  const goToSaved = useCallback(() => {
    setOverlay(null);
    setMode3D(false);
    setFlow(null);
    setTab('saved');
  }, []);

  const endNav = useCallback(() => {
    setFlow(null);
    setMode3D(false);
  }, []);

  const logout = useCallback(() => {
    setOverlay(null);
    setFlow(null);
    setTour(null);
    setScreen('splash');
  }, []);

  const value = {
    screen, setScreen, account, setAccount, prefs, setPrefs,
    settings, setSettings, layers, setLayers, tab, setTab, tour, setTour, overlay, setOverlay,
    toast, setToast, mode3D, setMode3D, planBrowse, setPlanBrowse, planTipDismissed, setPlanTipDismissed,
    flow, setFlow, draft, setDraft, routes, selectedRoute, selectedRouteId, setSelectedRouteId,
    plans, saved, isSaved,
    finishOnboarding, startJourney, startPlan, openSearch, startPick, choosePlace, swapEnds,
    showRoutes, chooseRoute, openTrip, planAgain, beginNav, closeFlow, back, saveRoute, unsave, goToSaved, endNav, logout,
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
