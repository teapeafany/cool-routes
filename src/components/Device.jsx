import { useEffect, useState } from 'react';

const SCREEN_W = 402;
const SCREEN_H = 874;
const FRAME_W = SCREEN_W + 24; // bezel padding
const FRAME_H = SCREEN_H + 24;

/** True when the browser itself is already phone-sized — skip the fake bezel. */
function useCompactViewport() {
  const [compact, setCompact] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 520px), (max-height: 720px)').matches : false
  );
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 520px), (max-height: 720px)');
    const sync = () => setCompact(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  return compact;
}

function useFitScale(frameW, frameH, padding = 0) {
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
 * Desktop: iPhone 16 Pro bezel around a 402×874pt screen, scaled to fit.
 * Real phone: same 402×874 screen scaled to the viewport — no nested bezel
 * (avoids Safari painting the UI larger than the chrome).
 */
export default function Device({ children }) {
  const compact = useCompactViewport();
  const frameW = compact ? SCREEN_W : FRAME_W;
  const frameH = compact ? SCREEN_H : FRAME_H;
  const scale = useFitScale(frameW, frameH, compact ? 0 : 32);

  const layoutW = frameW * scale;
  const layoutH = frameH * scale;

  return (
    <div className={`device-scale${compact ? ' device-scale--native' : ''}`} style={{ width: layoutW, height: layoutH }}>
      <div
        className="device-scale__inner"
        style={{ transform: `scale(${scale})`, width: frameW, height: frameH }}
      >
        <div className={`device${compact ? ' device--native' : ''}`}>
          {!compact && (
            <>
              <span className="device__btn device__btn--action" />
              <span className="device__btn device__btn--vol-up" />
              <span className="device__btn device__btn--vol-down" />
              <span className="device__btn device__btn--power" />
              <span className="device__btn device__btn--camera" />
            </>
          )}
          <div className="screen" id="screen">
            {children}
          </div>
          {/* Bezel drawn above the screen so MapLibre / sheets never cover the phone chrome */}
          {!compact && <div className="device__frame" aria-hidden="true" />}
        </div>
      </div>
    </div>
  );
}
