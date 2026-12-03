import React, { useState } from 'react';
import type { ChapterId } from '../data/siteData';

interface HeaderProps {
  activeChapter: ChapterId;
  soundOn: boolean;
  onToggleSound: () => void;
  onNavigate: (target: 'top' | 'work' | 'craft' | 'process' | 'contact') => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeChapter,
  soundOn,
  onToggleSound,
  onNavigate,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems: Array<{
    id: 'work' | 'craft' | 'process' | 'contact';
    label: string;
  }> = [
    { id: 'work', label: 'WORK' },
    { id: 'craft', label: 'CRAFT' },
    { id: 'process', label: 'PROCESS' },
    { id: 'contact', label: 'CONTACT' },
  ];

  const handleNav = (id: 'top' | 'work' | 'craft' | 'process' | 'contact') => {
    setDrawerOpen(false);
    onNavigate(id);
  };

  return (
    <>
      <header className="top-header">
        <button
          type="button"
          className="brand-btn"
          onClick={() => handleNav('top')}
          aria-label="Aureole home"
        >
          <svg
            className="brand-emblem"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="16"
              cy="16"
              r="13.5"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M16 5C19.5 9.5 19.5 22.5 16 27C12.5 22.5 12.5 9.5 16 5Z"
              stroke="currentColor"
              strokeWidth="1.35"
            />
            <circle cx="16" cy="16" r="2.1" fill="currentColor" />
          </svg>
          <span className="brand-wordmark">AUREOLE</span>
          <span className="jp">光輪</span>
        </button>

        <nav className="nav-pill" aria-label="Primary sections">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${
                activeChapter === item.id ? 'is-on' : ''
              }`}
              onClick={() => handleNav(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="sound-btn"
            onClick={onToggleSound}
            aria-pressed={soundOn}
          >
            <span className={`eq-bars ${soundOn ? 'is-on' : ''}`}>
              <span className="eq-bar" style={{ height: '6px' }} />
              <span className="eq-bar" style={{ height: '11px' }} />
              <span className="eq-bar" style={{ height: '8px' }} />
              <span className="eq-bar" style={{ height: '10px' }} />
            </span>
            <span>{soundOn ? 'SOUND ON' : 'SOUND OFF'}</span>
          </button>

          <button
            type="button"
            className="circle-btn is-white"
            onClick={() => handleNav('work')}
            aria-label="Jump to selected work"
          >
            ↗
          </button>

          <button
            type="button"
            className="cta-pill"
            onClick={() => handleNav('contact')}
          >
            START A PROJECT
          </button>
        </div>

        <div className="mobile-actions">
          <button
            type="button"
            className="cta-pill"
            style={{ height: 42, padding: '0 18px' }}
            onClick={() => handleNav('contact')}
          >
            START
          </button>
          <button
            type="button"
            className="circle-btn"
            style={{ width: 42, height: 42 }}
            onClick={() => setDrawerOpen((o) => !o)}
            aria-label="Toggle navigation menu"
          >
            {drawerOpen ? '×' : '='}
          </button>
        </div>
      </header>

      {drawerOpen && (
        <div className="mobile-drawer">
          <button
            type="button"
            className="mobile-drawer-link"
            onClick={() => handleNav('work')}
          >
            Work
          </button>
          <button
            type="button"
            className="mobile-drawer-link"
            onClick={() => handleNav('craft')}
          >
            Craft
          </button>
          <button
            type="button"
            className="mobile-drawer-link"
            onClick={() => handleNav('process')}
          >
            Process
          </button>
          <button
            type="button"
            className="mobile-drawer-link"
            onClick={() => handleNav('contact')}
          >
            Contact
          </button>
          <div style={{ marginTop: 24 }}>
            <button
              type="button"
              className="sound-btn"
              onClick={onToggleSound}
            >
              <span>{soundOn ? 'SOUND ON' : 'SOUND OFF'}</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
