import { Fragment, useEffect, useState } from 'react';
import {
  createMovie as createMovieApi,
  deleteMovie as deleteMovieApi,
  getDirectors,
  getGenres,
  getMovieActors,
  getMovies as fetchMoviesApi,
  getReviews,
  updateMovie as updateMovieApi,
} from '../../utils/api';
import {
  existsInCollection,
  getMovieDependencies,
  getMovieGenreIds,
  getNextNumericId,
  isValidOptionalInt,
  isValidOptionalNumber,
} from '../../utils/validators';
import HudFilterBar from '../HudFilterBar';
import MovieItem from './MovieItem';

export default function Movies() {
  const [movies, setMovies] = useState([]);
  const [genres, setGenres] = useState([]);
  const [directors, setDirectors] = useState([]);
  const [movieActors, setMovieActors] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [releaseYear, setReleaseYear] = useState('');
  const [selectedGenreIds, setSelectedGenreIds] = useState([]);
  const [directorId, setDirectorId] = useState('');
  const [duration, setDuration] = useState('');
  const [rating, setRating] = useState('');
  const [receivedOscar, setReceivedOscar] = useState(false);
  const [posterURL, setPosterURL] = useState('');
  const [backdropURL, setBackdropURL] = useState('');
  const [trailerURL, setTrailerURL] = useState('');
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [genreFilter, setGenreFilter] = useState('all');
  const [directorFilter, setDirectorFilter] = useState('all');
  const [oscarFilter, setOscarFilter] = useState('all');
  const [sortBy, setSortBy] = useState('id');
  const [viewMode, setViewMode] = useState('grid');
  const [expandedId, setExpandedId] = useState(null);

  const getMovies = async () => {
    try {
      const [
        moviesData,
        genresData,
        directorsData,
        movieActorsData,
        reviewsData,
      ] = await Promise.all([
        fetchMoviesApi(),
        getGenres(),
        getDirectors(),
        getMovieActors(),
        getReviews(),
      ]);

      setMovies(Array.isArray(moviesData) ? moviesData : []);
      setGenres(Array.isArray(genresData) ? genresData : []);
      setDirectors(Array.isArray(directorsData) ? directorsData : []);
      setMovieActors(Array.isArray(movieActorsData) ? movieActorsData : []);
      setReviews(Array.isArray(reviewsData) ? reviewsData : []);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to load movies.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getMovies();
  }, []);

  const toggleGenreSelection = (gid) => {
    const numericId = Number(gid);
    setSelectedGenreIds((prev) =>
      prev.includes(numericId) ? prev.filter((id) => id !== numericId) : [...prev, numericId]
    );
  };

  const handleAddMovie = async (e) => {
    e.preventDefault();
    setStatusMessage({ type: '', text: '' });

    if (
      !title.trim() ||
      !description.trim() ||
      selectedGenreIds.length === 0 ||
      !directorId
    ) {
      setStatusMessage({
        type: 'error',
        text: 'Title, description, at least one genre, and director are required.',
      });
      return;
    }

    const allGenresValid = selectedGenreIds.every((gid) =>
      existsInCollection(genres, 'genreId', gid)
    );
    if (!allGenresValid) {
      setStatusMessage({
        type: 'error',
        text: 'One or more selected genres do not exist in catalog.',
      });
      return;
    }

    if (!existsInCollection(directors, 'directorId', directorId)) {
      setStatusMessage({ type: 'error', text: 'Selected director does not exist in catalog.' });
      return;
    }

    if (!isValidOptionalInt(releaseYear, 1888, 2100)) {
      setStatusMessage({
        type: 'error',
        text: 'Release year must be an integer between 1888 and 2100.',
      });
      return;
    }

    if (!isValidOptionalNumber(duration, 1, 2000)) {
      setStatusMessage({
        type: 'error',
        text: 'Duration must be a number between 1 and 2000 minutes.',
      });
      return;
    }

    if (!isValidOptionalNumber(rating, 0, 10)) {
      setStatusMessage({ type: 'error', text: 'Rating must be a number between 0 and 10.' });
      return;
    }

    setSubmitting(true);
    try {
      const nextMovieId = getNextNumericId(movies, 'movieId');
      const cleanGenreIds = selectedGenreIds.map(Number);
      const payload = {
        movieId: nextMovieId,
        title: title.trim().slice(0, 200),
        description: description.trim().slice(0, 2000),
        releaseYear: releaseYear.trim() === '' ? null : Number(releaseYear),
        genreIds: cleanGenreIds,
        genreId: cleanGenreIds[0],
        directorId: Number(directorId),
        duration: duration.trim() === '' ? null : Number(duration),
        rating: rating.trim() === '' ? null : Number(rating),
        receivedOscar: Boolean(receivedOscar),
        posterURL: posterURL.trim().slice(0, 1000),
        backdropURL: backdropURL.trim() === '' ? null : backdropURL.trim().slice(0, 1000),
        trailerURL: trailerURL.trim() === '' ? null : trailerURL.trim().slice(0, 1000),
      };

      await createMovieApi(payload);

      setTitle('');
      setDescription('');
      setReleaseYear('');
      setSelectedGenreIds([]);
      setDirectorId('');
      setDuration('');
      setRating('');
      setReceivedOscar(false);
      setPosterURL('');
      setBackdropURL('');
      setTrailerURL('');
      setStatusMessage({
        type: 'success',
        text: `Movie created successfully (ID ${nextMovieId}).`,
      });
      await getMovies();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to create movie.' });
    } finally {
      setSubmitting(false);
    }
  };

  const deleteMovie = async (id, movieObj) => {
    setStatusMessage({ type: '', text: '' });
    const depCheck = getMovieDependencies(movieObj.movieId, movieActors, reviews);
    if (depCheck.blocked) {
      setStatusMessage({ type: 'error', text: depCheck.message });
      return;
    }

    try {
      await deleteMovieApi(id);
      setStatusMessage({ type: 'success', text: `Deleted movie "${movieObj.title}".` });
      await getMovies();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to delete movie.' });
    }
  };

  const updateMovie = async (id, updates) => {
    setStatusMessage({ type: '', text: '' });
    try {
      await updateMovieApi(id, updates);
      setStatusMessage({ type: 'success', text: 'Movie updated successfully.' });
      await getMovies();
      return true;
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to update movie.' });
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
            Add Movie
          </h3>

          {(genres.length === 0 || directors.length === 0) && !loading && (
            <p className="text-xs text-[#E10600] bg-[#E10600]/8 border border-[#E10600]/25 px-3 py-2 mb-4">
              Create at least one genre and one director before adding a movie.
            </p>
          )}

          <form onSubmit={handleAddMovie} className="space-y-4">
            <div>
              <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter movie title"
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
                placeholder="Enter movie synopsis"
                className="w-full px-3.5 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
              />
            </div>

            <div>
              <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1.5">
                Genres * (Select one or more)
              </label>
              {genres.length === 0 ? (
                <p className="text-xs text-[#555963] bg-[#F7F8FA] border border-[#0A0A0C]/15 px-3 py-2">
                  No genres available yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2 p-3 bg-[#F7F8FA] border border-[#0A0A0C]/20">
                  {[...genres]
                    .sort((a, b) =>
                      String(a.genreName).localeCompare(String(b.genreName), undefined, {
                        sensitivity: 'base',
                      })
                    )
                    .map((g) => {
                      const gid = Number(g.genreId);
                      const checked = selectedGenreIds.includes(gid);
                      return (
                        <label
                          key={g.id}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs border cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#0A0A0C] text-white border-[#0A0A0C]'
                              : 'bg-white text-[#0A0A0C] border-[#0A0A0C]/20 hover:border-[#E10600]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleGenreSelection(gid)}
                            className="sr-only"
                          />
                          <span>{g.genreName}</span>
                        </label>
                      );
                    })}
                </div>
              )}
            </div>

            <div>
              <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                Director *
              </label>
              <select
                value={directorId}
                onChange={(e) => setDirectorId(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
              >
                <option value="">Select director</option>
                {directors.map((d) => (
                  <option key={d.id} value={d.directorId}>
                    {d.firstName} {d.lastName} (ID {d.directorId})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                  Year
                </label>
                <input
                  type="number"
                  value={releaseYear}
                  onChange={(e) => setReleaseYear(e.target.value)}
                  placeholder="YYYY"
                  className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                />
              </div>
              <div>
                <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                  Duration
                </label>
                <input
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="MIN"
                  className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                />
              </div>
              <div>
                <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                  Rating
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  placeholder="0-10"
                  className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                />
              </div>
            </div>

            <div>
              <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                Poster URL
              </label>
              <input
                type="text"
                value={posterURL}
                onChange={(e) => setPosterURL(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
              />
            </div>

            <div>
              <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                Backdrop URL (hero)
              </label>
              <input
                type="text"
                value={backdropURL}
                onChange={(e) => setBackdropURL(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
              />
            </div>

            <div>
              <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                Trailer URL (optional)
              </label>
              <input
                type="text"
                value={trailerURL}
                onChange={(e) => setTrailerURL(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#0A0A0C] cursor-pointer">
              <input
                type="checkbox"
                checked={receivedOscar}
                onChange={(e) => setReceivedOscar(e.target.checked)}
                className="accent-[#E10600]"
              />
              <span className="font-display tracking-[0.1em] uppercase">Oscar Winner</span>
            </label>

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
              disabled={submitting || genres.length === 0 || directors.length === 0}
              className="w-full py-2.5 bg-[#E10600] hover:bg-[#B80500] text-white text-xs font-display tracking-[0.16em] uppercase transition-colors cursor-pointer hud-chamfer-sm disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Add Movie'}
            </button>
          </form>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-4">
        {(() => {
          const normalizedQuery = searchQuery.trim().toLowerCase();
          const hasActiveFilters =
            normalizedQuery !== '' ||
            genreFilter !== 'all' ||
            directorFilter !== 'all' ||
            oscarFilter !== 'all' ||
            sortBy !== 'id';

          const filteredMovies = movies
            .filter((movie) => {
              if (
                genreFilter !== 'all' &&
                !getMovieGenreIds(movie).includes(Number(genreFilter))
              ) {
                return false;
              }
              if (
                directorFilter !== 'all' &&
                Number(movie.directorId) !== Number(directorFilter)
              ) {
                return false;
              }
              if (oscarFilter === 'oscar' && movie.receivedOscar !== true) return false;
              if (!normalizedQuery) return true;

              const director = directors.find(
                (d) => Number(d.directorId) === Number(movie.directorId)
              );
              const haystack = [
                movie.title,
                movie.description,
                movie.releaseYear,
                movie.movieId,
                director ? `${director.firstName} ${director.lastName}` : '',
              ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
              return haystack.includes(normalizedQuery);
            })
            .sort((a, b) => {
              if (sortBy === 'title') {
                return String(a.title || '').localeCompare(String(b.title || ''), undefined, {
                  sensitivity: 'base',
                });
              }
              if (sortBy === 'rating') {
                return (Number(b.rating) || 0) - (Number(a.rating) || 0);
              }
              if (sortBy === 'year') {
                return (Number(b.releaseYear) || 0) - (Number(a.releaseYear) || 0);
              }
              return Number(a.movieId) - Number(b.movieId);
            });

          const resetFilters = () => {
            setSearchQuery('');
            setGenreFilter('all');
            setDirectorFilter('all');
            setOscarFilter('all');
            setSortBy('id');
          };

          return (
            <>
              <div className="flex items-center justify-between pb-2 border-b border-[#0A0A0C]/15">
                <h3 className="font-display text-sm font-bold tracking-[0.16em] uppercase text-[#0A0A0C]">
                  Movies ({hasActiveFilters ? `${filteredMovies.length} / ${movies.length}` : movies.length})
                </h3>
              </div>

              {!loading && movies.length > 0 && (
                <HudFilterBar
                  searchId="manage-movies-search"
                  searchValue={searchQuery}
                  onSearchChange={setSearchQuery}
                  searchPlaceholder="Search movies by title, synopsis, director, or year..."
                  filteredCount={filteredMovies.length}
                  totalCount={movies.length}
                  hasActiveFilters={hasActiveFilters}
                  onReset={resetFilters}
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  compact
                >
                  <select
                    aria-label="Filter movies by genre"
                    value={genreFilter}
                    onChange={(e) => setGenreFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-[#F7F8FA] border border-[#0A0A0C]/18 text-xs text-[#0A0A0C] focus:outline-none focus:border-[#E10600]"
                  >
                    <option value="all">All Genres</option>
                    {[...genres]
                      .sort((a, b) =>
                        String(a.genreName).localeCompare(String(b.genreName), undefined, {
                          sensitivity: 'base',
                        })
                      )
                      .map((g) => (
                        <option key={g.id} value={g.genreId}>
                          {g.genreName}
                        </option>
                      ))}
                  </select>

                  <select
                    aria-label="Filter movies by director"
                    value={directorFilter}
                    onChange={(e) => setDirectorFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-[#F7F8FA] border border-[#0A0A0C]/18 text-xs text-[#0A0A0C] focus:outline-none focus:border-[#E10600]"
                  >
                    <option value="all">All Directors</option>
                    {[...directors]
                      .sort((a, b) =>
                        `${a.firstName} ${a.lastName}`.localeCompare(
                          `${b.firstName} ${b.lastName}`,
                          undefined,
                          { sensitivity: 'base' }
                        )
                      )
                      .map((d) => (
                        <option key={d.id} value={d.directorId}>
                          {d.firstName} {d.lastName}
                        </option>
                      ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setOscarFilter((prev) => (prev === 'oscar' ? 'all' : 'oscar'))}
                    className={`px-2.5 py-1.5 text-[11px] font-display tracking-[0.12em] uppercase transition-colors cursor-pointer whitespace-nowrap hud-chamfer-sm ${
                      oscarFilter === 'oscar'
                        ? 'bg-[#E10600] text-white border border-[#E10600]'
                        : 'bg-[#F7F8FA] text-[#555963] border border-[#0A0A0C]/18 hover:text-[#0A0A0C]'
                    }`}
                  >
                    Oscar Winners
                  </button>

                  <select
                    aria-label="Sort movies"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="ml-auto px-2.5 py-1.5 bg-[#F7F8FA] border border-[#0A0A0C]/18 text-xs font-display tracking-[0.08em] uppercase text-[#0A0A0C] focus:outline-none focus:border-[#E10600]"
                  >
                    <option value="id">Sort: ID</option>
                    <option value="title">Sort: Title (A–Z)</option>
                    <option value="rating">Sort: Highest Rated</option>
                    <option value="year">Sort: Newest Year</option>
                  </select>
                </HudFilterBar>
              )}

              {loading ? (
                <p className="text-sm text-[#555963] py-6">Loading movies...</p>
              ) : movies.length === 0 ? (
                <div className="hud-card-light border border-[#0A0A0C]/15 p-8 text-center hud-chamfer-sm">
                  <p className="font-display text-sm font-bold text-[#0A0A0C] mb-1">No movies yet</p>
                  <p className="text-xs text-[#555963]">Create your first movie using the form.</p>
                </div>
              ) : filteredMovies.length === 0 ? (
                <div className="hud-card-light border border-[#0A0A0C]/15 p-8 text-center hud-chamfer-sm">
                  <p className="font-display text-sm font-bold text-[#0A0A0C] mb-1">
                    No matching movies
                  </p>
                  <p className="text-xs text-[#555963] mb-4">
                    Adjust your search or filter selections.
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
                          <th className="py-3 px-4">Title</th>
                          <th className="py-3 px-4 whitespace-nowrap">Director</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">Year</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">Rating</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#0A0A0C]/10 text-sm">
                        {filteredMovies.map((movie) => {
                          const director = directors.find(
                            (d) => Number(d.directorId) === Number(movie.directorId)
                          );
                          const isExpanded = expandedId === movie.id;
                          return (
                            <Fragment key={movie.id}>
                              <tr className="hover:bg-[#F7F8FA] transition-colors">
                                <td className="py-3 px-4 font-numeral text-xs text-[#E10600] tabular-nums whitespace-nowrap align-middle">
                                  #{movie.movieId}
                                </td>
                                <td className="py-3 px-4 font-medium text-[#0A0A0C] align-middle">
                                  <span>{movie.title}</span>
                                  {movie.receivedOscar && (
                                    <span className="ml-2 font-display text-[9px] tracking-[0.14em] uppercase text-[#E10600]">
                                      · OSCAR
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-xs text-[#555963] whitespace-nowrap align-middle">
                                  {director ? `${director.firstName} ${director.lastName}` : '—'}
                                </td>
                                <td className="py-3 px-4 text-right font-numeral text-xs text-[#555963] tabular-nums whitespace-nowrap align-middle">
                                  {movie.releaseYear ?? '—'}
                                </td>
                                <td className="py-3 px-4 text-right font-numeral text-xs font-bold text-[#0A0A0C] tabular-nums whitespace-nowrap align-middle">
                                  {movie.rating !== null && movie.rating !== undefined && movie.rating !== ''
                                    ? Number(movie.rating).toFixed(1)
                                    : '—'}
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap align-middle">
                                  <button
                                    type="button"
                                    onClick={() => setExpandedId(isExpanded ? null : movie.id)}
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
                                  <td colSpan={6} className="p-3 bg-[#F7F8FA]">
                                    <MovieItem
                                      movie={movie}
                                      movieList={movies}
                                      genreList={genres}
                                      directorList={directors}
                                      onDelete={deleteMovie}
                                      onUpdate={updateMovie}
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
                  {filteredMovies.map((movie) => (
                    <MovieItem
                      key={movie.id}
                      movie={movie}
                      movieList={movies}
                      genreList={genres}
                      directorList={directors}
                      onDelete={deleteMovie}
                      onUpdate={updateMovie}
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
