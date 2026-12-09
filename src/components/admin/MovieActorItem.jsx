import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Trash2, Edit3, Check, X } from 'lucide-react';
import { auth } from '../../config/firebase';
import { existsInCollection, isPositiveInt, isUniqueNumericId } from '../../utils/validators';
import DeleteConfirmNotice from './DeleteConfirmNotice';

export default function MovieActorItem({
  movieActor,
  movieActorList,
  movieList,
  actorList,
  onDelete,
  onUpdate,
}) {
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [newMovieActorId, setNewMovieActorId] = useState('');
  const [newMovieId, setNewMovieId] = useState('');
  const [newActorId, setNewActorId] = useState('');
  const [newCharacterName, setNewCharacterName] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const isOwner = !movieActor.userId || movieActor.userId === auth.currentUser?.uid;

  const matchedMovie = movieList.find((m) => Number(m.movieId) === Number(movieActor.movieId));
  const matchedActor = actorList.find((a) => Number(a.actorId) === Number(movieActor.actorId));
  const movieTitle = matchedMovie ? matchedMovie.title : 'Unknown Movie';
  const actorName = matchedActor
    ? `${matchedActor.firstName} ${matchedActor.lastName}`.trim()
    : 'Unknown Actor';

  const handleUpdate = async (e) => {
    e.preventDefault();
    setFeedback('');

    const updates = {};
    if (newMovieActorId.trim() !== '') {
      if (!isPositiveInt(newMovieActorId)) {
        setFeedback('Cast ID must be a positive integer.');
        return;
      }
      if (!isUniqueNumericId(movieActorList, 'movieActorId', newMovieActorId, movieActor.id)) {
        setFeedback(`Cast ID ${newMovieActorId} is already in use.`);
        return;
      }
      updates.movieActorId = Number(newMovieActorId);
    }
    if (newMovieId !== '') {
      if (!existsInCollection(movieList, 'movieId', newMovieId)) {
        setFeedback('Selected movie does not exist.');
        return;
      }
      updates.movieId = Number(newMovieId);
    }
    if (newActorId !== '') {
      if (!existsInCollection(actorList, 'actorId', newActorId)) {
        setFeedback('Selected actor does not exist.');
        return;
      }
      updates.actorId = Number(newActorId);
    }
    if (newCharacterName.trim() !== '') {
      updates.characterName = newCharacterName.trim().slice(0, 150);
    }

    if (Object.keys(updates).length === 0) {
      setFeedback('Enter at least one value to update.');
      return;
    }

    setBusy(true);
    try {
      const ok = await onUpdate(movieActor.id, updates);
      if (ok) {
        setNewMovieActorId('');
        setNewMovieId('');
        setNewActorId('');
        setNewCharacterName('');
        setEditing(false);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(movieActor.id, movieActor);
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
              ID {movieActor.movieActorId}
            </span>
            <h4 className="font-display text-base font-bold text-[#0A0A0C]">
              {actorName}
            </h4>
          </div>
          <p className="text-sm text-[#555963]">
            as <span className="font-medium text-[#0A0A0C]">{movieActor.characterName}</span> in{' '}
            <span className="font-medium text-[#0A0A0C]">{movieTitle}</span>
          </p>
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
        itemLabel={`cast credit for ${actorName} in "${movieTitle}"`}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                    New Cast ID
                  </label>
                  <input
                    type="number"
                    value={newMovieActorId}
                    onChange={(e) => setNewMovieActorId(e.target.value)}
                    placeholder={String(movieActor.movieActorId)}
                    className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                  />
                </div>
                <div>
                  <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                    New Character Name
                  </label>
                  <input
                    type="text"
                    value={newCharacterName}
                    onChange={(e) => setNewCharacterName(e.target.value)}
                    placeholder={movieActor.characterName}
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
                    New Actor
                  </label>
                  <select
                    value={newActorId}
                    onChange={(e) => setNewActorId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                  >
                    <option value="">Keep current ({actorName})</option>
                    {actorList.map((a) => (
                      <option key={a.id} value={a.actorId}>
                        {a.firstName} {a.lastName} (ID {a.actorId})
                      </option>
                    ))}
                  </select>
                </div>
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
