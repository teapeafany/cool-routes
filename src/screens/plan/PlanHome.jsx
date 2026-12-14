import { useApp } from '../../state/AppContext.jsx';
import { Button } from '../../components/ui';
import { Plus, TreePine } from '../../components/Icons';
import { dayLabel, fmtClock } from '../../lib/format.js';
import HeatCard from './HeatCard.jsx';

/** Plan tab: heat browser (drives map) + Upcoming Plans + Create new plan */
export default function PlanHome() {
  const { plans, openTrip, startPlan, planBrowse, setPlanBrowse } = useApp();

  return (
    <div className="plan-home">
      <HeatCard
        mode="browse"
        when={planBrowse}
        onChange={setPlanBrowse}
        onPlanAt={(when) => startPlan(when)}
      />

      <div className="upcoming" data-tour="upcoming">
        <h2>Upcoming Plans</h2>
        <div className="upcoming__list">
          {plans.map((p) => (
            <button key={p.id} className="plan-item" onClick={() => openTrip(p, 'plan')}>
              <span className="plan-item__icon"><TreePine size={16} strokeWidth={1.6} /></span>
              <span className="plan-item__text">
                <strong>{p.name}</strong>
                <span>
                  {dayLabel(p.when.day)} <i>|</i> {fmtClock(p.when.hour, p.when.minute)}
                </span>
              </span>
            </button>
          ))}
          {!plans.length && (
            <p className="upcoming__empty">No walks planned yet. Browse heat above, then create a plan.</p>
          )}
        </div>
      </div>

      <Button variant="teal" size="md" className="plan-home__create" icon={<Plus size={18} strokeWidth={1.6} />} onClick={() => startPlan()}>
        Create new plan
      </Button>
    </div>
  );
}
