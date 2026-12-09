import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Trash2, X } from 'lucide-react';

export default function DeleteConfirmNotice({
  open,
  itemLabel,
  busy = false,
  onCancel,
  onConfirm,
}) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden"
        >
          <motion.div
            initial={{ y: -6, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -6, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="alertdialog"
            aria-label={`Confirm deletion of ${itemLabel}`}
            className="mt-4 p-4 bg-[#E10600]/8 border border-[#E10600]/35 hud-chamfer-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 shrink-0 bg-[#E10600] text-white flex items-center justify-center hud-chamfer-sm">
                <AlertTriangle size={15} />
              </div>
              <div>
                <p className="font-display text-xs font-bold tracking-[0.12em] uppercase text-[#E10600] mb-0.5">
                  Confirm Delete
                </p>
                <p className="text-xs text-[#0A0A0C] leading-relaxed">
                  Are you sure you want to delete{' '}
                  <span className="font-semibold">{itemLabel}</span>? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                disabled={busy}
                onClick={onCancel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#0A0A0C]/20 text-xs font-display tracking-[0.12em] uppercase text-[#0A0A0C] hover:border-[#0A0A0C] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <X size={13} />
                <span>Cancel</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                disabled={busy}
                onClick={onConfirm}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#E10600] hover:bg-[#B80500] text-white text-xs font-display tracking-[0.12em] uppercase transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <Trash2 size={13} />
                <span>{busy ? 'Deleting...' : 'Yes, Delete'}</span>
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
