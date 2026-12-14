import { useApp } from '../../state/AppContext.jsx';
import { Chip, CloseButton, Sheet } from '../../components/ui';
import { Bike, LogOut, RotateCcw, Walk } from '../../components/Icons';
import avatar from '../../assets/avatar.png';

/** Not in Figma yet — a logical skeleton: personal info + the onboarding preferences. */
export default function ProfileSheet() {
  const { account, prefs, setPrefs, setOverlay, setTour, setTab, logout, saved, plans } = useApp();
  const name = [account.first, account.last].filter(Boolean).join(' ') || 'Nicole Wong';
  return (
    <>
      <div className="scrim" onClick={() => setOverlay(null)} />
      <Sheet height={640} className="profile">
        <div className="sheet-head">
          <h2 className="t-sheet-title">Your profile</h2>
          <CloseButton onClick={() => setOverlay(null)} />
        </div>
        <div className="sheet-body">
          <div className="profile__id">
            <img src={avatar} alt="" />
            <div>
              <strong>{name}</strong>
              <span>{account.email || 'nwongburner@gmail.com'}</span>
              <span>{account.location || 'Atlanta, GA, USA'}</span>
            </div>
          </div>
          <div className="profile__stats">
            <div><strong>{saved.length}</strong><span>Saved routes</span></div>
            <div><strong>{plans.length}</strong><span>Upcoming plans</span></div>
          </div>
          <p className="t-section filters__label">Preferred mode</p>
          <div className="chip-grid">
            <Chip icon={<Walk size={16} />} selected={prefs.mode === 'walk'} onClick={() => setPrefs((p) => ({ ...p, mode: 'walk' }))}>Walking</Chip>
            <Chip icon={<Bike size={16} strokeWidth={1.6} />} selected={prefs.mode === 'bike'} onClick={() => setPrefs((p) => ({ ...p, mode: 'bike' }))}>Biking</Chip>
          </div>
          <div className="profile__actions">
            <button onClick={() => { setOverlay(null); setTab('map'); setTour(0); }}>
              <RotateCcw size={17} strokeWidth={1.6} /> Replay the app tour
            </button>
            <button onClick={logout} className="is-danger">
              <LogOut size={17} strokeWidth={1.6} /> Log out
            </button>
          </div>
        </div>
      </Sheet>
    </>
  );
}
