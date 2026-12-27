import { Link } from 'react-router-dom';
import { useLotPhase } from '../../hooks/useCountdown';
import { priceLabel } from '../../lib/format';
import { Figure, LotClock, LotStatus } from '../ui/Data';
import { ImagePlaceholder } from '../ui/Form';

const lotHref = (lot) => `/auctionPage/${lot.id}`;

const bidsText = (count, phase) => {
  if (!count) return phase === 'closed' ? 'No bids' : 'No bids yet';
  return `${count} ${count === 1 ? 'bid' : 'bids'}`;
};

const Frame = ({ lot, className = '' }) => (
  <div className={`overflow-hidden rounded-md bg-wall-2 ${className}`}>
    {lot.image ? (
      <img src={lot.image} alt="" loading="lazy" className="h-full w-full object-cover" />
    ) : (
      <ImagePlaceholder className="h-full w-full" />
    )}
  </div>
);

/** One line of the catalogue. Fixed columns, so prices and clocks line up. */
export const LotRow = ({ lot }) => {
  const phase = useLotPhase(lot);
  return (
    <Link
      to={lotHref(lot)}
      className="group grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 border-b border-line py-4 md:grid-cols-[7rem_minmax(0,1fr)_9rem_12rem] md:items-center md:gap-x-8"
    >
      <Frame lot={lot} className="h-24 w-24 md:w-28" />

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 text-sm text-ink-3">
          <LotStatus lot={lot} />
          <span>{lot.category}</span>
        </div>
        <h3 className="display mt-1 line-clamp-2 text-lg underline-offset-4 group-hover:underline md:text-xl">{lot.name}</h3>
        <p className="mt-1 hidden truncate text-sm text-ink-3 md:block">
          {lot.sellerName ? `Seller: ${lot.sellerName}` : 'Private seller'}
        </p>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-3 text-sm md:hidden">
          <Figure value={lot.currentBid} className="text-base font-medium" />
          <LotClock lot={lot} />
        </p>
      </div>

      <div className="hidden md:block">
        <p className="label">{priceLabel(lot, phase)}</p>
        <Figure value={lot.currentBid} className="text-lg font-medium" />
      </div>

      <div className="hidden text-right text-[0.9375rem] md:block">
        <LotClock lot={lot} />
        <p className="mt-1 text-sm text-ink-3">{bidsText(lot.bidCount, phase)}</p>
      </div>
    </Link>
  );
};

/** Used where lots are browsed by photograph: grids, rails, related lots. */
export const LotCard = ({ lot }) => {
  const phase = useLotPhase(lot);
  return (
    <Link to={lotHref(lot)} className="group flex h-full flex-col">
      <Frame lot={lot} className="aspect-[4/3]" />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 text-sm">
        <LotStatus lot={lot} />
        <LotClock lot={lot} />
      </div>
      <h3 className="display mt-1.5 line-clamp-2 text-lg underline-offset-4 group-hover:underline">{lot.name}</h3>
      <p className="mt-auto flex items-baseline gap-2 pt-2 text-sm text-ink-3">
        <Figure value={lot.currentBid} className="text-lg font-medium text-ink" />
        {bidsText(lot.bidCount, phase)}
      </p>
    </Link>
  );
};

/** Sideways rail for a short set of lots. */
export const LotRail = ({ lots }) => (
  <div className="no-scrollbar -mx-5 flex snap-x scroll-px-5 gap-5 overflow-x-auto px-5 pb-2 pt-1 md:-mx-10 md:scroll-px-10 md:gap-6 md:px-10">
    {lots.map((lot) => (
      <div key={lot.id} className="w-[72vw] shrink-0 snap-start sm:w-[19rem]">
        <LotCard lot={lot} />
      </div>
    ))}
  </div>
);
