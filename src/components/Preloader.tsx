import React, { useEffect, useRef, useState } from 'react';

interface PreloaderProps {
  sceneReady: boolean;
  onComplete: () => void;
}

export const Preloader: React.FC<PreloaderProps> = ({
  sceneReady,
  onComplete,
}) => {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);
  const [done, setDone] = useState(false);
  const sceneReadyRef = useRef(sceneReady);

  useEffect(() => {
    sceneReadyRef.current = sceneReady;
  }, [sceneReady]);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const minDuration = 1650;

    const tick = (now: number) => {
      const elapsed = now - start;
      const raw = Math.min(1, elapsed / minDuration);
      const eased = 1 - Math.pow(1 - raw, 2.2);

      // Hold around 92 until 3D relief & textures are decoded
      const cap = sceneReadyRef.current ? 100 : 92;
      const value = Math.min(cap, Math.round(eased * 100));
      setProgress(value);

      if (value >= 100 && sceneReadyRef.current) {
        setFading(true);
        onComplete();
        window.setTimeout(() => setDone(true), 520);
        return;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onComplete]);

  if (done) return null;

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress / 100);
  const ticks = 64;

  return (
    <div
      className={`preloader-curtain ${fading ? 'is-fading' : ''}`}
      aria-hidden={fading}
    >
      <div className="preloader-core">
        <div className="preloader-ring-wrap">
          <svg
            className="preloader-svg"
            viewBox="0 0 112 112"
            fill="none"
            aria-hidden="true"
          >
            {/* Radial notched tick marks filling progressively with progress */}
            {Array.from({ length: ticks }).map((_, idx) => {
              const angle = (idx / ticks) * Math.PI * 2 - Math.PI / 2;
              const pct = idx / ticks;
              const lit = pct <= progress / 100;
              const x1 = 56 + Math.cos(angle) * 48;
              const y1 = 56 + Math.sin(angle) * 48;
              const x2 = 56 + Math.cos(angle) * 52;
              const y2 = 56 + Math.sin(angle) * 52;
              return (
                <line
                  key={idx}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={
                    lit
                      ? 'rgba(246, 234, 210, 0.72)'
                      : 'rgba(240, 243, 248, 0.12)'
                  }
                  strokeWidth="1"
                />
              );
            })}

            {/* Base ring track */}
            <circle
              cx="56"
              cy="56"
              r={radius}
              stroke="rgba(240, 243, 248, 0.14)"
              strokeWidth="1.25"
            />

            {/* Luminous sweeping halo progress arc */}
            <circle
              cx="56"
              cy="56"
              r={radius}
              stroke="#f6ead2"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 56 56)"
            />
          </svg>
          <span className="display preloader-glyph">A</span>
        </div>

        <div className="mono preloader-caption">
          <span>RAISING THE LIGHT</span>
          <span className="preloader-num">
            {String(progress).padStart(3, '0')}
          </span>
        </div>
      </div>
    </div>
  );
};
