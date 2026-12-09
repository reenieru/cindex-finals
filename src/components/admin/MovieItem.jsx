import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Trash2, Edit3, Check, X, Award } from 'lucide-react';
import { auth } from '../../config/firebase';
import {
  existsInCollection,
  getMovieGenreIds,
  isPositiveInt,
  isUniqueNumericId,
  isValidOptionalInt,
  isValidOptionalNumber,
  resolveMovieGenreNames,
} from '../../utils/validators';
import DeleteConfirmNotice from './DeleteConfirmNotice';

export default function MovieItem({
  movie,
  movieList,
  genreList,
  directorList,
  onDelete,
  onUpdate,
}) {
  const currentGenreIds = getMovieGenreIds(movie);

  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [newMovieId, setNewMovieId] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newReleaseYear, setNewReleaseYear] = useState('');
  const [newGenreIds, setNewGenreIds] = useState(currentGenreIds);
  const [hasGenresChanged, setHasGenresChanged] = useState(false);
  const [newDirectorId, setNewDirectorId] = useState('');
  const [newDuration, setNewDuration] = useState('');
  const [newRating, setNewRating] = useState('');
  const [newReceivedOscar, setNewReceivedOscar] = useState(Boolean(movie.receivedOscar));
  const [hasOscarChanged, setHasOscarChanged] = useState(false);
  const [newPosterURL, setNewPosterURL] = useState('');
  const [newBackdropURL, setNewBackdropURL] = useState('');
  const [newTrailerURL, setNewTrailerURL] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const isOwner = !movie.userId || movie.userId === auth.currentUser?.uid;

  const genreName = resolveMovieGenreNames(movie, genreList);
  const matchedDirector = directorList.find(
    (d) => Number(d.directorId) === Number(movie.directorId)
  );
  const directorName = matchedDirector
    ? `${matchedDirector.firstName} ${matchedDirector.lastName}`.trim()
    : 'Unknown Director';

  const toggleEditGenre = (gid) => {
    const numericId = Number(gid);
    setHasGenresChanged(true);
    setNewGenreIds((prev) =>
      prev.includes(numericId) ? prev.filter((id) => id !== numericId) : [...prev, numericId]
    );
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setFeedback('');

    const updates = {};

    if (newMovieId.trim() !== '') {
      if (!isPositiveInt(newMovieId)) {
        setFeedback('Movie ID must be a positive integer.');
        return;
      }
      if (!isUniqueNumericId(movieList, 'movieId', newMovieId, movie.id)) {
        setFeedback(`Movie ID ${newMovieId} is already in use.`);
        return;
      }
      updates.movieId = Number(newMovieId);
    }

    if (newTitle.trim() !== '') {
      updates.title = newTitle.trim().slice(0, 200);
    }
    if (newDescription.trim() !== '') {
      updates.description = newDescription.trim().slice(0, 2000);
    }
    if (newReleaseYear.trim() !== '') {
      if (!isValidOptionalInt(newReleaseYear, 1888, 2100)) {
        setFeedback('Release year must be an integer between 1888 and 2100.');
        return;
      }
      updates.releaseYear = Number(newReleaseYear);
    }
    if (hasGenresChanged) {
      if (newGenreIds.length === 0) {
        setFeedback('Select at least one genre.');
        return;
      }
      const allValid = newGenreIds.every((gid) => existsInCollection(genreList, 'genreId', gid));
      if (!allValid) {
        setFeedback('One or more selected genres do not exist.');
        return;
      }
      const cleanGenreIds = newGenreIds.map(Number);
      updates.genreIds = cleanGenreIds;
      updates.genreId = cleanGenreIds[0];
    }
    if (newDirectorId !== '') {
      if (!existsInCollection(directorList, 'directorId', newDirectorId)) {
        setFeedback('Selected director does not exist.');
        return;
      }
      updates.directorId = Number(newDirectorId);
    }
    if (newDuration.trim() !== '') {
      if (!isValidOptionalNumber(newDuration, 1, 2000)) {
        setFeedback('Duration must be between 1 and 2000 minutes.');
        return;
      }
      updates.duration = Number(newDuration);
    }
    if (newRating.trim() !== '') {
      if (!isValidOptionalNumber(newRating, 0, 10)) {
        setFeedback('Rating must be between 0 and 10.');
        return;
      }
      updates.rating = Number(newRating);
    }
    if (hasOscarChanged) {
      updates.receivedOscar = Boolean(newReceivedOscar);
    }
    if (newPosterURL.trim() !== '') {
      updates.posterURL = newPosterURL.trim().slice(0, 1000);
    }
    if (newBackdropURL.trim() !== '') {
      updates.backdropURL = newBackdropURL.trim().slice(0, 1000);
    }
    if (newTrailerURL.trim() !== '') {
      updates.trailerURL = newTrailerURL.trim().slice(0, 1000);
    }

    if (Object.keys(updates).length === 0) {
      setFeedback('Enter at least one value to update.');
      return;
    }

    setBusy(true);
    try {
      const ok = await onUpdate(movie.id, updates);
      if (ok) {
        setNewMovieId('');
        setNewTitle('');
        setNewDescription('');
        setNewReleaseYear('');
        setHasGenresChanged(false);
        setNewDirectorId('');
        setNewDuration('');
        setNewRating('');
        setHasOscarChanged(false);
        setNewPosterURL('');
        setNewBackdropURL('');
        setNewTrailerURL('');
        setEditing(false);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(movie.id, movie);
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
              ID {movie.movieId}
            </span>
            <h4 className="font-display text-base font-bold text-[#0A0A0C]">
              {movie.title}
            </h4>
            {movie.receivedOscar === true && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#E10600] text-white text-[10px] font-display tracking-[0.12em] uppercase">
                <Award size={11} />
                <span>Oscar Winner</span>
              </span>
            )}
          </div>
          <p className="text-xs text-[#555963] mb-2">
            Directed by <span className="font-medium text-[#0A0A0C]">{directorName}</span> ·{' '}
            <span>{genreName}</span> ·{' '}
            <span className="tabular-nums">{movie.releaseYear ?? '—'}</span> ·{' '}
            <span className="tabular-nums">{movie.duration ? `${movie.duration} MIN` : '—'}</span> ·{' '}
            <span className="tabular-nums">
              {movie.rating !== null && movie.rating !== undefined ? `${movie.rating}/10` : '—'}
            </span>
          </p>
          <p className="text-sm text-[#555963] leading-relaxed">{movie.description}</p>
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
                  setNewGenreIds(getMovieGenreIds(movie));
                  setHasGenresChanged(false);
                  setNewReceivedOscar(Boolean(movie.receivedOscar));
                  setHasOscarChanged(false);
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
        itemLabel={`movie "${movie.title}"`}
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
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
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
                    New Movie ID
                  </label>
                  <input
                    type="number"
                    value={newMovieId}
                    onChange={(e) => setNewMovieId(e.target.value)}
                    placeholder={String(movie.movieId)}
                    className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                    New Title
                  </label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder={movie.title}
                    className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                  New Description
                </label>
                <textarea
                  rows={2}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder={movie.description}
                  className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                />
              </div>

              <div>
                <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1.5">
                  Genres (Select one or more)
                </label>
                <div className="flex flex-wrap gap-2 p-3 bg-[#F7F8FA] border border-[#0A0A0C]/20">
                  {[...genreList].sort((a, b) => String(a.genreName).localeCompare(String(b.genreName), undefined, { sensitivity: 'base' })).map((g) => {
                    const gid = Number(g.genreId);
                    const checked = newGenreIds.includes(gid);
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
                          onChange={() => toggleEditGenre(gid)}
                          className="sr-only"
                        />
                        <span>{g.genreName}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                  New Director
                </label>
                <select
                  value={newDirectorId}
                  onChange={(e) => setNewDirectorId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                >
                  <option value="">Keep current ({directorName})</option>
                  {directorList.map((d) => (
                    <option key={d.id} value={d.directorId}>
                      {d.firstName} {d.lastName} (ID {d.directorId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                    Release Year
                  </label>
                  <input
                    type="number"
                    value={newReleaseYear}
                    onChange={(e) => setNewReleaseYear(e.target.value)}
                    placeholder={movie.releaseYear ? String(movie.releaseYear) : 'YYYY'}
                    className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                  />
                </div>
                <div>
                  <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                    Duration (MIN)
                  </label>
                  <input
                    type="number"
                    value={newDuration}
                    onChange={(e) => setNewDuration(e.target.value)}
                    placeholder={movie.duration ? String(movie.duration) : 'MIN'}
                    className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                  />
                </div>
                <div>
                  <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                    Rating (0–10)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={newRating}
                    onChange={(e) => setNewRating(e.target.value)}
                    placeholder={
                      movie.rating !== null && movie.rating !== undefined ? String(movie.rating) : '0-10'
                    }
                    className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                    New Poster URL
                  </label>
                  <input
                    type="text"
                    value={newPosterURL}
                    onChange={(e) => setNewPosterURL(e.target.value)}
                    placeholder={movie.posterURL || 'https://...'}
                    className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                  />
                </div>
                <div>
                  <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                    New Backdrop URL
                  </label>
                  <input
                    type="text"
                    value={newBackdropURL}
                    onChange={(e) => setNewBackdropURL(e.target.value)}
                    placeholder={movie.backdropURL || 'https://...'}
                    className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                  />
                </div>
                <div>
                  <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                    New Trailer URL (optional)
                  </label>
                  <input
                    type="text"
                    value={newTrailerURL}
                    onChange={(e) => setNewTrailerURL(e.target.value)}
                    placeholder={movie.trailerURL || 'https://...'}
                    className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[#0A0A0C] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newReceivedOscar}
                  onChange={(e) => {
                    setNewReceivedOscar(e.target.checked);
                    setHasOscarChanged(true);
                  }}
                  className="accent-[#E10600]"
                />
                <span className="font-display tracking-[0.1em] uppercase">Oscar Winner</span>
              </label>

              {feedback && (
                <p className="text-xs text-[#E10600] bg-[#E10600]/8 border border-[#E10600]/25 px-3 py-2">
                  {feedback}
                </p>
              )}

              <div>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0A0A0C] hover:bg-[#E10600] text-white text-xs font-display tracking-[0.14em] uppercase transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Check size={14} />
                  <span>{busy ? 'Saving...' : 'Save Update'}</span>
                </motion.button>
              </div>
            </motion.div>
          </motion.form>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
