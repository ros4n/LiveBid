import { useContext, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react';
import { AppContext } from '../context/AppContext';
import { AuthContext } from '../context/AuthContext';
import { useLiveAuction } from '../hooks/useLiveAuction';
import { useCountdown } from '../hooks/useCountdown';
import { useAuctions } from '../hooks/useAuctions';
import { useWatchlist } from '../hooks/useWatchlist';
import { lotNumber, money, saleTime } from '../lib/format';
import { Container, SectionHead } from '../components/layout/Section';
import { ActionLink } from '../components/ui/Button';
import { LiveToast, Skeleton } from '../components/ui/Feedback';
import { LotGallery } from '../components/auction/LotGallery';
import { BidConsole } from '../components/auction/BidConsole';
import { PriceClimb } from '../components/auction/PriceClimb';
import { BidLedger } from '../components/auction/BidLedger';
import { LotRail } from '../components/auction/Lot';

const DetailRow = ({ term, children }) => (
  <div className="flex items-baseline justify-between gap-6 border-b border-line-soft py-3 last:border-0">
    <dt className="text-ink-3">{term}</dt>
    <dd className="text-right">{children}</dd>
  </div>
);

const LoadingLot = () => (
  <Container className="grid grid-cols-[minmax(0,1fr)] gap-10 py-8 lg:grid-cols-2 lg:gap-14">
    <Skeleton className="aspect-[4/3] w-full" />
    <div className="space-y-5">
      <Skeleton className="h-10 w-4/5" />
      <Skeleton className="h-5 w-1/3" />
      <Skeleton className="h-64 w-full" />
    </div>
  </Container>
);

const LotDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { auctionCache } = useContext(AppContext);

  const {
    lot, loading, loadError,
    currentBid, bids, bidderCount, myBid,
    isRegistered, checkingRegistration, registering, register,
    submitBid, submitting, bidError,
    liveEvent, connected,
  } = useLiveAuction(id, user);

  const { ended } = useCountdown(lot?.endTime);
  const { isSaved, toggle } = useWatchlist(user);

  const { lots: activeLots } = useAuctions({ status: 'active', initial: auctionCache.active });
  const related = activeLots
    .filter((row) => String(row.id) !== String(id) && row.categoryId === lot?.categoryId)
    .slice(0, 8);

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [id]);

  if (loading && !lot) return <div className="pt-16"><LoadingLot /></div>;

  if (!lot) {
    return (
      <div className="pt-16">
        <Container className="py-32 text-center">
          <p className="display text-4xl text-ink">{loadError || 'Lot not found'}</p>
          <ActionLink to="/all-auctions" variant="ghost" size="md" className="mt-8">
            Back to the catalogue
          </ActionLink>
        </Container>
      </div>
    );
  }

  return (
    <div className="pt-16">
      <LiveToast event={liveEvent}>
        {liveEvent?.bidder} bid <span className="figure font-medium">{money(liveEvent?.amount)}</span>
      </LiveToast>

      <Container className="py-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 py-1 text-[0.9375rem] text-ink-2 hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>
      </Container>

      <Container className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-14 lg:grid-cols-2 lg:gap-14 lg:pb-20">
        <LotGallery key={lot.id} lot={lot} />

        <BidConsole
          key={`bid-${lot.id}`}
          lot={lot}
          currentBid={currentBid}
          bidCount={bids.length || lot.bidCount}
          bidderCount={bidderCount}
          leaderId={bids[0]?.bidderId}
          myBid={myBid}
          isRegistered={isRegistered}
          checkingRegistration={checkingRegistration}
          registering={registering}
          onRegister={register}
          onBid={submitBid}
          submitting={submitting}
          bidError={bidError}
          isSaved={isSaved(lot.id)}
          onToggleSave={() => (user ? toggle(lot.id) : navigate('/login'))}
          connected={connected}
        />
      </Container>

      <div className="border-t border-line">
        <Container className="grid grid-cols-[minmax(0,1fr)] gap-12 py-14 lg:grid-cols-2 lg:gap-14 lg:py-20">
          <div className="order-2 lg:order-1">
            <h2 className="display text-xl md:text-2xl">About this lot</h2>
            <p className="mt-3 max-w-prose whitespace-pre-line text-base leading-relaxed text-ink-2">
              {lot.description || 'The seller did not add a description.'}
            </p>

            <dl className="mt-8 border-t border-line">
              <DetailRow term="Lot number">{lotNumber(lot.id)}</DetailRow>
              <DetailRow term="Department">{lot.category}</DetailRow>
              <DetailRow term="Opening price">{money(lot.startingBid)}</DetailRow>
              <DetailRow term="Opens">{saleTime(lot.startTime, { withYear: true })}</DetailRow>
              <DetailRow term="Closes">{saleTime(lot.endTime, { withYear: true })}</DetailRow>
            </dl>
            <p className="mt-3 text-sm text-ink-3">Times are Kathmandu time.</p>
          </div>

          <div className="order-1 min-w-0 lg:order-2">
            <PriceClimb bids={bids} startingBid={lot.startingBid} />
            <BidLedger bids={bids} currentUserId={user?.id} ended={ended} />
          </div>
        </Container>
      </div>

      {related.length > 0 && (
        <section className="overflow-hidden border-t border-line">
          <Container className="py-14 md:py-20">
            <SectionHead
              title={`More in ${lot.category}`}
              actionTo={`/all-auctions?category=${lot.categoryId}`}
              actionLabel="See the department"
              className="mb-6"
            />
            <LotRail lots={related} />
          </Container>
        </section>
      )}
    </div>
  );
};

export default LotDetail;
