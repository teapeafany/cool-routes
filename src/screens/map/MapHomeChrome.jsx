import { useApp } from '../../state/AppContext.jsx';
import { IconCircle } from '../../components/ui';
import { LocateFixed, Search, Sliders, X } from '../../components/Icons';
import { TempChip } from './shared.jsx';
import avatar from '../../assets/avatar.png';

/** Map home: search pill, avatar, temperature, map options + locate buttons */
export function MapHomeChrome({ onRecenter }) {
  const { startJourney, setOverlay, overlay, setTab, planTipDismissed, setPlanTipDismissed } = useApp();
  return (
    <>
      <button className="mapchrome__search" onClick={() => startJourney()}>
        <Search size={14} strokeWidth={1.6} />
        Enter destination
      </button>
      <button className="avatar-btn" data-tour="avatar" onClick={() => setOverlay('profile')} aria-label="Your profile">
        <img src={avatar} alt="" />
      </button>
      <TempChip />

      {!planTipDismissed && (
        <div className="mapchrome__plan-tip" role="status">
          <button type="button" className="mapchrome__plan-tip-go" onClick={() => setTab('plan')}>
            Going later? Check heat &amp; plan on the <strong>Plan</strong> tab
          </button>
          <button
            type="button"
            className="mapchrome__plan-tip-x"
            aria-label="Dismiss"
            onClick={() => setPlanTipDismissed(true)}
          >
            <X size={14} strokeWidth={2} />
          </button>
        </div>
      )}

      <IconCircle
        className={`map-ctrl map-ctrl--filters ${overlay === 'filters' ? 'is-active' : ''}`}
        data-tour="filters"
        label="Map options"
        onClick={() => setOverlay(overlay === 'filters' ? null : 'filters')}
      >
        <Sliders size={24} />
      </IconCircle>
      <IconCircle className="map-ctrl map-ctrl--locate" data-tour="locate" label="Find yourself" onClick={onRecenter}>
        <LocateFixed size={22} strokeWidth={1.6} />
      </IconCircle>
    </>
  );
}
