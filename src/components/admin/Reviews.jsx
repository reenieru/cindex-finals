import { Fragment, useEffect, useState } from 'react';
import {
  createReview as createReviewApi,
  deleteReview as deleteReviewApi,
  getMovies,
  getReviews as fetchReviewsApi,
  updateReview as updateReviewApi,
} from '../../utils/api';
import {
  existsInCollection,
  getNextNumericId,
  isValidOptionalNumber,
} from '../../utils/validators';
import HudFilterBar from '../HudFilterBar';
import ReviewItem from './ReviewItem';

export default function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);

  const [movieId, setMovieId] = useState('');
  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState('');
  const [comment, setComment] = useState('');
  const [reviewDate, setReviewDate] = useState('');
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [movieFilter, setMovieFilter] = useState('all');
  const [minRatingFilter, setMinRatingFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('grid');
  const [expandedId, setExpandedId] = useState(null);

  const getReviews = async () => {
    try {
      const [reviewsData, moviesData] = await Promise.all([
        fetchReviewsApi(),
        getMovies(),
      ]);
      setReviews(Array.isArray(reviewsData) ? reviewsData : []);
      setMovies(Array.isArray(moviesData) ? moviesData : []);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to load reviews.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getReviews();
  }, []);

  const handleAddReview = async (e) => {
    e.preventDefault();
    setStatusMessage({ type: '', text: '' });

    if (
      !movieId ||
      !reviewerName.trim() ||
      !comment.trim() ||
      !reviewDate.trim()
    ) {
      setStatusMessage({
        type: 'error',
        text: 'Movie, reviewer name, comment, and review date are required.',
      });
      return;
    }

    if (!existsInCollection(movies, 'movieId', movieId)) {
      setStatusMessage({ type: 'error', text: 'Selected movie does not exist in catalog.' });
      return;
    }

    if (!isValidOptionalNumber(rating, 0, 10)) {
      setStatusMessage({ type: 'error', text: 'Rating must be between 0 and 10.' });
      return;
    }

    setSubmitting(true);
    try {
      const nextReviewId = getNextNumericId(reviews, 'reviewId');
      await createReviewApi({
        reviewId: nextReviewId,
        movieId: Number(movieId),
        reviewerName: reviewerName.trim().slice(0, 120),
        rating: rating.trim() === '' ? null : Number(rating),
        comment: comment.trim().slice(0, 2000),
        reviewDate: reviewDate.trim().slice(0, 50),
      });

      setMovieId('');
      setReviewerName('');
      setRating('');
      setComment('');
      setReviewDate('');
      setStatusMessage({
        type: 'success',
        text: `Review created successfully (ID ${nextReviewId}).`,
      });
      await getReviews();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to create review.' });
    } finally {
      setSubmitting(false);
    }
  };

  const deleteReview = async (id) => {
    setStatusMessage({ type: '', text: '' });
    try {
      await deleteReviewApi(id);
      setStatusMessage({ type: 'success', text: 'Review deleted.' });
      await getReviews();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to delete review.' });
    }
  };

  const updateReview = async (id, updates) => {
    setStatusMessage({ type: '', text: '' });
    try {
      await updateReviewApi(id, updates);
      setStatusMessage({ type: 'success', text: 'Review updated successfully.' });
      await getReviews();
      return true;
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to update review.' });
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
            Add Review
          </h3>

          {movies.length === 0 && !loading && (
            <p className="text-xs text-[#E10600] bg-[#E10600]/8 border border-[#E10600]/25 px-3 py-2 mb-4">
              Create at least one movie before adding a review.
            </p>
          )}

          <form onSubmit={handleAddReview} className="space-y-4">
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
                Rating (0–10)
              </label>
              <input
                type="number"
                step="0.1"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                placeholder="0-10"
                className="w-full px-3.5 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                  Reviewer Name *
                </label>
                <input
                  type="text"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="Reviewer name"
                  className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                />
              </div>
              <div>
                <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                  Review Date *
                </label>
                <input
                  type="date"
                  value={reviewDate}
                  onChange={(e) => setReviewDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                />
              </div>
            </div>

            <div>
              <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#0A0A0C] mb-1">
                Comment *
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write review comment"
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
              disabled={submitting || movies.length === 0}
              className="w-full py-2.5 bg-[#E10600] hover:bg-[#B80500] text-white text-xs font-display tracking-[0.16em] uppercase transition-colors cursor-pointer hud-chamfer-sm disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Add Review'}
            </button>
          </form>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-4">
        {(() => {
          const normalizedQuery = searchQuery.trim().toLowerCase();
          const hasActiveFilters =
            normalizedQuery !== '' ||
            movieFilter !== 'all' ||
            minRatingFilter !== 'all' ||
            sortBy !== 'newest';

          const filteredReviews = reviews
            .filter((review) => {
              if (movieFilter !== 'all' && Number(review.movieId) !== Number(movieFilter)) {
                return false;
              }
              if (minRatingFilter !== 'all') {
                const r = Number(review.rating);
                if (Number.isNaN(r) || r < Number(minRatingFilter)) return false;
              }
              if (!normalizedQuery) return true;

              const movie = movies.find((m) => Number(m.movieId) === Number(review.movieId));
              const haystack = [
                review.reviewerName,
                review.comment,
                review.reviewDate,
                review.reviewId,
                movie?.title,
              ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
              return haystack.includes(normalizedQuery);
            })
            .sort((a, b) => {
              if (sortBy === 'highest-rating') {
                return (Number(b.rating) || 0) - (Number(a.rating) || 0);
              }
              if (sortBy === 'id') {
                return Number(a.reviewId) - Number(b.reviewId);
              }
              const dateCmp = String(b.reviewDate || '').localeCompare(String(a.reviewDate || ''));
              if (dateCmp !== 0) return dateCmp;
              return Number(b.reviewId) - Number(a.reviewId);
            });

          const resetFilters = () => {
            setSearchQuery('');
            setMovieFilter('all');
            setMinRatingFilter('all');
            setSortBy('newest');
          };

          return (
            <>
              <div className="flex items-center justify-between pb-2 border-b border-[#0A0A0C]/15">
                <h3 className="font-display text-sm font-bold tracking-[0.16em] uppercase text-[#0A0A0C]">
                  Reviews ({hasActiveFilters ? `${filteredReviews.length} / ${reviews.length}` : reviews.length})
                </h3>
              </div>

              {!loading && reviews.length > 0 && (
                <HudFilterBar
                  searchId="manage-reviews-search"
                  searchValue={searchQuery}
                  onSearchChange={setSearchQuery}
                  searchPlaceholder="Search by reviewer, movie, or comment..."
                  filteredCount={filteredReviews.length}
                  totalCount={reviews.length}
                  hasActiveFilters={hasActiveFilters}
                  onReset={resetFilters}
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  compact
                >
                  <select
                    aria-label="Filter reviews by movie"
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
                    aria-label="Filter reviews by minimum rating"
                    value={minRatingFilter}
                    onChange={(e) => setMinRatingFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-[#F7F8FA] border border-[#0A0A0C]/18 text-xs text-[#0A0A0C] focus:outline-none focus:border-[#E10600]"
                  >
                    <option value="all">All Ratings</option>
                    <option value="9">Rating 9+</option>
                    <option value="7">Rating 7+</option>
                    <option value="5">Rating 5+</option>
                  </select>

                  <select
                    aria-label="Sort reviews"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="ml-auto px-2.5 py-1.5 bg-[#F7F8FA] border border-[#0A0A0C]/18 text-xs font-display tracking-[0.08em] uppercase text-[#0A0A0C] focus:outline-none focus:border-[#E10600]"
                  >
                    <option value="newest">Sort: Newest</option>
                    <option value="highest-rating">Sort: Highest Rated</option>
                    <option value="id">Sort: ID</option>
                  </select>
                </HudFilterBar>
              )}

              {loading ? (
                <p className="text-sm text-[#555963] py-6">Loading reviews...</p>
              ) : reviews.length === 0 ? (
                <div className="hud-card-light border border-[#0A0A0C]/15 p-8 text-center hud-chamfer-sm">
                  <p className="font-display text-sm font-bold text-[#0A0A0C] mb-1">
                    No reviews yet
                  </p>
                  <p className="text-xs text-[#555963]">Create your first review using the form.</p>
                </div>
              ) : filteredReviews.length === 0 ? (
                <div className="hud-card-light border border-[#0A0A0C]/15 p-8 text-center hud-chamfer-sm">
                  <p className="font-display text-sm font-bold text-[#0A0A0C] mb-1">
                    No matching reviews
                  </p>
                  <p className="text-xs text-[#555963] mb-4">
                    Adjust your search query or rating filter.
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
                          <th className="py-3 px-4 whitespace-nowrap">Reviewer</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">Rating</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">Date</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#0A0A0C]/10 text-sm">
                        {filteredReviews.map((review) => {
                          const movie = movies.find(
                            (m) => Number(m.movieId) === Number(review.movieId)
                          );
                          const isExpanded = expandedId === review.id;
                          return (
                            <Fragment key={review.id}>
                              <tr className="hover:bg-[#F7F8FA] transition-colors">
                                <td className="py-3 px-4 font-numeral text-xs text-[#E10600] tabular-nums whitespace-nowrap align-middle">
                                  #{review.reviewId}
                                </td>
                                <td className="py-3 px-4 font-medium text-[#0A0A0C] align-middle">
                                  {movie?.title || `Movie #${review.movieId}`}
                                </td>
                                <td className="py-3 px-4 text-xs text-[#0A0A0C] whitespace-nowrap align-middle">
                                  {review.reviewerName || '—'}
                                </td>
                                <td className="py-3 px-4 text-right font-numeral text-xs font-bold text-[#0A0A0C] tabular-nums whitespace-nowrap align-middle">
                                  {review.rating !== null &&
                                  review.rating !== undefined &&
                                  review.rating !== ''
                                    ? Number(review.rating).toFixed(1)
                                    : '—'}
                                </td>
                                <td className="py-3 px-4 text-right font-numeral text-xs text-[#555963] tabular-nums whitespace-nowrap align-middle">
                                  {review.reviewDate || '—'}
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap align-middle">
                                  <button
                                    type="button"
                                    onClick={() => setExpandedId(isExpanded ? null : review.id)}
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
                                    <ReviewItem
                                      review={review}
                                      reviewList={reviews}
                                      movieList={movies}
                                      onDelete={deleteReview}
                                      onUpdate={updateReview}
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
                  {filteredReviews.map((review) => (
                    <ReviewItem
                      key={review.id}
                      review={review}
                      reviewList={reviews}
                      movieList={movies}
                      onDelete={deleteReview}
                      onUpdate={updateReview}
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
