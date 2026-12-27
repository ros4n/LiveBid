import { useContext, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, List, MagnifyingGlass, SignOut, User, X } from '@phosphor-icons/react';
import { AuthContext } from '../../context/AuthContext';
import { AppContext } from '../../context/AppContext';
import { initialOf, relativeTime } from '../../lib/format';
import { useDismiss, useScrollLock } from '../../hooks/useInteractions';
import { ActionLink } from '../ui/Button';
import { Paddle } from '../ui/Paddle';
import { Wordmark } from './Wordmark';

const NAV = [
  { to: '/all-auctions', label: 'All lots' },
  { to: '/all-auctions?status=live', label: 'Live now' },
  { to: '/results', label: 'Results' },
  { to: '/create-auction', label: 'Sell' },
];

const SearchField = ({ value, onChange, onSubmit, className = '' }) => (
  <form role="search" onSubmit={onSubmit} className={`relative ${className}`}>
    <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
    <input
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder="Search lots"
      aria-label="Search lots"
      className="control h-10 py-0 pl-9 pr-3"
    />
  </form>
);

export const SiteHeader = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useContext(AuthContext);
  const {
    searchQuery, setSearchQuery,
    notifications, setNotifications,
    showNotifications, setShowNotifications,
    unreadCount,
  } = useContext(AppContext);

  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  useScrollLock(menuOpen);
  const menuRef = useDismiss(menuOpen, () => setMenuOpen(false));
  const accountRef = useDismiss(accountOpen, () => setAccountOpen(false));
  const activityRef = useDismiss(showNotifications, () => setShowNotifications(false));

  // Any navigation closes every transient surface in the bar.
  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
    setShowNotifications(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search]);

  const submitSearch = (event) => {
    event.preventDefault();
    setMenuOpen(false);
    navigate('/all-auctions');
  };

  const signOut = async () => {
    setAccountOpen(false);
    setMenuOpen(false);
    await logout();
    navigate('/');
  };

  const openNotification = (notif) => {
    setNotifications(notifications.map((n) => (n.id === notif.id ? { ...n, read: true } : n)));
    if (notif.auction_id) {
      setShowNotifications(false);
      navigate(`/auctionPage/${notif.auction_id}`);
    }
  };

  const isLiveView = location.pathname === '/all-auctions' && location.search.includes('status=live');
  const isCurrent = (item) => (item.to.includes('status=live')
    ? isLiveView
    : location.pathname === item.to && !isLiveView);

  return (
    <header ref={menuRef} className="fixed inset-x-0 top-0 z-50 border-b border-line bg-wall">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center gap-6 px-5 md:px-10">
        <Wordmark />

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              aria-current={isCurrent(item) ? 'page' : undefined}
              className="rounded-lg px-3 py-2 text-[0.9375rem] text-ink-2 transition-colors hover:text-ink aria-[current]:bg-wall-2 aria-[current]:font-medium aria-[current]:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <SearchField value={searchQuery} onChange={setSearchQuery} onSubmit={submitSearch} className="hidden w-56 md:block xl:w-72" />

          {user && (
            <div ref={activityRef} className="relative">
              <button
                type="button"
                onClick={() => setShowNotifications(!showNotifications)}
                aria-label={`Activity${unreadCount ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={showNotifications}
                className="relative flex h-10 w-10 items-center justify-center rounded-lg text-ink-2 transition-colors hover:bg-wall-2 hover:text-ink"
              >
                <Bell className="h-5 w-5" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="figure absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-baize px-1 text-[0.6875rem] font-medium text-white" aria-hidden="true">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="fixed inset-x-3 top-[4.5rem] overflow-hidden rounded-xl border border-line bg-sheet shadow-lg shadow-ink/10 sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[22rem]">
                  <div className="flex items-center justify-between border-b border-line px-4 py-2">
                    <span className="font-medium">Activity</span>
                    <button
                      type="button"
                      onClick={() => setNotifications(notifications.map((n) => ({ ...n, read: true })))}
                      className="py-1 text-sm text-ink-2 hover:text-ink"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="thin-scroll max-h-80 overflow-y-auto">
                    {notifications.length === 0 && (
                      <p className="px-4 py-8 text-center text-sm text-ink-2">
                        Outbids, wins and closing lots will show here
                      </p>
                    )}
                    {notifications.map((notif) => (
                      <button
                        key={notif.id}
                        type="button"
                        onClick={() => openNotification(notif)}
                        className="block w-full border-b border-line-soft px-4 py-3 text-left transition-colors last:border-0 hover:bg-wall"
                      >
                        <span className={`block text-[0.9375rem] leading-snug ${notif.read ? 'text-ink-2' : 'font-medium text-ink'}`}>
                          {!notif.read && <span className="sr-only">Unread: </span>}
                          {notif.message}
                        </span>
                        <span className="mt-1 block text-sm text-ink-3">{relativeTime(notif.time)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {user ? (
            <div ref={accountRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen(!accountOpen)}
                aria-label="Account menu"
                aria-expanded={accountOpen}
                className="flex h-10 items-center gap-2 rounded-lg px-2 transition-colors hover:bg-wall-2"
              >
                <Paddle className="h-8">{initialOf(user.name)}</Paddle>
                <span className="hidden max-w-[9rem] truncate text-[0.9375rem] xl:block">{user.name}</span>
              </button>

              {accountOpen && (
                <div className="absolute right-0 top-12 w-48 overflow-hidden rounded-xl border border-line bg-sheet p-1 shadow-lg shadow-ink/10">
                  <Link to="/dashboard" className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[0.9375rem] hover:bg-wall">
                    <User className="h-[18px] w-[18px] text-ink-3" aria-hidden="true" />
                    Your account
                  </Link>
                  <button
                    type="button"
                    onClick={signOut}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[0.9375rem] hover:bg-wall"
                  >
                    <SignOut className="h-[18px] w-[18px] text-ink-3" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-1 md:flex">
              <Link to="/login" className="px-3 py-2 text-[0.9375rem] text-ink-2 hover:text-ink">Sign in</Link>
              <ActionLink to="/register" size="sm">Join</ActionLink>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            className="-mr-2 flex h-10 w-10 items-center justify-center rounded-lg lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <List className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="fixed inset-x-0 bottom-0 top-16 flex flex-col overflow-y-auto border-t border-line bg-wall px-5 pb-6 lg:hidden">
          <SearchField value={searchQuery} onChange={setSearchQuery} onSubmit={submitSearch} className="mt-5 md:hidden" />
          <nav aria-label="Main" className="mt-4 flex-1">
            {NAV.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                aria-current={isCurrent(item) ? 'page' : undefined}
                className="display block border-b border-line py-4 text-3xl aria-[current]:text-baize"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          {!user && (
            <div className="mt-6 grid grid-cols-2 gap-3">
              <ActionLink to="/login" variant="ghost" size="lg">Sign in</ActionLink>
              <ActionLink to="/register" size="lg">Join</ActionLink>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
