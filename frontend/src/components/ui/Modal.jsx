import { useEffect, useId } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from '@phosphor-icons/react';
import { EASE } from '../../lib/motion';
import { useFocusTrap, useScrollLock } from '../../hooks/useInteractions';

export const Modal = ({ open, onClose, title, eyebrow, children, footer, size = 'md' }) => {
  const titleId = useId();
  const dialogRef = useFocusTrap(open);
  useScrollLock(open);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6">
          <motion.button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={onClose}
            className="absolute inset-0 bg-ink/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-labelledby={titleId}
            aria-modal="true"
            className={`relative w-full ${widths[size] ?? widths.md} rounded-t-2xl bg-sheet outline-none sm:rounded-2xl thin-scroll max-h-[90dvh] overflow-y-auto`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.28, ease: EASE }}
          >
            <div className="flex items-start justify-between gap-6 border-b border-line px-6 py-5">
              <div>
                <h2 id={titleId} className="display text-2xl">{title}</h2>
                {eyebrow && <p className="mt-1 text-sm text-ink-2">{eyebrow}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center text-ink-2 transition-colors hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="px-6 py-6">{children}</div>

            {footer && <div className="flex flex-wrap justify-end gap-3 border-t border-line px-6 py-5">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
