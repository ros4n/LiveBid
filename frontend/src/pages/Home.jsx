import { useContext, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import { useAuctions, splitLots } from '../hooks/useAuctions';
import { DEPARTMENTS } from '../lib/categories';
import { Container, SectionHead } from '../components/layout/Section';
import { ActionLink } from '../components/ui/Button';
import { Countdown, Figure } from '../components/ui/Data';
import { EmptyState, LotRowSkeleton, Notice } from '../components/ui/Feedback';
import { LotRail, LotRow } from '../components/auction/Lot';
import { ImagePlaceholder } from '../components/ui/Form';

const FLOOR_SIZE = 6;

/* The next lot to close, with its real price and clock. */
const NextToClose = ({ lot }) => (
  <Link to={`/auctionPage/${lot.id}`} className="group block overflow-hidden rounded-xl bg-sheet text-ink">
    <div className="aspect-[4/3] bg-wall-2 lg:aspect-[16/11]">
      {lot.image ? (
        <img src={lot.image} alt="" fetchPriority="high" className="h-full w-full object-cover" />
      ) : (
        <ImagePlaceholder className="h-full w-full" />
      )}
    </div>
    <div className="p-5 md:p-6">
      <h2 className="display line-clamp-2 text-xl underline-offset-4 group-hover:underline md:text-2xl">{lot.name}</h2>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <p className="label">{lot.bidCount ? 'Current bid' : 'Opens at'}</p>
          <Figure value={lot.currentBid} className="display text-3xl md:text-4xl" />
        </div>
        <div className="text-right">
          <p className="label">Closes in</p>
          <Countdown end={lot.endTime} className="display text-3xl md:text-4xl" />
        </div>
      </div>
    </div>
  </Link>
);

const Hero = ({ featured, loading }) => (
  <section className="on-baize bg-baize pt-16 text-white">
    <Container
      className={`grid grid-cols-[minmax(0,1fr)] items-center gap-10 py-10 md:py-16 lg:gap-16 ${
        featured || loading ? 'lg:min-h-[min(44rem,calc(100dvh-4rem))] lg:grid-cols-2' : 'lg:py-24'
      }`}
    >
      <div>
        <h1 className="display text-[clamp(2.75rem,6vw,5rem)] leading-none">
          The highest bid at zero takes&nbsp;it
        </h1>
        <p className="mt-5 max-w-md text-lg leading-relaxed text-chalk">
          LiveBid runs timed auctions in rupees. Register for a lot, bid while
          the clock runs, and see every rival bid as it lands.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ActionLink to="/all-auctions?status=live" variant="light" size="lg">See live lots</ActionLink>
          <ActionLink to="/create-auction" variant="outline-light" size="lg">Sell a lot</ActionLink>
        </div>
      </div>

      {featured ? (
        <NextToClose lot={featured} />
      ) : loading ? (
        <div className="aspect-[4/3] rounded-xl bg-baize-deep" />
      ) : null}
    </Container>
  </section>
);

const Departments = ({ lots }) => {
  const byDepartment = useMemo(() => {
    const map = new Map(DEPARTMENTS.map((dept) => [dept.id, { count: 0, image: '' }]));
    lots.forEach((lot) => {
      const entry = map.get(lot.categoryId);
      if (!entry) return;
      entry.count += 1;
      entry.image ||= lot.image;
    });
    return map;
  }, [lots]);

  return (
    <section className="bg-wall-2">
      <Container className="py-16 md:py-24">
        <SectionHead title="Browse by department" className="mb-8 md:mb-10" />
        <ul className="grid gap-x-12 md:grid-cols-2">
          {DEPARTMENTS.map((dept) => {
            const { count, image } = byDepartment.get(dept.id);
            return (
              <li key={dept.id} className="border-t border-line">
                <Link to={`/all-auctions?category=${dept.id}`} className="group flex items-center gap-5 py-5 md:py-6">
                  <div className="min-w-0 flex-1">
                    <h3 className="display text-2xl underline-offset-4 group-hover:underline md:text-3xl">{dept.name}</h3>
                    <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-2">{dept.note}</p>
                    {count > 0 && (
                      <p className="figure mt-1.5 text-sm text-ink-3">{count} {count === 1 ? 'lot' : 'lots'} open or coming up</p>
                    )}
                  </div>
                  {image && (
                    <img src={image} alt="" loading="lazy" className="h-24 w-24 shrink-0 rounded-md object-cover md:h-32 md:w-32" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
};

const STEPS = [
  {
    title: 'Register for the lot',
    body: 'It is free and takes one click. You get a paddle number, and you can bid as soon as the lot opens.',
  },
  {
    title: 'Bid while the clock runs',
    body: 'Every bid is public and binding. If someone goes higher, the price moves on your screen straight away.',
  },
  {
    title: 'Win at zero',
    body: 'The highest bid when the clock reaches zero takes the lot, and the price comes out of your balance.',
  },
];

const HowItWorks = () => (
  <Container className="py-16 md:py-24">
    <SectionHead title="How bidding works" className="mb-8 md:mb-10" />
    <ol className="grid gap-8 md:grid-cols-3 md:gap-12">
      {STEPS.map((step, index) => (
        <li key={step.title} className="border-t-2 border-ink pt-4">
          <span className="display figure text-2xl text-baize">{index + 1}</span>
          <h3 className="display mt-2 text-xl md:text-2xl">{step.title}</h3>
          <p className="mt-2 text-base leading-relaxed text-ink-2">{step.body}</p>
        </li>
      ))}
    </ol>
  </Container>
);

const Home = () => {
  const { auctionCache, updateActiveCache } = useContext(AppContext);
  const { lots, loading, error, reload } = useAuctions({
    status: 'active',
    initial: auctionCache.active,
  });

  // Keep the shared cache warm so a return visit paints instantly.
  useEffect(() => {
    if (lots.length) updateActiveCache(lots);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lots]);

  const { live, upcoming } = useMemo(() => splitLots(lots), [lots]);

  return (
    <>
      <Hero featured={live[0]} loading={loading && !lots.length} />

      <Container className="py-16 md:py-24">
        <SectionHead
          title="Live now"
          note="Soonest to close first"
          actionTo="/all-auctions?status=live"
          actionLabel={live.length > FLOOR_SIZE ? `See all ${live.length} live lots` : 'See all live lots'}
          className="mb-6 md:mb-8"
        />

        {loading && !lots.length ? (
          <div className="border-t border-line">
            {Array.from({ length: 5 }).map((_, index) => <LotRowSkeleton key={index} />)}
          </div>
        ) : error && !lots.length ? (
          <Notice tone="error" onRetry={reload}>{error}</Notice>
        ) : live.length === 0 ? (
          <EmptyState
            title="Nothing is live right now"
            body={upcoming.length > 0
              ? `${upcoming.length} ${upcoming.length === 1 ? 'lot is' : 'lots are'} scheduled. Register early and you can bid the moment they open.`
              : 'List something and it can take bids today.'}
            actionLabel={upcoming.length > 0 ? 'See upcoming lots' : 'Sell a lot'}
            actionTo={upcoming.length > 0 ? '/all-auctions?status=upcoming' : '/create-auction'}
          />
        ) : (
          <div className="border-t border-line">
            {live.slice(0, FLOOR_SIZE).map((lot) => <LotRow key={lot.id} lot={lot} />)}
          </div>
        )}
      </Container>

      <Departments lots={lots} />

      {upcoming.length > 0 && (
        <section className="overflow-hidden border-b border-line">
          <Container className="py-16 md:py-24">
            <SectionHead
              title="Opening soon"
              note="Register now and you can bid the moment these open"
              actionTo="/all-auctions?status=upcoming"
              actionLabel="See all upcoming lots"
              className="mb-6 md:mb-8"
            />
            <LotRail lots={upcoming.slice(0, 8)} />
          </Container>
        </section>
      )}

      <HowItWorks />

      <section className="on-baize bg-baize text-white">
        <Container className="flex flex-wrap items-end justify-between gap-8 py-14 md:py-20">
          <div>
            <h2 className="display max-w-2xl text-4xl md:text-5xl">Have something worth bidding on?</h2>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-chalk">
              Add a photograph, an opening price and a closing time. Listing is free.
            </p>
          </div>
          <ActionLink to="/create-auction" variant="light" size="lg">Sell a lot</ActionLink>
        </Container>
      </section>
    </>
  );
};

export default Home;
