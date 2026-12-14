import { useState } from 'react';
import { useApp } from '../../state/AppContext.jsx';
import { BackButton, Button, Field, IOSAlert, Progress } from '../../components/ui';
import { CircleCheck, Eye, EyeOff, Mail } from '../../components/Icons';
import './onboarding.css';

export default function Signup() {
  const { account, setAccount, setScreen, setTour, setTab } = useApp();
  const [showPw, setShowPw] = useState(false);
  const [alert, setAlert] = useState(null); // 'location' | 'missing'
  const [tried, setTried] = useState(false);
  const set = (k) => (e) => setAccount((a) => ({ ...a, [k]: e.target.value }));

  const required = ['first', 'last', 'email', 'password'];
  const missing = required.filter((k) => !account[k].trim());
  const complete = missing.length === 0 && !!account.location;
  const err = (k) => (tried && !account[k].trim() ? 'has-error' : '');

  const submit = () => {
    setTried(true);
    if (!complete) setAlert('missing');
    else setScreen('personalize');
  };

  return (
    <div className="onb">
      <div className="onb__header">
        <BackButton onClick={() => setScreen('splash')} />
        <Progress step={0} />
        <button className="onb__skip" onClick={() => setScreen('personalize')}>Skip</button>
      </div>

      <div className="onb__body">
        <div className="onb__intro">
          <h1 className="t-title">Let’s get you set up.</h1>
          <p className="t-sub">Fill in your information to start</p>
        </div>
        <div className="signup__grid">
          <Field className={err('first')} label="First Name" placeholder="Enter here" value={account.first} onChange={set('first')} autoComplete="given-name" />
          <Field className={err('last')} label="Last Name" placeholder="Enter here" value={account.last} onChange={set('last')} autoComplete="family-name" />
          <Field
            className={`field--wide ${err('email')}`}
            label="Email"
            type="email"
            placeholder="Enter here"
            value={account.email}
            onChange={set('email')}
            icon={<Mail size={16} strokeWidth={1.6} />}
            autoComplete="email"
          />
          <Field
            className={`field--wide ${err('password')}`}
            label="Password"
            type={showPw ? 'text' : 'password'}
            placeholder="Enter here"
            value={account.password}
            onChange={set('password')}
            icon={showPw ? <EyeOff size={16} strokeWidth={1.6} /> : <Eye size={16} strokeWidth={1.6} />}
            onIconClick={() => setShowPw((s) => !s)}
            autoComplete="new-password"
          />
        </div>
        <div className="signup__loc">
          <span className="t-label">Current Location</span>
          <Button
            variant="teal"
            size="md"
            className={`loc-btn ${account.location ? 'is-set' : ''}`}
            onClick={() => setAlert('location')}
            iconRight={account.location ? <CircleCheck size={15} strokeWidth={1.8} /> : null}
          >
            {account.location || 'Allow access to your location'}
          </Button>
        </div>
      </div>

      <div className="onb__footer">
        <p className="onb__login">
          Already have an account?{' '}
          <button onClick={() => { setScreen('main'); setTab('map'); setTour(null); }}>Login</button>
        </p>
        <Button onClick={submit}>{complete ? 'Next' : 'Create account'}</Button>
      </div>

      {alert === 'location' && (
        <IOSAlert
          title="Allow location access?"
          message="Allow Cool Routes to access your device’s current location?"
          actions={[
            { label: 'Don’t Allow', destructive: true, onClick: () => setAlert(null) },
            { label: 'Allow', onClick: () => { setAccount((a) => ({ ...a, location: 'Atlanta, GA, USA' })); setAlert(null); } },
          ]}
        />
      )}
      {alert === 'missing' && (
        <IOSAlert title="Please fill out the missing fields." actions={[{ label: 'OK', onClick: () => setAlert(null) }]} />
      )}
    </div>
  );
}
