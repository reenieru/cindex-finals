import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ChevronLeft, ChevronRight, ChevronDown, ArrowUpRight, Film } from 'lucide-react';
import CountUpNumber from './CountUpNumber';
import DataStream from './DataStream';
import {
  CipherDecode,
  HudCornerBracketsSweep,
  KineticPrismTitle,
  MaskedTitleReveal,
  TelemetryProgressBar,
} from './HudMotionPrimitives';
import { resolveMovieGenreNames } from '../utils/validators';

function parseTrailerSource(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const pathParts = parsed.pathname.split('/').filter(Boolean);

  // YouTube (watch, youtu.be, embed, shorts, live)
  let ytId = null;
  if (host === 'youtu.be') {
    ytId = pathParts[0] || null;
  } else if (
    host === 'youtube.com' ||
    host === 'www.youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com' ||
    host === 'www.youtube-nocookie.com'
  ) {
    if (parsed.pathname === '/watch') {
      ytId = parsed.searchParams.get('v');
    } else if (['embed', 'shorts', 'live', 'v'].includes(pathParts[0])) {
      ytId = pathParts[1] || null;
    }
  }

  if (ytId && /^[a-zA-Z0-9_-]{6,20}$/.test(ytId)) {
    const params = new URLSearchParams({
      autoplay: '1',
      mute: '1',
      loop: '1',
      playlist: ytId,
      controls: '0',
      rel: '0',
      modestbranding: '1',
      playsinline: '1',
      iv_load_policy: '3',
      disablekb: '1',
    });
    return {
      type: 'iframe',
      src: `https://www.youtube.com/embed/${ytId}?${params.toString()}`,
    };
  }

  // Vimeo
  if (host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com') {
    const vimeoMatch = parsed.pathname.match(/\/(?:video\/)?(\d+)/);
    if (vimeoMatch) {
      return {
        type: 'iframe',
        src: `https://player.vimeo.com/video/${vimeoMatch[1]}?background=1&autoplay=1&loop=1&muted=1&byline=0&title=0`,
      };
    }
  }

  // Direct HTML5 video URL
  if (/\.(mp4|webm|ogg|mov|m4v)$/i.test(parsed.pathname)) {
    return {
      type: 'video',
      src: parsed.toString(),
    };
  }

  return null;
}

function FeaturedHero({
  featured,
  genreName,
  directorName,
  safeIndex,
  totalCount,
  onSwitch,
}) {
  const [failedBackdropId, setFailedBackdropId] = useState(null);
  const [failedTrailerId, setFailedTrailerId] = useState(null);
  const backdropFailed = failedBackdropId === featured.id;
  const trailerFailed = failedTrailerId === featured.id;
  const heroRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const bgParallaxX = useSpring(useTransform(pointerX, [-0.5, 0.5], [10, -10]), {
    stiffness: 120,
    damping: 24,
    mass: 0.5,
  });
  const bgParallaxY = useSpring(useTransform(pointerY, [-0.5, 0.5], [10, -10]), {
    stiffness: 120,
    damping: 24,
    mass: 0.5,
  });
  const fgParallaxX = useSpring(useTransform(pointerX, [-0.5, 0.5], [-10, 10]), {
    stiffness: 140,
    damping: 26,
    mass: 0.4,
  });
  const fgParallaxY = useSpring(useTransform(pointerY, [-0.5, 0.5], [-7, 7]), {
    stiffness: 140,
    damping: 26,
    mass: 0.4,
  });

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const backdropY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '8%']);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.25]);

  const trailerSource = parseTrailerSource(featured.trailerURL);
  const showTrailer = Boolean(trailerSource && !trailerFailed);

  const backdropSrc =
    (typeof featured.backdropURL === 'string' && featured.backdropURL.trim()) ||
    (typeof featured.posterURL === 'string' && featured.posterURL.trim()) ||
    '';

  const handleSwitch = (nextIndex) => {
    setFailedBackdropId(null);
    setFailedTrailerId(null);
    onSwitch(nextIndex);
  };

  const handlePointerMove = (e) => {
    if (shouldReduceMotion || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerX.set((e.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const scrollToArchive = () => {
    const el = document.getElementById('archive');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      ref={heroRef}
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      className="relative min-h-[86vh] bg-[#0D0E12] text-white overflow-hidden flex flex-col justify-between"
    >
      {/* Full-width parallax trailer or backdrop with Ken Burns crossfade */}
      <motion.div
        style={shouldReduceMotion ? undefined : { y: backdropY }}
        className="absolute inset-0 scale-105"
      >
        <motion.div
          style={shouldReduceMotion ? undefined : { x: bgParallaxX, y: bgParallaxY }}
          className="w-full h-full will-change-transform"
        >
          <AnimatePresence mode="wait">
          <motion.div
            key={`bg-${featured.id}-${showTrailer ? 'trailer' : 'backdrop'}`}
            initial={{ opacity: 0, scale: showTrailer ? 1 : 1.08 }}
            animate={{ opacity: 1, scale: showTrailer ? 1 : 1.01 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="w-full h-full bg-[#14161C]"
          >
            {showTrailer ? (
              trailerSource.type === 'video' ? (
                <video
                  src={trailerSource.src}
                  autoPlay
                  muted
                  loop
                  playsInline
                  onError={() => setFailedTrailerId(featured.id)}
                  className="w-full h-full object-cover object-center pointer-events-none"
                />
              ) : (
                <div className="relative w-full h-full overflow-hidden pointer-events-none bg-[#14161C] hud-grid-dark">
                  <iframe
                    src={trailerSource.src}
                    title={`${featured.title} trailer`}
                    allow="autoplay; encrypted-media; picture-in-picture"
                    referrerPolicy="strict-origin-when-cross-origin"
                    onError={() => setFailedTrailerId(featured.id)}
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[max(100%,177.78vh)] h-[max(100%,56.25vw)] border-0 pointer-events-none"
                  />
                </div>
              )
            ) : backdropSrc && !backdropFailed ? (
              <img
                src={backdropSrc}
                alt={featured.title}
                referrerPolicy="no-referrer"
                onError={() => setFailedBackdropId(featured.id)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full bg-[#14161C] hud-grid-dark" />
            )}
          </motion.div>
          </AnimatePresence>
        </motion.div>
      </motion.div>

      {/* Measured contrast scrims + depth vignette + scanlines */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0C]/92 via-[#0A0A0C]/65 to-[#0A0A0C]/45 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0D0E12] via-[#0D0E12]/35 to-[#0A0A0C]/35 pointer-events-none" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_24%_48%,rgba(225,6,0,0.14),transparent_48%)] pointer-events-none"
      />
      <div className="absolute inset-0 hud-scanlines-dark pointer-events-none opacity-45" />
      <div
        aria-hidden="true"
        className="absolute inset-0 hud-terminal-noise pointer-events-none opacity-[0.09] mix-blend-overlay"
      />

      {/* Corner HUD DataStream Readouts */}
      <DataStream
        movieId={featured.movieId}
        releaseYear={featured.releaseYear}
        duration={featured.duration}
        rating={featured.rating}
        align="left"
        durationSeconds={13}
        className="absolute top-2.5 left-4 sm:left-8 z-10"
      />
      <DataStream
        movieId={featured.movieId}
        releaseYear={featured.releaseYear}
        duration={featured.duration}
        rating={featured.rating}
        align="right"
        reverse
        durationSeconds={15}
        className="absolute top-2.5 right-4 sm:right-8 z-10"
      />
      <DataStream
        movieId={featured.movieId}
        releaseYear={featured.releaseYear}
        duration={featured.duration}
        rating={featured.rating}
        align="left"
        reverse
        durationSeconds={16}
        className="hidden sm:block absolute bottom-3 left-4 sm:left-8 z-10"
      />
      <DataStream
        movieId={featured.movieId}
        releaseYear={featured.releaseYear}
        duration={featured.duration}
        rating={featured.rating}
        align="right"
        durationSeconds={14}
        className="hidden sm:block absolute bottom-3 right-4 sm:right-8 z-10"
      />

      {/* Top HUD Bar inside Hero */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-8 pt-12 sm:pt-14 flex items-start justify-between gap-6">
        <motion.div
          style={shouldReduceMotion ? undefined : { x: fgParallaxX, y: fgParallaxY }}
          className="will-change-transform"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={`id-${featured.id}`}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex flex-col"
            >
              <span className="font-numeral text-[11px] tracking-[0.26em] uppercase text-[#E10600] mb-1">
                <CipherDecode
                  text="MOVIE ID"
                  durationMs={380}
                  showCursor={false}
                />
              </span>
              <span className="font-numeral text-4xl sm:text-6xl tracking-tight text-white tabular-nums leading-none drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]">
                <CipherDecode
                  text={String(featured.movieId).padStart(2, '0')}
                  durationMs={440}
                  showCursor={false}
                />
              </span>
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="mt-2.5 h-[2px] w-12 bg-[#E10600] origin-left"
              />
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {totalCount > 1 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col bg-white/95 text-[#0A0A0C] border border-white/30 hud-chamfer-sm shadow-[0_18px_36px_-14px_rgba(0,0,0,0.7)] overflow-hidden"
          >
            <div className="flex items-center gap-1 px-2 py-1.5">
              <motion.button
                type="button"
                whileHover={{ x: -1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => handleSwitch((safeIndex - 1 + totalCount) % totalCount)}
                aria-label="Previous featured movie"
                className="p-1.5 hover:text-[#E10600] transition-colors cursor-pointer"
              >
                <ChevronLeft size={16} />
              </motion.button>
              <span className="font-numeral text-[11px] tracking-[0.16em] px-2.5 tabular-nums whitespace-nowrap">
                {safeIndex + 1} / {totalCount}
              </span>
              <motion.button
                type="button"
                whileHover={{ x: 1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => handleSwitch((safeIndex + 1) % totalCount)}
                aria-label="Next featured movie"
                className="p-1.5 hover:text-[#E10600] transition-colors cursor-pointer"
              >
                <ChevronRight size={16} />
              </motion.button>
            </div>
            <div className="h-[2px] w-full bg-[#0A0A0C]/10">
              <motion.div
                className="h-full bg-[#E10600] origin-left"
                animate={{ scaleX: (safeIndex + 1) / totalCount }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </motion.div>
        )}
      </div>

      {/* Main Title & Director/Genre with scroll-linked depth */}
      <motion.div
        style={
          shouldReduceMotion
            ? undefined
            : { x: fgParallaxX, y: contentY, opacity: contentOpacity }
        }
        className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-8 my-auto py-10 will-change-transform"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`title-${featured.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-4xl"
          >
            <h1 className="relative font-title text-3xl sm:text-5xl lg:text-6xl tracking-[0.04em] text-white leading-[1.1] mb-5 text-balance">
              <KineticPrismTitle text={featured.title} delay={0.04} glow />
            </h1>

            <div className="relative pt-4 max-w-xl">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-[#E10600] via-white/35 to-transparent origin-left"
              />
              <p className="text-sm sm:text-base text-white/90 font-medium mb-1.5">
                Directed by: <span className="text-white font-semibold">{directorName}</span>
              </p>
              <p className="font-display text-xs tracking-[0.2em] uppercase text-[#E10600]">
                <CipherDecode
                  text={genreName}
                  durationMs={520}
                  delayMs={80}
                  showCursor
                  hideCursorOnComplete={false}
                  cursorTone="red"
                />
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* Bottom Strip: Description (left) + Machined 3-Stat Dock (right) */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-8 pb-12 sm:pb-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pt-6 border-t border-white/15">
          {/* Description Block */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`desc-${featured.id}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-xl"
            >
              <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                {featured.description}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Elevated 3-Stat Dock */}
          <motion.div
            key={`dock-${featured.id}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="group relative p-[2px] bg-gradient-to-br from-white/40 via-white/15 to-[#E10600]/45 hud-chamfer shadow-[0_26px_54px_-16px_rgba(0,0,0,0.85)] shrink-0"
          >
            <div className="relative grid grid-cols-3 hud-metallic-bar text-[#0A0A0C] hud-chamfer overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 -translate-x-full group-hover:translate-x-[140%] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] bg-[linear-gradient(115deg,transparent_25%,rgba(255,255,255,0.48)_50%,transparent_75%)] skew-x-[-18deg]"
              />
              <TelemetryProgressBar key={`bar-${featured.id}`} durationMs={650} />
              <HudCornerBracketsSweep
                key={`sweep-${featured.id}`}
                tone="light"
                insetClass="inset-1.5"
              />
              <motion.div
                whileHover={{ y: -2 }}
                transition={{ duration: 0.18 }}
                className="relative px-4 sm:px-7 py-4"
              >
                <p className="font-display text-[10px] tracking-[0.18em] uppercase text-[#555963] mb-1 whitespace-nowrap">
                  Ratings
                </p>
                <p className="font-display text-xl sm:text-2xl text-[#E10600] tabular-nums whitespace-nowrap">
                  <CountUpNumber
                    value={featured.rating}
                    decimals={1}
                    duration={650}
                    className="font-numeral"
                  />
                  <span className="font-numeral text-xs text-[#0A0A0C]/65 ml-0.5">/10</span>
                </p>
              </motion.div>

              <motion.div
                whileHover={{ y: -2 }}
                transition={{ duration: 0.18 }}
                className="px-4 sm:px-7 py-4 border-l border-[#0A0A0C]/15"
              >
                <p className="font-display text-[10px] tracking-[0.18em] uppercase text-[#555963] mb-1 whitespace-nowrap">
                  Duration
                </p>
                <p className="font-display text-xl sm:text-2xl text-[#0A0A0C] tabular-nums whitespace-nowrap">
                  <CountUpNumber
                    value={featured.duration}
                    decimals={0}
                    duration={650}
                    className="font-numeral"
                  />
                  <span className="font-display text-xs font-semibold text-[#555963] ml-1">MIN</span>
                </p>
              </motion.div>

              <motion.div
                whileHover={{ y: -2 }}
                transition={{ duration: 0.18 }}
                className="px-4 sm:px-7 py-4 border-l border-[#0A0A0C]/15"
              >
                <p className="font-display text-[10px] tracking-[0.18em] uppercase text-[#555963] mb-1 whitespace-nowrap">
                  Year Released
                </p>
                <p className="font-display text-xl sm:text-2xl text-[#0A0A0C] tabular-nums whitespace-nowrap">
                  <CountUpNumber
                    value={featured.releaseYear}
                    decimals={0}
                    duration={650}
                    className="font-numeral"
                  />
                </p>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Scroll Cue */}
        <div className="mt-8 flex justify-center">
          <motion.button
            type="button"
            onClick={scrollToArchive}
            aria-label="Scroll to archive"
            animate={{ y: [0, 5, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex items-center gap-2 text-white/55 hover:text-[#E10600] text-[10px] font-display tracking-[0.22em] uppercase transition-colors cursor-pointer"
          >
            <span>Archive</span>
            <ChevronDown size={14} />
          </motion.button>
        </div>
      </div>
    </section>
  );
}

export default function HeroSection({ movies, genres, directors, loading }) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Order highest-rated first, keeping deterministic ordering
  const sortedMovies = [...movies].sort((a, b) => {
    const rA = Number(a.rating) || 0;
    const rB = Number(b.rating) || 0;
    if (rB !== rA) return rB - rA;
    return Number(a.movieId) - Number(b.movieId);
  });

  const safeIndex = sortedMovies.length > 0 ? selectedIndex % sortedMovies.length : 0;
  const featured = sortedMovies[safeIndex] || null;

  if (loading) {
    return (
      <section className="relative min-h-[78vh] bg-white hud-grid-light flex items-center justify-center px-6 border-b border-[#0A0A0C]/10">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-[#0A0A0C]/20 border-t-[#E10600] rounded-full animate-spin mx-auto mb-4" />
          <p className="font-display text-xs tracking-[0.2em] uppercase text-[#555963]">
            Loading Catalog
          </p>
        </div>
      </section>
    );
  }

  if (!featured) {
    return (
      <section className="relative min-h-[72vh] bg-white hud-grid-light flex items-center justify-center px-6 py-20 overflow-hidden">
        <div className="absolute inset-0 hud-scanlines pointer-events-none" />
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="relative max-w-2xl w-full hud-card-light border border-[#0A0A0C]/18 p-10 sm:p-12 hud-chamfer text-center"
        >
          <div className="hud-metallic-bar h-2 -mx-10 sm:-mx-12 -mt-10 sm:-mt-12 mb-8 border-b border-[#0A0A0C]/12" />
          <div className="w-12 h-12 mx-auto mb-5 bg-[#F7F8FA] border border-[#0A0A0C]/15 flex items-center justify-center hud-chamfer-sm shadow-sm">
            <Film size={22} className="text-[#E10600]" />
          </div>
          <p className="font-display text-xs tracking-[0.24em] uppercase text-[#E10600] mb-3">
            Catalog Empty
          </p>
          <h1 className="font-title text-3xl sm:text-4xl text-[#0A0A0C] tracking-[0.04em] mb-4 text-balance">
            <MaskedTitleReveal text="No movies yet" delay={0.05} />
          </h1>
          <p className="text-[#555963] text-sm sm:text-base max-w-md mx-auto mb-8 leading-relaxed">
            Add genres, directors, and movies in the catalog manager to populate the live CINDEX showcase.
          </p>
          <Link
            to="/manage"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#E10600] hover:bg-[#B80500] text-white text-xs font-display tracking-[0.16em] uppercase transition-colors hud-chamfer-sm shadow-md"
          >
            <span>Open Catalog Manager</span>
            <ArrowUpRight size={15} />
          </Link>
        </motion.div>

        {/* Soft fade into dark archive section */}
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-b from-transparent to-[#0D0E12] pointer-events-none" />
      </section>
    );
  }

  const matchedDirector = directors.find((d) => Number(d.directorId) === Number(featured.directorId));
  const genreName = resolveMovieGenreNames(featured, genres);
  const directorName = matchedDirector
    ? `${matchedDirector.firstName} ${matchedDirector.lastName}`.trim()
    : 'Unknown Director';

  return (
    <FeaturedHero
      featured={featured}
      genreName={genreName}
      directorName={directorName}
      safeIndex={safeIndex}
      totalCount={sortedMovies.length}
      onSwitch={setSelectedIndex}
    />
  );
}
