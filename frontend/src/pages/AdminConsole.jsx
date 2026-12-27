import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, SignOut, Trash, PencilSimple, ArrowsClockwise } from '@phosphor-icons/react';
import { AuthContext } from '../context/AuthContext';
import {
  closeExpiredAuctions,
  deleteAdminAuction,
  deleteAdminUser,
  getAdminAuctions,
  getAdminStats,
  getAdminUsers,
  getMediaUrl,
  updateAdminUserBalance,
} from '../api/auth';
import { initialOf, lotNumber, money, saleTime } from '../lib/format';
import { Container } from '../components/layout/Section';
import { Wordmark } from '../components/layout/Wordmark';
import { Paddle } from '../components/ui/Paddle';
import { Button } from '../components/ui/Button';
import { Field, ImagePlaceholder } from '../components/ui/Form';
import { Modal } from '../components/ui/Modal';
import { Notice, Spinner } from '../components/ui/Feedback';
import { LiveTag, Stat, Tag } from '../components/ui/Data';

/* Admin rows carry fields the public normalizer deliberately drops. */
const normalizeAdminRow = (raw) => {
  const startTime = raw?.start_time ? new Date(raw.start_time) : new Date();
  const endTime = raw?.end_time ? new Date(raw.end_time) : new Date(Date.now() + 3_600_000);
  const now = new Date();
  const isLive = (raw?.is_live ?? raw?.isLive) !== undefined
    ? (raw?.is_live ?? raw?.isLive)
    : (now >= startTime && now <= endTime && (raw?.is_active ?? true));

  return {
    id: raw?.id ?? raw?.auction_id,
    title: raw?.title ?? 'Untitled lot',
    image: getMediaUrl(raw?.image_url ?? raw?.image ?? ''),
    category: raw?.category_name ?? raw?.category ?? 'general',
    sellerName: raw?.seller_name ?? raw?.sellerName ?? 'Unknown',
    sellerId: raw?.seller_id ?? 'N/A',
    sellerEmail: raw?.seller_email ?? 'N/A',
    sellerBalance: raw?.seller_balance ?? null,
    currentBid: Number(raw?.current_highest_bid ?? raw?.current_bid ?? raw?.starting_price ?? 0),
    startingPrice: Number(raw?.starting_price ?? 0),
    bidCount: raw?.bid_count ?? 0,
    description: raw?.description ?? '',
    winnerName: raw?.winner_name ?? null,
    winnerId: raw?.winner_id ?? null,
    winnerEmail: raw?.winner_email ?? null,
    winnerBalance: raw?.winner_balance ?? null,
    startTime,
    endTime,
    isLive,
    isUpcoming: startTime > now,
    isEnded: endTime < now,
  };
};

const shortDay = (day) => new Date(`${day}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** Fourteen days of counts. Point at a bar, or use the arrow keys, to read it. */
const DailyBars = ({ title, data, empty }) => {
  const [active, setActive] = useState(null);
  const total = data?.reduce((sum, d) => sum + d.count, 0) ?? 0;
  const max = Math.max(1, ...(data ?? []).map((d) => d.count));
  const shown = active !== null ? data?.[active] : null;

  const onKeyDown = (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((i) => Math.min(data.length - 1, Math.max(0, (i ?? data.length - 1) + step)));
  };

  return (
    <div>
      <h2 className="font-medium">{title}</h2>
      <p className="figure text-sm text-ink-3" aria-live="polite">
        {shown ? `${shown.count} on ${shortDay(shown.day)}` : `${total} in 14 days`}
      </p>
      {total === 0 ? (
        <p className="py-8 text-sm text-ink-3">{empty}</p>
      ) : (
        <>
          <div
            role="img"
            tabIndex={0}
            aria-label={`${title}: ${data.map((d) => `${shortDay(d.day)} ${d.count}`).join(', ')}`}
            onKeyDown={onKeyDown}
            onBlur={() => setActive(null)}
            onPointerLeave={() => setActive(null)}
            className="mt-4 flex h-28 border-b border-line"
          >
            {data.map((day, index) => (
              <div key={day.day} onPointerEnter={() => setActive(index)} className="flex flex-1 items-end justify-center px-px">
                <div
                  className={`w-full max-w-6 rounded-t ${active === index ? 'bg-ink' : 'bg-baize'}`}
                  style={{ height: day.count ? `${(day.count / max) * 100}%` : 0 }}
                />
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-sm text-ink-3">
            <span>{shortDay(data[0].day)}</span>
            <span>{shortDay(data[data.length - 1].day)}</span>
          </div>
        </>
      )}
    </div>
  );
};

const AdminConsole = () => {
  const navigate = useNavigate();
  const { logout } = useContext(AuthContext);
  const [tab, setTab] = useState('auctions');

  const [rows, setRows] = useState([]);
  const [users, setUsers] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState(null); // 'details' | 'delete' | 'balance' | 'deleteUser'
  const [balanceDraft, setBalanceDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [settling, setSettling] = useState(false);

  const bounceToLogin = useCallback(() => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    navigate('/admin/login');
  }, [navigate]);

  const signOut = async () => {
    await logout();
    bounceToLogin();
  };

  const loadAuctions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminAuctions();
      const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setRows(list.map(normalizeAdminRow));
    } catch (err) {
      if ([401, 403].includes(err.response?.status)) { bounceToLogin(); return; }
      setError(err.response?.data?.error || 'Could not load lots.');
    } finally {
      setLoading(false);
    }
  }, [bounceToLogin]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminUsers();
      setUsers(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch (err) {
      if ([401, 403].includes(err.response?.status)) { bounceToLogin(); return; }
      setError(err.response?.data?.error || 'Could not load accounts.');
    } finally {
      setLoading(false);
    }
  }, [bounceToLogin]);

  useEffect(() => {
    if (!localStorage.getItem('adminToken')) { navigate('/admin/login'); return; }
    if (tab === 'auctions') {
      loadAuctions();
      getAdminStats().then((res) => setAnalytics(res.data)).catch(() => {});
    } else {
      loadUsers();
    }
  }, [tab, navigate, loadAuctions, loadUsers]);

  const stats = useMemo(() => ({
    total: rows.length,
    live: rows.filter((r) => r.isLive).length,
    upcoming: rows.filter((r) => r.isUpcoming).length,
    ended: rows.filter((r) => r.isEnded).length,
  }), [rows]);

  const visibleRows = useMemo(() => {
    let list = rows;
    if (statusFilter === 'live') list = list.filter((r) => r.isLive);
    else if (statusFilter === 'upcoming') list = list.filter((r) => r.isUpcoming);
    else if (statusFilter === 'ended') list = list.filter((r) => r.isEnded);
    if (query) {
      const q = query.toLowerCase();
      list = list.filter((r) => r.title.toLowerCase().includes(q) || r.sellerName.toLowerCase().includes(q));
    }
    return list;
  }, [rows, statusFilter, query]);

  const visibleUsers = useMemo(() => {
    if (!query) return users;
    const q = query.toLowerCase();
    return users.filter((u) => u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q));
  }, [users, query]);

  const settleExpired = async () => {
    setSettling(true);
    setNotice('');
    try {
      const res = await closeExpiredAuctions();
      const count = res.data?.closed_count ?? 0;
      setNotice(`Settled ${count} expired ${count === 1 ? 'lot' : 'lots'}.`);
      await loadAuctions();
    } catch (err) {
      setError(err.response?.data?.error || 'Settlement run failed.');
    } finally {
      setSettling(false);
    }
  };

  const removeAuction = async () => {
    setBusy(true);
    try {
      await deleteAdminAuction(selected.id);
      setRows((prev) => prev.filter((r) => r.id !== selected.id));
      setNotice('Lot removed.');
      setMode(null);
      setSelected(null);
    } catch {
      setError('Could not remove that lot.');
    } finally {
      setBusy(false);
    }
  };

  const saveBalance = async () => {
    setBusy(true);
    try {
      const res = await updateAdminUserBalance(selected.id, parseFloat(balanceDraft));
      const updated = res.data;
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setNotice('Balance updated.');
      setMode(null);
      setSelected(null);
      setBalanceDraft('');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update that balance.');
    } finally {
      setBusy(false);
    }
  };

  const removeUser = async () => {
    setBusy(true);
    try {
      await deleteAdminUser(selected.id);
      setUsers((prev) => prev.filter((u) => u.id !== selected.id));
      setNotice('Account deleted.');
      setMode(null);
      setSelected(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not delete that account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh">
      {/* Console bar — deliberately not the public header. */}
      <header className="sticky top-0 z-40 border-b border-line bg-wall">
        <Container className="flex h-14 items-center gap-4 sm:gap-6">
          <Wordmark />
          <nav aria-label="Admin" className="flex items-center gap-4 sm:gap-6">
            {[['auctions', 'Lots'], ['users', 'Accounts']].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => { setTab(id); setQuery(''); }}
                aria-current={tab === id ? 'page' : undefined}
                className="tab"
              >
                {label}
              </button>
            ))}
          </nav>
          <button type="button" onClick={signOut} aria-label="Sign out" className="ml-auto flex h-10 items-center gap-2 text-[0.9375rem] text-ink-2 hover:text-ink">
            <SignOut className="h-5 w-5" aria-hidden="true" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </Container>
      </header>

      <Container className="pb-20 pt-8">
        {error && <Notice tone="error" className="mb-6">{error}</Notice>}
        {notice && <Notice tone="success" className="mb-6">{notice}</Notice>}

        {tab === 'auctions' ? (
          <>
            <div className="mb-10 grid grid-cols-2 gap-6 border-b border-line pb-8 md:grid-cols-4">
              <Stat label="Lots total">{stats.total}</Stat>
              <Stat label="Live now">{stats.live}</Stat>
              <Stat label="Upcoming">{stats.upcoming}</Stat>
              <Stat label="Closed">{stats.ended}</Stat>
            </div>

            {analytics && (
              <div className="mb-10 grid gap-8 border-b border-line pb-10 lg:grid-cols-3">
                <DailyBars title="Bids placed" data={analytics.bids_by_day} empty="No bids in the last 14 days" />
                <DailyBars title="Lots listed" data={analytics.auctions_by_day} empty="No lots listed in the last 14 days" />
                <div>
                  <h2 className="mb-4 font-medium">Lots by department</h2>
                  {analytics.category_breakdown?.length ? (
                    <div className="space-y-3">
                      {analytics.category_breakdown.map((row) => {
                        const max = Math.max(1, ...analytics.category_breakdown.map((c) => c.count));
                        return (
                          <div key={row.category}>
                            <div className="mb-1 flex justify-between text-sm text-ink-2">
                              <span>{row.category}</span>
                              <span className="figure">{row.count}</span>
                            </div>
                            <div className="h-2 rounded-r bg-wall-2">
                              <div className="h-2 rounded-r bg-baize" style={{ width: `${(row.count / max) * 100}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="py-8 text-center text-sm text-ink-3">No lots yet.</p>
                  )}
                </div>
              </div>
            )}

            <div className="mb-8 flex flex-wrap items-center gap-3">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search lots or sellers"
                aria-label="Search lots"
                className="control h-11 w-full py-0 sm:w-auto sm:min-w-[16rem] sm:flex-1"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="control h-11 w-auto py-0"
              >
                <option value="all">All lots</option>
                <option value="live">Live</option>
                <option value="upcoming">Upcoming</option>
                <option value="ended">Closed</option>
              </select>
              <Button variant="ghost" size="md" onClick={settleExpired} disabled={settling}>
                <ArrowsClockwise className="h-4 w-4" aria-hidden="true" />
                {settling ? 'Settling…' : 'Settle expired'}
              </Button>
            </div>

            {loading ? (
              <div className="flex justify-center py-24"><Spinner /></div>
            ) : visibleRows.length === 0 ? (
              <p className="border-t border-line py-10 text-ink-2">No lots match.</p>
            ) : (
              <div className="border-t border-line">
                {visibleRows.map((row) => (
                  <div key={row.id} className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-4 border-b border-line-soft py-4">
                    <div className="h-14 w-14 overflow-hidden rounded-md bg-wall-2">
                      {row.image ? (
                        <img src={row.image} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <ImagePlaceholder className="h-full w-full" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="mb-0.5 flex flex-wrap items-center gap-3">
                        {row.isLive ? <LiveTag /> : <Tag>{row.isUpcoming ? 'Upcoming' : 'Closed'}</Tag>}
                        <span className="figure text-sm text-ink-3">Lot {lotNumber(row.id)}</span>
                      </div>
                      <p className="truncate font-medium">{row.title}</p>
                      <p className="figure mt-0.5 truncate text-sm text-ink-3">
                        {money(row.currentBid)}, {row.bidCount} {row.bidCount === 1 ? 'bid' : 'bids'}, {row.sellerName}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="sm" aria-label={`View ${row.title}`} onClick={() => { setSelected(row); setMode('details'); }}>
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost-danger"
                        size="sm"
                        aria-label={`Remove ${row.title}`}
                        onClick={() => { setSelected(row); setMode('delete'); }}
                      >
                        <Trash className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search accounts"
              aria-label="Search accounts"
              className="control mb-6 h-11 py-0"
            />

            {loading ? (
              <div className="flex justify-center py-24"><Spinner /></div>
            ) : visibleUsers.length === 0 ? (
              <p className="border-t border-line py-10 text-ink-2">No accounts match.</p>
            ) : (
              <div className="border-t border-line">
                {visibleUsers.map((person) => (
                  <div key={person.id} className="flex items-center gap-4 border-b border-line-soft py-4">
                    <Paddle className="h-11">{initialOf(person.name)}</Paddle>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{person.name}</p>
                      <p className="truncate text-sm text-ink-3">{person.email}</p>
                    </div>
                    <p className="figure hidden sm:block">
                      {money(person.balance || 0, { precise: true })}
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Change balance for ${person.name}`}
                        onClick={() => {
                          setSelected(person);
                          setBalanceDraft(String(person.balance ?? 0));
                          setMode('balance');
                        }}
                      >
                        <PencilSimple className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost-danger"
                        size="sm"
                        aria-label={`Delete ${person.name}`}
                        onClick={() => { setSelected(person); setMode('deleteUser'); }}
                      >
                        <Trash className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Container>

      {/* Lot detail */}
      <Modal
        open={mode === 'details'}
        onClose={() => setMode(null)}
        eyebrow={selected ? `Lot ${lotNumber(selected.id)}` : ''}
        title={selected?.title || ''}
        size="lg"
      >
        {selected && (
          <div className="space-y-6">
            <div className="aspect-[16/9] w-full overflow-hidden rounded-md bg-wall-2">
              {selected.image ? (
                <img src={selected.image} alt="" className="h-full w-full object-cover" />
              ) : (
                <ImagePlaceholder className="h-full w-full" />
              )}
            </div>

            <dl className="grid gap-x-8 sm:grid-cols-2">
              {[
                ['Department', selected.category],
                ['Seller', `${selected.sellerName} (#${selected.sellerId})`],
                ['Seller email', selected.sellerEmail],
                ['Opening price', money(selected.startingPrice)],
                ['Current bid', money(selected.currentBid, { precise: true })],
                ['Bids', String(selected.bidCount)],
                ['Opens', saleTime(selected.startTime, { withYear: true })],
                ['Closes', saleTime(selected.endTime, { withYear: true })],
              ].map(([term, value]) => (
                <div key={term} className="flex items-baseline justify-between gap-4 border-b border-line-soft py-2.5">
                  <dt className="text-ink-3">{term}</dt>
                  <dd className="truncate text-right text-sm text-ink-2">{value}</dd>
                </div>
              ))}
            </dl>

            {selected.isEnded && selected.winnerId && (
              <div className="rounded-lg bg-wall p-4">
                <p className="label mb-1">Winner</p>
                <p className="text-sm text-ink">{selected.winnerName}</p>
                {selected.winnerEmail && <p className="mt-1 text-sm text-ink-2">{selected.winnerEmail}</p>}
                {selected.winnerBalance != null && (
                  <p className="mt-1 text-sm text-ink-2">Balance {money(selected.winnerBalance, { precise: true })}</p>
                )}
              </div>
            )}

            <div>
              <p className="label mb-2">Description</p>
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink-2">
                {selected.description || 'No description'}
              </p>
            </div>
          </div>
        )}
      </Modal>

      {/* Remove lot */}
      <Modal
        open={mode === 'delete'}
        onClose={() => setMode(null)}
        eyebrow="This cannot be undone"
        title="Remove lot"
        size="sm"
        footer={(
          <>
            <Button variant="ghost" size="md" onClick={() => setMode(null)}>Cancel</Button>
            <Button variant="primary" size="md" onClick={removeAuction} disabled={busy}>
              {busy ? 'Removing…' : 'Remove'}
            </Button>
          </>
        )}
      >
        <p className="text-sm text-ink-2">
          <span className="text-ink">{selected?.title}</span> and its bid history will be deleted.
        </p>
      </Modal>

      {/* Adjust balance */}
      <Modal
        open={mode === 'balance'}
        onClose={() => setMode(null)}
        eyebrow={selected?.email}
        title="Adjust balance"
        size="sm"
        footer={(
          <>
            <Button variant="ghost" size="md" onClick={() => setMode(null)}>Cancel</Button>
            <Button variant="primary" size="md" onClick={saveBalance} disabled={busy}>
              {busy ? 'Saving…' : 'Update balance'}
            </Button>
          </>
        )}
      >
        <div className="space-y-5">
          <div className="flex items-baseline justify-between border-b border-line-soft pb-3">
            <span className="label">Current</span>
            <span className="figure text-sm text-ink">{money(selected?.balance || 0, { precise: true })}</span>
          </div>
          <Field
            label="New balance"
            type="number"
            min="0"
            step="0.01"
            value={balanceDraft}
            onChange={(e) => setBalanceDraft(e.target.value)}
          />
        </div>
      </Modal>

      {/* Delete account */}
      <Modal
        open={mode === 'deleteUser'}
        onClose={() => setMode(null)}
        eyebrow="This cannot be undone"
        title="Delete account"
        size="sm"
        footer={(
          <>
            <Button variant="ghost" size="md" onClick={() => setMode(null)}>Cancel</Button>
            <Button variant="primary" size="md" onClick={removeUser} disabled={busy}>
              {busy ? 'Deleting…' : 'Delete'}
            </Button>
          </>
        )}
      >
        <p className="text-sm text-ink-2">
          <span className="text-ink">{selected?.name}</span> will be removed along with their bids and lots.
        </p>
      </Modal>
    </div>
  );
};

export default AdminConsole;
