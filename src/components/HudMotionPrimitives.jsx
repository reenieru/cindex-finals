import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useVelocity,
} from 'framer-motion';

const CIPHER_GLYPHS = ['#', '0', '1', 'X', '/'];

function pickGlyph(seed) {
  return CIPHER_GLYPHS[seed % CIPHER_GLYPHS.length];
}

/**
 * Glowing rectangular block cursor (█) with mechanical step-blink cadence.
 */
export function BlockCursor({ active = true, tone = 'red', className = '' }) {
  const shouldReduceMotion = useReducedMotion();
  if (!active) return null;

  const toneClass = tone === 'dark' ? 'hud-block-cursor-dark' : '';
  const reducedStyle = shouldReduceMotion ? 'opacity-90' : '';

  return (
    <span
      aria-hidden="true"
      className={`hud-block-cursor ${toneClass} ${reducedStyle} ${className}`}
    />
  );
}

/**
 * Cipher / Scramble Decode:
 * Characters flicker through (#, 0, 1, X, /) for ~150ms before snapping left-to-right into real text.
 */
export function CipherDecode({
  text,
  active = true,
  durationMs = 520,
  scrambleWindowMs = 150,
  delayMs = 0,
  showCursor = true,
  hideCursorOnComplete = false,
  cursorTone = 'red',
  className = '',
  onComplete,
}) {
  const rawText = String(text ?? '');
  const shouldReduceMotion = useReducedMotion();
  const [rendered, setRendered] = useState(rawText);
  const [isDecoding, setIsDecoding] = useState(false);
  const [isComplete, setIsComplete] = useState(!active || shouldReduceMotion);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!active) return undefined;

    if (shouldReduceMotion || rawText.length === 0) {
      setRendered(rawText);
      setIsDecoding(false);
      setIsComplete(true);
      return undefined;
    }

    let frameId;
    let delayTimer;
    let cancelled = false;
    let lastTick = -1;

    setIsComplete(false);

    const startSequence = () => {
      if (cancelled) return;
      setIsDecoding(true);
      const startTime = performance.now();
      const totalChars = rawText.length;
      const effectiveDuration = Math.max(durationMs, scrambleWindowMs + 60);
      const spread = effectiveDuration - scrambleWindowMs;

      const step = (now) => {
        if (cancelled) return;
        const elapsed = now - startTime;
        const tick = Math.floor(elapsed / 36);

        if (tick !== lastTick || elapsed >= effectiveDuration) {
          lastTick = tick;
          let out = '';

          for (let i = 0; i < totalChars; i += 1) {
            const ch = rawText[i];
            if (ch === ' ' || ch === '·' || ch === ':') {
              out += ch;
              continue;
            }
            const lockAt =
              scrambleWindowMs + (totalChars > 1 ? (i / (totalChars - 1)) * spread : 0);

            if (elapsed >= lockAt) {
              out += ch;
            } else {
              out += pickGlyph(tick * 7 + i * 3);
            }
          }

          setRendered(out);
        }

        if (elapsed < effectiveDuration) {
          frameId = requestAnimationFrame(step);
        } else {
          setRendered(rawText);
          setIsDecoding(false);
          setIsComplete(true);
          onCompleteRef.current?.();
        }
      };

      frameId = requestAnimationFrame(step);
    };

    if (delayMs > 0) {
      delayTimer = window.setTimeout(startSequence, delayMs);
    } else {
      startSequence();
    }

    return () => {
      cancelled = true;
      if (delayTimer) window.clearTimeout(delayTimer);
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [rawText, active, durationMs, scrambleWindowMs, delayMs, shouldReduceMotion]);

  const cursorVisible =
    showCursor && (isDecoding || (!hideCursorOnComplete && isComplete));

  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`}>
      <span>{active ? rendered : rawText}</span>
      {cursorVisible && <BlockCursor active tone={cursorTone} />}
    </span>
  );
}

/**
 * Telemetry Progress Bar:
 * Razor-thin progress line along the top edge of a card synced to typing/decode duration.
 */
export function TelemetryProgressBar({
  active = true,
  durationMs = 520,
  delayMs = 0,
  tone = 'red',
  className = '',
}) {
  const shouldReduceMotion = useReducedMotion();
  if (!active) return null;

  const barColor =
    tone === 'dark'
      ? 'bg-[#0A0A0C] shadow-[0_0_6px_rgba(10,10,12,0.35)]'
      : 'bg-[#E10600] shadow-[0_0_8px_rgba(225,6,0,0.7)]';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute top-0 left-0 right-0 h-[2px] z-30 overflow-hidden bg-white/10 ${className}`}
    >
      <motion.div
        initial={shouldReduceMotion ? { scaleX: 1 } : { scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{
          duration: shouldReduceMotion ? 0 : durationMs / 1000,
          delay: shouldReduceMotion ? 0 : delayMs / 1000,
          ease: [0.22, 1, 0.36, 1],
        }}
        className={`h-full w-full origin-left ${barColor}`}
      />
    </div>
  );
}

/**
 * HUD Corner Brackets & Scanline Sweep:
 * Four thin corner brackets (┌ ┐ └ ┘) snap inward while a faint horizontal laser line sweeps top-to-bottom once.
 */
export function HudCornerBracketsSweep({
  active = true,
  delay = 0,
  tone = 'red',
  insetClass = 'inset-2',
  className = '',
}) {
  const shouldReduceMotion = useReducedMotion();
  if (!active) return null;

  const bracketColor =
    tone === 'light' ? 'border-[#0A0A0C]/55' : 'border-[#E10600]/80';
  const secondaryBracketColor =
    tone === 'light' ? 'border-[#E10600]/85' : 'border-white/75';
  const laserColor =
    tone === 'light'
      ? 'from-transparent via-[#E10600]/45 to-transparent'
      : 'from-transparent via-[#E10600]/70 to-transparent';

  if (shouldReduceMotion) {
    return (
      <div aria-hidden="true" className={`pointer-events-none absolute ${insetClass} z-20 ${className}`}>
        <span className={`absolute top-0 left-0 w-3 h-3 border-t border-l ${bracketColor}`} />
        <span className={`absolute top-0 right-0 w-3 h-3 border-t border-r ${secondaryBracketColor}`} />
        <span className={`absolute bottom-0 left-0 w-3 h-3 border-b border-l ${secondaryBracketColor}`} />
        <span className={`absolute bottom-0 right-0 w-3 h-3 border-b border-r ${bracketColor}`} />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 z-20 overflow-hidden ${className}`}>
      {/* Four thin corner brackets snapping inward */}
      <div className={`absolute ${insetClass}`}>
        <motion.span
          initial={{ opacity: 0, x: -8, y: -8 }}
          animate={{ opacity: 0.9, x: 0, y: 0 }}
          transition={{ duration: 0.32, delay, ease: [0.16, 1, 0.3, 1] }}
          className={`absolute top-0 left-0 w-3 h-3 border-t border-l ${bracketColor}`}
        />
        <motion.span
          initial={{ opacity: 0, x: 8, y: -8 }}
          animate={{ opacity: 0.9, x: 0, y: 0 }}
          transition={{ duration: 0.32, delay, ease: [0.16, 1, 0.3, 1] }}
          className={`absolute top-0 right-0 w-3 h-3 border-t border-r ${secondaryBracketColor}`}
        />
        <motion.span
          initial={{ opacity: 0, x: -8, y: 8 }}
          animate={{ opacity: 0.9, x: 0, y: 0 }}
          transition={{ duration: 0.32, delay, ease: [0.16, 1, 0.3, 1] }}
          className={`absolute bottom-0 left-0 w-3 h-3 border-b border-l ${secondaryBracketColor}`}
        />
        <motion.span
          initial={{ opacity: 0, x: 8, y: 8 }}
          animate={{ opacity: 0.9, x: 0, y: 0 }}
          transition={{ duration: 0.32, delay, ease: [0.16, 1, 0.3, 1] }}
          className={`absolute bottom-0 right-0 w-3 h-3 border-b border-r ${bracketColor}`}
        />
      </div>

      {/* Faint horizontal laser line sweeping top-to-bottom once */}
      <motion.div
        initial={{ top: '0%', opacity: 0 }}
        animate={{ top: ['0%', '100%'], opacity: [0, 0.95, 0.85, 0] }}
        transition={{ duration: 0.56, delay, ease: [0.22, 1, 0.36, 1] }}
        className={`absolute inset-x-0 h-[1.5px] bg-gradient-to-r ${laserColor} shadow-[0_0_10px_rgba(225,6,0,0.45)]`}
      />
    </div>
  );
}

/**
 * Masked Title Reveal:
 * Words slice upward out of an overflow-hidden baseline mask for editorial motion-site typography.
 */
export function MaskedTitleReveal({
  text,
  delay = 0,
  stagger = 0.045,
  className = '',
}) {
  const shouldReduceMotion = useReducedMotion();
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);

  if (shouldReduceMotion || words.length === 0) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={`inline-flex flex-wrap gap-x-[0.28em] gap-y-[0.06em] ${className}`}>
      {words.map((word, index) => (
        <span key={`${word}-${index}`} className="inline-block overflow-hidden align-bottom pb-[0.06em] -mb-[0.06em]">
          <motion.span
            initial={{ y: '115%', opacity: 0, rotate: 1.5 }}
            animate={{ y: '0%', opacity: 1, rotate: 0 }}
            transition={{
              duration: 0.55,
              delay: delay + index * stagger,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="inline-block will-change-transform"
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/**
 * Kinetic Prism / Glitch-Slice Title:
 * Diagonal slanted prism streaks + stepped horizontal displacement slices strictly in Red, Black, and White.
 */
export function KineticPrismTitle({
  text,
  delay = 0.04,
  glow = false,
  className = '',
}) {
  const shouldReduceMotion = useReducedMotion();
  const rawText = String(text ?? '').trim();
  const words = rawText.split(/\s+/).filter(Boolean);

  if (words.length === 0) return null;

  const renderWordLayout = (wordKeyPrefix) => (
    <span className="inline-flex flex-wrap gap-x-[0.28em] gap-y-[0.06em]">
      {words.map((word, index) => (
        <span
          key={`${wordKeyPrefix}-${word}-${index}`}
          className="inline-block align-bottom pb-[0.06em] -mb-[0.06em]"
        >
          {word}
        </span>
      ))}
    </span>
  );

  return (
    <span className={`relative inline-block ${className}`}>
      {/* Diagonal razor prism streaks shooting behind letterforms */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-x-6 -inset-y-5 overflow-visible select-none ${
          shouldReduceMotion ? '' : 'hud-prism-streak-flicker'
        }`}
      >
        {/* Horizontal speed-cut ribbon */}
        <motion.span
          initial={shouldReduceMotion ? { opacity: 0.75 } : { opacity: 0, scaleX: 0 }}
          animate={{ opacity: 0.85, scaleX: 1 }}
          transition={{ duration: 0.48, delay, ease: [0.16, 1, 0.3, 1] }}
          className="absolute left-[-4%] right-[8%] top-[18%] h-[36%] origin-left bg-[linear-gradient(90deg,rgba(225,6,0,0.34)_0%,rgba(255,255,255,0.14)_38%,rgba(10,10,12,0.22)_72%,transparent_100%)]"
        />

        {/* Slanted red & white diagonal shafts */}
        <motion.span
          initial={shouldReduceMotion ? { opacity: 0.9 } : { opacity: 0, x: -18, y: 12 }}
          animate={{ opacity: 0.95, x: 0, y: 0 }}
          transition={{ duration: 0.45, delay: delay + 0.05, ease: [0.16, 1, 0.3, 1] }}
          className="absolute left-[18%] -top-4 bottom-[-14px] w-2.5 -skew-x-[34deg] bg-[linear-gradient(180deg,rgba(255,255,255,0.85)_0%,rgba(225,6,0,0.75)_45%,transparent_100%)] blur-[0.4px]"
        />
        <motion.span
          initial={shouldReduceMotion ? { opacity: 0.75 } : { opacity: 0, x: -12, y: 10 }}
          animate={{ opacity: 0.78, x: 0, y: 0 }}
          transition={{ duration: 0.5, delay: delay + 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="absolute left-[22%] -top-5 bottom-[-10px] w-6 -skew-x-[34deg] bg-[linear-gradient(180deg,transparent_0%,rgba(225,6,0,0.42)_48%,rgba(10,10,12,0.4)_100%)]"
        />
        <motion.span
          initial={shouldReduceMotion ? { opacity: 0.85 } : { opacity: 0, x: 18, y: -12 }}
          animate={{ opacity: 0.9, x: 0, y: 0 }}
          transition={{ duration: 0.48, delay: delay + 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="absolute left-[58%] -top-5 bottom-[-12px] w-2 -skew-x-[34deg] bg-[linear-gradient(180deg,rgba(255,255,255,0.9)_0%,rgba(225,6,0,0.7)_52%,transparent_100%)]"
        />
        <motion.span
          initial={shouldReduceMotion ? { opacity: 0.7 } : { opacity: 0, x: 14, y: -10 }}
          animate={{ opacity: 0.75, x: 0, y: 0 }}
          transition={{ duration: 0.52, delay: delay + 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="absolute left-[63%] -top-3 bottom-[-16px] w-8 -skew-x-[34deg] bg-[linear-gradient(180deg,rgba(225,6,0,0.34)_0%,rgba(255,255,255,0.14)_50%,transparent_100%)]"
        />
        <motion.span
          initial={shouldReduceMotion ? { opacity: 0.65 } : { opacity: 0, x: 10, y: -8 }}
          animate={{ opacity: 0.7, x: 0, y: 0 }}
          transition={{ duration: 0.5, delay: delay + 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="hidden sm:block absolute left-[82%] -top-2 bottom-[-8px] w-1.5 -skew-x-[34deg] bg-[linear-gradient(180deg,rgba(255,255,255,0.75)_0%,rgba(225,6,0,0.55)_65%,transparent_100%)]"
        />
      </span>

      {/* Hard black/obsidian depth shadow cut */}
      <span
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 text-[#0A0A0C] translate-x-[4px] translate-y-[3px] -skew-x-[6deg] opacity-90"
      >
        {renderWordLayout('shadow')}
      </span>

      {/* Stepped crimson glitch-slice upper band */}
      <span
        aria-hidden="true"
        className={`pointer-events-none select-none absolute inset-0 text-[#E10600] drop-shadow-[0_0_12px_rgba(225,6,0,0.65)] ${
          shouldReduceMotion ? '-translate-x-[3px] -skew-x-[6deg] opacity-80' : 'hud-prism-slice-red-top opacity-95'
        }`}
      >
        {renderWordLayout('red-top')}
      </span>

      {/* Stepped bright white / silver shear middle band */}
      <span
        aria-hidden="true"
        className={`pointer-events-none select-none absolute inset-0 text-[#E4E4E7] drop-shadow-[2px_0_0_rgba(10,10,12,0.95)] ${
          shouldReduceMotion ? 'translate-x-[3px] -skew-x-[6deg] opacity-60' : 'hud-prism-slice-white-mid opacity-90'
        }`}
      >
        {renderWordLayout('white-mid')}
      </span>

      {/* Stepped crimson glitch-slice lower band */}
      <span
        aria-hidden="true"
        className={`pointer-events-none select-none absolute inset-0 text-[#E10600] drop-shadow-[0_0_10px_rgba(225,6,0,0.6)] ${
          shouldReduceMotion ? '-translate-x-[4px] translate-y-[1px] -skew-x-[8deg] opacity-75' : 'hud-prism-slice-red-bot opacity-90'
        }`}
      >
        {renderWordLayout('red-bot')}
      </span>

      {/* Ambient white + crimson letterform glow aura */}
      {glow && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 -skew-x-[6deg] text-[#E10600] opacity-55 blur-[18px]"
          >
            {renderWordLayout('glow-red')}
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 -skew-x-[6deg] text-white opacity-55 blur-[9px]"
          >
            {renderWordLayout('glow-white')}
          </span>
        </>
      )}

      {/* Crisp primary white letterforms with burst micro-glitch */}
      <span
        className={`relative z-10 inline-block -skew-x-[6deg] text-white ${
          glow ? 'hud-hero-title-glow' : 'drop-shadow-[0_8px_24px_rgba(0,0,0,0.75)]'
        } ${shouldReduceMotion ? '' : 'hud-prism-main-glitch'}`}
      >
        <MaskedTitleReveal text={rawText} delay={delay} />
      </span>
    </span>
  );
}

/**
 * Velocity-reactive infinite marquee ribbon for cinematic section transitions.
 */
export function VelocityMarquee({
  items = [],
  baseSpeed = 28,
  className = '',
}) {
  const shouldReduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 45,
    stiffness: 320,
  });

  const xPercent = useMotionValue(0);
  const directionFactor = useRef(-1);

  useAnimationFrame((_, delta) => {
    if (shouldReduceMotion) return;
    const clampedDelta = Math.min(delta, 48) / 1000;
    const velocity = smoothVelocity.get();

    if (velocity < -25) {
      directionFactor.current = 1;
    } else if (velocity > 25) {
      directionFactor.current = -1;
    }

    const boost = Math.min(Math.abs(velocity) / 450, 2.8);
    const step = directionFactor.current * (baseSpeed * 0.14 * (1 + boost)) * clampedDelta;
    let next = xPercent.get() + step;

    if (next <= -50) next += 50;
    if (next > 0) next -= 50;

    xPercent.set(next);
  });

  const cleanItems = items.filter((item) => typeof item === 'string' && item.trim() !== '');
  const ribbonItems =
    cleanItems.length > 0 ? cleanItems : ['CINDEX', 'CINEMA ARCHIVE', 'CURATED CATALOG'];

  const repeatedGroup = Array.from({ length: Math.max(4, Math.ceil(10 / ribbonItems.length)) })
    .flatMap(() => ribbonItems);

  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden select-none border-y border-white/10 bg-[#0A0A0C] py-3.5 ${className}`}
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-28 z-10 bg-gradient-to-r from-[#0A0A0C] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-28 z-10 bg-gradient-to-l from-[#0A0A0C] to-transparent" />
      <div className="flex w-max">
        <MarqueeTrack xPercent={xPercent} shouldReduceMotion={shouldReduceMotion}>
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center shrink-0">
              {repeatedGroup.map((label, idx) => (
                <div
                  key={`${copy}-${idx}-${label}`}
                  className="flex items-center gap-6 px-6 shrink-0"
                >
                  <span className="font-display text-[11px] sm:text-xs tracking-[0.26em] uppercase text-white/75 whitespace-nowrap">
                    {label}
                  </span>
                  <span className="w-1.5 h-1.5 rotate-45 bg-[#E10600] shrink-0" />
                </div>
              ))}
            </div>
          ))}
        </MarqueeTrack>
      </div>
    </div>
  );
}

function MarqueeTrack({ xPercent, shouldReduceMotion, children }) {
  const trackRef = useRef(null);

  useAnimationFrame(() => {
    if (shouldReduceMotion || !trackRef.current) return;
    trackRef.current.style.transform = `translate3d(${xPercent.get()}%, 0, 0)`;
  });

  return (
    <div ref={trackRef} className="flex items-center will-change-transform">
      {children}
    </div>
  );
}

