import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle, Info, Warning } from '@phosphor-icons/react';
import { EASE } from '../../lib/motion';
import { ActionLink } from './Button';

export const Skeleton = ({ className = '' }) => <div className={`skeleton ${className}`} />;

/** Placeholder shaped like the row it replaces, so nothing shifts on load. */
export const LotRowSkeleton = () => (
  <div className="flex items-center gap-4 border-b border-line py-4 md:gap-8">
    <Skeleton className="h-24 w-24 shrink-0 md:w-28" />
    <div className="flex-1 space-y-3">
      <Skeleton className="h-4 w-1/4" />
      <Skeleton className="h-6 w-3/5" />
    </div>
    <Skeleton className="hidden h-6 w-28 md:block" />
    <Skeleton className="hidden h-6 w-36 md:block" />
  </div>
);

export const LotCardSkeleton = () => (
  <div className="space-y-3">
    <Skeleton className="aspect-[4/3] w-full" />
    <Skeleton className="h-4 w-1/3" />
    <Skeleton className="h-5 w-4/5" />
    <Skeleton className="h-5 w-1/2" />
  </div>
);

export const Spinner = ({ className = 'h-5 w-5' }) => (
  <span
    className={`inline-block animate-spin rounded-full border-2 border-wall-3 border-t-baize ${className}`}
    role="status"
    aria-label="Loading"
  />
);

const TONES = {
  error: { icon: Warning, wrap: 'border-urgent text-urgent' },
  success: { icon: CheckCircle, wrap: 'border-baize text-baize' },
  info: { icon: Info, wrap: 'border-line text-ink-2' },
};

export const Notice = ({ tone = 'info', children, onRetry, className = '' }) => {
  const { icon: Icon, wrap } = TONES[tone] ?? TONES.info;
  return (
    <div className={`flex items-start gap-3 rounded-lg border bg-sheet px-4 py-3 text-[0.9375rem] ${wrap} ${className}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="flex-1">{children}</span>
      {onRetry && <button type="button" onClick={onRetry} className="link shrink-0">Try again</button>}
    </div>
  );
};

/** Says what the surface is for and gives one way to fill it. */
export const EmptyState = ({ title, body, actionLabel, actionTo, onAction, className = '' }) => (
  <div className={`border-t border-line py-10 md:py-14 ${className}`}>
    <h3 className="display text-2xl md:text-3xl">{title}</h3>
    {body && <p className="mt-3 max-w-lg text-base leading-relaxed text-ink-2">{body}</p>}
    {actionLabel && actionTo && (
      <ActionLink to={actionTo} onClick={onAction} variant="ghost" className="mt-6">{actionLabel}</ActionLink>
    )}
  </div>
);

/** A bid that just landed, announced politely to screen readers too. */
export const LiveToast = ({ event, children }) => (
  <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-20 z-60 flex justify-center px-4">
    <AnimatePresence mode="wait">
      {event && (
        <motion.p
          key={event.id}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: EASE }}
          className="absolute rounded-lg bg-ink px-4 py-3 text-white"
        >
          {children}
        </motion.p>
      )}
    </AnimatePresence>
  </div>
);
