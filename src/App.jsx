import { useState } from 'react';
import Device from './components/Device.jsx';
import StatusBar from './components/StatusBar.jsx';
import { AppProvider, useApp, CURRENT } from './state/AppContext.jsx';
import { placeById } from './map/world.js';
import Launch from './screens/onboarding/Launch.jsx';
import Splash from './screens/onboarding/Splash.jsx';
import Signup from './screens/onboarding/Signup.jsx';
import Personalize from './screens/onboarding/Personalize.jsx';
import Scoring from './screens/onboarding/Scoring.jsx';
import MainShell from './screens/main/MainShell.jsx';

function ScreenRouter() {
  const app = useApp();
  const { screen, settings, flow, tab } = app;
  const onMapTop =
    screen === 'main' &&
    settings.mapStyle !== 'light' &&
    !(flow && ['search', 'planAhead'].includes(flow.stage)) &&
    !(tab === 'saved' && !flow);

  return (
    <>
      {screen !== 'launch' && <StatusBar light={onMapTop} />}
      {screen === 'launch' && <Launch />}
      {screen === 'splash' && <Splash />}
      {screen === 'signup' && <Signup />}
      {screen === 'personalize' && <Personalize />}
      {screen === 'scoring' && <Scoring />}
      {screen === 'main' && <MainShell />}
      <div className={`home-indicator ${onMapTop ? 'home-indicator--light' : ''}`} />
    </>
  );
}

/** Jump-to panel for reviewing flows quickly. Not part of the product UI. */
function DevPanel() {
  const app = useApp();
  const [open, setOpen] = useState(true);
  if (!open)
    return (
      <button className="devpanel__toggle" onClick={() => setOpen(true)}>
        Show flows
      </button>
    );
  const main = (fn) => () => {
    app.setScreen('main');
    app.setTour(null);
    app.setOverlay(null);
    app.setFlow(null);
    fn?.();
  };
  return (
    <aside className="devpanel">
      <h4>Onboarding</h4>
      <button onClick={() => app.setScreen('launch')}>Launch</button>
      <button onClick={() => app.setScreen('splash')}>Splash</button>
      <button onClick={() => app.setScreen('signup')}>Let’s get you set up</button>
      <button onClick={() => app.setScreen('personalize')}>Personalize it</button>
      <button onClick={() => app.setScreen('scoring')}>How your route is scored</button>
      <button onClick={main(() => { app.setTab('map'); app.setTour(0); })}>Tour</button>
      <h4>Map</h4>
      <button onClick={main(() => app.setTab('map'))}>Map home</button>
      <button onClick={main(() => { app.setTab('map'); app.setOverlay('filters'); })}>Map filters</button>
      <button onClick={main(() => { app.setTab('map'); app.startJourney(); })}>Start your journey</button>
      <button onClick={main(() => { app.setTab('map'); app.startJourney(placeById('publix-wp')); setTimeout(app.showRoutes, 0); })}>Your journey (Publix)</button>
      <button
        onClick={main(() => {
          app.setTab('map');
          app.openTrip(
            { name: 'Publix', from: CURRENT, to: placeById('publix-wp'), mode: 'walk', priority: 'coolest' },
            'now'
          );
          // Wait until MapLibre style is up so the nav camera/route can render
          const tryNav = (n = 0) => {
            if (window.__coolMap?.isStyleLoaded?.()) app.beginNav();
            else if (n < 40) setTimeout(() => tryNav(n + 1), 250);
            else app.beginNav();
          };
          setTimeout(() => tryNav(), 300);
        })}
      >
        Navigation
      </button>
      <h4>Plan</h4>
      <button onClick={main(() => app.setTab('plan'))}>Plan home</button>
      <button onClick={main(() => { app.setTab('plan'); app.startPlan(); })}>Plan Ahead</button>
      <button onClick={main(() => { app.setTab('plan'); app.openTrip(app.plans[0], 'plan'); })}>Preview (2D / 3D)</button>
      <h4>Saved</h4>
      <button onClick={main(() => app.setTab('saved'))}>Saved routes</button>
      <h4>Settings</h4>
      {['light', 'dark', 'satellite'].map((s) => (
        <button key={s} className={app.settings.mapStyle === s ? 'is-on' : ''} onClick={() => app.setSettings((x) => ({ ...x, mapStyle: s }))}>
          Map: {s}
        </button>
      ))}
      <button onClick={() => setOpen(false)} style={{ marginTop: 12 }}>
        Hide panel
      </button>
    </aside>
  );
}

export default function App() {
  return (
    <AppProvider>
      <div className="stage">
        <DevPanel />
        <Device>
          <ScreenRouter />
        </Device>
      </div>
    </AppProvider>
  );
}
