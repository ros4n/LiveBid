import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookmarkSimple } from '@phosphor-icons/react';
import { AuthContext } from '../../context/AuthContext';
import { useLotPhase } from '../../hooks/useCountdown';
import { money, priceLabel, saleTime, suggestedIncrement } from '../../lib/format';
import { ActionLink, Button } from '../ui/Button';
import { Countdown, Figure, LotStatus } from '../ui/Data';
import { Notice, Spinner } from '../ui/Feedback';
import { Paddle } from '../ui/Paddle';

const paddleNumber = (user) => String(user.id).padStart(3, '0');

const Panel = ({ title, children }) => (
  <div>
    <h2 className="display text-xl">{title}</h2>
    {children}
  </div>
);

/** Where this bidder stands, in words, the moment it changes. */
const Standing = ({ leading, amount }) => (
  <p role="status" className={`mb-5 rounded-lg px-4 py-3 ${leading ? 'bg-baize text-white' : 'bg-wall-2'}`}>
    <span className="font-medium">{leading ? 'You are the highest bidder' : 'You have been outbid'}</span>{' '}
    <span className={leading ? 'text-chalk' : 'text-ink-2'}>
      {leading ? 'at' : 'Your last bid was'} <span className="figure">{money(amount)}</span>
    </span>
  </p>
);

/**
 * Everything a bidder can do with a lot, in one column.
 *
 * A small state machine: closed, your own lot, signed out, unregistered,
 * registered but not open, and live. Each state shows exactly one next action.
 */
export const BidConsole = ({
  lot,
  currentBid,
  bidCount,
  bidderCount,
  leaderId,
  myBid,
  isRegistered,
  checkingRegistration,
  registering,
  onRegister,
  onBid,
  submitting,
  bidError,
  isSaved,
  onToggleSave,
  connected,
}) => {
  const { user } = useContext(AuthContext);
  const [amount, setAmount] = useState('');

  const increment = suggestedIncrement(currentBid);
  const minimumNext = Number(currentBid || 0) + increment;
  // Ticking, so the panel opens and closes on time without waiting for a poll.
  const phase = useLotPhase(lot);
  const ended = phase === 'closed';
  const notYetOpen = phase === 'upcoming';
  const isSeller = user && lot.sellerId != null && String(user.id) === String(lot.sellerId);
  const leading = user && leaderId != null && String(leaderId) === String(user.id);

  const submit = async (event) => {
    event.preventDefault();
    const ok = await onBid(amount);
    if (ok) setAmount('');
  };

  return (
    <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-3 text-[0.9375rem] text-ink-3">
            <LotStatus lot={lot} />
            <span>{lot.category}</span>
          </p>
          <h1 className="display mt-2 text-3xl md:text-4xl">{lot.name}</h1>
          <p className="mt-2 text-[0.9375rem] text-ink-2">
            {lot.sellerName ? `Seller: ${lot.sellerName}` : 'Private seller'}
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleSave}
          aria-pressed={isSaved}
          className="btn btn-ghost h-10 shrink-0 px-3 text-sm"
        >
          <BookmarkSimple className="h-4 w-4" weight={isSaved ? 'fill' : 'regular'} aria-hidden="true" />
          {isSaved ? 'Saved' : 'Save'}
        </button>
      </div>

      <div className="mt-6 rounded-xl bg-sheet">
        {/* The two numbers that decide everything. */}
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-5 p-5 md:p-6">
          <div>
            <p className="label">{priceLabel({ bidCount }, phase)}</p>
            <Figure value={currentBid} className="display block text-4xl md:text-5xl" />
            <p className="mt-2 text-sm text-ink-3">
              {bidCount
                ? `${bidCount} ${bidCount === 1 ? 'bid' : 'bids'} from ${bidderCount} ${bidderCount === 1 ? 'bidder' : 'bidders'}, opened at ${money(lot.startingBid)}`
                : ended ? 'No bids' : 'No bids yet'}
            </p>
          </div>

          <div>
            <p className="label">{ended ? 'Closed' : notYetOpen ? 'Opens in' : 'Closes in'}</p>
            {ended ? (
              <p className="display mt-1 text-xl">{saleTime(lot.endTime)}</p>
            ) : (
              <Countdown end={notYetOpen ? lot.startTime : lot.endTime} calm={notYetOpen} variant="panel" />
            )}
          </div>
        </div>

        <div className="border-t border-line p-5 md:p-6">
          {ended ? (
            lot.winnerName ? (
              <div className="flex items-center gap-4">
                <Paddle tone="lead" className="h-14">{lot.winnerName.charAt(0)}</Paddle>
                <Panel title={`${lot.winnerName} won this lot`}>
                  <p className="mt-1 text-ink-2">The winning bid was {money(currentBid)}.</p>
                </Panel>
              </div>
            ) : (
              <Panel title={bidCount ? 'Bidding has closed' : 'This lot did not sell'}>
                <p className="mt-1 text-ink-2">
                  {bidCount ? 'The result is being settled.' : 'It closed without a bid.'}
                </p>
              </Panel>
            )
          ) : isSeller ? (
            <Panel title="This is your lot">
              <p className="mt-1 leading-relaxed text-ink-2">
                You can edit or withdraw it until bidding opens. After that,
                follow the bids here as they arrive.
              </p>
              <Link to="/dashboard?tab=selling" className="link mt-4 inline-block">Manage your lots</Link>
            </Panel>
          ) : !user ? (
            <Panel title="Sign in to bid">
              <p className="mt-1 leading-relaxed text-ink-2">
                You need an account and a free registration for this lot.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <ActionLink to="/login" size="lg">Sign in</ActionLink>
                <ActionLink to="/register" variant="ghost" size="lg">Create account</ActionLink>
              </div>
            </Panel>
          ) : checkingRegistration ? (
            <p className="flex items-center gap-3 text-ink-2">
              <Spinner />
              Checking your registration…
            </p>
          ) : !isRegistered ? (
            <div className="flex items-start gap-5">
              <Paddle className="h-20">{paddleNumber(user)}</Paddle>
              <div className="min-w-0 flex-1">
                <Panel title={`Paddle ${paddleNumber(user)} is yours`}>
                  <p className="mt-1 leading-relaxed text-ink-2">
                    Register for this lot to use it. Registering is free.
                  </p>
                </Panel>
                <Button size="lg" className="mt-4" onClick={onRegister} disabled={registering}>
                  {registering ? 'Registering…' : 'Register to bid'}
                </Button>
              </div>
            </div>
          ) : notYetOpen ? (
            <div className="flex items-center gap-5">
              <Paddle tone="lead" className="h-20">{paddleNumber(user)}</Paddle>
              <Panel title="You are registered">
                <p className="mt-1 text-ink-2">Bidding opens {saleTime(lot.startTime)}.</p>
              </Panel>
            </div>
          ) : (
            <form onSubmit={submit}>
              {myBid?.amount != null && <Standing leading={leading} amount={myBid.amount} />}

              <div className="flex items-center gap-4">
                <Paddle tone={leading ? 'lead' : 'quiet'} className="h-14">{paddleNumber(user)}</Paddle>
                <div>
                  <label htmlFor="bid-amount" className="display text-xl">Your bid</label>
                  <p className="text-sm text-ink-3">You are paddle {paddleNumber(user)}</p>
                </div>
              </div>

              {/* Whole prices, so nobody does arithmetic against a clock. */}
              <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Suggested bids">
                {[1, 2, 5].map((multiplier) => {
                  const value = Number(currentBid || 0) + increment * multiplier;
                  return (
                    <button
                      key={multiplier}
                      type="button"
                      onClick={() => setAmount(String(value))}
                      aria-pressed={amount === String(value)}
                      className="btn btn-ghost figure h-11 px-2 text-[0.9375rem] aria-pressed:border-baize aria-pressed:text-baize"
                    >
                      {money(value)}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <div className="relative min-w-0 flex-1">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true">Rs</span>
                  <input
                    id="bid-amount"
                    type="number"
                    inputMode="decimal"
                    min={minimumNext}
                    step="any"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder={String(minimumNext)}
                    aria-describedby="bid-rules"
                    aria-invalid={Boolean(bidError) || undefined}
                    className="control figure h-12 py-0 pl-11 text-lg"
                  />
                </div>
                <Button type="submit" size="lg" disabled={submitting || !amount} className="figure sm:min-w-44">
                  {submitting ? 'Placing bid…' : Number(amount) > 0 ? `Bid ${money(amount, { precise: Number(amount) % 1 !== 0 })}` : 'Place bid'}
                </Button>
              </div>

              <p id="bid-rules" className="mt-3 text-sm text-ink-3">
                Next bid is {money(minimumNext)} or more. Bids are public and binding.
              </p>
            </form>
          )}

          {bidError && !ended && <Notice tone="error" className="mt-4">{bidError}</Notice>}
        </div>
      </div>

      {!ended && (
        <p className="mt-3 text-sm text-ink-3" role="status">
          {connected ? 'Connected. New bids appear as they land.' : 'Reconnecting. Prices refresh every few seconds.'}
        </p>
      )}
    </div>
  );
};
