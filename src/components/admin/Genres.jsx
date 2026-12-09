import { Fragment, useEffect, useState } from 'react';
import {
  createGenre as createGenreApi,
  deleteGenre as deleteGenreApi,
  getGenres as fetchGenresApi,
  getMovies,
  updateGenre as updateGenreApi,
} from '../../utils/api';
import { getGenreDependencies, getMovieGenreIds, getNextNumericId } from '../../utils/validators';
import HudFilterBar from '../HudFilterBar';
import GenreItem from './GenreItem';

export default function Genres() {
  const [genres, setGenres] = useState([]);
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);

  const [genreName, setGenreName] = useState('');
  const [description, setDescription] = useState('');
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [usageFilter, setUsageFilter] = useState('all');
  const [sortBy, setSortBy] = useState('az');
  const [viewMode, setViewMode] = useState('grid');
  const [expandedId, setExpandedId] = useState(null);

  const getGenres = async () => {
    try {
      const [genresData, moviesData] = await Promise.all([
        fetchGenresApi(),
        getMovies(),
      ]);
      setGenres(Array.isArray(genresData) ? genresData : []);
      setMovies(Array.isArray(moviesData) ? moviesData : []);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to load genres.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getGenres();
  }, []);

  const handleAddGenre = async (e) => {
    e.preventDefault();
    setStatusMessage({ type: '', text: '' });

    if (!genreName.trim() || !description.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'Genre name and description are required.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const nextGenreId = getNextNumericId(genres, 'genreId');
      await createGenreApi({
        genreId: nextGenreId,
        genreName: genreName.trim().slice(0, 100),
        description: description.trim().slice(0, 1000),
      });

      setGenreName('');
      setDescription('');
      setStatusMessage({
        type: 'success',
        text: `Genre created successfully (ID ${nextGenreId}).`,
      });
      await getGenres();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to create genre.' });
    } finally {
      setSubmitting(false);
    }
  };

  const deleteGenre = async (id, genreObj) => {
    setStatusMessage({ type: '', text: '' });
    const depCheck = getGenreDependencies(genreObj.genreId, movies);
    if (depCheck.blocked) {
      setStatusMessage({ type: 'error', text: depCheck.message });
      return;
    }

    try {
      await deleteGenreApi(id);
      setStatusMessage({ type: 'success', text: `Deleted genre "${genreObj.genreName}".` });
      await getGenres();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to delete genre.' });
    }
  };

  const updateGenre = async (id, updates) => {
    setStatusMessage({ type: '', text: '' });
    try {
      await updateGenreApi(id, updates);
      setStatusMessage({ type: 'success', text: 'Genre updated successfully.' });
      await getGenres();
      return true;
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to update genre.' });
      return false;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Create Form */}
      <div className="lg:col-span-5">
        <div className="hud-card-light border border-[#0A0A0C]/15 p-6 hud-chamfer">
          <div className="hud-metallic-bar h-1.5 -mx-6 -mt-6 mb-5 border-b border-[#0A0A0C]/10" />
          <p className="font-display text-[11px] tracking-[0.2em] uppercase text-[#E10600] mb-1">
            Create Record
          </p>
          <h3 className="font-display text-lg font-bold text-[#0A0A0C] mb-5">
            Add Genre
          </h3>

          <form onSubmit={handleAddGenre} className="space-y-4">
            <div>
              <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                Genre Name *
              </label>
              <input
                type="text"
                value={genreName}
                onChange={(e) => setGenreName(e.target.value)}
                placeholder="Enter genre name"
                className="w-full px-3.5 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
              />
            </div>

            <div>
              <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                Description *
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter genre description"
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
              disabled={submitting}
              className="w-full py-2.5 bg-[#E10600] hover:bg-[#B80500] text-white text-xs font-display tracking-[0.16em] uppercase transition-colors cursor-pointer hud-chamfer-sm disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Add Genre'}
            </button>
          </form>
        </div>
      </div>

      {/* Existing Records List */}
      <div className="lg:col-span-7 space-y-4">
        {(() => {
          const normalizedQuery = searchQuery.trim().toLowerCase();
          const hasActiveFilters =
            normalizedQuery !== '' || usageFilter !== 'all' || sortBy !== 'az';

          const genreMovieCount = (genreId) =>
            movies.filter((m) => getMovieGenreIds(m).includes(Number(genreId))).length;

          const filteredGenres = genres
            .filter((genre) => {
              const count = genreMovieCount(genre.genreId);
              if (usageFilter === 'in-use' && count === 0) return false;
              if (usageFilter === 'unused' && count > 0) return false;
              if (!normalizedQuery) return true;
              const haystack = [genre.genreName, genre.description, genre.genreId]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
              return haystack.includes(normalizedQuery);
            })
            .sort((a, b) => {
              if (sortBy === 'most-movies') {
                const diff = genreMovieCount(b.genreId) - genreMovieCount(a.genreId);
                if (diff !== 0) return diff;
              } else if (sortBy === 'id') {
                return Number(a.genreId) - Number(b.genreId);
              }
              return String(a.genreName).localeCompare(String(b.genreName), undefined, {
                sensitivity: 'base',
              });
            });

          const resetFilters = () => {
            setSearchQuery('');
            setUsageFilter('all');
            setSortBy('az');
          };

          return (
            <>
              <div className="flex items-center justify-between pb-2 border-b border-[#0A0A0C]/15">
                <h3 className="font-display text-sm font-bold tracking-[0.16em] uppercase text-[#0A0A0C]">
                  Genres ({hasActiveFilters ? `${filteredGenres.length} / ${genres.length}` : genres.length})
                </h3>
              </div>

              {!loading && genres.length > 0 && (
                <HudFilterBar
                  searchId="manage-genres-search"
                  searchValue={searchQuery}
                  onSearchChange={setSearchQuery}
                  searchPlaceholder="Search genres by name or description..."
                  filteredCount={filteredGenres.length}
                  totalCount={genres.length}
                  hasActiveFilters={hasActiveFilters}
                  onReset={resetFilters}
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  compact
                >
                  <div className="flex items-center gap-1.5" role="group" aria-label="Genre usage filter">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'in-use', label: 'In Use' },
                      { id: 'unused', label: 'Unused' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setUsageFilter(opt.id)}
                        className={`px-2.5 py-1 text-[11px] font-display tracking-[0.12em] uppercase transition-colors cursor-pointer whitespace-nowrap hud-chamfer-sm ${
                          usageFilter === opt.id
                            ? 'bg-[#0A0A0C] text-white border border-[#0A0A0C]'
                            : 'bg-[#F7F8FA] text-[#555963] border border-[#0A0A0C]/15 hover:text-[#0A0A0C]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Sort genres"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="ml-auto px-2.5 py-1.5 bg-[#F7F8FA] border border-[#0A0A0C]/18 text-xs font-display tracking-[0.08em] uppercase text-[#0A0A0C] focus:outline-none focus:border-[#E10600]"
                  >
                    <option value="az">Sort: Name (A–Z)</option>
                    <option value="most-movies">Sort: Most Movies</option>
                    <option value="id">Sort: ID</option>
                  </select>
                </HudFilterBar>
              )}

              {loading ? (
                <p className="text-sm text-[#555963] py-6">Loading genres...</p>
              ) : genres.length === 0 ? (
                <div className="hud-card-light border border-[#0A0A0C]/15 p-8 text-center hud-chamfer-sm">
                  <p className="font-display text-sm font-bold text-[#0A0A0C] mb-1">No genres yet</p>
                  <p className="text-xs text-[#555963]">Create your first genre using the form.</p>
                </div>
              ) : filteredGenres.length === 0 ? (
                <div className="hud-card-light border border-[#0A0A0C]/15 p-8 text-center hud-chamfer-sm">
                  <p className="font-display text-sm font-bold text-[#0A0A0C] mb-1">
                    No matching genres
                  </p>
                  <p className="text-xs text-[#555963] mb-4">
                    Adjust your search query or usage filter.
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
                          <th className="py-3 px-4 whitespace-nowrap">Genre</th>
                          <th className="py-3 px-4">Description</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">Movies</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#0A0A0C]/10 text-sm">
                        {filteredGenres.map((genre) => {
                          const count = genreMovieCount(genre.genreId);
                          const isExpanded = expandedId === genre.id;
                          return (
                            <Fragment key={genre.id}>
                              <tr className="hover:bg-[#F7F8FA] transition-colors">
                                <td className="py-3 px-4 font-numeral text-xs text-[#E10600] tabular-nums whitespace-nowrap align-top">
                                  #{genre.genreId}
                                </td>
                                <td className="py-3 px-4 font-medium text-[#0A0A0C] whitespace-nowrap align-top">
                                  {genre.genreName}
                                </td>
                                <td className="py-3 px-4 text-xs text-[#555963] max-w-xs align-top leading-relaxed">
                                  {genre.description}
                                </td>
                                <td className="py-3 px-4 text-right font-numeral text-xs text-[#0A0A0C] tabular-nums whitespace-nowrap align-top">
                                  {count}
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap align-top">
                                  <button
                                    type="button"
                                    onClick={() => setExpandedId(isExpanded ? null : genre.id)}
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
                                    <GenreItem
                                      genre={genre}
                                      genreList={genres}
                                      onDelete={deleteGenre}
                                      onUpdate={updateGenre}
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
                  {filteredGenres.map((genre) => (
                    <GenreItem
                      key={genre.id}
                      genre={genre}
                      genreList={genres}
                      onDelete={deleteGenre}
                      onUpdate={updateGenre}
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
