import { useEffect, useState } from 'react';

/** iPhone 16 Pro frame, auto-scaled to fit the browser window. Screen is 402×874pt. */
export default function Device({ children }) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => {
      const s = Math.min(1, (window.innerHeight - 32) / 898, (window.innerWidth - 32) / 426);
      setScale(Math.max(0.4, s));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return (
    <div className="device-scale" style={{ transform: `scale(${scale})` }}>
      <div className="device">
        <span className="device__btn device__btn--action" />
        <span className="device__btn device__btn--vol-up" />
        <span className="device__btn device__btn--vol-down" />
        <span className="device__btn device__btn--power" />
        <span className="device__btn device__btn--camera" />
        <div className="screen" id="screen">
          {children}
        </div>
      </div>
    </div>
  );
}
