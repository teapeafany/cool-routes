import { useEffect } from 'react';
import { useApp } from '../../state/AppContext.jsx';

/** Blank launch screen (first Figma frame) → splash */
export default function Launch() {
  const { setScreen } = useApp();
  useEffect(() => {
    const t = setTimeout(() => setScreen('splash'), 900);
    return () => clearTimeout(t);
  }, [setScreen]);
  return <div className="launch" onClick={() => setScreen('splash')} />;
}
