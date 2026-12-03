import React, { useEffect, useState } from 'react';
import type { ReticlePoint } from '../scene/AureoleStage';

interface CraftReticleProps {
  visible: boolean;
  align: 'left' | 'right';
  anchor: ReticlePoint | null;
}

export const CraftReticle: React.FC<CraftReticleProps> = ({
  visible,
  align,
  anchor,
}) => {
  const [vw, setVw] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const [vh, setVh] = useState(
    typeof window !== 'undefined' ? window.innerHeight : 720
  );

  useEffect(() => {
    const onResize = () => {
      setVw(window.innerWidth);
      setVh(window.innerHeight);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  if (!visible || !anchor || !anchor.visible || vw <= 900) {
    return null;
  }

  // Approximate the inner edge of the left/right craft card
  const cardWidth = Math.min(410, vw * 0.86);
  const sideMargin = Math.min(110, Math.max(28, vw * 0.07));
  const cardEdgeX =
    align === 'right' ? vw - sideMargin - cardWidth : sideMargin + cardWidth;
  const cardEdgeY = vh * 0.5;

  return (
    <svg
      className="reticle-svg"
      viewBox={`0 0 ${vw} ${vh}`}
      aria-hidden="true"
    >
      <line
        x1={cardEdgeX}
        y1={cardEdgeY}
        x2={anchor.x}
        y2={anchor.y}
        stroke="rgba(240, 243, 248, 0.52)"
        strokeWidth="1"
      />
      <circle
        cx={anchor.x}
        cy={anchor.y}
        r="24"
        fill="none"
        stroke="rgba(240, 243, 248, 0.52)"
        strokeWidth="1"
      />
      <circle
        cx={anchor.x}
        cy={anchor.y}
        r="7.5"
        fill="rgba(240, 243, 248, 0.06)"
        stroke="rgba(240, 243, 248, 0.72)"
        strokeWidth="1"
      />
      <circle cx={anchor.x} cy={anchor.y} r="2.2" fill="#f0f3f8" />
    </svg>
  );
};
