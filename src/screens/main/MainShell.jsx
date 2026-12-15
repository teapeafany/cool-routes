import { useCallback, useEffect, useRef, useState } from 'react';
import MapView from '../../map/MapView.jsx';
import { USER_HOME } from '../../map/world.js';
import { useApp } from '../../state/AppContext.jsx';
import { useNavSim } from './useNavSim.js';
import TabBar from './TabBar.jsx';
import Tour from './Tour.jsx';
import { MapHomeChrome } from '../map/MapHomeChrome.jsx';
import FiltersSheet from '../map/FiltersSheet.jsx';
import ProfileSheet from '../map/ProfileSheet.jsx';
import JourneySheet from '../map/JourneySheet.jsx';
import SearchScreen from '../map/SearchScreen.jsx';
import PickOverlay from '../map/PickOverlay.jsx';
import RoutesSheet from '../map/RoutesSheet.jsx';
import PreviewOverlay from '../map/PreviewOverlay.jsx';
import NavOverlay from '../map/NavOverlay.jsx';
import PlanHome from '../plan/PlanHome.jsx';
import PlanAhead from '../plan/PlanAhead.jsx';
import LayersPanel from '../map/LayersPanel.jsx';
import SavedScreen from '../saved/SavedScreen.jsx';
import { Toast } from '../../components/ui';
import './main.css';
import '../map/flows.css';
import '../plan/plan.css';

/* Visible map areas per stage (screen px) — used to frame the camera above sheets */
const RECT_ROUTES = { top: 70, bottom: 440, left: 30, right: 372 };
const RECT_PREVIEW = { top: 180, bottom: 520, left: 30, right: 372 };

export default function MainShell() {
  const app = useApp();
  const { tab, flow, draft, routes, selectedRoute, settings, layers, mode3D, overlay, tour, toast, setToast, planBrowse } = app;
  const mapRef = useRef(null);
  const stage = flow?.stage || null;
  const [picked, setPicked] = useState(null);
  const nav = useNavSim(stage === 'nav' ? selectedRoute : null, mapRef, draft.to?.name || 'destination');

  /* ---------- camera choreography ---------- */
  const recenter = useCallback(() => {
    mapRef.current?.centerOn(USER_HOME, { zoom: 1, offset: { x: -20, y: -10 }, rot: 0 });
  }, []);

  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    // Turn-by-turn owns the camera — don't fit/recenter over the nav sim
    if (stage === 'nav') return;
    if (!stage) {
      if (tab !== 'saved') recenter();
      return;
    }
    if (stage === 'journey') {
      const target = draft.to || USER_HOME;
      m.centerOn(target, { zoom: draft.to ? 0.85 : 1, offset: { x: 48, y: -300 }, rot: 0 });
    } else if (stage === 'pick') {
      m.centerOn(USER_HOME, { zoom: 0.8, offset: { x: 0, y: 40 }, rot: 0 });
    } else if (stage === 'routes' && routes.length) {
      m.fit(routes.flatMap((r) => r.pts), RECT_ROUTES, { maxZoom: 1.1 });
    } else if (stage === 'preview' && selectedRoute) {
      m.fit(selectedRoute.pts, RECT_PREVIEW, { maxZoom: 1.25 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, tab, routes, selectedRoute?.id]);

  // re-frame when 3D toggles (tilt changes the footprint) — keep pitch/yaw so perspective sticks
  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    const cam = mode3D ? { pitch: 58, bearing: -48 } : { pitch: 0, bearing: 0 };
    if (stage === 'preview' && selectedRoute) {
      const t = setTimeout(
        () => m.fit(selectedRoute.pts, mode3D ? { ...RECT_PREVIEW, top: 260 } : RECT_PREVIEW, { maxZoom: 1.25, ...cam }),
        40
      );
      return () => clearTimeout(t);
    }
    if (stage === 'routes' && routes.length) {
      const t = setTimeout(
        () => m.fit(routes.flatMap((r) => r.pts), mode3D ? { ...RECT_ROUTES, top: 150 } : RECT_ROUTES, { maxZoom: 1.1, ...cam }),
        40
      );
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode3D]);

  useEffect(() => setPicked(null), [stage]);

  /* ---------- what the map shows at each stage ---------- */
  const tripStage = ['routes', 'preview', 'nav'].includes(stage);
  // Screens that expose the 2D/3D toggle and may tilt the camera.
  const allow3D = stage === 'preview' || stage === 'routes';
  const showDest = (stage === 'journey' || stage === 'planAhead' || tripStage) && draft.to && !draft.to.isCurrent;
  const coversMap = stage === 'search' || stage === 'planAhead' || (tab === 'saved' && !flow);
  const showTabBar = !flow;
  const onPlanHome = !flow && tab === 'plan';
  // Direction cone: live heading in nav; otherwise face along the active / preferred route
  const userHeading = (() => {
    if (stage === 'nav' && nav.heading != null) return nav.heading;
    const r = selectedRoute || routes[0];
    if (r?.pts?.length >= 2) {
      const a = r.pts[0];
      const b = r.pts[1];
      return Math.atan2(b.y - a.y, b.x - a.x);
    }
    return -Math.PI / 2;
  })();

  return (
    <div className="main">
      <div className="main__map" style={{ visibility: coversMap ? 'hidden' : 'visible' }}>
        <MapView
          ref={mapRef}
          styleName={settings.mapStyle}
          layers={layers}
          units={settings}
          user={USER_HOME}
          userOverride={nav.pos}
          userHeading={userHeading}
          routes={tripStage ? (stage === 'routes' ? routes : routes.filter((r) => r.id === selectedRoute?.id)) : []}
          selectedId={selectedRoute?.id}
          onSelectRoute={app.setSelectedRouteId}
          origin={tripStage && draft.from && !draft.from.isCurrent ? draft.from : null}
          destination={showDest ? draft.to : null}
          mode3D={mode3D && allow3D}
          progress={stage === 'nav' ? nav.progress : null}
          pickMode={stage === 'pick'}
          pickedPoint={picked}
          onPick={setPicked}
          onUserGesture={stage === 'nav' ? nav.pauseFollow : undefined}
          heatWhen={onPlanHome ? planBrowse : null}
        />
      </div>

      {/* ---- tab content ---- */}
      {!flow && tab === 'map' && <MapHomeChrome onRecenter={recenter} />}
      {onPlanHome && <PlanHome />}
      {!flow && tab === 'saved' && <SavedScreen />}

      {/* ---- flows ---- */}
      {stage === 'journey' && <JourneySheet />}
      {stage === 'planAhead' && <PlanAhead />}
      {stage === 'search' && <SearchScreen />}
      {stage === 'pick' && <PickOverlay picked={picked} />}
      {stage === 'routes' && <RoutesSheet />}
      {stage === 'preview' && <PreviewOverlay />}
      {stage === 'nav' && <NavOverlay nav={nav} />}

      {/* ---- overlays ---- */}
      {overlay === 'filters' && (stage === 'preview' ? <LayersPanel /> : <FiltersSheet />)}
      {overlay === 'profile' && <ProfileSheet />}

      {showTabBar && <TabBar />}
      {tour != null && <Tour />}
      <Toast message={toast} onDone={() => setToast(null)} />
    </div>
  );
}
