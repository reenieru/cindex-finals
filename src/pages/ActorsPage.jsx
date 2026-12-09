import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { ArrowUpRight, Users } from 'lucide-react';
import { getActors, getMovieActors, getMovies } from '../utils/api';
import {
  CipherDecode,
  HudCornerBracketsSweep,
  MaskedTitleReveal,
  TelemetryProgressBar,
} from '../components/HudMotionPrimitives';
import HudFilterBar from '../components/HudFilterBar';
import { useHudInView } from '../hooks/useHudInView';
import { getMovieGenreIds } from '../utils/validators';

function ActorCard({ actor, index, credits, isFiltering = false }) {
  const { isInView, shouldReduceMotion, motionProps } = useHudInView({
    delay: isFiltering ? 0 : Math.min(index * 0.05, 0.22),
    amount: 0.1,
  });
  const cardActive = isFiltering || isInView;

  return (
    <motion.article
      ref={motionProps.ref}
      layout
      initial={motionProps.initial}
      animate={isFiltering ? { opacity: 1, y: 0, scale: 1 } : motionProps.animate}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.16, ease: [0.16, 1, 0.3, 1] } }}
      whileHover={shouldReduceMotion ? undefined : { y: -5 }}
      transition={{
        ...motionProps.transition,
        y: { type: 'spring', stiffness: 420, damping: 28 },
        layout: shouldReduceMotion
          ? { duration: 0 }
          : { type: 'spring', stiffness: 360, damping: 32, mass: 0.85 },
      }}
      className="group relative hud-card-light border border-[#0A0A0C]/15 hover:border-[#0A0A0C]/30 hud-chamfer overflow-hidden flex flex-col justify-between transition-colors"
    >
      <TelemetryProgressBar
        active={cardActive}
        durationMs={480}
        delayMs={isFiltering ? 0 : Math.min(index * 50, 220)}
      />
      {!shouldReduceMotion && (
        <HudCornerBracketsSweep
          active={cardActive}
          delay={isFiltering ? 0 : Math.min(index * 0.05, 0.22)}
          tone="light"
        />
      )}

      <div>
        <div className="relative overflow-hidden hud-metallic-bar px-6 py-4 border-b border-[#0A0A0C]/12 flex items-center justify-between gap-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-[140%] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] bg-[linear-gradient(115deg,transparent_25%,rgba(255,255,255,0.48)_50%,transparent_75%)] skew-x-[-18deg]"
          />
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#E10600] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
          <span className="font-display text-xs font-bold tracking-[0.18em] text-[#E10600] tabular-nums">
            <CipherDecode
              text={`ACTOR ${String(actor.actorId).padStart(2, '0')}`}
              active={cardActive}
              durationMs={480}
              delayMs={isFiltering ? 0 : Math.min(index * 50, 220)}
              showCursor
              hideCursorOnComplete
              cursorTone="dark"
            />
          </span>
          <span className="text-xs font-medium text-[#555963] tabular-nums">
            {credits.length} {credits.length === 1 ? 'Credit' : 'Credits'}
          </span>
        </div>

        <div className="p-6">
          <h2 className="font-title text-xl tracking-[0.03em] text-[#0A0A0C] mb-1.5">
            {actor.firstName} {actor.lastName}
          </h2>
          <div className="flex items-center gap-2 text-xs text-[#555963] mb-5">
            <span>{actor.nationality || 'Nationality not set'}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Born {actor.birthyear ?? '—'}</span>
          </div>

          <div className="border-t border-[#0A0A0C]/10 pt-4">
            <p className="font-display text-[10px] tracking-[0.18em] uppercase text-[#555963] mb-2.5">
              Appearances
            </p>
            {credits.length === 0 ? (
              <p className="text-xs text-[#555963]">No cast credits yet</p>
            ) : (
              <ul className="space-y-1.5">
                {credits.map((credit, itemIdx) => (
                  <motion.li
                    key={credit.id}
                    initial={shouldReduceMotion ? false : { opacity: 0, x: -6 }}
                    animate={
                      shouldReduceMotion
                        ? { opacity: 1 }
                        : cardActive
                          ? { opacity: 1, x: 0 }
                          : { opacity: 0, x: -6 }
                    }
                    transition={{
                      duration: 0.24,
                      delay: shouldReduceMotion ? 0 : Math.min(index * 0.04 + itemIdx * 0.035, 0.35),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="text-sm flex items-baseline justify-between gap-3 py-1 border-b border-[#0A0A0C]/5 last:border-b-0"
                  >
                    {credit.movie ? (
                      <Link
                        to={
                          getMovieGenreIds(credit.movie).length > 0
                            ? `/?genre=${getMovieGenreIds(credit.movie)[0]}#archive`
                            : '/#archive'
                        }
                        className="font-medium text-[#0A0A0C] hover:text-[#E10600] transition-colors truncate"
                      >
                        {credit.movie.title}
                      </Link>
                    ) : (
                      <span className="text-[#555963]">Unknown Movie</span>
                    )}
                    <span className="text-xs text-[#555963] shrink-0">
                      as {credit.characterName}
                    </span>
                  </motion.li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export default function ActorsPage() {
  const [actors, setActors] = useState([]);
  const [movieActors, setMovieActors] = useState([]);
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [nationalityFilter, setNationalityFilter] = useState('all');
  const [creditsFilter, setCreditsFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [viewMode, setViewMode] = useState('grid');

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const [actorsData, movieActorsData, moviesData] = await Promise.all([
          getActors(),
          getMovieActors(),
          getMovies(),
        ]);

        if (!active) return;
        setActors(Array.isArray(actorsData) ? actorsData : []);
        setMovieActors(Array.isArray(movieActorsData) ? movieActorsData : []);
        setMovies(Array.isArray(moviesData) ? moviesData : []);
        setError('');
      } catch (err) {
        if (active) setError(err.message || 'Failed to load actors.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-[calc(100vh-59px)] bg-[#F7F8FA] hud-grid-light py-12 sm:py-16 px-4 sm:px-8">
      <div className="max-w-[1440px] mx-auto">
        <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 mb-10 border-b border-[#0A0A0C]/15">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="font-display text-xs tracking-[0.24em] uppercase text-[#E10600] mb-2">
              Talent Roster
            </p>
            <h1 className="font-title text-3xl sm:text-5xl text-[#0A0A0C] tracking-[0.04em]">
              <MaskedTitleReveal text="Actors" />
            </h1>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <Link
              to="/manage"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0A0A0C] hover:bg-[#E10600] text-white text-xs font-display tracking-[0.15em] uppercase transition-colors hud-chamfer-sm shadow-sm self-start sm:self-auto"
            >
              <span>Manage Actors</span>
              <ArrowUpRight size={14} />
            </Link>
          </motion.div>
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute bottom-0 left-0 w-32 h-[2px] bg-[#E10600] origin-left"
          />
        </div>

        {error && (
          <p className="text-xs text-[#E10600] bg-[#E10600]/8 border border-[#E10600]/25 px-4 py-3 mb-6">
            {error}
          </p>
        )}

        {loading ? (
          <div className="py-20 text-center">
            <div className="w-8 h-8 border-2 border-[#0A0A0C]/20 border-t-[#E10600] rounded-full animate-spin mx-auto mb-3" />
            <p className="font-display text-xs tracking-[0.18em] uppercase text-[#555963]">
              Loading Actors
            </p>
          </div>
        ) : actors.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="hud-card-light border border-[#0A0A0C]/15 p-12 hud-chamfer text-center max-w-xl mx-auto"
          >
            <Users size={28} className="text-[#E10600] mx-auto mb-4" />
            <h2 className="font-title text-xl text-[#0A0A0C] mb-2">
              No actors yet
            </h2>
            <p className="text-sm text-[#555963] mb-6">
              Add actor profiles and cast credits in the catalog manager to populate this directory.
            </p>
            <Link
              to="/manage"
              className="inline-block px-5 py-2.5 bg-[#E10600] hover:bg-[#B80500] text-white text-xs font-display tracking-[0.15em] uppercase transition-colors hud-chamfer-sm"
            >
              Open Catalog Manager
            </Link>
          </motion.div>
        ) : (
          (() => {
            const normalizedQuery = searchQuery.trim().toLowerCase();
            const nationalities = Array.from(
              new Set(
                actors
                  .map((a) => String(a.nationality || '').trim())
                  .filter(Boolean)
              )
            ).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));

            const hasActiveFilters =
              normalizedQuery !== '' ||
              nationalityFilter !== 'all' ||
              creditsFilter !== 'all' ||
              sortBy !== 'name';

            const enrichedActors = actors.map((actor) => {
              const credits = movieActors
                .filter((ma) => Number(ma.actorId) === Number(actor.actorId))
                .map((ma) => {
                  const movie = movies.find((m) => Number(m.movieId) === Number(ma.movieId));
                  return {
                    id: ma.id,
                    movie,
                    characterName: ma.characterName,
                  };
                });
              return { actor, credits };
            });

            const filteredActors = enrichedActors
              .filter(({ actor, credits }) => {
                if (
                  nationalityFilter !== 'all' &&
                  String(actor.nationality || '').trim() !== nationalityFilter
                ) {
                  return false;
                }
                if (creditsFilter === 'credited' && credits.length === 0) return false;
                if (creditsFilter === 'uncredited' && credits.length > 0) return false;
                if (!normalizedQuery) return true;

                const haystack = [
                  actor.firstName,
                  actor.lastName,
                  `${actor.firstName || ''} ${actor.lastName || ''}`,
                  actor.nationality,
                  actor.birthyear,
                  ...credits.flatMap((c) => [c.characterName, c.movie?.title]),
                ]
                  .filter(Boolean)
                  .join(' ')
                  .toLowerCase();
                return haystack.includes(normalizedQuery);
              })
              .sort((a, b) => {
                if (sortBy === 'most-credits') {
                  if (b.credits.length !== a.credits.length) {
                    return b.credits.length - a.credits.length;
                  }
                } else if (sortBy === 'birthyear') {
                  const yearA = Number(a.actor.birthyear) || 9999;
                  const yearB = Number(b.actor.birthyear) || 9999;
                  if (yearA !== yearB) return yearA - yearB;
                } else if (sortBy === 'id') {
                  return Number(a.actor.actorId) - Number(b.actor.actorId);
                }
                const nameA = `${a.actor.firstName || ''} ${a.actor.lastName || ''}`.trim();
                const nameB = `${b.actor.firstName || ''} ${b.actor.lastName || ''}`.trim();
                return nameA.localeCompare(nameB, undefined, { sensitivity: 'base' });
              });

            const resetFilters = () => {
              setSearchQuery('');
              setNationalityFilter('all');
              setCreditsFilter('all');
              setSortBy('name');
            };

            return (
              <>
                <HudFilterBar
                  searchId="actors-directory-search"
                  searchValue={searchQuery}
                  onSearchChange={setSearchQuery}
                  searchPlaceholder="Search actors by name, nationality, character, or movie..."
                  filteredCount={filteredActors.length}
                  totalCount={actors.length}
                  hasActiveFilters={hasActiveFilters}
                  onReset={resetFilters}
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  className="mb-8"
                >
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="actors-nationality-filter"
                      className="font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] whitespace-nowrap"
                    >
                      Nationality
                    </label>
                    <select
                      id="actors-nationality-filter"
                      value={nationalityFilter}
                      onChange={(e) => setNationalityFilter(e.target.value)}
                      className="px-3 py-1.5 bg-[#F7F8FA] border border-[#0A0A0C]/18 text-xs text-[#0A0A0C] focus:outline-none focus:border-[#E10600]"
                    >
                      <option value="all">All Nationalities</option>
                      {nationalities.map((nat) => (
                        <option key={nat} value={nat}>
                          {nat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5" role="group" aria-label="Credits filter">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'credited', label: 'With Credits' },
                      { id: 'uncredited', label: 'No Credits' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCreditsFilter(opt.id)}
                        className={`px-3 py-1.5 text-[11px] font-display tracking-[0.12em] uppercase transition-colors cursor-pointer whitespace-nowrap hud-chamfer-sm ${
                          creditsFilter === opt.id
                            ? 'bg-[#0A0A0C] text-white border border-[#0A0A0C]'
                            : 'bg-[#F7F8FA] text-[#555963] border border-[#0A0A0C]/15 hover:text-[#0A0A0C]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="ml-auto flex items-center gap-2">
                    <label
                      htmlFor="actors-sort"
                      className="font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] whitespace-nowrap"
                    >
                      Sort
                    </label>
                    <select
                      id="actors-sort"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="px-3 py-1.5 bg-[#F7F8FA] border border-[#0A0A0C]/18 text-xs font-display tracking-[0.1em] uppercase text-[#0A0A0C] focus:outline-none focus:border-[#E10600]"
                    >
                      <option value="name">Name (A–Z)</option>
                      <option value="most-credits">Most Credits</option>
                      <option value="birthyear">Birth Year</option>
                      <option value="id">Actor ID</option>
                    </select>
                  </div>
                </HudFilterBar>

                <LayoutGroup>
                  {filteredActors.length === 0 ? (
                    <motion.div
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="hud-card-light border border-[#0A0A0C]/15 p-10 hud-chamfer text-center max-w-lg mx-auto"
                    >
                      <h2 className="font-title text-lg text-[#0A0A0C] mb-2">
                        No matching actors
                      </h2>
                      <p className="text-sm text-[#555963] mb-5">
                        Try adjusting your search query or nationality filter.
                      </p>
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="px-5 py-2 bg-[#E10600] hover:bg-[#B80500] text-white text-xs font-display tracking-[0.15em] uppercase transition-colors cursor-pointer hud-chamfer-sm"
                      >
                        Reset Filters
                      </button>
                    </motion.div>
                  ) : viewMode === 'list' ? (
                    <motion.div
                      key="actors-list"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="hud-card-light border border-[#0A0A0C]/15 hud-chamfer overflow-hidden"
                    >
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="hud-metallic-bar border-b border-[#0A0A0C]/12 font-display text-[10px] tracking-[0.18em] uppercase text-[#555963]">
                              <th className="py-3.5 px-5 whitespace-nowrap">ID</th>
                              <th className="py-3.5 px-5 whitespace-nowrap">Actor</th>
                              <th className="py-3.5 px-5 whitespace-nowrap">Nationality</th>
                              <th className="py-3.5 px-5 whitespace-nowrap">Born</th>
                              <th className="py-3.5 px-5">Appearances</th>
                              <th className="py-3.5 px-5 text-right whitespace-nowrap">Credits</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#0A0A0C]/10 text-sm">
                            {filteredActors.map(({ actor, credits }) => (
                              <tr
                                key={actor.id}
                                className="hover:bg-[#F7F8FA] transition-colors"
                              >
                                <td className="py-3.5 px-5 font-numeral text-xs text-[#E10600] tabular-nums whitespace-nowrap align-top">
                                  {String(actor.actorId).padStart(2, '0')}
                                </td>
                                <td className="py-3.5 px-5 font-title text-base text-[#0A0A0C] whitespace-nowrap align-top">
                                  {actor.firstName} {actor.lastName}
                                </td>
                                <td className="py-3.5 px-5 text-xs text-[#555963] whitespace-nowrap align-top">
                                  {actor.nationality || '—'}
                                </td>
                                <td className="py-3.5 px-5 font-numeral text-xs text-[#0A0A0C] tabular-nums whitespace-nowrap align-top">
                                  {actor.birthyear ?? '—'}
                                </td>
                                <td className="py-3.5 px-5 text-xs text-[#0A0A0C] max-w-md align-top leading-relaxed">
                                  {credits.length === 0 ? (
                                    <span className="text-[#555963]">No cast credits yet</span>
                                  ) : (
                                    credits.map((credit, idx) => (
                                      <span key={credit.id}>
                                        {idx > 0 && (
                                          <span aria-hidden="true" className="text-[#555963] mx-1.5">
                                            ·
                                          </span>
                                        )}
                                        {credit.movie ? (
                                          <Link
                                            to={
                                              getMovieGenreIds(credit.movie).length > 0
                                                ? `/?genre=${getMovieGenreIds(credit.movie)[0]}#archive`
                                                : '/#archive'
                                            }
                                            className="font-medium hover:text-[#E10600] transition-colors"
                                          >
                                            {credit.movie.title}
                                          </Link>
                                        ) : (
                                          <span className="text-[#555963]">Unknown Movie</span>
                                        )}
                                        <span className="text-[#555963]">
                                          {' '}
                                          (as {credit.characterName})
                                        </span>
                                      </span>
                                    ))
                                  )}
                                </td>
                                <td className="py-3.5 px-5 text-right font-numeral text-xs text-[#0A0A0C] tabular-nums whitespace-nowrap align-top">
                                  {credits.length}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      layout
                      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                    >
                      <AnimatePresence mode="popLayout">
                        {filteredActors.map(({ actor, credits }, index) => (
                          <ActorCard
                            key={actor.id}
                            actor={actor}
                            index={index}
                            credits={credits}
                            isFiltering={hasActiveFilters}
                          />
                        ))}
                      </AnimatePresence>
                    </motion.div>
                  )}
                </LayoutGroup>
              </>
            );
          })()
        )}
      </div>
    </main>
  );
}
