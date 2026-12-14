import { useApp } from '../../state/AppContext.jsx';
import { Button } from '../../components/ui';
import forest from '../../assets/splash-forest.svg';
import noheat from '../../assets/logo-noheat.svg';
import gt from '../../assets/logo-gt.svg';
import './onboarding.css';

export default function Splash() {
  const { setScreen } = useApp();
  return (
    <div className="onb splash">
      <div className="splash__logos">
        <img src={noheat} alt="NO-HEAT" width="69" height="40" />
        <img src={gt} alt="Georgia Tech" width="121" height="35" />
      </div>
      <img className="splash__art" src={forest} alt="" />
      <div className="splash__copy">
        <div className="splash__presents">presents</div>
        <h1 className="splash__title">Cool Routes</h1>
        <p className="splash__tag">Heat-aware walks that keep you cooler — more shade, less sun.</p>
      </div>
      <div className="onb__footer">
        <Button onClick={() => setScreen('signup')}>Let’s start!</Button>
      </div>
    </div>
  );
}
