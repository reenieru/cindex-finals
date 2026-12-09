import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { ArrowUpRight, Layers } from 'lucide-react';
import { getGenres, getMovies } from '../utils/api';
import {
  CipherDecode,
  HudCornerBracketsSweep,
  MaskedTitleReveal,
  TelemetryProgressBar,
} from '../components/HudMotionPrimitives';
import HudFilterBar from '../components/HudFilterBar';
import { useHudInView } from '../hooks/useHudInView';
import { getMovieGenreIds } from '../utils/validators';

function GenreCard({ genre, index, relatedMovies, isFiltering = false }) {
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
      className="group relative hud-card-light border border-[#0A0A0C]/15 hover:border-[#0A0A0C]/30 hud-chamfer flex flex-col justify-between overflow-hidden transition-colors"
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
              text={`GENRE ${String(genre.genreId).padStart(2, '0')}`}
              active={cardActive}
              durationMs={480}
              delayMs={isFiltering ? 0 : Math.min(index * 50, 220)}
              showCursor
              hideCursorOnComplete
              cursorTone="dark"
            />
          </span>
          <span className="text-xs font-medium text-[#555963] tabular-nums">
            {relatedMovies.length} {relatedMovies.length === 1 ? 'Movie' : 'Movies'}
          </span>
        </div>

        <div className="p-6">
          <h2 className="font-title text-xl tracking-[0.03em] text-[#0A0A0C] mb-2">
            {genre.genreName}
          </h2>
          <p className="text-sm text-[#555963] leading-relaxed mb-5">
            {genre.description}
          </p>

          <div className="border-t border-[#0A0A0C]/10 pt-4">
            <p className="font-display text-[10px] tracking-[0.18em] uppercase text-[#555963] mb-2.5">
              Catalog Titles
            </p>
            {relatedMovies.length === 0 ? (
              <p className="text-xs text-[#555963]">No movies yet</p>
            ) : (
              <ul className="space-y-1.5">
                {relatedMovies.map((movie, itemIdx) => (
                  <motion.li
                    key={movie.id}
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
                    className="flex items-center justify-between gap-2 text-sm py-1 border-b border-[#0A0A0C]/5 last:border-b-0"
                  >
                    <Link
                      to={`/?genre=${genre.genreId}#archive`}
                      className="text-[#0A0A0C] hover:text-[#E10600] font-medium transition-colors truncate"
                    >
                      {movie.title}
                    </Link>
                    <span className="font-display text-[11px] text-[#555963] tabular-nums shrink-0">
                      {movie.releaseYear ?? '—'}
                    </span>
                  </motion.li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="px-6 py-3.5 bg-[#F2F4F8] border-t border-[#0A0A0C]/10">
        <Link
          to={`/?genre=${genre.genreId}#archive`}
          className="inline-flex items-center gap-1.5 font-display text-[11px] tracking-[0.16em] uppercase text-[#0A0A0C] hover:text-[#E10600] transition-colors"
        >
          <span>View in Archive</span>
          <ArrowUpRight
            size={13}
            className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </Link>
      </div>
    </motion.article>
  );
}

export default function GenresPage() {
  const [genres, setGenres] = useState([]);
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('az');
  const [viewMode, setViewMode] = useState('grid');

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const [genresData, moviesData] = await Promise.all([getGenres(), getMovies()]);

        if (!active) return;
        setGenres(Array.isArray(genresData) ? genresData : []);
        setMovies(Array.isArray(moviesData) ? moviesData : []);
        setError('');
      } catch (err) {
        if (active) setError(err.message || 'Failed to load genres.');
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
              Classification Index
            </p>
            <h1 className="font-title text-3xl sm:text-5xl text-[#0A0A0C] tracking-[0.04em]">
              <MaskedTitleReveal text="Genres" />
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
              <span>Manage Genres</span>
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
              Loading Genres
            </p>
          </div>
        ) : genres.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="hud-card-light border border-[#0A0A0C]/15 p-12 hud-chamfer text-center max-w-xl mx-auto"
          >
            <Layers size={28} className="text-[#E10600] mx-auto mb-4" />
            <h2 className="font-title text-xl text-[#0A0A0C] mb-2">
              No genres yet
            </h2>
            <p className="text-sm text-[#555963] mb-6">
              Add genre categories in the catalog manager to organize films.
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
            const hasActiveFilters =
              normalizedQuery !== '' || statusFilter !== 'all' || sortBy !== 'az';

            const enrichedGenres = genres.map((genre) => {
              const relatedMovies = movies.filter((m) =>
                getMovieGenreIds(m).includes(Number(genre.genreId))
              );
              return { genre, relatedMovies };
            });

            const filteredGenres = enrichedGenres
              .filter(({ genre, relatedMovies }) => {
                if (statusFilter === 'with-movies' && relatedMovies.length === 0) return false;
                if (statusFilter === 'empty' && relatedMovies.length > 0) return false;
                if (!normalizedQuery) return true;
                const haystack = [
                  genre.genreName,
                  genre.description,
                  ...relatedMovies.map((m) => m.title),
                ]
                  .filter(Boolean)
                  .join(' ')
                  .toLowerCase();
                return haystack.includes(normalizedQuery);
              })
              .sort((a, b) => {
                if (sortBy === 'most-movies') {
                  if (b.relatedMovies.length !== a.relatedMovies.length) {
                    return b.relatedMovies.length - a.relatedMovies.length;
                  }
                } else if (sortBy === 'id') {
                  return Number(a.genre.genreId) - Number(b.genre.genreId);
                }
                return String(a.genre.genreName).localeCompare(String(b.genre.genreName), undefined, {
                  sensitivity: 'base',
                });
              });

            const resetFilters = () => {
              setSearchQuery('');
              setStatusFilter('all');
              setSortBy('az');
            };

            return (
              <>
                <HudFilterBar
                  searchId="genres-directory-search"
                  searchValue={searchQuery}
                  onSearchChange={setSearchQuery}
                  searchPlaceholder="Filter genres by name, description, or film..."
                  filteredCount={filteredGenres.length}
                  totalCount={genres.length}
                  hasActiveFilters={hasActiveFilters}
                  onReset={resetFilters}
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  className="mb-8"
                >
                  <div className="flex items-center gap-1.5" role="group" aria-label="Movie assignment filter">
                    {[
                      { id: 'all', label: 'All Genres' },
                      { id: 'with-movies', label: 'With Movies' },
                      { id: 'empty', label: 'Unassigned' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setStatusFilter(opt.id)}
                        className={`px-3 py-1.5 text-[11px] font-display tracking-[0.12em] uppercase transition-colors cursor-pointer whitespace-nowrap hud-chamfer-sm ${
                          statusFilter === opt.id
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
                      htmlFor="genres-sort"
                      className="font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] whitespace-nowrap"
                    >
                      Sort
                    </label>
                    <select
                      id="genres-sort"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="px-3 py-1.5 bg-[#F7F8FA] border border-[#0A0A0C]/18 text-xs font-display tracking-[0.1em] uppercase text-[#0A0A0C] focus:outline-none focus:border-[#E10600]"
                    >
                      <option value="az">Name (A–Z)</option>
                      <option value="most-movies">Most Movies</option>
                      <option value="id">Genre ID</option>
                    </select>
                  </div>
                </HudFilterBar>

                <LayoutGroup>
                  {filteredGenres.length === 0 ? (
                    <motion.div
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="hud-card-light border border-[#0A0A0C]/15 p-10 hud-chamfer text-center max-w-lg mx-auto"
                    >
                      <h2 className="font-title text-lg text-[#0A0A0C] mb-2">
                        No matching genres
                      </h2>
                      <p className="text-sm text-[#555963] mb-5">
                        Try adjusting your search query or status filter.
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
                      key="genres-list"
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
                              <th className="py-3.5 px-5 whitespace-nowrap">Genre</th>
                              <th className="py-3.5 px-5">Description</th>
                              <th className="py-3.5 px-5">Catalog Titles</th>
                              <th className="py-3.5 px-5 text-right whitespace-nowrap">Movies</th>
                              <th className="py-3.5 px-5 text-right whitespace-nowrap">Archive</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#0A0A0C]/10 text-sm">
                            {filteredGenres.map(({ genre, relatedMovies }) => (
                              <tr
                                key={genre.id}
                                className="hover:bg-[#F7F8FA] transition-colors"
                              >
                                <td className="py-3.5 px-5 font-numeral text-xs text-[#E10600] tabular-nums whitespace-nowrap align-top">
                                  {String(genre.genreId).padStart(2, '0')}
                                </td>
                                <td className="py-3.5 px-5 font-title text-base text-[#0A0A0C] whitespace-nowrap align-top">
                                  {genre.genreName}
                                </td>
                                <td className="py-3.5 px-5 text-xs sm:text-sm text-[#555963] max-w-md align-top leading-relaxed">
                                  {genre.description}
                                </td>
                                <td className="py-3.5 px-5 text-xs text-[#0A0A0C] max-w-sm align-top leading-relaxed">
                                  {relatedMovies.length === 0 ? (
                                    <span className="text-[#555963]">No movies yet</span>
                                  ) : (
                                    relatedMovies.map((movie, idx) => (
                                      <span key={movie.id}>
                                        {idx > 0 && (
                                          <span aria-hidden="true" className="text-[#555963] mx-1.5">
                                            ·
                                          </span>
                                        )}
                                        <Link
                                          to={`/?genre=${genre.genreId}#archive`}
                                          className="hover:text-[#E10600] font-medium transition-colors"
                                        >
                                          {movie.title}
                                        </Link>
                                      </span>
                                    ))
                                  )}
                                </td>
                                <td className="py-3.5 px-5 text-right font-numeral text-xs text-[#0A0A0C] tabular-nums whitespace-nowrap align-top">
                                  {relatedMovies.length}
                                </td>
                                <td className="py-3.5 px-5 text-right whitespace-nowrap align-top">
                                  <Link
                                    to={`/?genre=${genre.genreId}#archive`}
                                    className="inline-flex items-center gap-1 font-display text-[11px] tracking-[0.14em] uppercase text-[#0A0A0C] hover:text-[#E10600] transition-colors"
                                  >
                                    <span>View</span>
                                    <ArrowUpRight size={13} />
                                  </Link>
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
                        {filteredGenres.map(({ genre, relatedMovies }, index) => (
                          <GenreCard
                            key={genre.id}
                            genre={genre}
                            index={index}
                            relatedMovies={relatedMovies}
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
