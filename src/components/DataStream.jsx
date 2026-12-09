import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const HEX_CHARS = '0123456789ABCDEF';

function randomHex(length = 4) {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += HEX_CHARS[Math.floor(Math.random() * HEX_CHARS.length)];
  }
  return `0x${out}`;
}

function buildStreamEntry({ movieId, releaseYear, duration, rating }) {
  const tags = [
    movieId !== undefined && movieId !== null
      ? `IDX_${String(movieId).padStart(2, '0')}`
      : 'IDX_00',
    releaseYear ? `YR_${releaseYear}` : 'ARCHIVE',
    duration ? `LEN_${duration}M` : '24FPS',
    rating !== undefined && rating !== null ? `RT_${Number(rating).toFixed(1)}` : 'LUT_HD',
    'CAT_SYNC',
    'REEL_HEX',
    'OPT_CH02',
    'HDR_MTRX',
  ];

  const tag = tags[Math.floor(Math.random() * tags.length)];
  const hexPrimary = randomHex(4);
  const hexSecondary = randomHex(2);
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    prefix: hexPrimary,
    suffix: `${hexSecondary} · ${tag}`,
  };
}

function createInitialEntries(metadata, count = 7) {
  return Array.from({ length: count }, () => buildStreamEntry(metadata));
}

export default function DataStream({
  movieId,
  releaseYear,
  duration,
  rating,
  align = 'left',
  reverse = false,
  durationSeconds = 13,
  className = '',
}) {
  const shouldReduceMotion = useReducedMotion();
  const [entries, setEntries] = useState(() =>
    createInitialEntries({ movieId, releaseYear, duration, rating })
  );

  // Refresh metadata entries when featured movie switches
  useEffect(() => {
    setEntries(createInitialEntries({ movieId, releaseYear, duration, rating }));
  }, [movieId, releaseYear, duration, rating]);

  // Periodically inject newly generated hex/metadata strings
  useEffect(() => {
    if (shouldReduceMotion) return undefined;

    const timer = window.setInterval(() => {
      setEntries((prev) => {
        const nextIndex = Math.floor(Math.random() * prev.length);
        const updated = [...prev];
        updated[nextIndex] = buildStreamEntry({ movieId, releaseYear, duration, rating });
        return updated;
      });
    }, 2200);

    return () => window.clearInterval(timer);
  }, [shouldReduceMotion, movieId, releaseYear, duration, rating]);

  const isRight = align === 'right';
  const loopedEntries = shouldReduceMotion ? entries.slice(0, 2) : [...entries, ...entries];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden h-7 sm:h-8 w-44 sm:w-52 [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_80%,transparent)] ${className}`}
    >
      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : {
                y: reverse ? ['-50%', '0%'] : ['0%', '-50%'],
              }
        }
        transition={
          shouldReduceMotion
            ? undefined
            : {
                duration: durationSeconds,
                ease: 'linear',
                repeat: Infinity,
              }
        }
        className={`flex flex-col gap-0.5 font-display text-[9px] sm:text-[10px] tracking-[0.16em] uppercase tabular-nums ${
          isRight ? 'items-end text-right' : 'items-start text-left'
        }`}
      >
        {loopedEntries.map((entry, idx) => (
          <div
            key={`${entry.id}-${idx}`}
            className={`flex items-center gap-1.5 whitespace-nowrap leading-tight ${
              isRight ? 'flex-row-reverse' : 'flex-row'
            }`}
          >
            <span className="w-1 h-1 bg-[#E10600]/80 shrink-0" />
            <span className="text-white/60">{entry.prefix}</span>
            <span className="text-white/35">{entry.suffix}</span>
          </div>
        ))}
      </motion.div>
    </div>
  );
}
