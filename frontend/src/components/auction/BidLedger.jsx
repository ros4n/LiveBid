import { AnimatePresence, motion } from 'motion/react';
import { initialOf, money, relativeTime } from '../../lib/format';
import { EASE } from '../../lib/motion';
import { Paddle } from '../ui/Paddle';

/** Public bid history. The leader holds the only green paddle. */
export const BidLedger = ({ bids, currentUserId, ended }) => (
  <section>
    <div className="flex items-baseline justify-between border-b border-line pb-3">
      <h2 className="display text-xl md:text-2xl">Every bid</h2>
      {bids.length > 0 && <span className="figure text-sm text-ink-3">{bids.length} in total</span>}
    </div>

    {bids.length === 0 ? (
      <p className="py-6 text-base text-ink-2">
        {ended ? 'This lot closed without a bid.' : 'No bids yet. The first one sets the pace.'}
      </p>
    ) : (
      <ul className="thin-scroll max-h-[24rem] overflow-y-auto" tabIndex={0} aria-label="Bid history">
        <AnimatePresence initial={false}>
          {bids.map((bid, index) => {
            const leading = index === 0;
            const mine = currentUserId != null && String(bid.bidderId) === String(currentUserId);
            return (
              <motion.li
                key={`${bid.bidderId ?? bid.bidder}-${Number(bid.amount)}`}
                layout="position"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="flex items-center gap-4 border-b border-line-soft py-2.5 last:border-0"
              >
                <Paddle tone={leading ? 'lead' : 'quiet'} className="h-11">{initialOf(bid.bidder)}</Paddle>
                <div className="min-w-0 flex-1">
                  <p className={`truncate ${leading ? 'font-medium' : ''}`}>
                    {bid.bidder}{mine ? ' (you)' : ''}
                  </p>
                  <p className="text-sm text-ink-3">
                    {leading ? `${ended ? 'Won' : 'Leading'}, ` : ''}{relativeTime(bid.time)}
                  </p>
                </div>
                <p className={`figure ${leading ? 'text-lg font-medium' : 'text-ink-2'}`}>{money(bid.amount)}</p>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    )}
  </section>
);
