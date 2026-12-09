import { Fragment, useEffect, useState } from 'react';
import {
  createMovieActor as createMovieActorApi,
  deleteMovieActor as deleteMovieActorApi,
  getActors,
  getMovieActors as fetchMovieActorsApi,
  getMovies,
  updateMovieActor as updateMovieActorApi,
} from '../../utils/api';
import { existsInCollection, getNextNumericId } from '../../utils/validators';
import HudFilterBar from '../HudFilterBar';
import MovieActorItem from './MovieActorItem';

export default function MovieActors() {
  const [movieActors, setMovieActors] = useState([]);
  const [movies, setMovies] = useState([]);
  const [actors, setActors] = useState([]);
  const [loading, setLoading] = useState(true);

  const [movieId, setMovieId] = useState('');
  const [actorId, setActorId] = useState('');
  const [characterName, setCharacterName] = useState('');
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [movieFilter, setMovieFilter] = useState('all');
  const [actorFilter, setActorFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [expandedId, setExpandedId] = useState(null);

  const getMovieActors = async () => {
    try {
      const [maData, moviesData, actorsData] = await Promise.all([
        fetchMovieActorsApi(),
        getMovies(),
        getActors(),
      ]);
      setMovieActors(Array.isArray(maData) ? maData : []);
      setMovies(Array.isArray(moviesData) ? moviesData : []);
      setActors(Array.isArray(actorsData) ? actorsData : []);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to load cast credits.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getMovieActors();
  }, []);

  const handleAddMovieActor = async (e) => {
    e.preventDefault();
    setStatusMessage({ type: '', text: '' });

    if (!movieId || !actorId || !characterName.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'Movie, actor, and character name are required.',
      });
      return;
    }

    if (!existsInCollection(movies, 'movieId', movieId)) {
      setStatusMessage({ type: 'error', text: 'Selected movie does not exist in catalog.' });
      return;
    }

    if (!existsInCollection(actors, 'actorId', actorId)) {
      setStatusMessage({ type: 'error', text: 'Selected actor does not exist in catalog.' });
      return;
    }

    setSubmitting(true);
    try {
      const nextMovieActorId = getNextNumericId(movieActors, 'movieActorId');
      await createMovieActorApi({
        movieActorId: nextMovieActorId,
        movieId: Number(movieId),
        actorId: Number(actorId),
        characterName: characterName.trim().slice(0, 150),
      });

      setMovieId('');
      setActorId('');
      setCharacterName('');
      setStatusMessage({
        type: 'success',
        text: `Cast credit created successfully (ID ${nextMovieActorId}).`,
      });
      await getMovieActors();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to create cast credit.' });
    } finally {
      setSubmitting(false);
    }
  };

  const deleteMovieActor = async (id) => {
    setStatusMessage({ type: '', text: '' });
    try {
      await deleteMovieActorApi(id);
      setStatusMessage({ type: 'success', text: 'Cast credit deleted.' });
      await getMovieActors();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to delete cast credit.' });
    }
  };

  const updateMovieActor = async (id, updates) => {
    setStatusMessage({ type: '', text: '' });
    try {
      await updateMovieActorApi(id, updates);
      setStatusMessage({ type: 'success', text: 'Cast credit updated successfully.' });
      await getMovieActors();
      return true;
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to update cast credit.' });
      return false;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-5">
        <div className="hud-card-light border border-[#0A0A0C]/15 p-6 hud-chamfer">
          <div className="hud-metallic-bar h-1.5 -mx-6 -mt-6 mb-5 border-b border-[#0A0A0C]/10" />
          <p className="font-display text-[11px] tracking-[0.2em] uppercase text-[#E10600] mb-1">
            Create Record
          </p>
          <h3 className="font-display text-lg font-bold text-[#0A0A0C] mb-5">
            Link Movie &amp; Actor
          </h3>

          {(movies.length === 0 || actors.length === 0) && !loading && (
            <p className="text-xs text-[#E10600] bg-[#E10600]/8 border border-[#E10600]/25 px-3 py-2 mb-4">
              Create at least one movie and one actor before adding cast credits.
            </p>
          )}

          <form onSubmit={handleAddMovieActor} className="space-y-4">
            <div>
              <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                Movie *
              </label>
              <select
                value={movieId}
                onChange={(e) => setMovieId(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
              >
                <option value="">Select movie</option>
                {movies.map((m) => (
                  <option key={m.id} value={m.movieId}>
                    {m.title} (ID {m.movieId})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                Actor *
              </label>
              <select
                value={actorId}
                onChange={(e) => setActorId(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
              >
                <option value="">Select actor</option>
                {actors.map((a) => (
                  <option key={a.id} value={a.actorId}>
                    {a.firstName} {a.lastName} (ID {a.actorId})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                Character Name *
              </label>
              <input
                type="text"
                value={characterName}
                onChange={(e) => setCharacterName(e.target.value)}
                placeholder="Character name"
                className="w-full px-3.5 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
              />
            </div>

            {statusMessage.text && (
              <p
                className={`text-xs px-3 py-2 border ${
                  statusMessage.type === 'error'
                    ? 'text-[#E10600] bg-[#E10600]/8 border-[#E10600]/25'
                    : 'text-[#0A0A0C] bg-[#ECEEF2] border-[#0A0A0C]/20'
                }`}
              >
                {statusMessage.text}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || movies.length === 0 || actors.length === 0}
              className="w-full py-2.5 bg-[#E10600] hover:bg-[#B80500] text-white text-xs font-display tracking-[0.16em] uppercase transition-colors cursor-pointer hud-chamfer-sm disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Add Cast Credit'}
            </button>
          </form>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-4">
        {(() => {
          const normalizedQuery = searchQuery.trim().toLowerCase();
          const hasActiveFilters =
            normalizedQuery !== '' || movieFilter !== 'all' || actorFilter !== 'all';

          const filteredCast = movieActors.filter((ma) => {
            if (movieFilter !== 'all' && Number(ma.movieId) !== Number(movieFilter)) {
              return false;
            }
            if (actorFilter !== 'all' && Number(ma.actorId) !== Number(actorFilter)) {
              return false;
            }
            if (!normalizedQuery) return true;

            const movie = movies.find((m) => Number(m.movieId) === Number(ma.movieId));
            const actor = actors.find((a) => Number(a.actorId) === Number(ma.actorId));
            const haystack = [
              ma.characterName,
              ma.movieActorId,
              movie?.title,
              actor ? `${actor.firstName} ${actor.lastName}` : '',
            ]
              .filter(Boolean)
              .join(' ')
              .toLowerCase();
            return haystack.includes(normalizedQuery);
          });

          const resetFilters = () => {
            setSearchQuery('');
            setMovieFilter('all');
            setActorFilter('all');
          };

          return (
            <>
              <div className="flex items-center justify-between pb-2 border-b border-[#0A0A0C]/15">
                <h3 className="font-display text-sm font-bold tracking-[0.16em] uppercase text-[#0A0A0C]">
                  Movie Cast Credits ({hasActiveFilters ? `${filteredCast.length} / ${movieActors.length}` : movieActors.length})
                </h3>
              </div>

              {!loading && movieActors.length > 0 && (
                <HudFilterBar
                  searchId="manage-movie-actors-search"
                  searchValue={searchQuery}
                  onSearchChange={setSearchQuery}
                  searchPlaceholder="Search by character, movie, or actor..."
                  filteredCount={filteredCast.length}
                  totalCount={movieActors.length}
                  hasActiveFilters={hasActiveFilters}
                  onReset={resetFilters}
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  compact
                >
                  <select
                    aria-label="Filter cast credits by movie"
                    value={movieFilter}
                    onChange={(e) => setMovieFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-[#F7F8FA] border border-[#0A0A0C]/18 text-xs text-[#0A0A0C] focus:outline-none focus:border-[#E10600]"
                  >
                    <option value="all">All Movies</option>
                    {[...movies]
                      .sort((a, b) =>
                        String(a.title || '').localeCompare(String(b.title || ''), undefined, {
                          sensitivity: 'base',
                        })
                      )
                      .map((m) => (
                        <option key={m.id} value={m.movieId}>
                          {m.title}
                        </option>
                      ))}
                  </select>

                  <select
                    aria-label="Filter cast credits by actor"
                    value={actorFilter}
                    onChange={(e) => setActorFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-[#F7F8FA] border border-[#0A0A0C]/18 text-xs text-[#0A0A0C] focus:outline-none focus:border-[#E10600]"
                  >
                    <option value="all">All Actors</option>
                    {[...actors]
                      .sort((a, b) =>
                        `${a.firstName} ${a.lastName}`.localeCompare(
                          `${b.firstName} ${b.lastName}`,
                          undefined,
                          { sensitivity: 'base' }
                        )
                      )
                      .map((a) => (
                        <option key={a.id} value={a.actorId}>
                          {a.firstName} {a.lastName}
                        </option>
                      ))}
                  </select>
                </HudFilterBar>
              )}

              {loading ? (
                <p className="text-sm text-[#555963] py-6">Loading cast credits...</p>
              ) : movieActors.length === 0 ? (
                <div className="hud-card-light border border-[#0A0A0C]/15 p-8 text-center hud-chamfer-sm">
                  <p className="font-display text-sm font-bold text-[#0A0A0C] mb-1">
                    No cast credits yet
                  </p>
                  <p className="text-xs text-[#555963]">Link movies and actors using the form.</p>
                </div>
              ) : filteredCast.length === 0 ? (
                <div className="hud-card-light border border-[#0A0A0C]/15 p-8 text-center hud-chamfer-sm">
                  <p className="font-display text-sm font-bold text-[#0A0A0C] mb-1">
                    No matching cast credits
                  </p>
                  <p className="text-xs text-[#555963] mb-4">
                    Adjust your search query or movie/actor filters.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-4 py-2 bg-[#E10600] hover:bg-[#B80500] text-white text-xs font-display tracking-[0.14em] uppercase transition-colors cursor-pointer hud-chamfer-sm"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : viewMode === 'list' ? (
                <div className="hud-card-light border border-[#0A0A0C]/15 hud-chamfer overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="hud-metallic-bar border-b border-[#0A0A0C]/12 font-display text-[10px] tracking-[0.18em] uppercase text-[#555963]">
                          <th className="py-3 px-4 whitespace-nowrap">ID</th>
                          <th className="py-3 px-4">Movie</th>
                          <th className="py-3 px-4 whitespace-nowrap">Actor</th>
                          <th className="py-3 px-4">Character</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#0A0A0C]/10 text-sm">
                        {filteredCast.map((ma) => {
                          const movie = movies.find((m) => Number(m.movieId) === Number(ma.movieId));
                          const actor = actors.find((a) => Number(a.actorId) === Number(ma.actorId));
                          const isExpanded = expandedId === ma.id;
                          return (
                            <Fragment key={ma.id}>
                              <tr className="hover:bg-[#F7F8FA] transition-colors">
                                <td className="py-3 px-4 font-numeral text-xs text-[#E10600] tabular-nums whitespace-nowrap align-middle">
                                  #{ma.movieActorId}
                                </td>
                                <td className="py-3 px-4 font-medium text-[#0A0A0C] align-middle">
                                  {movie?.title || `Movie #${ma.movieId}`}
                                </td>
                                <td className="py-3 px-4 text-xs text-[#0A0A0C] whitespace-nowrap align-middle">
                                  {actor
                                    ? `${actor.firstName} ${actor.lastName}`
                                    : `Actor #${ma.actorId}`}
                                </td>
                                <td className="py-3 px-4 text-xs text-[#555963] align-middle">
                                  {ma.characterName || '—'}
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap align-middle">
                                  <button
                                    type="button"
                                    onClick={() => setExpandedId(isExpanded ? null : ma.id)}
                                    aria-expanded={isExpanded}
                                    className={`px-2.5 py-1 text-[10px] font-display tracking-[0.14em] uppercase transition-colors cursor-pointer hud-chamfer-sm ${
                                      isExpanded
                                        ? 'bg-[#0A0A0C] text-white'
                                        : 'border border-[#0A0A0C]/20 text-[#0A0A0C] hover:border-[#E10600] hover:text-[#E10600]'
                                    }`}
                                  >
                                    {isExpanded ? 'Close' : 'Manage'}
                                  </button>
                                </td>
                              </tr>
                              {isExpanded && (
                                <tr>
                                  <td colSpan={5} className="p-3 bg-[#F7F8FA]">
                                    <MovieActorItem
                                      movieActor={ma}
                                      movieActorList={movieActors}
                                      movieList={movies}
                                      actorList={actors}
                                      onDelete={deleteMovieActor}
                                      onUpdate={updateMovieActor}
                                    />
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredCast.map((ma) => (
                    <MovieActorItem
                      key={ma.id}
                      movieActor={ma}
                      movieActorList={movieActors}
                      movieList={movies}
                      actorList={actors}
                      onDelete={deleteMovieActor}
                      onUpdate={updateMovieActor}
                    />
                  ))}
                </div>
              )}
            </>
          );
        })()}
      </div>
    </div>
  );
}
