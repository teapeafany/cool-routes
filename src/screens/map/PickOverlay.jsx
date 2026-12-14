import { useApp } from '../../state/AppContext.jsx';
import { BackButton, Button } from '../../components/ui';

/** "Choose from map": tap anywhere to drop a pin, then confirm. */
export default function PickOverlay({ picked }) {
  const { back, choosePlace } = useApp();
  return (
    <>
      <BackButton className="float-back" onClick={back} />
      <div className="pick-hint">{picked ? 'Pin dropped. Tap elsewhere to move it.' : 'Tap the map to drop a pin'}</div>
      <div className="pick-foot">
        <Button
          disabled={!picked}
          onClick={() => choosePlace({ id: `pin-${Math.round(picked.x)}-${Math.round(picked.y)}`, name: 'Dropped pin', address: 'Chosen on map', x: picked.x, y: picked.y })}
        >
          Use this location
        </Button>
      </div>
    </>
  );
}
