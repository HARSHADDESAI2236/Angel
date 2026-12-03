import React, { useEffect, useRef, useState } from 'react';

interface CustomCursorProps {
  overAngel: boolean;
}

export const CustomCursor: React.FC<CustomCursorProps> = ({ overAngel }) => {
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const target = useRef({ x: -100, y: -100 });
  const pos = useRef({ x: -100, y: -100 });
  const [cursorMode, setCursorMode] = useState<
    'default' | 'ring' | 'view' | 'interactive'
  >('default');

  useEffect(() => {
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      target.current.x = e.clientX;
      target.current.y = e.clientY;

      const el = document.elementFromPoint(
        e.clientX,
        e.clientY
      ) as HTMLElement | null;

      // Update --mx / --my glass spotlight gradient on hovered .glass cards
      const glassEl = el?.closest('.glass') as HTMLElement | null;
      if (glassEl) {
        const rect = glassEl.getBoundingClientRect();
        const mx = ((e.clientX - rect.left) / rect.width) * 100;
        const my = ((e.clientY - rect.top) / rect.height) * 100;
        glassEl.style.setProperty('--mx', `${mx.toFixed(1)}%`);
        glassEl.style.setProperty('--my', `${my.toFixed(1)}%`);
      }

      if (el?.closest('[data-cursor="VIEW"]')) {
        setCursorMode('view');
      } else if (
        el?.closest('button, a, input, textarea, [role="button"]')
      ) {
        setCursorMode('interactive');
      } else if (overAngel) {
        setCursorMode('ring');
      } else {
        setCursorMode('default');
      }
    };

    const tick = () => {
      pos.current.x += (target.current.x - pos.current.x) * 0.22;
      pos.current.y += (target.current.y - pos.current.y) * 0.22;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(rafId);
    };
  }, [overAngel]);

  const isLarge = cursorMode === 'ring' || cursorMode === 'view';
  const isInteractive = cursorMode === 'interactive';
  const label =
    cursorMode === 'ring' ? 'RING' : cursorMode === 'view' ? 'VIEW' : '';

  return (
    <div
      ref={cursorRef}
      className={`custom-cursor ${isLarge ? 'is-large' : ''} ${
        isInteractive ? 'is-interactive' : ''
      }`}
      aria-hidden="true"
    >
      {label ? (
        <span className="cursor-label">{label}</span>
      ) : (
        <span className="cursor-dot" />
      )}
    </div>
  );
};
