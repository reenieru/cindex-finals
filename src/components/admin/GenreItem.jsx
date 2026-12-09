import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Trash2, Edit3, Check, X } from 'lucide-react';
import { auth } from '../../config/firebase';
import { isPositiveInt, isUniqueNumericId } from '../../utils/validators';
import DeleteConfirmNotice from './DeleteConfirmNotice';

export default function GenreItem({ genre, genreList, onDelete, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [newGenreId, setNewGenreId] = useState('');
  const [newGenreName, setNewGenreName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const isOwner = !genre.userId || genre.userId === auth.currentUser?.uid;

  const handleUpdate = async (e) => {
    e.preventDefault();
    setFeedback('');

    const updates = {};
    if (newGenreId.trim() !== '') {
      if (!isPositiveInt(newGenreId)) {
        setFeedback('Genre ID must be a positive integer.');
        return;
      }
      if (!isUniqueNumericId(genreList, 'genreId', newGenreId, genre.id)) {
        setFeedback(`Genre ID ${newGenreId} is already in use.`);
        return;
      }
      updates.genreId = Number(newGenreId);
    }
    if (newGenreName.trim() !== '') {
      updates.genreName = newGenreName.trim().slice(0, 100);
    }
    if (newDescription.trim() !== '') {
      updates.description = newDescription.trim().slice(0, 1000);
    }

    if (Object.keys(updates).length === 0) {
      setFeedback('Enter at least one value to update.');
      return;
    }

    setBusy(true);
    try {
      const ok = await onUpdate(genre.id, updates);
      if (ok) {
        setNewGenreId('');
        setNewGenreName('');
        setNewDescription('');
        setEditing(false);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(genre.id, genre);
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
          <div className="flex items-center gap-3 mb-1.5">
            <span className="font-display text-xs font-bold tracking-[0.16em] text-[#E10600] tabular-nums">
              ID {genre.genreId}
            </span>
            <h4 className="font-display text-base font-bold text-[#0A0A0C]">
              {genre.genreName}
            </h4>
          </div>
          <p className="text-sm text-[#555963] leading-relaxed">{genre.description}</p>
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
        itemLabel={`genre "${genre.genreName}"`}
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
                    New Genre ID
                  </label>
                  <input
                    type="number"
                    value={newGenreId}
                    onChange={(e) => setNewGenreId(e.target.value)}
                    placeholder={String(genre.genreId)}
                    className="w-full px-3 py-2 bg-[#F7F8FA] border border-[#0A0A0C]/20 text-sm focus:outline-none focus:border-[#E10600]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-display text-[10px] tracking-[0.14em] uppercase text-[#555963] mb-1">
                    New Genre Name
                  </label>
                  <input
                    type="text"
                    value={newGenreName}
                    onChange={(e) => setNewGenreName(e.target.value)}
                    placeholder={genre.genreName}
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
                  placeholder={genre.description}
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
