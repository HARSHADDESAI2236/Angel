import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import { soundEngine } from './audio/soundEngine';
import { BackgroundLayers } from './components/BackgroundLayers';
import { CraftReticle } from './components/CraftReticle';
import { CustomCursor } from './components/CustomCursor';
import { Header } from './components/Header';
import { Preloader } from './components/Preloader';
import {
  CRAFT_ITEMS,
  PROCESS_STEPS,
  WORK_ITEMS,
  type ChapterId,
} from './data/siteData';
import { AureoleStage, type ReticlePoint } from './scene/AureoleStage';

interface ScrollState {
  progress: number;
  chapter: ChapterId;
  workIndex: number;
  craftStep: number; // -1 intro, 0..3 stops
  creedBeat: number; // 0..1
  processProgress: number; // 0..1
}

function deriveScrollState(p: number): ScrollState {
  const clamped = Math.max(0, Math.min(1, p));

  if (clamped < 0.1) {
    return {
      progress: clamped,
      chapter: 'hero',
      workIndex: 0,
      craftStep: -1,
      creedBeat: 0,
      processProgress: 0,
    };
  }
  if (clamped < 0.21) {
    return {
      progress: clamped,
      chapter: 'creed',
      workIndex: 0,
      craftStep: -1,
      creedBeat: (clamped - 0.1) / 0.11,
      processProgress: 0,
    };
  }
  if (clamped < 0.46) {
    const local = (clamped - 0.21) / 0.25;
    const workIndex = Math.min(4, Math.floor(local * 5));
    return {
      progress: clamped,
      chapter: 'work',
      workIndex,
      craftStep: -1,
      creedBeat: 1,
      processProgress: 0,
    };
  }
  if (clamped < 0.69) {
    const local = (clamped - 0.46) / 0.23;
    const craftStep =
      local < 0.2 ? -1 : Math.min(3, Math.floor(((local - 0.2) / 0.8) * 4));
    return {
      progress: clamped,
      chapter: 'craft',
      workIndex: 4,
      craftStep,
      creedBeat: 1,
      processProgress: 0,
    };
  }
  if (clamped < 0.84) {
    return {
      progress: clamped,
      chapter: 'process',
      workIndex: 4,
      craftStep: 3,
      creedBeat: 1,
      processProgress: (clamped - 0.69) / 0.15,
    };
  }
  if (clamped < 0.94) {
    return {
      progress: clamped,
      chapter: 'contact',
      workIndex: 4,
      craftStep: 3,
      creedBeat: 1,
      processProgress: 1,
    };
  }
  return {
    progress: clamped,
    chapter: 'footer',
    workIndex: 4,
    craftStep: 3,
    creedBeat: 1,
    processProgress: 1,
  };
}

export function App() {
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<AureoleStage | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const [scrollState, setScrollState] = useState<ScrollState>(() =>
    deriveScrollState(0)
  );
  const [soundOn, setSoundOn] = useState(false);
  const [overAngel, setOverAngel] = useState(false);
  const [reticleAnchor, setReticleAnchor] = useState<ReticlePoint | null>(null);
  const [craftPortrait, setCraftPortrait] = useState<string>('');
  const [sceneReady, setSceneReady] = useState(false);
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 900 : false
  );

  // Contact form state
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formBrief, setFormBrief] = useState('');
  const [budget, setBudget] = useState<'Under $25k' | '$25k to $75k' | '$75k and up'>('$25k to $75k');
  const [formSent, setFormSent] = useState(false);

  // Initialize Three.js WebGL stage
  useEffect(() => {
    const container = stageContainerRef.current;
    if (!container) return;

    const stage = new AureoleStage(container, {
      onHoverAngelChange: (hovering) => setOverAngel(hovering),
      onAnchorUpdate: (pt) => setReticleAnchor(pt),
    });
    stageRef.current = stage;

    // Capture an initial 3D bronze statue portrait once sculpture relief finishes loading
    let cancelled = false;
    stage.ready
      .then(() => {
        if (cancelled) return;
        try {
          setCraftPortrait(stage.captureCraftPortrait());
        } catch {
          // Fallback silently if WebGL context read fails
        }
        setSceneReady(true);
      })
      .catch(() => {
        if (!cancelled) setSceneReady(true);
      });

    return () => {
      cancelled = true;
      stage.dispose();
      stageRef.current = null;
    };
  }, []);

  // Sync Three.js stage with derived scroll state
  useEffect(() => {
    stageRef.current?.setState({
      chapter: scrollState.chapter,
      workIndex: scrollState.workIndex,
      craftStep: scrollState.craftStep,
      isMobile,
    });
  }, [scrollState.chapter, scrollState.workIndex, scrollState.craftStep, isMobile]);

  // Responsive viewport listener
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 900);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Initialize Lenis smooth scrolling
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    const onScroll = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const p = window.scrollY / maxScroll;
      setScrollState(deriveScrollState(p));
    };

    lenis.on('scroll', onScroll);
    window.addEventListener('scroll', onScroll, { passive: true });

    let raf = 0;
    const rafLoop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(rafLoop);
    };
    raf = requestAnimationFrame(rafLoop);

    onScroll();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Pointer interactions for silk ribbons & ringing the halo
  useEffect(() => {
    let isDown = false;

    const updatePointer = (clientX: number, clientY: number, down: boolean) => {
      const ndcX = (clientX / window.innerWidth) * 2 - 1;
      const ndcY = -(clientY / window.innerHeight) * 2 + 1;
      stageRef.current?.setPointer(ndcX, ndcY, down);
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY, isDown);
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const onUi = Boolean(
        target?.closest('button, a, input, textarea, .glass, .nav-pill')
      );
      const ndcX = (e.clientX / window.innerWidth) * 2 - 1;
      const ndcY = -(e.clientY / window.innerHeight) * 2 + 1;

      if (!onUi) {
        isDown = true;
        stageRef.current?.setPointer(ndcX, ndcY, true);
      }

      if (!onUi && stageRef.current?.hitTestAngel(ndcX, ndcY)) {
        stageRef.current.triggerRingPulse();
        soundEngine.playRingChime(0.85);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      isDown = false;
      updatePointer(e.clientX, e.clientY, false);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const scrollToRatio = useCallback((ratio: number) => {
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const y = Math.round(maxScroll * ratio);
    soundEngine.playSubtleTick();
    stageRef.current?.triggerRingPulse();
    if (lenisRef.current) {
      lenisRef.current.scrollTo(y, { duration: 1.35 });
    } else {
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }, []);

  const handleNavigate = useCallback(
    (target: 'top' | 'work' | 'craft' | 'process' | 'contact') => {
      const map: Record<typeof target, number> = {
        top: 0,
        work: 0.225,
        craft: 0.47,
        process: 0.71,
        contact: 0.88,
      };
      scrollToRatio(map[target]);
    },
    [scrollToRatio]
  );

  const handleToggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormSent(true);
    stageRef.current?.triggerRingPulse();
    soundEngine.playRingChime(0.9);
  };

  const handlePreloaderComplete = useCallback(() => {
    setPreloaderDone(true);
    stageRef.current?.beginEntryAnimation();
  }, []);

  const activeWork = WORK_ITEMS[scrollState.workIndex] ?? WORK_ITEMS[0];
  const activeCraft =
    scrollState.craftStep >= 0 ? CRAFT_ITEMS[scrollState.craftStep] : null;
  const activeProcessIdx = Math.min(
    3,
    Math.floor(scrollState.processProgress * 3.99)
  );

  // Horizontal translation for Process cards track
  const processShift = useMemo(() => {
    const maxShift = isMobile ? 960 : 1280;
    return -scrollState.processProgress * maxShift;
  }, [scrollState.processProgress, isMobile]);

  return (
    <div className={preloaderDone ? 'app-revealed' : 'app-loading'}>
      <Preloader
        sceneReady={sceneReady}
        onComplete={handlePreloaderComplete}
      />

      <CustomCursor overAngel={overAngel} />

      <Header
        activeChapter={scrollState.chapter}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
        onNavigate={handleNavigate}
      />

      <BackgroundLayers
        chapter={scrollState.chapter}
        workIndex={scrollState.workIndex}
      />

      {/* Layer 2: Fixed Full-Viewport Three.js WebGL Stage */}
      <div ref={stageContainerRef} className="stage" aria-hidden="true" />

      {/* Layer 3: Craft Spatial Reticle SVG */}
      <CraftReticle
        visible={scrollState.chapter === 'craft' && activeCraft !== null}
        align={activeCraft?.align ?? 'right'}
        anchor={reticleAnchor}
      />

      {/* Layer 4: Interactive Chapter Overlays */}
      <div className="hud-layer">
        {/* CHAPTER 1: HERO */}
        <section
          className={`chapter-pane ${
            scrollState.chapter === 'hero' ? 'is-active' : 'is-hidden'
          }`}
          aria-label="Hero"
        >
          <h1 className="display hero-headline">
            WE MAKE THINGS
            <br />
            PEOPLE LOOK
            <br />
            UP AT.
          </h1>

          <div className="hero-sub">
            <div className="hero-lead-stem" aria-hidden="true" />
            <p className="hero-lead">
              Identity, film and live 3D for brands that would
              <br />
              rather be looked up at than scrolled past.
            </p>
            <div className="label hero-hint">
              <span className="hero-hint-dot" />
              <span>
                {isMobile
                  ? 'TOUCH THE SILK. HOLD TO GATHER IT.'
                  : 'MOVE THROUGH THE SILK. HOLD TO GATHER IT.'}
              </span>
            </div>
          </div>

          <div className="scroll-cue">
            <span className="label">SCROLL</span>
            <span className="scroll-line" />
          </div>

          <div className="hero-cards">
            <div
              role="button"
              tabIndex={0}
              className="glass sheen hero-work-card"
              data-cursor="VIEW"
              onClick={() => handleNavigate('work')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleNavigate('work');
              }}
            >
              <div>
                <span className="circle-btn is-white" style={{ width: 42, height: 42 }}>
                  ↗
                </span>
              </div>
              <div>
                <div className="label">SELECTED WORK</div>
                <div className="display hero-work-title">
                  FIVE THINGS WE
                  <br />
                  RAISED
                </div>
              </div>
            </div>

            <div
              role="button"
              tabIndex={0}
              className="glass hero-craft-thumb"
              data-cursor="VIEW"
              onClick={() => handleNavigate('craft')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleNavigate('craft');
              }}
            >
              {craftPortrait && (
                <img src={craftPortrait} alt="Sculpture study preview" />
              )}
              <div className="label hero-craft-label">THE CRAFT</div>
            </div>
          </div>
        </section>

        {/* CHAPTER 2: THE CREED */}
        <section
          className={`chapter-pane ${
            scrollState.chapter === 'creed' ? 'is-active' : 'is-hidden'
          }`}
          aria-label="The Creed"
        >
          <h2 className="display creed-headline">
            <span
              style={{
                display: 'block',
                opacity: Math.min(1, scrollState.creedBeat * 2.5 + 0.15),
                transform: `translateY(${Math.max(
                  0,
                  (1 - scrollState.creedBeat * 2.2) * 24
                )}px)`,
                transition: 'opacity 0.4s ease, transform 0.5s ease',
              }}
            >
              MAKE THEM
            </span>
            <span
              style={{
                display: 'block',
                opacity:
                  scrollState.creedBeat > 0.25
                    ? Math.min(1, (scrollState.creedBeat - 0.25) * 2.5)
                    : 0,
                transform: `translateY(${
                  scrollState.creedBeat > 0.25
                    ? Math.max(0, (0.65 - scrollState.creedBeat) * 40)
                    : 28
                }px)`,
                transition: 'opacity 0.45s ease, transform 0.55s ease',
              }}
            >
              LOOK UP.
            </span>
          </h2>

          <div
            className="creed-body"
            style={{
              opacity:
                scrollState.creedBeat > 0.35
                  ? Math.min(1, (scrollState.creedBeat - 0.35) * 2.4)
                  : 0.25,
              transition: 'opacity 0.45s ease',
            }}
          >
            <div className="label">THE CREED</div>
            <p className="creed-copy">
              People scroll with their heads down. We make the things that lift
              them: a mark worth carrying, a film worth replaying, a site that
              moves when you do. Nothing leaves this room until it earns a
              second look.
            </p>
            <div className="label" style={{ color: 'var(--ink-3)' }}>
              AUREOLE, IN ONE LINE
            </div>
          </div>
        </section>

        {/* CHAPTER 3: SELECTED WORK (01–05) */}
        <section
          className={`chapter-pane ${
            scrollState.chapter === 'work' ? 'is-active' : 'is-hidden'
          }`}
          aria-label="Selected Work"
        >
          <article
            className={`glass sheen work-card ${
              activeWork.align === 'right' ? 'is-right' : 'is-left'
            }`}
            data-cursor="VIEW"
          >
            <div className="work-card-top">
              <div className="display work-big-num">{activeWork.num}</div>
              <div style={{ textAlign: 'right' }}>
                <div className="label">SELECTED WORK</div>
                <div className="mono" style={{ color: 'var(--ink-3)', marginTop: 4 }}>
                  {activeWork.num} / 05
                </div>
              </div>
            </div>

            <h3 className="display work-name">{activeWork.name}</h3>
            <p className="work-summary">{activeWork.summary}</p>

            <div className="meta-row">
              <span className="label">SCOPE</span>
              <span>{activeWork.scope}</span>
            </div>
            <div className="meta-row">
              <span className="label">YEAR</span>
              <span className="mono" style={{ fontSize: 13 }}>
                {activeWork.year}
              </span>
            </div>

            <div className="work-tags">
              {activeWork.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>

            {activeWork.showStartCta && (
              <div style={{ marginTop: 22 }}>
                <button
                  type="button"
                  className="cta-pill"
                  style={{ width: '100%', justifyContent: 'space-between' }}
                  onClick={() => handleNavigate('contact')}
                >
                  <span>START YOURS</span>
                  <span>→</span>
                </button>
              </div>
            )}
          </article>

          <div className="bottom-dots" role="tablist" aria-label="Work projects">
            {WORK_ITEMS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`dot-btn ${
                  idx === scrollState.workIndex ? 'is-on' : ''
                }`}
                onClick={() => scrollToRatio(0.225 + idx * 0.048)}
                aria-label={`Project ${item.num}: ${item.name}`}
              />
            ))}
          </div>
        </section>

        {/* CHAPTER 4: THE CRAFT */}
        <section
          className={`chapter-pane ${
            scrollState.chapter === 'craft' ? 'is-active' : 'is-hidden'
          }`}
          aria-label="The Craft"
        >
          {activeCraft === null ? (
            <div className="craft-intro">
              <div className="label">THE CRAFT</div>
              <h2 className="display craft-intro-title">
                ONE FIGURE. FOUR DISCIPLINES.
              </h2>
              <p className="hero-lead" style={{ maxWidth: '34ch' }}>
                We read our own work the way you read a statue: part by part.
              </p>

              <div className="craft-intro-pills">
                {CRAFT_ITEMS.map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    className="craft-pill-btn"
                    onClick={() => scrollToRatio(0.525 + idx * 0.045)}
                  >
                    <span>{c.num}</span>
                    {c.title}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <article
              className={`glass sheen craft-card ${
                activeCraft.align === 'right' ? 'is-right' : 'is-left'
              }`}
              data-cursor="VIEW"
            >
              <div className="craft-card-header">
                <span className="label">{activeCraft.part}</span>
                <span className="mono" style={{ color: 'var(--ink-3)' }}>
                  {activeCraft.num} / 04
                </span>
              </div>
              <h3 className="display craft-card-title">{activeCraft.title}</h3>
              <p className="hero-lead" style={{ marginBottom: 0 }}>
                {activeCraft.description}
              </p>

              <ul className="craft-list">
                {activeCraft.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>
          )}

          <div className="bottom-dots" role="tablist" aria-label="Craft disciplines">
            {CRAFT_ITEMS.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                className={`dash-btn ${
                  scrollState.craftStep === idx ? 'is-on' : ''
                }`}
                onClick={() => scrollToRatio(0.525 + idx * 0.045)}
                aria-label={`${c.part} — ${c.title}`}
              />
            ))}
          </div>
        </section>

        {/* CHAPTER 5: THE PROCESS */}
        <section
          className={`chapter-pane ${
            scrollState.chapter === 'process' ? 'is-active' : 'is-hidden'
          }`}
          aria-label="The Process"
        >
          <div className="process-rail" />

          <div
            className="process-track-inner"
            style={{ transform: `translate3d(${processShift}px, 0, 0)` }}
          >
            <div className="process-intro-block">
              <div className="label">THE PROCESS</div>
              <h2 className="display process-intro-title">
                FOUR MOVES. NO THEATRE.
              </h2>
            </div>

            {PROCESS_STEPS.map((step) => (
              <article key={step.num} className="glass sheen process-card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span className="mono" style={{ color: 'var(--ink-3)' }}>
                    {step.num} / 04
                  </span>
                  <span className="label">{step.weeks}</span>
                </div>

                <div className="display process-roman">{step.roman}</div>

                <div>
                  <h3 className="display process-step-title">{step.title}</h3>
                  <p className="hero-lead" style={{ margin: 0 }}>
                    {step.description}
                  </p>
                </div>
              </article>
            ))}
          </div>

          <div className="bottom-dots" role="tablist" aria-label="Process steps">
            {PROCESS_STEPS.map((step, idx) => (
              <button
                key={step.num}
                type="button"
                className={`dash-btn ${
                  activeProcessIdx === idx ? 'is-on' : ''
                }`}
                onClick={() => scrollToRatio(0.715 + idx * 0.036)}
                aria-label={`Step ${step.roman}: ${step.title}`}
              />
            ))}
          </div>
        </section>

        {/* CHAPTER 6: CONTACT */}
        <section
          className={`chapter-pane ${
            scrollState.chapter === 'contact' ? 'is-active' : 'is-hidden'
          }`}
          aria-label="Contact"
        >
          <form className="glass sheen contact-card" onSubmit={handleSubmit}>
            <div className="label">BEGIN</div>
            <h2 className="display contact-title">
              BRING US SOMETHING WORTH RAISING.
            </h2>
            <p className="hero-lead" style={{ margin: '0 0 8px' }}>
              Tell us what you are making and when it has to stand. We answer
              within two working days.
            </p>

            <div className="form-grid">
              <div>
                <label className="label field-label" htmlFor="aureole-name">
                  YOUR NAME
                </label>
                <input
                  id="aureole-name"
                  className="glass-input"
                  value={formName}
                  onChange={(e) => {
                    setFormSent(false);
                    setFormName(e.target.value);
                  }}
                  placeholder="Alex Mercer"
                />
              </div>

              <div>
                <label className="label field-label" htmlFor="aureole-email">
                  EMAIL
                </label>
                <input
                  id="aureole-email"
                  type="email"
                  className="glass-input"
                  value={formEmail}
                  onChange={(e) => {
                    setFormSent(false);
                    setFormEmail(e.target.value);
                  }}
                  placeholder="alex@studio.com"
                />
              </div>

              <div className="field-full">
                <label className="label field-label" htmlFor="aureole-brief">
                  WHAT ARE YOU MAKING?
                </label>
                <textarea
                  id="aureole-brief"
                  className="glass-textarea"
                  value={formBrief}
                  onChange={(e) => {
                    setFormSent(false);
                    setFormBrief(e.target.value);
                  }}
                  placeholder="Identity, launch film, real-time 3D experience..."
                />
              </div>

              <div className="field-full">
                <div className="label field-label">BUDGET</div>
                <div className="budget-pills" role="radiogroup" aria-label="Budget">
                  {(['Under $25k', '$25k to $75k', '$75k and up'] as const).map(
                    (tier) => (
                      <button
                        key={tier}
                        type="button"
                        role="radio"
                        aria-checked={budget === tier}
                        className={`budget-pill ${
                          budget === tier ? 'is-on' : ''
                        }`}
                        onClick={() => setBudget(tier)}
                      >
                        {tier}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="form-submit-row">
              <button type="submit" className="cta-pill">
                <span>{formSent ? 'SENT TO THE SKY' : 'SEND IT UP'}</span>
                <span>↑</span>
              </button>
              <span className="hero-lead" style={{ margin: 0, fontSize: 13 }}>
                Or write to{' '}
                <a
                  href="mailto:hello@example.com"
                  style={{ color: 'var(--ink)', textDecoration: 'underline' }}
                >
                  hello@example.com
                </a>
              </span>
            </div>

            <p
              className="hero-lead"
              style={{
                margin: '14px 0 0',
                fontSize: 12,
                color: formSent ? 'var(--warm)' : 'var(--ink-3)',
              }}
            >
              {formSent
                ? 'Signal received — halo flared. (Concept demo: no external data is transmitted.)'
                : 'This is a concept site. The form sends nothing.'}
            </p>
          </form>
        </section>

        {/* CHAPTER 7: FOOTER */}
        <section
          className={`chapter-pane ${
            scrollState.chapter === 'footer' ? 'is-active' : 'is-hidden'
          }`}
          aria-label="Footer"
        >
          <div className="footer-top-left">
            <h2 className="display footer-tagline">
              WE MAKE THINGS PEOPLE LOOK UP AT.
            </h2>
          </div>

          <div className="glass sheen footer-meta-card">
            <div className="footer-links">
              <a
                href="#instagram"
                onClick={(e) => {
                  e.preventDefault();
                  stageRef.current?.triggerRingPulse();
                }}
              >
                Instagram
              </a>
              <a
                href="#vimeo"
                onClick={(e) => {
                  e.preventDefault();
                  stageRef.current?.triggerRingPulse();
                }}
              >
                Vimeo
              </a>
              <a href="mailto:hello@example.com">hello@example.com</a>
            </div>
            <div
              style={{
                marginTop: 18,
                paddingTop: 16,
                borderTop: '1px solid var(--line)',
                fontSize: 12.5,
                lineHeight: 1.55,
                color: 'var(--ink-3)',
              }}
            >
              AUREOLE is a concept studio. Every client, project and name on
              this page is invented.
            </div>
          </div>

          <div className="footer-mid-row">
            <span className="mono" style={{ color: 'var(--ink-2)' }}>
              © 2026 AUREOLE
            </span>
            <button
              type="button"
              className="circle-btn"
              onClick={() => handleNavigate('top')}
              aria-label="Back to top"
            >
              ↑
            </button>
          </div>
        </section>
      </div>

      {/* Virtual Scroll Container driving Lenis & chapter progression */}
      <main id="main" className="scroll-track" />
    </div>
  );
}

export default App;
