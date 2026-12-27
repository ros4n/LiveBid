import { useContext, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MagnifyingGlass, Rows, SquaresFour } from '@phosphor-icons/react';
import { AppContext } from '../context/AppContext';
import { useAuctions } from '../hooks/useAuctions';
import { CATEGORIES, CATEGORY_OPTIONS } from '../lib/categories';
import { Container, PageTitle } from '../components/layout/Section';
import { LotCardSkeleton, LotRowSkeleton, Notice, EmptyState } from '../components/ui/Feedback';
import { LotCard, LotRow } from '../components/auction/Lot';

const STATUSES = [
  { id: 'all', label: 'All' },
  { id: 'live', label: 'Live' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'ended', label: 'Closed' },
];

const ORDERINGS = [
  { id: 'ending_soon', label: 'Closing soonest' },
  { id: 'newest', label: 'Newest' },
  { id: 'price_low', label: 'Price: low to high' },
  { id: 'price_high', label: 'Price: high to low' },
];

/**
 * The catalogue. Filters live in the URL so a filtered view is a shareable
 * address, and the header's search box feeds the same query.
 */
const Discover = () => {
  const [params, setParams] = useSearchParams();
  const { searchQuery, setSearchQuery, selectedCategory, setSelectedCategory } = useContext(AppContext);

  const status = STATUSES.some((s) => s.id === params.get('status')) ? params.get('status') : 'all';
  const ordering = ORDERINGS.some((o) => o.id === params.get('sort')) ? params.get('sort') : 'ending_soon';
  const view = params.get('view') === 'grid' ? 'grid' : 'list';
  const categoryFromUrl = Number(params.get('category') || 0);

  // A department chosen elsewhere (footer, home) arrives via context; mirror it
  // into the URL once so the two never disagree.
  useEffect(() => {
    if (!params.get('category') && selectedCategory) {
      setParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('category', String(selectedCategory));
        return next;
      }, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (categoryFromUrl !== selectedCategory) setSelectedCategory(categoryFromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryFromUrl]);

  const setParam = (key, value) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (!value || value === 'all' || value === '0') next.delete(key);
      else next.set(key, String(value));
      return next;
    });
  };

  const { lots, loading, error, reload } = useAuctions({
    status,
    categoryId: categoryFromUrl,
    search: searchQuery,
    ordering,
  });

  const filtered = status !== 'all' || categoryFromUrl > 0 || Boolean(searchQuery?.trim());
  const activeCategoryLabel = CATEGORIES[categoryFromUrl] ?? 'All Categories';

  return (
    <div className="pt-16">
      <PageTitle title={categoryFromUrl ? activeCategoryLabel : 'All lots'}>
        <p className="figure text-ink-2" role="status">
          {loading ? 'Loading…' : error ? '' : `${lots.length} ${lots.length === 1 ? 'lot' : 'lots'}`}
        </p>
      </PageTitle>

      {/* Filter bar — hairline rows, not a boxed panel of controls. */}
      <div className="z-30 md:sticky md:top-16 border-y border-line bg-wall">
        <Container>
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between lg:gap-8">
            <div className="no-scrollbar flex items-center gap-6 overflow-x-auto" role="group" aria-label="Status">
              {STATUSES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setParam('status', option.id)}
                  aria-pressed={status === option.id}
                  className="tab"
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 pb-3 md:flex md:items-center lg:py-2">
              <div className="relative col-span-2 md:hidden">
                <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
                <input
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search lots"
                  aria-label="Search lots"
                  className="control h-10 py-0 pl-9"
                />
              </div>

              <select
                value={categoryFromUrl}
                onChange={(event) => setParam('category', event.target.value)}
                aria-label="Department"
                className="control h-10 py-0 md:w-auto"
              >
                <option value={0}>All departments</option>
                {CATEGORY_OPTIONS.map(([id, name]) => (
                  <option key={id} value={id}>{name}</option>
                ))}
              </select>

              <select
                value={ordering}
                onChange={(event) => setParam('sort', event.target.value)}
                aria-label="Sort"
                className="control h-10 py-0 md:w-auto"
              >
                {ORDERINGS.map((option) => (
                  <option key={option.id} value={option.id}>{option.label}</option>
                ))}
              </select>

              <div className="hidden items-center gap-1 md:flex">
                <button
                  type="button"
                  onClick={() => setParam('view', 'list')}
                  aria-label="List view"
                  aria-pressed={view === 'list'}
                  className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                    view === 'list' ? 'bg-wall-2 text-ink' : 'text-ink-3 hover:text-ink'
                  }`}
                >
                  <Rows className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setParam('view', 'grid')}
                  aria-label="Grid view"
                  aria-pressed={view === 'grid'}
                  className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                    view === 'grid' ? 'bg-wall-2 text-ink' : 'text-ink-3 hover:text-ink'
                  }`}
                >
                  <SquaresFour className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </Container>
      </div>

      <Container className="pb-20 pt-6 md:pt-8">
        {error && <Notice tone="error" onRetry={reload} className="mb-8">{error}</Notice>}

        {loading ? (
          view === 'grid' ? (
            <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => <LotCardSkeleton key={index} />)}
            </div>
          ) : (
            <div>
              {Array.from({ length: 6 }).map((_, index) => <LotRowSkeleton key={index} />)}
            </div>
          )
        ) : error ? null : lots.length === 0 && !filtered ? (
          <EmptyState
            title="No lots yet"
            body="List something and it will show up here."
            actionLabel="Sell a lot"
            actionTo="/create-auction"
          />
        ) : lots.length === 0 ? (
          <EmptyState
            title="No lots match"
            body="Try a shorter search or a different department."
            actionLabel="Clear filters"
            actionTo="/all-auctions"
            onAction={() => setSearchQuery('')}
          />
        ) : view === 'grid' ? (
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {lots.map((lot) => <LotCard key={lot.id} lot={lot} />)}
          </div>
        ) : (
          <div>
            {lots.map((lot) => <LotRow key={lot.id} lot={lot} />)}
          </div>
        )}
      </Container>
    </div>
  );
};

export default Discover;
