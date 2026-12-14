import { useApp } from '../../state/AppContext.jsx';
import { Button, Chip, CloseButton } from '../../components/ui';
import { dayLabel, fmtClock, fmtTemp } from '../../lib/format.js';
import { forecastTemp, comfortLabel } from '../../lib/weather.js';
import { AddStops, LocationBox, ModePriority, SectionHead } from '../map/shared.jsx';
import TimeWheel from './TimeWheel.jsx';
import HeatCard from './HeatCard.jsx';

/** Plan Ahead — full-screen form. Wheel locks time; heat card is read-only. */
export default function PlanAhead() {
  const { draft, setDraft, closeFlow, showRoutes, settings, flow } = useApp();
  const when = draft.when;
  const setWhen = (w) => setDraft((d) => ({ ...d, when: { ...d.when, ...w } }));
  const ready = draft.from && draft.to && draft.from.id !== draft.to.id;
  const repeating = !!flow?.fromSaved;

  const leaveNow = () => setWhen({ type: 'leave', day: 0, hour: 12, minute: 0, now: true });
  const leaveAt = () =>
    setWhen({
      type: 'leave',
      now: false,
      day: when.now ? 1 : when.day,
      hour: when.now ? 9 : when.hour,
      minute: when.now ? 0 : when.minute,
    });
  const temp = forecastTemp(when.day, when.hour + when.minute / 60);
  const whenVerb = when.type === 'arrive' ? 'Arrive' : 'Leaving';

  return (
    <div className="page-sheet page-sheet--full">
      <div className="page-sheet__scroll">
        <div className="page-sheet__head">
          <h1 className="t-display">{repeating ? 'Plan again' : 'Plan Ahead'}</h1>
          <CloseButton onClick={closeFlow} />
        </div>
        {repeating && (
          <p className="plan-repeat-note">Same walk — pick a new time. It’ll show up under Upcoming Plans.</p>
        )}
        <input
          className="plan-name"
          placeholder="Name your plan"
          value={draft.name}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
        />
        <SectionHead action={<AddStops />}>Location</SectionHead>
        <LocationBox destIcon="pin" />
        <p className="plan-layers-note">
          Want tree shade, fountains, transit, or buildings on the map? Turn them on under <strong>Map options</strong> when you preview your route.
        </p>

        <SectionHead>When</SectionHead>
        <div className="when-chips">
          <Chip selected={!!when.now} onClick={leaveNow}>Leave Now</Chip>
          <Chip selected={when.type === 'leave' && !when.now} onClick={leaveAt}>Leave At</Chip>
          <Chip selected={when.type === 'arrive'} onClick={() => setWhen({ type: 'arrive', now: false })}>Arrive By</Chip>
        </div>
        {!when.now && <TimeWheel value={when} onChange={(v) => setWhen(v)} />}
        <p className="when-confirm" aria-live="polite">
          {when.now
            ? `Leaving now · ${fmtTemp(temp, settings.temp)} · ${comfortLabel(temp)}`
            : `${whenVerb} ${dayLabel(when.day)} at ${fmtClock(when.hour, when.minute)} · ${fmtTemp(temp, settings.temp)} · ${comfortLabel(temp)}`}
        </p>
        <button type="button" className="when-cooler" onClick={closeFlow}>
          Not sure when? Browse cooler times on Plan
        </button>

        <HeatCard mode="locked" when={when} />

        <ModePriority />
        <div style={{ height: 110 }} />
      </div>
      <div className="page-sheet__foot">
        <Button disabled={!ready} onClick={showRoutes}>Show routes</Button>
      </div>
    </div>
  );
}
