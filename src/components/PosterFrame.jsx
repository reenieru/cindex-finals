import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Film } from 'lucide-react';

const TILT_SPRING = { stiffness: 260, damping: 22, mass: 0.55 };

// 10-piece exact non-overlapping tessellation of [0..100] x [0..100] around an off-center impact core
const POSTER_SHARDS = [
  {
    id: 'tl-wing',
    clip: 'polygon(0% 0%, 28% 0%, 38% 38%, 0% 26%)',
    tx: -24,
    ty: -28,
    rot: -10,
    scale: 1.02,
    delay: 0.01,
    glitchGhost: 'red',
  },
  {
    id: 'top-wedge',
    clip: 'polygon(28% 0%, 64% 0%, 58% 35%, 38% 38%)',
    tx: -4,
    ty: -36,
    rot: 5,
    scale: 1.03,
    delay: 0,
    glitchGhost: 'white',
  },
  {
    id: 'tr-wing',
    clip: 'polygon(64% 0%, 100% 0%, 100% 32%, 58% 35%)',
    tx: 28,
    ty: -26,
    rot: 13,
    scale: 1.02,
    delay: 0.02,
    glitchGhost: 'red',
  },
  {
    id: 'mr-wedge',
    clip: 'polygon(58% 35%, 100% 32%, 100% 68%, 61% 54%)',
    tx: 34,
    ty: -4,
    rot: 8,
    scale: 0.99,
    delay: 0.015,
    glitchGhost: 'white',
  },
  {
    id: 'br-wing',
    clip: 'polygon(61% 54%, 100% 68%, 100% 100%, 72% 100%, 54% 64%)',
    tx: 26,
    ty: 30,
    rot: -11,
    scale: 1.02,
    delay: 0.025,
    glitchGhost: 'red',
  },
  {
    id: 'bot-wedge',
    clip: 'polygon(36% 61%, 54% 64%, 72% 100%, 30% 100%)',
    tx: 6,
    ty: 34,
    rot: -6,
    scale: 1.01,
    delay: 0.01,
    glitchGhost: 'white',
  },
  {
    id: 'bl-wing',
    clip: 'polygon(0% 66%, 36% 61%, 30% 100%, 0% 100%)',
    tx: -30,
    ty: 26,
    rot: 12,
    scale: 1.02,
    delay: 0.02,
    glitchGhost: 'red',
  },
  {
    id: 'ml-wedge',
    clip: 'polygon(0% 26%, 38% 38%, 36% 61%, 0% 66%)',
    tx: -34,
    ty: 4,
    rot: -8,
    scale: 0.99,
    delay: 0.005,
    glitchGhost: 'white',
  },
  {
    id: 'core-ul',
    clip: 'polygon(38% 38%, 58% 35%, 36% 61%)',
    tx: -14,
    ty: -12,
    rot: -18,
    scale: 0.88,
    delay: 0,
    glitchGhost: 'red',
  },
  {
    id: 'core-lr',
    clip: 'polygon(58% 35%, 61% 54%, 54% 64%, 36% 61%)',
    tx: 16,
    ty: 14,
    rot: 16,
    scale: 0.86,
    delay: 0.015,
    glitchGhost: 'white',
  },
];

// Detached angular diagonal spears & floating pixel fragments outside the frame
const OUTER_BLADES = [
  {
    id: 'blade-tl',
    className: '-top-6 -left-3 w-12 h-20',
    clip: 'polygon(18% 0%, 56% 0%, 96% 100%, 54% 100%)',
    color: 'bg-[#E10600]',
    tx: -20,
    ty: -26,
    rot: -8,
  },
  {
    id: 'blade-tr',
    className: 'top-5 -right-7 w-14 h-24',
    clip: 'polygon(82% 0%, 100% 16%, 24% 100%, 0% 82%)',
    color: 'bg-white',
    tx: 26,
    ty: -18,
    rot: 6,
  },
  {
    id: 'blade-bl',
    className: 'bottom-3 -left-7 w-14 h-24',
    clip: 'polygon(78% 0%, 100% 18%, 22% 100%, 0% 84%)',
    color: 'bg-white',
    tx: -26,
    ty: 18,
    rot: -6,
  },
  {
    id: 'blade-br',
    className: '-bottom-6 right-4 w-12 h-16',
    clip: 'polygon(0% 16%, 54% 0%, 100% 86%, 44% 100%)',
    color: 'bg-[#E10600]',
    tx: 22,
    ty: 24,
    rot: 10,
  },
  {
    id: 'pixel-1',
    className: '-top-3 left-[68%] w-4 h-2',
    clip: 'polygon(0 0, 100% 0, 88% 100%, 0 100%)',
    color: 'bg-white',
    tx: 10,
    ty: -22,
    rot: 0,
  },
  {
    id: 'pixel-2',
    className: 'top-[42%] -right-6 w-5 h-3',
    clip: 'polygon(10% 0, 100% 0, 90% 100%, 0 100%)',
    color: 'bg-[#E10600]',
    tx: 28,
    ty: -4,
    rot: 0,
  },
  {
    id: 'pixel-3',
    className: 'top-[22%] -left-5 w-3.5 h-3.5',
    clip: 'polygon(0 0, 100% 15%, 85% 100%, 0 100%)',
    color: 'bg-[#E10600]',
    tx: -24,
    ty: -8,
    rot: -14,
  },
  {
    id: 'pixel-4',
    className: '-bottom-3 left-[22%] w-6 h-2',
    clip: 'polygon(0 0, 100% 0, 100% 100%, 12% 100%)',
    color: 'bg-white',
    tx: -12,
    ty: 22,
    rot: 0,
  },
];

function PosterArtwork({ cleanSrc, failed, alt, movieId, onError }) {
  if (cleanSrc && !failed) {
    return (
      <img
        src={cleanSrc}
        alt={alt || 'Movie poster'}
        referrerPolicy="no-referrer"
        onError={onError}
        className="w-full h-full object-cover select-none"
        draggable={false}
      />
    );
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center hud-grid-dark bg-[#14161C]">
      <Film size={28} className="text-[#E10600] mb-2 opacity-90" />
      <span
        className={`${movieId ? 'font-numeral' : 'font-display'} text-[10px] tracking-[0.18em] uppercase text-white/60`}
      >
        {movieId ? `ID ${movieId}` : 'No Poster'}
      </span>
    </div>
  );
}

export default function PosterFrame({
  src,
  alt,
  className = '',
  movieId,
  shatterOnClick = false,
  compactShatter = false,
}) {
  const [failed, setFailed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isShattered, setIsShattered] = useState(false);
  const [shatterNonce, setShatterNonce] = useState(0);

  const frameRef = useRef(null);
  const shatterTimerRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const cleanSrc = typeof src === 'string' ? src.trim() : '';

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const smoothX = useSpring(pointerX, TILT_SPRING);
  const smoothY = useSpring(pointerY, TILT_SPRING);

  const imageParallaxX = useTransform(smoothX, [-0.5, 0.5], [6, -6]);
  const imageParallaxY = useTransform(smoothY, [-0.5, 0.5], [6, -6]);
  const hudParallaxX = useTransform(smoothX, [-0.5, 0.5], [-5, 5]);
  const hudParallaxY = useTransform(smoothY, [-0.5, 0.5], [-5, 5]);

  const glareX = useTransform(smoothX, [-0.5, 0.5], [15, 85]);
  const glareY = useTransform(smoothY, [-0.5, 0.5], [15, 85]);
  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.24) 0%, rgba(225, 6, 0, 0.08) 36%, transparent 70%)`;

  useEffect(() => {
    return () => {
      if (shatterTimerRef.current) {
        clearTimeout(shatterTimerRef.current);
      }
    };
  }, []);

  const triggerShatter = () => {
    if (!shatterOnClick) return;
    if (shatterTimerRef.current) {
      clearTimeout(shatterTimerRef.current);
    }

    setShatterNonce((n) => n + 1);
    setIsShattered(true);

    shatterTimerRef.current = setTimeout(() => {
      setIsShattered(false);
    }, shouldReduceMotion ? 420 : 1120);
  };

  const handleKeyDown = (event) => {
    if (!shatterOnClick) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      triggerShatter();
    }
  };

  const handleMouseMove = (event) => {
    if (shouldReduceMotion || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const normalizedX = (event.clientX - rect.left) / rect.width - 0.5;
    const normalizedY = (event.clientY - rect.top) / rect.height - 0.5;

    pointerX.set(Math.max(-0.5, Math.min(0.5, normalizedX)));
    pointerY.set(Math.max(-0.5, Math.min(0.5, normalizedY)));
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    pointerX.set(0);
    pointerY.set(0);
  };

  const burstScale = compactShatter ? 0.36 : 1;

  return (
    <div
      ref={frameRef}
      role={shatterOnClick ? 'button' : undefined}
      tabIndex={shatterOnClick ? 0 : undefined}
      aria-label={shatterOnClick ? `Trigger shatter glitch on ${alt || 'movie poster'}` : undefined}
      onClick={shatterOnClick ? triggerShatter : undefined}
      onKeyDown={shatterOnClick ? handleKeyDown : undefined}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative select-none ${shatterOnClick ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E10600]' : ''} ${className}`}
    >
      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : {
                scale: isShattered ? 1 : isHovered ? 1.02 : 1,
                y: isShattered ? 0 : isHovered ? -3 : 0,
              }
        }
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className={`relative w-full h-full will-change-transform ${
          isShattered ? 'z-30 overflow-visible' : 'poster-gloss-frame'
        }`}
      >
        {!isShattered ? (
          <div className="relative w-full h-full rounded-[12px] overflow-hidden bg-[#14161C] border border-white/15">
            <motion.div
              style={
                shouldReduceMotion
                  ? undefined
                  : {
                      x: imageParallaxX,
                      y: imageParallaxY,
                    }
              }
              animate={
                shouldReduceMotion
                  ? undefined
                  : {
                      scale: isHovered ? 1.08 : 1.02,
                    }
              }
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="w-full h-full will-change-transform"
            >
              <PosterArtwork
                cleanSrc={cleanSrc}
                failed={failed}
                alt={alt}
                movieId={movieId}
                onError={() => setFailed(true)}
              />
            </motion.div>

            {/* Subtle bottom depth vignette */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-white/5 pointer-events-none" />

            {/* Cursor-tracked dynamic specular glass glare */}
            {!shouldReduceMotion && (
              <motion.div
                aria-hidden="true"
                style={{ background: glareBackground }}
                animate={{ opacity: isHovered ? 1 : 0 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 pointer-events-none mix-blend-screen"
              />
            )}

            {/* Diagonal glass sheen sweep on hover */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/18 to-transparent skew-x-[-20deg] -translate-x-full group-hover:translate-x-[360%] transition-transform duration-700 ease-out pointer-events-none"
            />

            {/* Floating foreground HUD reticle corners with counter-parallax */}
            <motion.div
              aria-hidden="true"
              style={
                shouldReduceMotion
                  ? undefined
                  : {
                      x: hudParallaxX,
                      y: hudParallaxY,
                    }
              }
              animate={{ opacity: isHovered ? 1 : 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-2.5 pointer-events-none"
            >
              <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2 border-[#E10600]" />
              <span className="absolute top-0 right-0 w-2.5 h-2.5 border-t-2 border-r-2 border-white/80" />
              <span className="absolute bottom-0 left-0 w-2.5 h-2.5 border-b-2 border-l-2 border-white/80" />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b-2 border-r-2 border-[#E10600]" />
            </motion.div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`shatter-${shatterNonce}`}
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative w-full h-full overflow-visible"
            >
              {/* Dark Obsidian Impact Void & SVG Circuit Fracture Web */}
              <div className="absolute inset-0 bg-[#07080B] border border-[#E10600]/55 hud-grid-dark overflow-hidden">
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  {/* Radial fracture spokes matching exact shard boundaries */}
                  <g stroke="#FFFFFF" strokeWidth="0.65" opacity="0.88">
                    <line x1="28" y1="0" x2="38" y2="38" />
                    <line x1="64" y1="0" x2="58" y2="35" />
                    <line x1="100" y1="32" x2="58" y2="35" />
                    <line x1="100" y1="68" x2="61" y2="54" />
                    <line x1="72" y1="100" x2="54" y2="64" />
                    <line x1="30" y1="100" x2="36" y2="61" />
                    <line x1="0" y1="66" x2="36" y2="61" />
                    <line x1="0" y1="26" x2="38" y2="38" />
                  </g>
                  <g stroke="#E10600" strokeWidth="1.05" opacity="0.95">
                    <polygon points="38,38 58,35 61,54 54,64 36,61" fill="#07080B" />
                    <line x1="58" y1="35" x2="36" y2="61" />
                    <line x1="38" y1="38" x2="54" y2="64" />
                  </g>
                  {/* Digital circuit micro-traces inside fracture core */}
                  {!compactShatter && (
                    <g stroke="#E10600" strokeWidth="0.4" fill="none" opacity="0.85">
                      <path d="M14 14 H28 V24 M74 12 V26 H88 M16 84 H32 V72 M66 86 V74 H86" />
                      <path d="M44 46 H52 V56" stroke="#FFFFFF" />
                      <rect x="20" y="46" width="8" height="3" fill="#FFFFFF" opacity="0.7" />
                      <rect x="70" y="42" width="7" height="2" fill="#E10600" opacity="0.9" />
                    </g>
                  )}
                </svg>

                {/* Horizontal digital glitch tear bars */}
                {!shouldReduceMotion && (
                  <>
                    <div
                      aria-hidden="true"
                      className="hud-shatter-tear-bar absolute top-[22%] left-0 right-0 h-[3px] bg-white/85 mix-blend-screen pointer-events-none"
                    />
                    <div
                      aria-hidden="true"
                      className="hud-shatter-tear-bar absolute top-[54%] left-0 right-0 h-[5px] bg-[#E10600]/90 pointer-events-none"
                      style={{ animationDelay: '0.07s' }}
                    />
                    <div
                      aria-hidden="true"
                      className="hud-shatter-tear-bar absolute top-[79%] left-0 right-0 h-[2px] bg-white/75 pointer-events-none"
                      style={{ animationDelay: '0.13s' }}
                    />
                  </>
                )}

                {!compactShatter && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="px-2 py-0.5 bg-[#0A0A0C]/90 border border-[#E10600] font-numeral text-[9px] tracking-[0.22em] uppercase text-white shadow-[0_0_14px_rgba(225,6,0,0.65)]">
                      SHATTER // {movieId ? String(movieId).padStart(2, '0') : '00'}
                    </span>
                  </div>
                )}
              </div>

              {/* Impact Shock Flash */}
              {!shouldReduceMotion && (
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0.9, scale: 0.7 }}
                  animate={{ opacity: 0, scale: 1.35 }}
                  transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 border-2 border-white bg-[#E10600]/25 pointer-events-none z-40"
                />
              )}

              {/* Detached Flying Diagonal Blades & Glitch Pixel Blocks */}
              {!shouldReduceMotion &&
                !compactShatter &&
                OUTER_BLADES.map((blade, idx) => (
                  <motion.div
                    key={blade.id}
                    aria-hidden="true"
                    initial={{ x: 0, y: 0, rotate: 0, opacity: 0, scale: 0.6 }}
                    animate={{
                      x: [0, blade.tx * 1.15, blade.tx, 0],
                      y: [0, blade.ty * 1.15, blade.ty, 0],
                      rotate: [0, blade.rot * 1.2, blade.rot, 0],
                      opacity: [0, 1, 0.92, 0],
                      scale: [0.6, 1.08, 0.96, 0.5],
                    }}
                    transition={{
                      duration: 1.08,
                      times: [0, 0.18, 0.72, 1],
                      delay: idx * 0.012,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{ clipPath: blade.clip }}
                    className={`absolute pointer-events-none z-30 ${blade.className} ${blade.color} shadow-[0_0_16px_rgba(225,6,0,0.55)]`}
                  />
                ))}

              {/* 10 Exploding Polygonal Poster Shards with Chromatic Red/White Glitch Ghosts */}
              {POSTER_SHARDS.map((shard, idx) => {
                const tx = shard.tx * burstScale;
                const ty = shard.ty * burstScale;
                const rot = shouldReduceMotion ? 0 : shard.rot * (compactShatter ? 0.55 : 1);

                return (
                  <motion.div
                    key={shard.id}
                    initial={{ x: 0, y: 0, rotate: 0, scale: 1 }}
                    animate={
                      shouldReduceMotion
                        ? {
                            x: [0, tx * 0.28, 0],
                            y: [0, ty * 0.28, 0],
                          }
                        : {
                            x: [0, tx * 1.12, tx * 0.94, tx * 1.04, 0],
                            y: [0, ty * 1.12, ty * 0.92, ty * 1.02, 0],
                            rotate: [0, rot * 1.1, rot * 0.9, rot, 0],
                            scale: [1, shard.scale, shard.scale * 0.97, shard.scale, 1],
                          }
                    }
                    transition={{
                      duration: shouldReduceMotion ? 0.4 : 1.08,
                      times: shouldReduceMotion ? [0, 0.4, 1] : [0, 0.16, 0.42, 0.74, 1],
                      delay: shard.delay,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{ clipPath: shard.clip }}
                    className="absolute inset-0 pointer-events-none z-20 will-change-transform"
                  >
                    <div
                      className={`relative w-full h-full ${
                        shouldReduceMotion ? '' : 'hud-shatter-glitch-jitter'
                      }`}
                      style={
                        shouldReduceMotion
                          ? undefined
                          : { animationDelay: `${(idx % 4) * 45}ms` }
                      }
                    >
                      <PosterArtwork
                        cleanSrc={cleanSrc}
                        failed={failed}
                        alt={alt}
                        movieId={movieId}
                        onError={() => setFailed(true)}
                      />

                      {/* Red / White Glitch Offset Channel */}
                      {!shouldReduceMotion && (
                        <div
                          aria-hidden="true"
                          className={`hud-shatter-rgb-ghost absolute inset-0 pointer-events-none mix-blend-screen ${
                            shard.glitchGhost === 'red'
                              ? 'bg-[#E10600]/45'
                              : 'bg-white/35'
                          }`}
                          style={{ animationDelay: `${(idx % 3) * 55}ms` }}
                        />
                      )}

                      {/* Crisp white/crimson shard edge highlight */}
                      <div
                        aria-hidden="true"
                        className={`absolute inset-0 pointer-events-none border ${
                          shard.glitchGhost === 'red'
                            ? 'border-[#E10600]/70'
                            : 'border-white/70'
                        }`}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        )}
      </motion.div>
    </div>
  );
}
