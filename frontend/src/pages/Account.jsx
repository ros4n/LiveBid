import { useContext, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { CaretRight } from '@phosphor-icons/react';
import { AuthContext } from '../context/AuthContext';
import { useWatchlist } from '../hooks/useWatchlist';
import { money } from '../lib/format';
import { EASE } from '../lib/motion';
import { Container, PageTitle } from '../components/layout/Section';
import { Paddle } from '../components/ui/Paddle';
import { ActionLink } from '../components/ui/Button';
import { BidsPanel, SavedPanel, WonPanel } from '../components/account/Panels';
import { SellingPanel } from '../components/account/SellingPanel';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'bids', label: 'Your bids' },
  { id: 'won', label: 'Won' },
  { id: 'selling', label: 'Selling' },
  { id: 'saved', label: 'Saved' },
];

const OverviewRow = ({ label, body, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="group flex w-full items-center justify-between gap-6 border-b border-line py-5 text-left"
  >
    <span>
      <span className="display block text-xl underline-offset-4 group-hover:underline md:text-2xl">{label}</span>
      <span className="mt-1 block text-base text-ink-2">{body}</span>
    </span>
    <CaretRight className="h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
  </button>
);

const Account = () => {
  const { user, refreshProfile } = useContext(AuthContext);
  const [params, setParams] = useSearchParams();
  const [refreshing, setRefreshing] = useState(false);
  const watchlist = useWatchlist(user);

  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'overview';
  const setTab = (id) => setParams(id === 'overview' ? {} : { tab: id });

  const refresh = async () => {
    setRefreshing(true);
    await refreshProfile();
    setRefreshing(false);
  };

  return (
    <div className="pt-16">
      <PageTitle title="Your account" note={user?.email}>
        <div className="flex items-end gap-6">
          <Paddle tone="lead" className="h-16">{String(user?.id ?? 0).padStart(3, '0')}</Paddle>
          <div>
            <p className="label">Balance</p>
            <p className="display figure text-3xl md:text-4xl">{money(user?.balance ?? 0)}</p>
            <button type="button" onClick={refresh} disabled={refreshing} className="link mt-1 text-sm text-ink-2">
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
        </div>
      </PageTitle>

      <div className="sticky top-16 z-30 border-y border-line bg-wall">
        <Container>
          <div className="no-scrollbar flex items-center gap-6 overflow-x-auto">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-current={tab === item.id ? 'true' : undefined}
                className="tab"
              >
                {item.label}
              </button>
            ))}
          </div>
        </Container>
      </div>

      <Container className="pb-20 pt-8 md:pt-10">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: EASE }}
        >
          {tab === 'overview' && (
            <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
              <div className="border-t border-line">
                <OverviewRow
                  label="Your bids"
                  body="Lots you have bid on, with their current price."
                  onClick={() => setTab('bids')}
                />
                <OverviewRow
                  label="Won"
                  body="Lots you won, and what you paid."
                  onClick={() => setTab('won')}
                />
                <OverviewRow
                  label="Selling"
                  body="Lots you listed, their bidders and their clocks."
                  onClick={() => setTab('selling')}
                />
                <OverviewRow
                  label={`Saved${watchlist.lots.length ? ` (${watchlist.lots.length})` : ''}`}
                  body="Lots you are keeping an eye on."
                  onClick={() => setTab('saved')}
                />
              </div>

              <aside className="self-start rounded-xl bg-sheet p-6 md:p-8">
                <h2 className="display text-2xl">Have something to sell?</h2>
                <p className="mt-2 text-base leading-relaxed text-ink-2">
                  Listing is free. You set the opening price and the closing time.
                </p>
                <ActionLink to="/create-auction" className="mt-5">Sell a lot</ActionLink>
              </aside>
            </div>
          )}

          {tab === 'bids' && <BidsPanel user={user} />}
          {tab === 'won' && <WonPanel user={user} />}
          {tab === 'selling' && <SellingPanel user={user} />}
          {tab === 'saved' && <SavedPanel watchlist={watchlist} />}
        </motion.div>
      </Container>
    </div>
  );
};

export default Account;
