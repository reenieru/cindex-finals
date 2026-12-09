import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Trash2, Edit3, Check, X } from 'lucide-react';
import { auth } from '../../config/firebase';
import {
  existsInCollection,
  isPositiveInt,
  isUniqueNumericId,
  isValidOptionalNumber,
} from '../../utils/validators';
import DeleteConfirmNotice from './DeleteConfirmNotice';

export default function ReviewItem({
  review,
  reviewList,
  movieList,
  onDelete,
  onUpdate,
}) {
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [newReviewId, setNewReviewId] = useState('');
  const [newMovieId, setNewMovieId] = useState('');
  const [newReviewerName, setNewReviewerName] = useState('');
  const [newRating, setNewRating] = useState('');
  const [newComment, setNewComment] = useState('');
  const [newReviewDate, setNewReviewDate] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const isOwner = !review.userId || review.userId === auth.currentUser?.uid;

  const matchedMovie = movieList.find((m) => Number(m.movieId) === Number(review.movieId));
  const movieTitle = matchedMovie ? matchedMovie.title : 'Unknown Movie';

  const handleUpdate = async (e) => {
    e.preventDefault();
    setFeedback('');

    const updates = {};
    if (newReviewId.trim() !== '') {
      if (!isPositiveInt(newReviewId)) {
        setFeedback('Review ID must be a positive integer.');
        return;
      }
      if (!isUniqueNumericId(reviewList, 'reviewId', newReviewId, review.id)) {
        setFeedback(`Review ID ${newReviewId} is already in use.`);
        return;
      }
      updates.reviewId = Number(newReviewId);
    }
    if (newMovieId !== '') {
      if (!existsInCollection(movieList, 'movieId', newMovieId)) {
        setFeedback('Selected movie does not exist.');
        return;
      }
      updates.movieId = Number(newMovieId);
    }
    if (newReviewerName.trim() !== '') {
      updates.reviewerName = newReviewerName.trim().slice(0, 120);
    }
    if (newRating.trim() !== '') {
      if (!isValidOptionalNumber(newRating, 0, 10)) {
        setFeedback('Rating must be between 0 and 10.');
        return;
      }
      updates.rating = Number(newRating);
    }
    if (newComment.trim() !== '') {
      updates.comment = newComment.trim().slice(0, 2000);
    }
    if (newReviewDate.trim() !== '') {
      updates.reviewDate = newReviewDate.trim().slice(0, 50);
    }

    if (Object.keys(updates).length === 0) {
      setFeedback('Enter at least one value to update.');
      return;
    }

    setBusy(true);
    try {
      const ok = await onUpdate(review.id, updates);
      if (ok) {
        setNewReviewId('');
        setNewMovieId('');
        setNewReviewerName('');
        setNewRating('');
        setNewComment('');
        setNewReviewDate('');
        setEditing(false);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(review.id);
      setConfirmingDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <motion.div
      layout="position"
      className={`hud-card-light border transition-colors p-5 hud-chamfer-sm ${
        editing || confirmingDelete
          ? 'border-[#E10600]/45'
          : 'border-[#0A0A0C]/15 hover:border-[#0A0A0C]/30'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3 mb-1.5">
            <span className="font-display text-xs font-bold tracking-[0.16em] text-[#E10600] tabular-nums">
              ID {review.reviewId}
            </span>
            <h4 className="font-display text-sm sm:text-base font-bold text-[#0A0A0C]">
              {review.reviewerName}
            </h4>
            <span className="text-[10px] sm:text-xs font-display text-[#0A0A0C] tabular-nums">
              {review.rating !== null && review.rating !== undefined ? `${review.rating}/10` : ''}
            </span>
          </div>
          <p className="text-[10px] sm:text-xs text-[#555963] mb-2">
            Movie: <span className="font-medium text-[#0A0A0C]">{movieTitle}</span> ·{' '}
            <span>{review.reviewDate}</span>
          </p>
          <p className="text-xs sm:text-[13px] text-[#555963] leading-relaxed">{review.comment}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isOwner ? (
            <>
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setEditing((prev) => !prev);
                  setConfirmingDelete(false);
                  setFeedback('');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-xs font-display tracking-[0.12em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                  editing
                    ? 'bg-[#0A0A0C] text-white border-[#0A0A0C]'
                    : 'border-[#0A0A0C]/20 text-[#0A0A0C] hover:border-[#E10600] hover:text-[#E10600]'
                }`}
              >
                {editing ? <X size={13} /> : <Edit3 size={13} />}
                <span>{editing ? 'Cancel' : 'Edit'}</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setConfirmingDelete((prev) => !prev);
                  setEditing(false);
                  setFeedback('');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-xs font-display tracking-[0.12em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                  confirmingDelete
                    ? 'bg-[#E10600] text-white border-[#E10600]'
                    : 'border-[#E10600]/35 text-[#E10600] hover:bg-[#E10600] hover:text-white'
                }`}
              >
                <Trash2 size={13} />
                <span>Delete</span>
              </motion.button>
            </>
          ) : (
            <span className="font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] px-2.5 py-1 border border-[#0A0A0C]/15">
              Owner only
            </span>
          )}
        </div>
      </div>

      <DeleteConfirmNotice
        open={confirmingDelete}
        itemLabel={`review by ${review.reviewerName} on "${movieTitle}"`}
        busy={deleting}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={handleConfirmDelete}
      />

      <AnimatePresence initial={false}>
        {editing && (
          <motion.form
            onSubmit={handleUpdate}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <motion.div
              initial={{ y: -8, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -8, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="mt-5 pt-4 border-t border-[#0A0A0C]/10 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                    New Review ID
                  </label>
                  <input
                    type="number"
                    value={newReviewId}
                    onChange={(e) => setNewReviewId(e.target.value)}
                    placeholder={String(review.reviewId)}
                    className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                  />
                </div>
                <div>
                  <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                    New Reviewer Name
                  </label>
                  <input
                    type="text"
                    value={newReviewerName}
                    onChange={(e) => setNewReviewerName(e.target.value)}
                    placeholder={review.reviewerName}
                    className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                  />
                </div>
                <div>
                  <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                    New Rating (0–10)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={newRating}
                    onChange={(e) => setNewRating(e.target.value)}
                    placeholder={
                      review.rating !== null && review.rating !== undefined ? String(review.rating) : '0-10'
                    }
                    className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                    New Movie
                  </label>
                  <select
                    value={newMovieId}
                    onChange={(e) => setNewMovieId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                  >
                    <option value="">Keep current ({movieTitle})</option>
                    {movieList.map((m) => (
                      <option key={m.id} value={m.movieId}>
                        {m.title} (ID {m.movieId})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                    New Review Date
                  </label>
                  <input
                    type="date"
                    value={newReviewDate}
                    onChange={(e) => setNewReviewDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                  New Comment
                </label>
                <textarea
                  rows={2}
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder={review.comment}
                  className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                />
              </div>

              {feedback && (
                <p className="text-xs text-[#E10600] bg-[#E10600]/8 border border-[#E10600]/25 px-3 py-2">
                  {feedback}
                </p>
              )}

              <motion.button
                type="submit"
                whileTap={{ scale: 0.97 }}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0A0A0C] hover:bg-[#E10600] text-white text-xs font-display tracking-[0.14em] uppercase transition-colors cursor-pointer disabled:opacity-50"
              >
                <Check size={14} />
                <span>{busy ? 'Saving...' : 'Save Update'}</span>
              </motion.button>
            </motion.div>
          </motion.form>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
