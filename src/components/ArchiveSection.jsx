import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Award, ExternalLink, LayoutGrid, List, Search, X } from 'lucide-react';
import PosterFrame from './PosterFrame';
import CountUpNumber from './CountUpNumber';
import {
  BlockCursor,
  CipherDecode,
  HudCornerBracketsSweep,
  TelemetryProgressBar,
} from './HudMotionPrimitives';
import ArchiveVault3D from './ArchiveVault3D';
import { useHudInView } from '../hooks/useHudInView';
import { getMovieGenreIds, resolveMovieGenreNames } from '../utils/validators';

function ArchiveMovieCard({
  movie,
  index,
  genres,
  directors,
  actors,
  movieActors,
  reviews,
  isFiltering = false,
}) {
  const { isInView, shouldReduceMotion, motionProps } = useHudInView({
    delay: isFiltering ? 0 : Math.min(index * 0.05, 0.2),
    amount: 0.08,
  });
  const cardActive = isFiltering || isInView;

  const matchedDirector = directors.find(
    (d) => Number(d.directorId) === Number(movie.directorId)
  );
  const genreName = resolveMovieGenreNames(movie, genres);
  const directorName = matchedDirector
    ? `${matchedDirector.firstName} ${matchedDirector.lastName}`.trim()
    : 'Unknown Director';

  const matchingReviews = reviews.filter((r) => Number(r.movieId) === Number(movie.movieId));
  const latestReview =
    matchingReviews.length === 0
      ? null
      : [...matchingReviews].sort((a, b) => {
          const dateA = String(a.reviewDate || '');
          const dateB = String(b.reviewDate || '');
          if (dateB !== dateA) return dateB.localeCompare(dateA);
          return Number(b.reviewId) - Number(a.reviewId);
        })[0];

  const [reviewExpanded, setReviewExpanded] = useState(false);
  const [reviewOverflow, setReviewOverflow] = useState(false);
  const reviewCommentRef = useRef(null);

  useEffect(() => {
    setReviewExpanded(false);
  }, [latestReview?.comment]);

  useEffect(() => {
    if (!reviewCommentRef.current || reviewExpanded) return undefined;

    const measureOverflow = () => {
      const element = reviewCommentRef.current;
      if (element) {
        setReviewOverflow(element.scrollHeight > element.clientHeight + 1);
      }
    };

    measureOverflow();
    const observer = new ResizeObserver(measureOverflow);
    observer.observe(reviewCommentRef.current);
    document.fonts?.ready.then(measureOverflow);

    return () => observer.disconnect();
  }, [latestReview?.comment, reviewExpanded]);

  const [isCardHovered, setIsCardHovered] = useState(false);
  const [hasHovered, setHasHovered] = useState(false);

  const cast = movieActors
    .filter((ma) => Number(ma.movieId) === Number(movie.movieId))
    .map((ma) => {
      const actor = actors.find((a) => Number(a.actorId) === Number(ma.actorId));
      return {
        id: ma.id,
        actorName: actor ? `${actor.firstName} ${actor.lastName}`.trim() : 'Unknown Actor',
        characterName: ma.characterName,
      };
    });

  return (
    <motion.article
      ref={motionProps.ref}
      layout
      initial={motionProps.initial}
      animate={
        isFiltering
          ? { opacity: 1, y: 0, scale: 1 }
          : motionProps.animate
      }
      exit={{
        opacity: 0,
        scale: 0.96,
        transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] },
      }}
      onHoverStart={() => {
        setIsCardHovered(true);
        setHasHovered(true);
      }}
      onHoverEnd={() => setIsCardHovered(false)}
      whileHover={
        shouldReduceMotion
          ? undefined
          : {
              y: -6,
              scale: 1.008,
              transition: {
                type: 'spring',
                stiffness: 360,
                damping: 26,
                mass: 0.65,
                delay: 0,
              },
            }
      }
      transition={{
        ...motionProps.transition,
        y: hasHovered
          ? { type: 'spring', stiffness: 360, damping: 28, delay: 0 }
          : motionProps.transition,
        scale: hasHovered
          ? { type: 'spring', stiffness: 360, damping: 28, delay: 0 }
          : motionProps.transition,
        layout: shouldReduceMotion
          ? { duration: 0 }
          : { type: 'spring', stiffness: 360, damping: 32, mass: 0.85 },
      }}
      className="relative overflow-hidden hud-card-dark border border-white/14 hover:border-[#E10600]/45 hover:shadow-[0_28px_60px_-18px_rgba(0,0,0,0.88),0_0_24px_-8px_rgba(225,6,0,0.22)] p-5 sm:p-7 hud-chamfer transition-[border-color,box-shadow] duration-200 will-change-transform group"
    >
      {/* Ambient radial HUD depth glow on hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-[radial-gradient(circle_at_84%_16%,rgba(225,6,0,0.16),transparent_56%)]"
      />
      <TelemetryProgressBar
        active={cardActive}
        durationMs={560}
        delayMs={isFiltering ? 0 : Math.min(index * 50, 200)}
      />
      {!shouldReduceMotion && (
        <HudCornerBracketsSweep
          active={cardActive}
          delay={isFiltering ? 0 : Math.min(index * 0.05, 0.2)}
        />
      )}

      <div className="relative z-10 flex flex-col md:flex-row gap-6 sm:gap-8">
        {/* Poster Thumbnail with foreground depth-lift */}
        <motion.div
          animate={
            shouldReduceMotion
              ? undefined
              : {
                  y: isCardHovered ? -4 : 0,
                  scale: isCardHovered ? 1.018 : 1,
                }
          }
          transition={{ type: 'spring', stiffness: 360, damping: 26 }}
          className="w-40 sm:w-44 md:w-48 aspect-[3/4] shrink-0 will-change-transform"
        >
          <PosterFrame
            src={movie.posterURL}
            alt={movie.title}
            movieId={movie.movieId}
            shatterOnClick
            className="w-full h-full"
          />
        </motion.div>

        {/* Content & Machined HUD Header */}
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div>
            {/* Clipped-Corner Metallic Header Plate with depth-shift */}
            <motion.div
              animate={
                shouldReduceMotion
                  ? undefined
                  : {
                      y: isCardHovered ? -3 : 0,
                      x: isCardHovered ? 2 : 0,
                    }
              }
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              className="relative hud-metallic-bar text-[#0A0A0C] p-4 sm:p-5 hud-chamfer-tr border border-white/40 mb-5 overflow-hidden will-change-transform"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-[140%] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] bg-[linear-gradient(115deg,transparent_25%,rgba(255,255,255,0.48)_50%,transparent_75%)] skew-x-[-18deg]"
              />
              <div className="absolute top-0 left-0 w-16 h-[2px] bg-[#E10600]" />
              <div className="flex flex-wrap items-baseline justify-between gap-3 mb-2">
                <span className="font-numeral text-xs tracking-[0.18em] text-[#E10600] uppercase tabular-nums inline-flex items-baseline gap-1.5">
                  <CipherDecode
                    text={`ID ${String(movie.movieId).padStart(2, '0')}`}
                    active={cardActive}
                    durationMs={460}
                    delayMs={isFiltering ? 0 : Math.min(index * 50, 200)}
                    showCursor={false}
                  />
                </span>
                <span className="font-display text-[11px] font-semibold tracking-[0.16em] uppercase text-[#0A0A0C]/75">
                  <CipherDecode
                    text={genreName}
                    active={cardActive}
                    durationMs={560}
                    delayMs={isFiltering ? 0 : Math.min(index * 50, 200)}
                    showCursor
                    hideCursorOnComplete
                    cursorTone="dark"
                  />
                </span>
              </div>
              <h3 className="font-title text-xl sm:text-2xl tracking-[0.04em] text-[#0A0A0C] mb-1.5 text-balance">
                {movie.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#555963]">
                Directed by{' '}
                <span className="font-semibold text-[#0A0A0C]">{directorName}</span>
              </p>
            </motion.div>

            {/* Description */}
            <p className="text-sm sm:text-[15px] text-white/80 leading-relaxed mb-4">
              {movie.description}
            </p>

            {/* Cast line if available */}
            {cast.length > 0 && (
              <p className="text-xs text-white/65 mb-4 leading-relaxed">
                <span className="font-display tracking-[0.12em] uppercase text-white/85 mr-2">
                  Cast:
                </span>
                {cast.map((c) => `${c.actorName} (${c.characterName})`).join(' · ')}
              </p>
            )}
          </div>

          {/* Footer Row: Oscar Badge (conditional) + Stats + Trailer Link */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/12">
            <div className="flex flex-wrap items-center gap-5 text-xs">
              <div>
                <span className="font-display text-[10px] tracking-[0.16em] uppercase text-white/50 block">
                  Rating
                </span>
                <span className="font-display text-sm text-[#E10600] tabular-nums">
                  {movie.rating !== null && movie.rating !== undefined ? (
                    <>
                      <CountUpNumber
                        value={cardActive ? movie.rating : null}
                        decimals={1}
                        duration={560}
                        fallback={Number(movie.rating).toFixed(1)}
                        className="font-numeral"
                      />
                      <span className="font-numeral">/10</span>
                    </>
                  ) : (
                    '—'
                  )}
                </span>
              </div>

              <div className="h-6 w-px bg-white/15" />

              <div>
                <span className="font-display text-[10px] tracking-[0.16em] uppercase text-white/50 block">
                  Duration
                </span>
                <span className="font-display text-sm text-white tabular-nums">
                  {movie.duration ? (
                    <>
                      <CountUpNumber
                        value={cardActive ? movie.duration : null}
                        decimals={0}
                        duration={560}
                        fallback={String(movie.duration)}
                        className="font-numeral"
                      />
                      <span className="font-display"> MIN</span>
                    </>
                  ) : (
                    '—'
                  )}
                </span>
              </div>

              <div className="h-6 w-px bg-white/15" />

              <div>
                <span className="font-display text-[10px] tracking-[0.16em] uppercase text-white/50 block">
                  Year
                </span>
                <span className="font-display text-sm text-white tabular-nums">
                  {movie.releaseYear ? (
                    <CountUpNumber
                      value={cardActive ? movie.releaseYear : null}
                      decimals={0}
                      duration={560}
                      fallback={String(movie.releaseYear)}
                      className="font-numeral"
                    />
                  ) : (
                    '—'
                  )}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {movie.receivedOscar === true && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#E10600] text-white text-[11px] font-display tracking-[0.14em] uppercase hud-chamfer-sm whitespace-nowrap shadow-[0_8px_18px_-6px_rgba(225,6,0,0.6)]">
                  <Award size={13} />
                  <span>Oscar Winner</span>
                </span>
              )}

              {movie.trailerURL && (
                <motion.a
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.96 }}
                  href={movie.trailerURL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-white/25 text-white hover:border-[#E10600] hover:bg-[#E10600] text-[11px] font-display tracking-[0.14em] uppercase transition-colors hud-chamfer-sm whitespace-nowrap"
                >
                  <span>Trailer</span>
                  <ExternalLink size={12} />
                </motion.a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recessed Review Strip Below Card */}
      <motion.div
        layout="position"
        animate={
          shouldReduceMotion
            ? undefined
            : { y: isCardHovered ? 2 : 0 }
        }
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        className="relative z-10 mt-6 hud-inset-dark p-4 sm:p-5 hud-chamfer-sm will-change-transform"
      >
        {latestReview ? (
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
              <p className="font-display text-[10px] sm:text-xs font-bold tracking-[0.12em] uppercase text-white">
                A review by{' '}
                <span className="text-[#E10600]">{latestReview.reviewerName}</span>
              </p>
              <span className="font-numeral text-[10px] sm:text-xs text-white/80 tabular-nums">
                {latestReview.rating !== null && latestReview.rating !== undefined
                  ? `${latestReview.rating}/10`
                  : ''}
              </span>
            </div>
            <p className="text-[10px] sm:text-xs text-white/50 mb-2">
              Written by {latestReview.reviewerName} on {latestReview.reviewDate}
            </p>
            <motion.div
              layout="position"
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <p
                ref={reviewCommentRef}
                className="text-xs sm:text-[13px] text-white/80 leading-relaxed"
                style={
                  reviewExpanded
                    ? undefined
                    : {
                        display: '-webkit-box',
                        WebkitBoxOrient: 'vertical',
                        WebkitLineClamp: 5,
                        overflow: 'hidden',
                      }
                }
              >
                {latestReview.comment}
              </p>
              {(reviewOverflow || reviewExpanded) && (
                <motion.button
                  type="button"
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                  onClick={() => setReviewExpanded((expanded) => !expanded)}
                  className="mt-2 text-[10px] sm:text-xs font-display tracking-[0.12em] uppercase text-[#E10600] hover:text-white transition-colors cursor-pointer"
                >
                  {reviewExpanded ? 'Show less' : 'Read more…'}
                </motion.button>
              )}
            </motion.div>
          </div>
        ) : (
          <p className="text-xs font-display tracking-[0.14em] uppercase text-white/55 inline-flex items-center">
            <span>No reviews yet.</span>
            <BlockCursor active />
          </p>
        )}
      </motion.div>
    </motion.article>
  );
}

export default function ArchiveSection({
  movies,
  genres,
  directors,
  actors,
  movieActors,
  reviews,
  initialGenreId = null,
}) {
  const [activeGenreId, setActiveGenreId] = useState(initialGenreId);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('cards');
  const archiveRef = useRef(null);

  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: archiveRef,
    offset: ['start 75%', 'end end'],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    mass: 0.4,
  });
  const labelParallaxY = useTransform(smoothProgress, [0, 1], [0, -12]);

  useEffect(() => {
    setActiveGenreId(initialGenreId);
  }, [initialGenreId]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const genreFilteredMovies =
    activeGenreId === null
      ? movies
      : movies.filter((m) => getMovieGenreIds(m).includes(Number(activeGenreId)));

  const isFiltering = normalizedQuery !== '' || activeGenreId !== null;

  const getTitleMatchRank = (title) => {
    const lower = String(title || '').toLowerCase();
    if (lower === normalizedQuery) return 0;
    if (lower.startsWith(normalizedQuery)) return 1;
    if (lower.includes(` ${normalizedQuery}`)) return 2;
    return 3;
  };

  const filteredMovies =
    normalizedQuery === ''
      ? genreFilteredMovies
      : genreFilteredMovies
          .filter((m) =>
            String(m.title || '')
              .toLowerCase()
              .includes(normalizedQuery)
          )
          .sort((a, b) => getTitleMatchRank(a.title) - getTitleMatchRank(b.title));

  return (
    <section
      id="archive"
      ref={archiveRef}
      className="relative bg-[#0D0E12] text-white hud-grid-dark py-16 sm:py-24 border-t border-white/10"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
        <div className="flex flex-col lg:flex-row gap-10 lg:gap-14">
          {/* Left Rail: Vertical Rotated ARCHIVE Label + Scroll Progress + Dynamic Genre List */}
          <aside className="lg:w-68 shrink-0">
            <div className="lg:sticky lg:top-24 flex flex-row items-start gap-5">
              <div className="shrink-0 pt-1 flex flex-col items-center gap-4">
                <motion.h2
                  style={shouldReduceMotion ? undefined : { y: labelParallaxY }}
                  className="vertical-archive-label font-title text-3xl sm:text-4xl tracking-[0.28em] text-white/90 select-none will-change-transform"
                >
                  ARCHIVE
                </motion.h2>
                <div className="hidden lg:block w-[2px] h-32 bg-white/12 relative overflow-hidden">
                  <motion.div
                    style={{ scaleY: smoothProgress }}
                    className="w-full h-full bg-[#E10600] origin-top"
                  />
                </div>
              </div>

              <div className="flex-1 flex flex-col gap-4">
                {/* Interactive 3D Gyroscopic Archive Core */}
                <div className="hidden lg:block hud-card-dark border border-white/12 p-3 hud-chamfer-sm">
                  <div className="flex items-center justify-between gap-2 mb-2 px-1">
                    <span className="font-display text-[9px] tracking-[0.2em] uppercase text-[#E10600]">
                      3D Vault Core
                    </span>
                    <span className="font-numeral text-[9px] tracking-[0.14em] text-white/45">
                      DRAG TO INSPECT
                    </span>
                  </div>
                  <div className="relative h-40 w-full hud-inset-dark hud-chamfer-sm overflow-hidden">
                    <ArchiveVault3D
                      activeGenreId={activeGenreId}
                      scrollProgress={smoothProgress}
                      className="w-full h-full"
                    />
                  </div>
                </div>

                <div className="hud-card-dark border border-white/12 p-5 hud-chamfer-sm">
                  <p className="font-display text-[10px] tracking-[0.2em] uppercase text-[#E10600] mb-4">
                    Genres
                  </p>

                {genres.length === 0 ? (
                  <p className="text-xs text-white/45">No genres yet</p>
                ) : (
                  <ul className="flex flex-wrap lg:flex-col gap-2">
                    <li>
                      <motion.button
                        type="button"
                        whileHover={{ x: 2 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => setActiveGenreId(null)}
                        className={`relative w-full text-left px-2.5 py-1.5 text-xs font-display tracking-[0.14em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                          activeGenreId === null
                            ? 'text-white font-bold'
                            : 'text-white/50 hover:text-white'
                        }`}
                      >
                        {activeGenreId === null && (
                          <motion.span
                            layoutId="archive-genre-active"
                            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                            className="absolute inset-0 bg-[#E10600] hud-chamfer-sm -z-0"
                          />
                        )}
                        <span className="relative z-10">
                          All (<span className="font-numeral">{movies.length}</span>)
                        </span>
                      </motion.button>
                    </li>
                    {[...genres].sort((a, b) => String(a.genreName).localeCompare(String(b.genreName), undefined, { sensitivity: 'base' })).map((genre) => {
                      const gid = Number(genre.genreId);
                      const isSelected = Number(activeGenreId) === gid;
                      return (
                        <li key={genre.id}>
                          <motion.button
                            type="button"
                            whileHover={{ x: 2 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => setActiveGenreId(gid)}
                            className={`relative w-full text-left px-2.5 py-1.5 text-xs font-display tracking-[0.14em] uppercase transition-colors cursor-pointer ${
                              isSelected
                                ? 'text-white font-bold'
                                : 'text-white/50 hover:text-white'
                            }`}
                          >
                            {isSelected && (
                              <motion.span
                                layoutId="archive-genre-active"
                                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                                className="absolute inset-0 bg-[#E10600] hud-chamfer-sm -z-0"
                              />
                            )}
                            <span className="relative z-10">{genre.genreName}</span>
                          </motion.button>
                        </li>
                      );
                    })}
                  </ul>
                )}
                </div>
              </div>
            </div>
          </aside>

          {/* Right Column: HUD Title Search Bar + Elevated Motion Movie Cards */}
          <div className="flex-1 min-w-0">
            <div className="hud-card-dark border border-white/14 focus-within:border-[#E10600]/80 transition-colors p-2 sm:p-2.5 hud-chamfer-sm mb-8 flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="hud-inset-dark flex-1 flex items-center gap-3 px-3.5 sm:px-4 min-h-[44px] hud-chamfer-sm">
                <Search
                  size={16}
                  aria-hidden="true"
                  className="text-[#E10600] shrink-0"
                />
                <label htmlFor="archive-title-search" className="sr-only">
                  Search movies by title
                </label>
                <input
                  id="archive-title-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search archive by movie title..."
                  autoComplete="off"
                  className="w-full bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none py-2"
                />
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-numeral text-xs tracking-[0.14em] text-white/60 tabular-nums whitespace-nowrap">
                    {String(filteredMovies.length).padStart(2, '0')} /{' '}
                    {String(genreFilteredMovies.length).padStart(2, '0')}
                  </span>
                  {searchQuery !== '' && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear title search"
                      className="p-1.5 text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer hud-chamfer-sm focus-visible:outline-2 focus-visible:outline-[#E10600]"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>

              <div
                className="inline-flex items-center bg-[#0B0C10] border border-white/12 p-1 hud-chamfer-sm self-end sm:self-auto shrink-0"
                role="group"
                aria-label="Archive view mode"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  aria-pressed={viewMode === 'cards'}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-[11px] font-display tracking-[0.12em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === 'cards'
                      ? 'bg-[#E10600] text-white'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  <LayoutGrid size={13} aria-hidden="true" />
                  <span>Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-pressed={viewMode === 'list'}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-[11px] font-display tracking-[0.12em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === 'list'
                      ? 'bg-[#E10600] text-white'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  <List size={13} aria-hidden="true" />
                  <span>List</span>
                </button>
              </div>
            </div>

            <LayoutGroup>
              {filteredMovies.length === 0 ? (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.25,
                    ease: [0.16, 1, 0.3, 1],
                    layout: { type: 'spring', stiffness: 360, damping: 32 },
                  }}
                  className="hud-card-dark border border-white/15 p-10 hud-chamfer text-center"
                >
                  <p className="font-display text-lg font-bold text-white mb-2">
                    {normalizedQuery !== '' ? 'No matching titles' : 'No movies yet'}
                  </p>
                  <p className="text-sm text-white/60 mb-6">
                    {normalizedQuery !== ''
                      ? `No archived movies match "${searchQuery.trim()}".`
                      : activeGenreId !== null
                        ? 'No movies are assigned to this genre.'
                        : 'The Firestore movies collection is currently empty.'}
                  </p>
                  {normalizedQuery !== '' ? (
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="inline-block px-5 py-2.5 bg-[#E10600] hover:bg-[#B80500] text-white text-xs font-display tracking-[0.15em] uppercase transition-colors cursor-pointer hud-chamfer-sm whitespace-nowrap"
                      >
                        Clear Search
                      </button>
                      {activeGenreId !== null && (
                        <button
                          type="button"
                          onClick={() => setActiveGenreId(null)}
                          className="inline-block px-5 py-2.5 border border-white/25 hover:border-white text-white text-xs font-display tracking-[0.15em] uppercase transition-colors cursor-pointer hud-chamfer-sm whitespace-nowrap"
                        >
                          Show All Genres
                        </button>
                      )}
                    </div>
                  ) : (
                    <Link
                      to="/manage"
                      className="inline-block px-5 py-2.5 bg-[#E10600] hover:bg-[#B80500] text-white text-xs font-display tracking-[0.15em] uppercase transition-colors hud-chamfer-sm"
                    >
                      Add Movies in Manager
                    </Link>
                  )}
                </motion.div>
              ) : viewMode === 'list' ? (
                <motion.div
                  key="archive-list"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="hud-card-dark border border-white/14 hud-chamfer overflow-hidden"
                >
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-white/[0.04] border-b border-white/12 font-display text-[10px] tracking-[0.18em] uppercase text-white/55">
                          <th className="py-3.5 px-4 whitespace-nowrap">ID</th>
                          <th className="py-3.5 px-4">Title</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Director</th>
                          <th className="py-3.5 px-4">Genres</th>
                          <th className="py-3.5 px-4 text-right whitespace-nowrap">Year</th>
                          <th className="py-3.5 px-4 text-right whitespace-nowrap">Duration</th>
                          <th className="py-3.5 px-4 text-right whitespace-nowrap">Rating</th>
                          <th className="py-3.5 px-4 text-right whitespace-nowrap">Links</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10 text-sm">
                        {filteredMovies.map((movie) => {
                          const matchedDirector = directors.find(
                            (d) => Number(d.directorId) === Number(movie.directorId)
                          );
                          const directorLabel = matchedDirector
                            ? `${matchedDirector.firstName} ${matchedDirector.lastName}`.trim()
                            : 'Unknown Director';
                          const genresLabel = resolveMovieGenreNames(movie, genres);

                          return (
                            <tr
                              key={movie.id}
                              className="hover:bg-white/[0.035] transition-colors"
                            >
                              <td className="py-3.5 px-4 font-numeral text-xs text-[#E10600] tabular-nums whitespace-nowrap align-middle">
                                {String(movie.movieId).padStart(2, '0')}
                              </td>
                              <td className="py-3.5 px-4 align-middle">
                                <div className="flex items-center gap-3 min-w-[200px]">
                                  <div className="w-9 h-12 shrink-0 overflow-hidden border border-white/15 bg-[#14161C]">
                                    <PosterFrame
                                      src={movie.posterURL}
                                      alt={movie.title}
                                      movieId={movie.movieId}
                                      shatterOnClick
                                      compactShatter
                                      className="w-full h-full"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="font-title text-base text-white truncate">
                                        {movie.title}
                                      </span>
                                      {movie.receivedOscar === true && (
                                        <Award
                                          size={13}
                                          aria-label="Oscar Winner"
                                          className="text-[#E10600] shrink-0"
                                        />
                                      )}
                                    </div>
                                    <p className="text-xs text-white/50 line-clamp-1">
                                      {movie.description}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-xs text-white/80 whitespace-nowrap align-middle">
                                {directorLabel}
                              </td>
                              <td className="py-3.5 px-4 text-xs text-white/65 align-middle">
                                {genresLabel}
                              </td>
                              <td className="py-3.5 px-4 text-right font-numeral text-xs text-white/85 tabular-nums whitespace-nowrap align-middle">
                                {movie.releaseYear ?? '—'}
                              </td>
                              <td className="py-3.5 px-4 text-right font-numeral text-xs text-white/85 tabular-nums whitespace-nowrap align-middle">
                                {movie.duration ? `${movie.duration} MIN` : '—'}
                              </td>
                              <td className="py-3.5 px-4 text-right font-numeral text-xs text-[#E10600] tabular-nums whitespace-nowrap align-middle">
                                {movie.rating !== null && movie.rating !== undefined
                                  ? `${Number(movie.rating).toFixed(1)}/10`
                                  : '—'}
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap align-middle">
                                {movie.trailerURL ? (
                                  <a
                                    href={movie.trailerURL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-display text-[10px] tracking-[0.14em] uppercase text-white/75 hover:text-[#E10600] transition-colors"
                                  >
                                    <span>Trailer</span>
                                    <ExternalLink size={11} />
                                  </a>
                                ) : (
                                  <span className="text-xs text-white/30">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  layout
                  transition={{
                    layout: { type: 'spring', stiffness: 360, damping: 32, mass: 0.85 },
                  }}
                  className="space-y-8"
                >
                  <AnimatePresence mode="popLayout">
                    {filteredMovies.map((movie, index) => (
                      <ArchiveMovieCard
                        key={movie.id}
                        movie={movie}
                        index={index}
                        genres={genres}
                        directors={directors}
                        actors={actors}
                        movieActors={movieActors}
                        reviews={reviews}
                        isFiltering={isFiltering}
                      />
                    ))}
                  </AnimatePresence>
                </motion.div>
              )}
            </LayoutGroup>
          </div>
        </div>
      </div>
    </section>
  );
}
