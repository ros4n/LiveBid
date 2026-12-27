import { useMemo, useState } from 'react';
import { money, relativeTime } from '../../lib/format';

/**
 * How the price got here: one step per bid, against time. The ledger beneath
 * it lists the same bids, so the chart never holds a value on its own.
 */
export const PriceClimb = ({ bids, startingBid }) => {
  const [active, setActive] = useState(null);

  const points = useMemo(() => {
    const rows = bids
      .map((bid) => ({ ...bid, amount: Number(bid.amount), at: new Date(bid.time).getTime() }))
      .filter((bid) => Number.isFinite(bid.amount) && Number.isFinite(bid.at))
      .sort((a, b) => a.at - b.at || a.amount - b.amount);
    if (rows.length < 3) return [];

    const low = Math.min(Number(startingBid) || rows[0].amount, rows[0].amount);
    const high = rows[rows.length - 1].amount;
    const from = rows[0].at;
    const span = Math.max(1, rows[rows.length - 1].at - from);
    return rows.map((row) => ({
      ...row,
      x: ((row.at - from) / span) * 100,
      y: 100 - ((row.amount - low) / Math.max(1, high - low)) * 100,
    }));
  }, [bids, startingBid]);

  if (!points.length) return null;

  const line = points.map((p, i) => (i ? `H${p.x.toFixed(2)}V${p.y.toFixed(2)}` : `M0 100V${p.y.toFixed(2)}`)).join('');
  const last = points.length - 1;
  const shown = points[Math.min(active ?? last, last)];

  const track = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    let nearest = 0;
    points.forEach((p, i) => { if (Math.abs(p.x - x) < Math.abs(points[nearest].x - x)) nearest = i; });
    setActive(nearest);
  };

  const onKeyDown = (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((i) => Math.min(last, Math.max(0, (i ?? last) + step)));
  };

  return (
    <figure className="mb-8">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="display text-xl md:text-2xl">How the price climbed</h2>
        <p className="text-sm text-ink-2">
          <span className="figure font-medium text-ink">{money(shown.amount)}</span>{' '}
          by {shown.bidder}, {relativeTime(shown.at)}
        </p>
      </figcaption>

      <div
        role="img"
        tabIndex={0}
        aria-label={`Price climbed from ${money(startingBid)} to ${money(points[last].amount)} over ${points.length} bids. Every bid is listed below.`}
        onPointerMove={track}
        onPointerDown={track}
        onPointerLeave={() => setActive(null)}
        onBlur={() => setActive(null)}
        onKeyDown={onKeyDown}
        className="relative mt-5 h-36 touch-pan-y border-b border-line"
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
          <path d={`${line}V100H0Z`} fill="var(--color-baize)" opacity="0.1" />
          <path d={line} fill="none" stroke="var(--color-baize)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {active !== null && (
          <span className="absolute inset-y-0 w-px bg-ink-3" style={{ left: `${shown.x}%` }} />
        )}
        <span
          className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-wall bg-baize"
          style={{ left: `${shown.x}%`, top: `${shown.y}%` }}
        />
      </div>
      <div className="mt-1.5 flex justify-between text-sm text-ink-3">
        <span>First bid {relativeTime(points[0].at)}</span>
        <span>Latest {relativeTime(points[last].at)}</span>
      </div>
    </figure>
  );
};
