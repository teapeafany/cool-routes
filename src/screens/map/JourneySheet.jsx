import { useApp } from '../../state/AppContext.jsx';
import { Button, CloseButton, Sheet } from '../../components/ui';
import { AddStops, LocationBox, ModePriority, SectionHead } from './shared.jsx';

/** "Start your journey" — sheet top at y=271 in the 874 frame */
export default function JourneySheet() {
  const { draft, closeFlow, showRoutes } = useApp();
  const ready = draft.from && draft.to && draft.from.id !== draft.to.id;
  return (
    <Sheet height={603} className="journey">
      <div className="sheet-head">
        <h2 className="t-sheet-title">Start your journey</h2>
        <CloseButton onClick={closeFlow} />
      </div>
      <div className="sheet-body">
        <SectionHead action={<AddStops />}>Location</SectionHead>
        <LocationBox />
        <ModePriority />
      </div>
      <div className="sheet-foot">
        <Button disabled={!ready} onClick={showRoutes}>Show routes</Button>
      </div>
    </Sheet>
  );
}
