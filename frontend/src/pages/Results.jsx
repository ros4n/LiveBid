import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MagnifyingGlass } from '@phosphor-icons/react';
import { useAuctions } from '../hooks/useAuctions';
import { lotNumber, money, saleDate } from '../lib/format';
import { Container, PageTitle } from '../components/layout/Section';
import { EmptyState, LotRowSkeleton, Notice } from '../components/ui/Feedback';
import { ImagePlaceholder } from '../components/ui/Form';
import { Stat } from '../components/ui/Data';

const SORTS = [
  { id: 'recent', label: 'Latest' },
  { id: 'hammer', label: 'Highest price' },
  { id: 'gain', label: 'Biggest rise' },
];

const gainOf = (lot) => {
  const open = Number(lot.startingBid) || 0;
  const hammer = Number(lot.currentBid) || 0;
  if (open <= 0) return 0;
  return ((hammer - open) / open) * 100;
};

/** The record of what things actually sold for. Priced like a results sheet. */
const Results = () => {
  const { lots, loading, error, reload } = useAuctions({ status: 'ended', ordering: 'newest' });
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('recent');

  const rows = useMemo(() => {
    const filtered = lots.filter((lot) =>
      lot.name.toLowerCase().includes(query.trim().toLowerCase()),
    );
    const sorted = [...filtered];
    if (sort === 'hammer') sorted.sort((a, b) => Number(b.currentBid) - Number(a.currentBid));
    else if (sort === 'gain') sorted.sort((a, b) => gainOf(b) - gainOf(a));
    else sorted.sort((a, b) => new Date(b.endTime) - new Date(a.endTime));
    return sorted;
  }, [lots, query, sort]);

  const totals = useMemo(() => {
    const hammer = lots.reduce((sum, lot) => sum + (lot.bidCount ? Number(lot.currentBid || 0) : 0), 0);
    const best = lots.reduce((max, lot) => Math.max(max, gainOf(lot)), 0);
    return { hammer, best };
  }, [lots]);

  return (
    <div className="pt-16">
      <PageTitle title="Results" note="Every closed lot, with the price it opened at and the price it reached.">
        <div className="flex flex-wrap gap-x-10 gap-y-4">
          <Stat label="Lots closed">{loading ? '…' : error ? '–' : lots.length}</Stat>
          <Stat label="Total sold">{loading ? '…' : error ? '–' : money(totals.hammer)}</Stat>
          <Stat label="Biggest rise">{loading ? '…' : error ? '–' : `${totals.best.toFixed(0)}%`}</Stat>
        </div>
      </PageTitle>

      <div className="z-30 md:sticky md:top-16 border-y border-line bg-wall">
        <Container>
          <div className="flex flex-wrap items-center gap-2 py-3">
            <div className="relative min-w-[12rem] flex-1 md:max-w-sm">
              <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search results"
                aria-label="Search results"
                className="control h-10 py-0 pl-9"
              />
            </div>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              aria-label="Sort results"
              className="control h-10 w-auto py-0"
            >
              {SORTS.map((option) => (
                <option key={option.id} value={option.id}>{option.label}</option>
              ))}
            </select>
            <span className="figure ml-auto text-sm text-ink-3">
              {loading || error ? '' : `${rows.length} ${rows.length === 1 ? 'result' : 'results'}`}
            </span>
          </div>
        </Container>
      </div>

      <Container className="pb-20 pt-4">
        {error && <Notice tone="error" onRetry={reload} className="mb-8">{error}</Notice>}

        {loading ? (
          <div>
            {Array.from({ length: 6 }).map((_, index) => <LotRowSkeleton key={index} />)}
          </div>
        ) : error ? null : rows.length === 0 ? (
          <EmptyState
            title={query ? 'No results match' : 'No results yet'}
            body={query ? 'Try a shorter search.' : 'When a lot closes, its final price is published here.'}
            actionLabel="See what's live"
            actionTo="/all-auctions?status=live"
          />
        ) : (
          <div>
            {/* Column heads exist only where there's room for the full table. */}
            <div className="hidden grid-cols-[3rem_5rem_1fr_9rem_9rem_7rem] items-center gap-6 border-b border-line py-3 lg:grid">
              <span className="label">Lot</span>
              <span />
              <span className="label">Item</span>
              <span className="label text-right text-sm">Opened</span>
              <span className="label text-right text-sm">Sold for</span>
              <span className="label text-right text-sm">Rise</span>
            </div>

            {rows.map((lot) => {
              const gain = gainOf(lot);
              return (
                <Link
                  key={lot.id}
                  to={`/auctionPage/${lot.id}`}
                  className="group grid grid-cols-[4rem_1fr] items-center gap-x-5 gap-y-3 border-b border-line py-4 lg:grid-cols-[3rem_5rem_1fr_9rem_9rem_7rem] lg:gap-6"
                >
                  <span className="figure hidden text-sm text-ink-3 lg:block">{lotNumber(lot.id)}</span>

                  <div className="h-16 w-16 overflow-hidden rounded-md bg-wall-2 lg:h-14 lg:w-14">
                    {lot.image ? (
                      <img src={lot.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <ImagePlaceholder className="h-full w-full" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <h3 className="display line-clamp-2 text-lg underline-offset-4 group-hover:underline">{lot.name}</h3>
                    <p className="mt-1 text-sm text-ink-3">
                      Closed {saleDate(lot.endTime)}, {lot.bidCount} {lot.bidCount === 1 ? 'bid' : 'bids'}
                    </p>
                  </div>

                  <div className="col-start-2 flex items-baseline justify-between gap-6 lg:col-start-auto lg:block lg:text-right">
                    <span className="label lg:hidden">Opened</span>
                    <span className="figure text-ink-2">{money(lot.startingBid)}</span>
                  </div>

                  <div className="col-start-2 flex items-baseline justify-between gap-6 lg:col-start-auto lg:block lg:text-right">
                    <span className="label lg:hidden">Sold for</span>
                    <span className="figure text-lg font-medium">{lot.bidCount ? money(lot.currentBid) : 'Unsold'}</span>
                  </div>

                  <div className="col-start-2 flex items-baseline justify-between gap-6 lg:col-start-auto lg:block lg:text-right">
                    <span className="label lg:hidden">Rise</span>
                    <span className={`figure ${gain > 0 ? 'font-medium text-baize' : 'text-ink-3'}`}>
                      {gain > 0 ? `+${gain.toFixed(0)}%` : 'None'}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </Container>
    </div>
  );
};

export default Results;
