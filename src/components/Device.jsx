import { useEffect, useState } from 'react';

const SCREEN_W = 402;
const SCREEN_H = 874;
const FRAME_W = SCREEN_W + 24; // bezel padding
const FRAME_H = SCREEN_H + 24;

function useFitScale(frameW, frameH, padding = 16) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => {
      const s = Math.min(
        1,
        (window.innerHeight - padding) / frameH,
        (window.innerWidth - padding) / frameW
      );
      setScale(Math.max(0.35, s));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [frameW, frameH, padding]);
  return scale;
}

/**
 * iPhone 16 Pro bezel around a 402×874pt screen, scaled to fit any viewport
 * (desktop and mobile). Frame overlay stays above the screen so MapLibre
 * cannot paint over the chrome.
 */
export default function Device({ children }) {
  const scale = useFitScale(FRAME_W, FRAME_H, 16);

  const layoutW = FRAME_W * scale;
  const layoutH = FRAME_H * scale;

  return (
    <div className="device-scale" style={{ width: layoutW, height: layoutH }}>
      <div
        className="device-scale__inner"
        style={{ transform: `scale(${scale})`, width: FRAME_W, height: FRAME_H }}
      >
        <div className="device">
          <span className="device__btn device__btn--action" />
          <span className="device__btn device__btn--vol-up" />
          <span className="device__btn device__btn--vol-down" />
          <span className="device__btn device__btn--power" />
          <span className="device__btn device__btn--camera" />
          <div className="screen" id="screen">
            {children}
          </div>
          {/* Bezel above the screen so MapLibre / sheets never cover the chrome */}
          <div className="device__frame" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
