import { useEffect, useRef, useState, type PointerEvent, type TouchEvent } from 'react';
import { ArrowDown, Pause, Play } from 'lucide-react';
import { BRAND_INFO, HERO_COLORWAYS } from '../data/products';

const CYCLE_MS = 4400;

// Pure CSS drifting dust motes (deterministic positions, zero canvas)
const DUST_MOTES = [
  { left: '12%', top: '76%', size: 4, dur: '11s', delay: '0s' },
  { left: '22%', top: '62%', size: 3, dur: '14s', delay: '-3s' },
  { left: '31%', top: '80%', size: 5, dur: '13s', delay: '-6s' },
  { left: '42%', top: '68%', size: 3, dur: '10s', delay: '-2s' },
  { left: '58%', top: '74%', size: 4, dur: '12s', delay: '-5s' },
  { left: '68%', top: '64%', size: 3, dur: '15s', delay: '-8s' },
  { left: '77%', top: '78%', size: 4, dur: '11.5s', delay: '-1s' },
  { left: '86%', top: '70%', size: 3, dur: '13.5s', delay: '-4s' },
  { left: '17%', top: '52%', size: 2.5, dur: '16s', delay: '-7s' },
  { left: '82%', top: '54%', size: 2.5, dur: '14.5s', delay: '-9s' },
];

interface HeroPhotoShowcaseProps {
  onExploreClick: () => void;
}

export function HeroPhotoShowcase({ onExploreClick }: HeroPhotoShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [captionIndex, setCaptionIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [cycleTick, setCycleTick] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Desktop pointer X/Y parallax offset (px)
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  // Touch swipe state for snapping between colorways
  const touchStartXRef = useRef<number | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const isSwipingRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Auto-cycle every 4.4s (pauses when tab hidden, paused manually, or reduced motion)
  useEffect(() => {
    if (isPaused || prefersReducedMotion) return;
    let id = 0;

    const startTimer = () => {
      window.clearInterval(id);
      if (document.hidden) return;
      id = window.setInterval(() => {
        setActiveIndex((prev) => (prev + 1) % HERO_COLORWAYS.length);
        setCycleTick((t) => t + 1);
      }, CYCLE_MS);
    };

    startTimer();
    const onVis = () => {
      if (document.hidden) {
        window.clearInterval(id);
      } else {
        startTimer();
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [isPaused, prefersReducedMotion]);

  // 120ms staggered DOM caption swap
  useEffect(() => {
    const t = window.setTimeout(() => {
      setCaptionIndex(activeIndex);
    }, 120);
    return () => window.clearTimeout(t);
  }, [activeIndex]);

  const handleSelectColorway = (idx: number) => {
    if (idx === activeIndex) return;
    setActiveIndex(idx);
    setCycleTick((t) => t + 1);
  };

  const handlePointerMove = (e: PointerEvent<HTMLElement>) => {
    if (prefersReducedMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setParallax({
      x: Math.max(-1, Math.min(1, nx)) * -12,
      y: Math.max(-1, Math.min(1, ny)) * -8,
    });
  };

  const handlePointerLeave = () => {
    setParallax({ x: 0, y: 0 });
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0].clientX;
    isSwipingRef.current = true;
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null) return;
    const dx = e.touches[0].clientX - touchStartXRef.current;
    // Soft resistance edge dampening
    setSwipeOffset(Math.max(-96, Math.min(96, dx * 0.65)));
  };

  const handleTouchEnd = () => {
    if (touchStartXRef.current !== null) {
      if (swipeOffset < -34) {
        handleSelectColorway((activeIndex + 1) % HERO_COLORWAYS.length);
      } else if (swipeOffset > 34) {
        handleSelectColorway((activeIndex - 1 + HERO_COLORWAYS.length) % HERO_COLORWAYS.length);
      }
    }
    isSwipingRef.current = false;
    touchStartXRef.current = null;
    setSwipeOffset(0);
  };

  const activeColorway = HERO_COLORWAYS[activeIndex];
  const captionColorway = HERO_COLORWAYS[captionIndex];

  return (
    <section
      id="hero"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative w-full h-[100svh] min-h-[600px] max-h-[980px] studio-hero-bg overflow-hidden flex flex-col justify-between select-none"
      aria-label="Soul Clothing featured collection showcase"
    >
      {/* Horizon hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[70%] h-px bg-gradient-to-r from-transparent via-[#c7cdd5]/75 to-transparent z-[1]"
      />

      {/* Concentric hairline floor rings (pure CSS) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[70%] -translate-x-1/2 -translate-y-1/2 z-[1] flex items-center justify-center"
      >
        <div
          className="w-[300px] sm:w-[440px] h-[72px] sm:h-[96px] rounded-[100%] border transition-colors duration-700"
          style={{ borderColor: activeColorway.ringTint }}
        />
        <div
          className="absolute w-[420px] sm:w-[620px] h-[102px] sm:h-[138px] rounded-[100%] border opacity-55 transition-colors duration-700"
          style={{ borderColor: activeColorway.ringTint }}
        />
      </div>

      {/* Pure CSS drifting dust motes */}
      {!prefersReducedMotion && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
          {DUST_MOTES.map((mote, idx) => (
            <span
              key={idx}
              className="absolute rounded-full bg-[#6d737c]/40 animate-dust"
              style={{
                left: mote.left,
                top: mote.top,
                width: `${mote.size}px`,
                height: `${mote.size}px`,
                ['--dust-dur' as string]: mote.dur,
                ['--dust-delay' as string]: mote.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* Top minimal hero typography overlay */}
      <div className="relative z-10 pointer-events-none pt-7 sm:pt-9 px-5 sm:px-8 flex flex-col items-center text-center">
        <h1
          style={{ fontFamily: 'var(--font-display)' }}
          className="text-[clamp(2.75rem,7.5vw,5.3rem)] font-bold tracking-[0.06em] leading-[0.94] text-[#111315] text-balance"
        >
          {BRAND_INFO.name}
        </h1>
        <p className="mt-2 text-sm sm:text-base font-medium tracking-[0.1em] text-[#4c5158]">
          {BRAND_INFO.tagline}
        </p>
      </div>

      {/* Center real photograph showcase stage (zero 3D / zero WebGL / zero canvas) */}
      <div
        className="relative z-[5] flex-1 flex flex-col items-center justify-center px-4 py-2 touch-pan-y"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Parallax & swipe wrapper */}
        <div
          className="relative w-full max-w-[330px] sm:max-w-[400px] lg:max-w-[430px] h-[44svh] min-h-[290px] max-h-[490px] flex items-center justify-center"
          style={{
            transform: prefersReducedMotion
              ? undefined
              : `translate3d(${parallax.x + swipeOffset}px, ${parallax.y}px, 0)`,
            transition: isSwipingRef.current
              ? 'none'
              : 'transform 360ms cubic-bezier(0.2, 0.8, 0.2, 1)',
          }}
        >
          {/* Gentle vertical float wrapper */}
          <div
            className={`relative w-full h-full flex items-center justify-center ${
              prefersReducedMotion ? '' : 'animate-hero-float'
            }`}
          >
            {HERO_COLORWAYS.map((cw, idx) => {
              const isActive = idx === activeIndex;
              return (
                <div
                  key={cw.id}
                  aria-hidden={!isActive}
                  className={`absolute inset-0 flex items-center justify-center transition-all duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] ${
                    isActive
                      ? 'opacity-100 scale-100 z-[2]'
                      : 'opacity-0 scale-[0.95] pointer-events-none z-[1]'
                  }`}
                >
                  <img
                    src={cw.image}
                    srcSet={`${cw.image520} 520w, ${cw.image} ${cw.width}w`}
                    sizes="(max-width: 640px) 82vw, 430px"
                    width={cw.width}
                    height={cw.height}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding={idx === 0 ? 'sync' : 'async'}
                    fetchPriority={idx === 0 ? 'high' : 'low'}
                    alt={cw.alt}
                    className={`max-h-full max-w-full w-auto h-auto object-contain drop-shadow-[0_18px_28px_rgba(17,19,21,0.14)] ${
                      isActive && !prefersReducedMotion ? 'animate-hero-breath' : ''
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Soft multi-stop radial contact shadow grounded beneath garment */}
        <div
          aria-hidden="true"
          className="hero-contact-shadow w-[220px] sm:w-[300px] h-[24px] sm:h-[30px] -mt-2 sm:-mt-3 transition-transform duration-500"
          style={{
            transform: `translate3d(${(parallax.x + swipeOffset) * 0.45}px, 0, 0)`,
          }}
        />
      </div>

      {/* Subtle studio vignette + 2.6% grain overlay scoped strictly to hero */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[3] studio-hero-vignette" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[4] studio-hero-grain" />

      {/* Bottom minimalist CTA & single-row colorway sequence dock */}
      <div className="relative z-10 pointer-events-none pb-6 sm:pb-8 px-4 sm:px-8 flex flex-col items-center gap-4">
        <div className="pointer-events-auto flex flex-col items-center gap-3">
          <div
            key={captionIndex}
            className="text-xs text-[#4c5158] tracking-[0.02em] flex items-center gap-2 animate-caption-swap"
            aria-live="polite"
          >
            <span className="font-semibold text-[#111315]">{captionColorway.name}</span>
            <span aria-hidden="true">·</span>
            <span>{captionColorway.subtitle}</span>
          </div>

          <button
            type="button"
            onClick={onExploreClick}
            className="inline-flex items-center gap-2.5 bg-[#111315] hover:bg-[#262a30] text-white text-sm font-medium px-7 py-3 rounded-full transition-all duration-200 active:scale-[0.98] cursor-pointer shadow-[0_8px_24px_rgba(17,19,21,0.14)] whitespace-nowrap"
          >
            <span>Explore Collection</span>
            <ArrowDown className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Sequential colorway switcher dock with animated 4.4s progress ring */}
        <div className="pointer-events-auto flex items-center gap-1 bg-white/95 border border-[#dfe2e6] rounded-full px-1.5 py-1.5 shadow-[0_4px_18px_rgba(17,19,21,0.06)]">
          {HERO_COLORWAYS.map((cw, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={cw.id}
                type="button"
                onClick={() => handleSelectColorway(idx)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#111315] text-white'
                    : 'text-[#4c5158] hover:text-[#111315] hover:bg-[#f2f4f6]'
                }`}
                aria-label={`Show ${cw.name} T-shirt photo`}
                aria-pressed={active}
              >
                <span className="relative w-5 h-5 flex items-center justify-center shrink-0">
                  {active && !isPaused && !prefersReducedMotion && (
                    <svg
                      key={cycleTick}
                      viewBox="0 0 24 24"
                      className="absolute inset-0 w-5 h-5 -rotate-90"
                      aria-hidden="true"
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="10"
                        fill="none"
                        stroke="rgba(255,255,255,0.22)"
                        strokeWidth="1.6"
                      />
                      <circle
                        cx="12"
                        cy="12"
                        r="10"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="1.6"
                        strokeDasharray="62.83"
                        className="animate-ring-sweep"
                      />
                    </svg>
                  )}
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/20"
                    style={{ backgroundColor: cw.swatchHex }}
                  />
                </span>
                <span className="hidden sm:inline">{cw.name}</span>
                <span className="sm:hidden">{cw.name.split(' ')[0]}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            className="p-2 rounded-full text-[#4c5158] hover:text-[#111315] hover:bg-[#f2f4f6] transition-colors cursor-pointer"
            aria-label={isPaused ? 'Resume sequence' : 'Pause sequence'}
            title={isPaused ? 'Resume sequence' : 'Pause sequence'}
          >
            {isPaused ? <Play className="w-3.5 h-3.5" aria-hidden="true" /> : <Pause className="w-3.5 h-3.5" aria-hidden="true" />}
          </button>
        </div>

        <p className="text-[11px] text-[#6d737c] tracking-[0.02em] sm:hidden">
          Swipe to switch colorways
        </p>
      </div>
    </section>
  );
}
